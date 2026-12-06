/* POST /api/upload  — admin only.
   Raw file body; headers: x-ys-password, x-ys-filename, Content-Type.
   Returns { id } — the file is stored at data/assets/<id> in the data repo. */

const { configured, isAdminPassword, writeFile } = require("../lib/gh");

const MAX_BYTES = 4 * 1024 * 1024; /* Vercel request body limit is 4.5MB */
const EXT_OK = /^\.(jpg|jpeg|png|webp|gif|pdf)$/i;

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { ok: false, error: "method" });
  if (!configured()) return json(res, 503, { ok: false, error: "not_configured" });

  if (!isAdminPassword(req.headers["x-ys-password"])) {
    return json(res, 401, { ok: false, error: "bad_password" });
  }

  const declared = Number(req.headers["content-length"] || 0);
  if (declared > MAX_BYTES) return json(res, 413, { ok: false, error: "too_large" });

  let name = "";
  try { name = decodeURIComponent(req.headers["x-ys-filename"] || "file"); } catch (e) { name = "file"; }
  const m = name.match(/(\.[a-z0-9]+)$/i);
  const ext = m ? m[1].toLowerCase() : "";
  if (!EXT_OK.test(ext)) return json(res, 400, { ok: false, error: "bad_type" });

  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > MAX_BYTES) return json(res, 413, { ok: false, error: "too_large" });
    chunks.push(c);
  }
  if (!size) return json(res, 400, { ok: false, error: "empty" });

  const id = "a_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + ext;
  try {
    await writeFile("data/assets/" + id, Buffer.concat(chunks), "upload asset " + id);
  } catch (e) {
    return json(res, 500, { ok: false, error: "upload_failed" });
  }
  return json(res, 200, { ok: true, id });
};
