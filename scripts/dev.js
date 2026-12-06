/* Local dev harness — serves site/ plus the api/ functions the same way
   Vercel will, so the whole app can be tested locally.

   Usage:
     GH_TOKEN=<token> ADMIN_PASSWORD=<pw> node scripts/dev.js
   Optional env:
     GH_DATA_BRANCH=test   (write to a test branch, keep main clean)
     PORT=8123
*/
const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const PORT = process.env.PORT || 8123;

const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json"
};

const apis = {
  "/api/data": require("../api/data"),
  "/api/write": require("../api/write"),
  "/api/upload": require("../api/upload"),
  "/api/asset": require("../api/asset"),
  "/api/auth": require("../api/auth")
};

const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent((req.url || "/").split("?")[0]);
  if (apis[pathname]) return apis[pathname](req, res);

  const rel = pathname === "/" ? "site/index.html" : "site" + pathname;
  const file = path.join(root, rel);
  if (!file.startsWith(path.join(root, "site"))) { res.statusCode = 403; return res.end("forbidden"); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.statusCode = 404; return res.end("not found"); }
    res.setHeader("Content-Type", MIME[path.extname(file)] || "application/octet-stream");
    res.end(buf);
  });
});

server.listen(PORT, () => {
  console.log("Yard Style dev server → http://localhost:" + PORT);
  console.log("data repo:", process.env.GH_DATA_REPO || "claytechGlobal/yardstyle-data",
    "branch:", process.env.GH_DATA_BRANCH || "main",
    "| backend", process.env.GH_TOKEN ? "CONFIGURED" : "NOT CONFIGURED (local fallback mode)");
});
