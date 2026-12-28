import assert from "node:assert/strict";
import { test } from "node:test";
import { listenTestServer } from "./vite-test-server.mjs";

function fixture(errors = [], port = 0) {
  const warnings = [];
  let attempts = 0;
  const server = {
    config: { server: { port }, logger: { warn: (message) => warnings.push(message) } },
    async listen() {
      const error = errors[attempts++];
      if (error) throw error;
      return this;
    },
  };
  return { server, warnings, attempts: () => attempts };
}

test("ephemeral Vite startup retries address collisions and returns the listening server", async () => {
  for (const collisions of [0, 1, 2]) {
    const { server, warnings, attempts } = fixture(
      Array.from({ length: collisions }, () => new Error("Port 44179 is already in use")),
    );
    assert.equal(await listenTestServer(server), server);
    assert.equal(attempts(), collisions + 1);
    assert.equal(warnings.length, collisions);
    for (const message of warnings) assert.match(message, /collision; retrying startup/);
  }
});

test("persistent collisions fail after three startup attempts", async () => {
  const error = new Error("Port 44179 is already in use");
  const { server, warnings, attempts } = fixture([error, error, error]);
  await assert.rejects(listenTestServer(server), (failure) => failure === error);
  assert.equal(attempts(), 3);
  assert.equal(warnings.length, 2);
});

test("fixed ports and unrelated startup errors fail immediately without retrying", async () => {
  for (const [port, error] of [
    [4174, new Error("Port 4174 is already in use")],
    [0, new Error("No available ephemeral port found")],
    [0, new Error("listen EACCES: permission denied")],
    [0, new Error("Invalid showcase configuration")],
    [0, "Startup rejected without an Error"],
  ]) {
    const { server, warnings, attempts } = fixture([error], port);
    await assert.rejects(listenTestServer(server), (failure) => failure === error);
    assert.equal(attempts(), 1);
    assert.deepEqual(warnings, []);
  }
});

test(
  "a real Vite server remains usable after losing its probed port",
  { timeout: 30000 },
  async (t) => {
    const { createServer } = await import("vite");
    const server = await createServer({
      configFile: false,
      logLevel: "silent",
      server: { host: "127.0.0.1", port: 0, watch: null, hmr: false },
      optimizeDeps: { noDiscovery: true, include: [] },
      plugins: [
        {
          name: "test-health",
          configureServer(instance) {
            instance.middlewares.use("/health", (_request, response) => response.end("ready"));
          },
        },
      ],
    });
    t.after(() => server.close());
    const http = server.httpServer;
    const listen = http.listen;
    http.listen = function () {
      this.listen = listen;
      queueMicrotask(() =>
        this.emit("error", Object.assign(new Error("Port was claimed"), { code: "EADDRINUSE" })),
      );
      return this;
    };
    assert.equal(await listenTestServer(server), server);
    const response = await fetch(`http://127.0.0.1:${http.address().port}/health`);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), "ready");
  },
);
