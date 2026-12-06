/* GET /api/asset?id=<asset id>  — serves an uploaded photo/flyer from the
   private data repo. Content is immutable per id, so it caches hard. */

const { configured, readFile } = require("../lib/gh");

const TYPES = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".webp": "image/webp", ".gif": "image/gif", ".pdf": "application/pdf"
};

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET") return json(res, 405, { ok: false, error: "method" });
  if (!configured()) return json(res, 503, { ok: false, error: "not_configured" });

  const q = (req.url || "").split("?")[1] || "";
  const id = (new URLSearchParams(q).get("id") || "").replace(/[^A-Za-z0-9_.-]/g, "");
  if (!id || id.includes("..")) return json(res, 400, { ok: false, error: "bad_id" });

  const ext = (id.match(/(\.[a-z0-9]+)$/i) || ["", ""])[1].toLowerCase();
  const type = TYPES[ext];
  if (!type) return json(res, 400, { ok: false, error: "bad_id" });

  try {
    const f = await readFile("data/assets/" + id);
    if (!f) return json(res, 404, { ok: false, error: "not_found" });
    res.statusCode = 200;
    res.setHeader("Content-Type", type);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.end(f.buf);
  } catch (e) {
    return json(res, 500, { ok: false, error: "read_failed" });
  }
};
