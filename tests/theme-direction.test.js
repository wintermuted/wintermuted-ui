import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const theme = fileURLToPath(new URL("../packages/ui-theme/index.css", import.meta.url)).replaceAll(
  "\\",
  "/",
);

// Consumer bundlers compile the theme for their own targets. Vite lowers :dir() to :lang() lists for
// any target without native :dir(), which makes mirroring follow the page's language instead of dir.
test(
  "a consumer build at Vite's default target keeps the theme's direction rules on dir, not lang",
  { timeout: 60000 },
  async () => {
    const root = await mkdtemp(join(tmpdir(), "wm-theme-direction-"));
    try {
      const entry = join(root, "entry.js");
      await writeFile(entry, `import ${JSON.stringify(theme)};\n`);
      const result = await build({
        root,
        configFile: false,
        logLevel: "silent",
        build: {
          write: false,
          lib: { entry, formats: ["es"], fileName: () => "entry.js", cssFileName: "style" },
        },
      });
      const outputs = (Array.isArray(result) ? result : [result]).flatMap((value) => value.output);
      const css = outputs
        .filter((file) => file.fileName.endsWith(".css"))
        .map((file) => file.source)
        .join("");
      assert.ok(css.length > 50000, "Expected the aggregate theme CSS");
      assert.doesNotMatch(css, /:lang\(/, "Direction rules were lowered to language guesses");
      assert.match(css, /\[dir=rtl\] \.wm-pagination-icon\{/);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  },
);
