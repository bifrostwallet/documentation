import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { securityHeaders } from "../src/headers.js";

/**
 * Serves `build/` the way the bucket does: `/path/` serves `path/index.html`,
 * a slashless `/path` redirects to `/path/`, and anything else missing gets
 * `404.html`. The production security headers are sent, so a page that would
 * break under the Content-Security-Policy breaks here too. Local use only.
 */
const ROOT = join(process.cwd(), "build");
const PORT = Number(process.env.PORT ?? 4173);

const TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".asc": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
};

createServer((request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  const path = normalize(decodeURIComponent(url.pathname));
  if (path.includes("..")) {
    response.writeHead(400).end();
    return;
  }
  let file = join(ROOT, path);
  let status = 200;
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!path.endsWith("/")) {
      response.writeHead(301, { Location: `${path}/` }).end();
      return;
    }
    file = join(file, "index.html");
  }
  if (!existsSync(file)) {
    file = join(ROOT, "404.html");
    status = 404;
  }
  response.writeHead(status, {
    ...securityHeaders(),
    "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
  });
  createReadStream(file).pipe(response);
}).listen(PORT, () => {
  console.log(`Serving build/ on http://localhost:${PORT}/`);
});
