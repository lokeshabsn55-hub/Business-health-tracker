// Local development server: serves this folder at http://localhost:8080.
// Python's built-in server drops connections when a page loads this many modules at once.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const ROOT = import.meta.dirname;
const PORT = Number(process.env.PORT) || 8080;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

const server = createServer(async (request, response) => {
  try {
    // Resolving against "/" first means "../" can never climb out of this folder.
    const path = normalize(decodeURIComponent(new URL(request.url, "http://localhost").pathname));
    const file = path.endsWith("/") ? `${path}index.html` : path;
    const type = TYPES[extname(file)];
    if (!type) throw new Error("Not a page file");
    const body = await readFile(join(ROOT, file));
    // no-cache: the browser always asks again, so a refresh shows the latest edit.
    response.writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache" }).end(body);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
  }
});

server.on("error", (error) => {
  const busy = error.code === "EADDRINUSE";
  console.error(busy ? `Port ${PORT} is in use. Try: PORT=8090 npm start` : error.message);
  process.exit(1);
});
server.listen(PORT, "127.0.0.1", () => console.log(`Business health check: http://localhost:${PORT}`));
