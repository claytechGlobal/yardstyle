/* GET /api/data[?uid=<customer id>][&password=<admin password>]
   Public data (stops, flyers, settings) for everyone, plus:
   - a customer's own orders when uid is given
   - ALL orders when the admin password is given                     */

const { configured, readDb, isAdminPassword } = require("../lib/gh");

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET") return json(res, 405, { ok: false, error: "method" });
  if (!configured()) return json(res, 503, { ok: false, error: "not_configured", hint: "Set GH_TOKEN and ADMIN_PASSWORD env vars on Vercel, then redeploy." });

  try {
    const q = (req.url || "").split("?")[1] || "";
    const params = new URLSearchParams(q);
    const uid = (params.get("uid") || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
    const password = params.get("password") || "";

    let admin = false;
    if (password) {
      admin = isAdminPassword(password);
      if (!admin) return json(res, 401, { ok: false, error: "bad_password" });
    }

    const { map } = await readDb();
    const docs = {};
    for (const [k, v] of Object.entries(map || {})) {
      if (k.startsWith("orders/")) {
        if (admin || (uid && k === "orders/" + uid)) docs[k] = v;
      } else {
        docs[k] = v;
      }
    }
    return json(res, 200, { ok: true, docs, admin, ts: Date.now() });
  } catch (e) {
    return json(res, 500, { ok: false, error: "read_failed" });
  }
};
