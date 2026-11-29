import { access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { preview } from "vite";

const output = new URL("../../../dist/packages/storybook/", import.meta.url);
for (const file of ["iframe.html", "index.json"]) {
  await access(new URL(file, output));
}
const server = await preview({
  configFile: false,
  build: { outDir: fileURLToPath(output) },
  preview: { host: "127.0.0.1", port: 6007, strictPort: true, open: false },
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => server.httpServer.close(() => process.exit(0)));
}
