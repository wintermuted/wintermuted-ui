import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import {
  documentationIndex,
  documentationJson,
  matchingRelease,
  preparePublishedJavaScript,
  releaseSnapshotUrl,
  runPublishedCompiler,
  verifyInstalledOrigin,
  verifyPackageBytes,
  waitForFiniteAnimations,
} from "./check-published-consumer.mjs";

const pins = JSON.parse(
  readFileSync(
    new URL("../tests/fixtures/published-consumer/packages.json", import.meta.url),
    "utf8",
  ),
);
const snapshot = () => ({
  schemaVersion: 1,
  kind: "release",
  sourceDirty: false,
  sourceRevision: "a".repeat(40),
  packages: Object.fromEntries(
    Object.entries(pins.packages).map(([name, data]) => [
      name,
      { ...data, registry: pins.registry },
    ]),
  ),
});

test("appearance settling waits for finite completion or cancellation but never infinite animation", async (t) => {
  let finish;
  const completed = new Promise((resolve) => {
    finish = resolve;
  });
  const original = Object.getOwnPropertyDescriptor(globalThis, "document");
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "document", original);
    else delete globalThis.document;
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      getAnimations: () => [
        { effect: { getTiming: () => ({ iterations: 1 }) }, finished: completed },
        {
          effect: { getTiming: () => ({ iterations: 1 }) },
          finished: Promise.reject(new DOMException("Transition cancelled", "AbortError")),
        },
        {
          effect: { getTiming: () => ({ iterations: Infinity }) },
          get finished() {
            assert.fail("Infinite animation must not be awaited");
          },
        },
      ],
    },
  });
  let settled = false;
  const waiting = waitForFiniteAnimations().then(() => {
    settled = true;
  });
  await Promise.resolve();
  assert.equal(settled, false);
  finish();
  await waiting;
  assert.equal(settled, true);
  globalThis.document.getAnimations = () => {
    throw new Error("Cannot enumerate animations");
  };
  await assert.rejects(waitForFiniteAnimations(), /Cannot enumerate animations/);
});

test("release lookup requires the exact independent installed combination and sealed npm checksums", () => {
  const match = snapshot();
  assert.equal(matchingRelease({ schemaVersion: 1, snapshots: [match] }, pins.packages), match);
  for (const mutate of [
    (entry) => {
      entry.kind = "source";
    },
    (entry) => {
      entry.sourceDirty = true;
    },
    (entry) => {
      entry.sourceRevision = "main";
    },
    (entry) => {
      entry.packages["@wintermuted/ui-react-select"].version = "0.3.2";
    },
    (entry) => {
      entry.packages["@wintermuted/ui-theme"].integrity = "unverified";
    },
    (entry) => {
      entry.packages["@wintermuted/ui-react"].registry = "https://example.com";
    },
  ]) {
    const mismatch = snapshot();
    mutate(mismatch);
    assert.equal(matchingRelease({ schemaVersion: 1, snapshots: [mismatch] }, pins.packages), null);
  }
  assert.equal(matchingRelease({ schemaVersion: 1, snapshots: [] }, pins.packages), null);
});

test("sealed snapshots sit beside the release index, at a domain root or under a path", () => {
  for (const index of [
    "https://docs.example.test/releases/index.json",
    "https://docs.example.test/ui/releases/index.json",
  ]) {
    const releases = new URL("./", index).href;
    assert.equal(
      releaseSnapshotUrl(index, "showcase-1.2.3/showcase/llms.txt").href,
      `${releases}showcase-1.2.3/showcase/llms.txt`,
    );
    for (const path of [
      "../showcase-1.2.3/showcase/llms.txt",
      "https://elsewhere.example.test/releases/showcase-1.2.3/showcase/llms.txt",
      "showcase-1.2.3/showcase/../../../llms.txt",
      "showcase-latest/showcase/llms.txt",
      "showcase-1.2.3/showcase/index.html",
    ])
      assert.throws(() => releaseSnapshotUrl(index, path), assert.AssertionError, path);
  }
});

test("released documentation comes from a staged release-docs copy by its published URL, without the site", async (t) => {
  const staged = mkdtempSync(join(tmpdir(), "wm-release-docs-"));
  const fetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = fetch;
    rmSync(staged, { recursive: true, force: true });
  });
  globalThis.fetch = () => assert.fail("A staged copy must not fetch the live site");
  const index = { schemaVersion: 1, snapshots: [{ path: "./showcase-1.2.3/showcase/llms.txt" }] };
  const identity = { releaseTag: "showcase@1.2.3" };
  mkdirSync(join(staged, "showcase-1.2.3/showcase/agent-docs"), { recursive: true });
  writeFileSync(join(staged, "index.json"), JSON.stringify(index));
  writeFileSync(
    join(staged, "showcase-1.2.3/showcase/agent-docs/documentation.json"),
    JSON.stringify(identity),
  );

  assert.deepEqual(await documentationJson(documentationIndex, staged), index);
  const snapshotUrl = releaseSnapshotUrl(documentationIndex, index.snapshots[0].path);
  assert.deepEqual(
    await documentationJson(new URL("agent-docs/documentation.json", snapshotUrl), staged),
    identity,
  );
  for (const [path, message] of [
    ["../showcase/llms.txt", /Documentation is outside/],
    ["..%2Fpackage.json", /Documentation is outside/],
    ["showcase-9.9.9/showcase/agent-docs/documentation.json", /Documentation file missing/],
  ])
    await assert.rejects(documentationJson(new URL(path, documentationIndex), staged), message);
});

test("published archive verification rejects changed bytes instead of substituting source", () => {
  const bytes = Buffer.from("published fixture");
  const expected = {
    shasum: createHash("sha1").update(bytes).digest("hex"),
    integrity: `sha512-${createHash("sha512").update(bytes).digest("base64")}`,
  };
  verifyPackageBytes(bytes, expected);
  assert.throws(() => verifyPackageBytes(Buffer.from("different"), expected), /SHA-1 differs/);
  assert.throws(
    () => verifyPackageBytes(bytes, { ...expected, integrity: "sha512-wrong" }),
    /SHA-512 differs/,
  );
});

test("consumer origins reject workspace links and entries outside the installed package", () => {
  const temp = mkdtempSync(join(tmpdir(), "wm-origin-"));
  try {
    const app = join(temp, "app");
    const directory = join(app, "node_modules", "package");
    mkdirSync(directory, { recursive: true });
    const entry = join(directory, "index.js");
    writeFileSync(entry, "");
    verifyInstalledOrigin(app, directory, entry);
    const external = join(temp, "workspace");
    mkdirSync(external);
    const externalEntry = join(external, "index.js");
    writeFileSync(externalEntry, "");
    assert.throws(
      () => verifyInstalledOrigin(app, directory, externalEntry),
      /not installed package content/,
    );
    const linked = join(app, "node_modules", "linked");
    symlinkSync(external, linked, process.platform === "win32" ? "junction" : "dir");
    assert.throws(() => verifyInstalledOrigin(app, linked, externalEntry), /linked/);
    assert.throws(
      () => verifyInstalledOrigin(app, external, externalEntry),
      /outside isolated app/,
    );
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test("isolated declaration checks include CSS guidance and CLI emission overrides noEmit/NodeNext", () => {
  const app = mkdtempSync(join(tmpdir(), "wm-consumer-ts-"));
  try {
    const calls = [];
    const entry = preparePublishedJavaScript(app, (args) => {
      const config = JSON.parse(readFileSync(args[1], "utf8"));
      assert.deepEqual(config.files, ["main.tsx", "styles.d.ts"]);
      assert.equal(config.compilerOptions.noUncheckedSideEffectImports, true);
      assert.equal(
        readFileSync(join(app, "styles.d.ts"), "utf8"),
        'declare module "@wintermuted/ui-theme/index.css";\n',
      );
      calls.push({ args, options: config.compilerOptions });
    });

    assert.equal(calls.length, 3);
    assert.deepEqual(
      calls
        .slice(0, 2)
        .map((call) => [call.options.moduleResolution, call.options.module, call.options.noEmit]),
      [
        ["bundler", "ESNext", true],
        ["NodeNext", "NodeNext", true],
      ],
    );
    assert.ok(calls.slice(0, 2).every((call) => call.args.length === 2));
    assert.deepEqual(calls[2].args.slice(2), [
      "--noEmit",
      "false",
      "--module",
      "ESNext",
      "--moduleResolution",
      "bundler",
      "--outDir",
      join(app, "webpack-entry"),
    ]);
    assert.equal(entry, "./webpack-entry/main.js");
    assert.throws(
      () =>
        preparePublishedJavaScript(app, () => {
          throw new Error("Compiler failed");
        }),
      /Compiler failed/,
    );
  } finally {
    rmSync(app, { recursive: true, force: true });
  }
});

test("compiler invocation resolves the installed CLI from bin metadata without a private export", () => {
  const require = createRequire(import.meta.url);
  const manifestPath = require.resolve("typescript/package.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const compiler = resolve(dirname(manifestPath), manifest.bin.tsc);
  assert.ok(existsSync(compiler));
  const app = join(tmpdir(), "wm-compiler-invocation");
  const args = ["-p", join(app, "tsconfig.json")];
  let called = false;
  runPublishedCompiler(app, args, (executable, actualArgs, options) => {
    called = true;
    assert.equal(executable, process.execPath);
    assert.deepEqual(actualArgs, [compiler, ...args]);
    assert.deepEqual(options, { cwd: app, stdio: "inherit" });
  });
  assert.equal(called, true);
  assert.throws(
    () =>
      runPublishedCompiler(app, args, () => {
        throw new Error("Compiler failed");
      }),
    /Compiler failed/,
  );
});
