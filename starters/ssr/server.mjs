import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { renderDocument } from "./document.js";

export function createStarterServer(dist = new URL("./dist/", import.meta.url)) {
  const manifest = JSON.parse(readFileSync(new URL(".vite/manifest.json", dist), "utf8"));
  const entry = manifest["client.js"];
  if (!entry?.isEntry || !entry.css?.length)
    throw new Error("Missing client entry or theme CSS in build manifest.");
  const assets = new Map();
  const mediaTypes = { js: "text/javascript", css: "text/css" };
  for (const chunk of Object.values(manifest)) {
    for (const file of [chunk.file, ...(chunk.css ?? []), ...(chunk.assets ?? [])]) {
      if (!file || file.startsWith("/") || file.split("/").includes("..")) {
        throw new Error("Invalid build asset path.");
      }
      assets.set(`/${file}`, {
        body: readFileSync(new URL(file, dist)),
        type: mediaTypes[file.split(".").pop()] ?? "application/octet-stream",
      });
    }
  }
  return createServer((request, response) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    const pathname = new URL(request.url, "http://localhost").pathname;
    if (pathname === "/") {
      const nonce = randomBytes(18).toString("base64");
      response.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Security-Policy": `default-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self'; style-src-attr 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`,
      });
      response.end(
        request.method === "HEAD"
          ? undefined
          : renderDocument({
              nonce,
              cssHrefs: entry.css.map((file) => `/${file}`),
              clientSrc: `/${entry.file}`,
            }),
      );
      return;
    }
    if (pathname === "/favicon.ico") {
      response.writeHead(204).end();
      return;
    }
    const asset = assets.get(pathname);
    if (!asset) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { "Content-Type": asset.type });
    response.end(request.method === "HEAD" ? undefined : asset.body);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 0 || port > 65535)
    throw new Error("PORT must be an integer from 0 to 65535.");
  const server = createStarterServer();
  server.listen(port, "127.0.0.1", () => {
    console.log(`SSR starter: http://127.0.0.1:${server.address().port}`);
  });
}
