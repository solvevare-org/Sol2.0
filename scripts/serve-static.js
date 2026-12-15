/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const root = path.resolve(process.cwd(), "out");
const port = Number(process.env.PORT ?? 3000);
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

if (!fs.existsSync(root)) {
  console.error(`Static export directory not found: ${root}. Run "npm run build" first.`);
  process.exit(1);
}

const server = http.createServer((request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    response.writeHead(400).end("Bad request");
    return;
  }

  const segments = pathname.split(/[\\/]+/).filter(Boolean);
  if (segments.some((segment) => segment === "." || segment === "..")) {
    response.writeHead(400).end("Bad request");
    return;
  }

  const relativePath = segments.join(path.sep);
  const requestedPath = path.resolve(root, relativePath);
  if (requestedPath !== root && !requestedPath.startsWith(`${root}${path.sep}`)) {
    response.writeHead(400).end("Bad request");
    return;
  }

  const candidates = [requestedPath];
  if (!path.extname(requestedPath)) {
    candidates.push(path.join(requestedPath, "index.html"));
    candidates.push(`${requestedPath}.html`);
  }
  const pagePayloadMatch = pathname.match(/^(.*)\/(__next(?:\.[^/]+)*)\.__PAGE__\.txt$/);
  if (pagePayloadMatch) {
    const payloadDirectories = pagePayloadMatch[2].split(".");
    const nestedDirectories = [
      payloadDirectories.slice(0, 2).join("."),
      ...payloadDirectories.slice(2),
    ];
    candidates.push(
      path.join(root, pagePayloadMatch[1], ...nestedDirectories, "__PAGE__.txt"),
    );
  }

  const filename = candidates.find((candidate) => {
    try {
      return fs.statSync(candidate).isFile();
    } catch (error) {
      if (error.code === "ENOENT" || error.code === "ENOTDIR") return false;
      throw error;
    }
  });

  if (!filename) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }

  response.writeHead(200, {
    "Content-Type": contentTypes[path.extname(filename).toLowerCase()] ?? "application/octet-stream",
  });
  if (request.method === "HEAD") {
    response.end();
    return;
  }

  fs.createReadStream(filename)
    .on("error", (error) => {
      console.error(`Failed to read ${filename}:`, error);
      if (!response.headersSent) response.writeHead(500);
      response.end("Internal server error");
    })
    .pipe(response);
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Static Solvevare site ready at http://localhost:${port}`);
});
