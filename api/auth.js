/* POST /api/auth  { password } — validates the owner's admin password. */

const { configured, isAdminPassword } = require("../lib/gh");

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { ok: false, error: "method" });
  if (!configured()) return json(res, 503, { ok: false, error: "not_configured" });

  const chunks = [];
  for await (const c of req) chunks.push(c);
  let body = {};
  try { body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); } catch (e) {}
  if (isAdminPassword(body.password)) return json(res, 200, { ok: true });
  return json(res, 401, { ok: false, error: "bad_password" });
};
