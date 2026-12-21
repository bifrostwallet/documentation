import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, relative, sep } from "node:path";
import { cacheRuleFor, contentTypeFor } from "../src/cache.js";
import { securityHeaders } from "../src/headers.js";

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
  ".json": "application/json",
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
  const name = relative(ROOT, file).split(sep).join("/");
  response.writeHead(status, {
    ...securityHeaders(false),
    "Cache-Control": cacheRuleFor(name).cacheControl,
    "Content-Type": contentTypeFor(name) || (TYPES[extname(file)] ?? "application/octet-stream"),
  });
  createReadStream(file).pipe(response);
}).listen(PORT, () => {
  console.log(`Serving build/ on http://localhost:${PORT}/`);
});
