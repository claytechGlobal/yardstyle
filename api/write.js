/* POST /api/write  { path, op: "set"|"update"|"delete", data, password }
   - orders/<uid>  : writable by anyone (customers placing pre-orders)
   - everything else (stops, flyers, config/settings, assets): admin only */

const { configured, isAdminPassword, writeDb, deleteFile, readFile, invalidateCache } = require("../lib/gh");

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const buf = Buffer.concat(chunks);
  if (buf.length > 256 * 1024) throw new Error("too_large");
  return JSON.parse(buf.toString("utf8") || "{}");
}

/* very light rate limiting, per function instance */
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter(t => now - t < 60000);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > 60;
}

const DOC_RE = /^(stops|flyers|orders)\/[A-Za-z0-9_-]{1,64}$/;
const ASSET_RE = /^assets\/[A-Za-z0-9_.-]{1,80}$/;

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { ok: false, error: "method" });
  if (!configured()) return json(res, 503, { ok: false, error: "not_configured" });
  if (rateLimited(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "?")) {
    return json(res, 429, { ok: false, error: "slow_down" });
  }

  let body;
  try { body = await readBody(req); } catch (e) { return json(res, 400, { ok: false, error: "bad_body" }); }

  const path = String(body.path || "");
  const op = String(body.op || "");
  const data = body.data;

  const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "?";

  if (ASSET_RE.test(path)) {
    /* deleting an uploaded photo/flyer file */
    if (op !== "delete") return json(res, 400, { ok: false, error: "bad_op" });
    if (!isAdminPassword(body.password)) return json(res, 401, { ok: false, error: "bad_password" });
    try {
      const f = await readFile(path);
      if (f) await deleteFile(path, f.sha, "remove asset " + path);
      invalidateCache();
      return json(res, 200, { ok: true });
    } catch (e) {
      return json(res, 500, { ok: false, error: "write_failed" });
    }
  }

  if (!DOC_RE.test(path) && path !== "config/settings") {
    return json(res, 400, { ok: false, error: "bad_path" });
  }
  if (!["set", "update", "delete"].includes(op)) {
    return json(res, 400, { ok: false, error: "bad_op" });
  }

  const isOrderWrite = path.startsWith("orders/");
  if (!isOrderWrite && !isAdminPassword(body.password)) {
    return json(res, 401, { ok: false, error: "bad_password" });
  }

  if (isOrderWrite && op !== "delete") {
    /* validate the customer order payload shape/size */
    try {
      const s = JSON.stringify(data);
      if (s.length > 100 * 1024) return json(res, 400, { ok: false, error: "too_large" });
      if (op === "set" && (!data || typeof data !== "object" || !Array.isArray(data.orders) || data.orders.length > 200)) {
        return json(res, 400, { ok: false, error: "bad_shape" });
      }
    } catch (e) {
      return json(res, 400, { ok: false, error: "bad_shape" });
    }
  }

  try {
    const result = await writeDb(map => {
      if (op === "delete") {
        if (!(path in map)) return false;
        delete map[path];
      } else if (op === "update") {
        map[path] = { ...(map[path] || {}), ...(data || {}) };
      } else {
        map[path] = data;
      }
      return map;
    }, `${op} ${path}${isOrderWrite ? " (order)" : ""}`);
    return json(res, 200, { ok: true, noop: !!result.noop });
  } catch (e) {
    return json(res, 500, { ok: false, error: "write_failed" });
  }
};
