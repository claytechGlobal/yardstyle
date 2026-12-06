/* Shared GitHub storage helpers for the yardstyle API functions.
   Data lives in a private repo (customer orders contain names/phones),
   read and written through the GitHub contents API using GH_TOKEN. */

const REPO = process.env.GH_DATA_REPO || "claytechGlobal/yardstyle-data";
const BRANCH = process.env.GH_DATA_BRANCH || "main";
const DB_PATH = "data/db.json";
const ASSET_DIR = "data/assets";

function configured() {
  return !!process.env.GH_TOKEN;
}

function adminPassword() {
  return process.env.ADMIN_PASSWORD || "";
}

/* timing-safe password compare (both must be strings) */
const crypto = require("crypto");
function isAdminPassword(candidate) {
  const pw = adminPassword();
  if (!pw || typeof candidate !== "string") return false;
  const a = crypto.createHash("sha256").update(String(candidate)).digest();
  const b = crypto.createHash("sha256").update(pw).digest();
  return crypto.timingSafeEqual(a, b);
}

async function gh(path, opts = {}) {
  const r = await fetch("https://api.github.com" + path, {
    ...opts,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + process.env.GH_TOKEN,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "yardstyle-api",
      ...(opts.headers || {})
    }
  });
  return r;
}

const ghPath = p => p.split("/").map(encodeURIComponent).join("/");

async function readFile(path) {
  const r = await gh(`/repos/${REPO}/contents/${ghPath(path)}?ref=${BRANCH}&t=${Date.now()}`, { method: "GET" });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("gh_read_" + r.status);
  const j = await r.json();
  const buf = Buffer.from(j.content || "", j.encoding === "base64" ? "base64" : "utf8");
  return { sha: j.sha, buf };
}

async function writeFile(path, buf, message, sha) {
  const body = {
    message,
    content: buf.toString("base64"),
    branch: BRANCH
  };
  if (sha) body.sha = sha;
  const r = await gh(`/repos/${REPO}/contents/${ghPath(path)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  if (!r.ok) {
    const err = new Error("gh_write_" + r.status);
    err.status = r.status;
    throw err;
  }
  return r.json();
}

async function deleteFile(path, sha, message) {
  const r = await gh(`/repos/${REPO}/contents/${ghPath(path)}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, sha, branch: BRANCH })
  });
  if (!r.ok) throw new Error("gh_delete_" + r.status);
  return r.json();
}

/* Read the whole db map. Small in-process cache to protect the GitHub
   rate limit when several visitors poll at once. */
let cache = { at: 0, sha: null, map: null };
async function readDb(force) {
  const TTL = 4000;
  if (!force && cache.map && Date.now() - cache.at < TTL) return { ...cache };
  const f = await readFile(DB_PATH);
  let map = {};
  if (f) {
    try { map = JSON.parse(f.buf.toString("utf8") || "{}") || {}; } catch (e) { map = {}; }
  }
  cache = { at: Date.now(), sha: f ? f.sha : null, map };
  return { ...cache };
}
function invalidateCache() { cache.at = 0; }

async function writeDb(mutate, message) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { sha, map } = await readDb(true);
    const next = mutate(map);
    if (next === false) return { ok: true, noop: true };
    const buf = Buffer.from(JSON.stringify(next));
    if (buf.length > 4 * 1024 * 1024) throw new Error("db_too_large");
    try {
      await writeFile(DB_PATH, buf, message, sha);
      invalidateCache();
      return { ok: true };
    } catch (e) {
      if (e.status === 409 || /gh_write_4/.test(e.message)) {
        invalidateCache();
        continue; /* sha conflict — refetch and retry */
      }
      throw e;
    }
  }
  throw new Error("conflict_retry_exhausted");
}

module.exports = {
  configured, adminPassword, isAdminPassword,
  readFile, writeFile, deleteFile,
  readDb, writeDb, invalidateCache,
  REPO, BRANCH, ASSET_DIR,
  crypto
};
