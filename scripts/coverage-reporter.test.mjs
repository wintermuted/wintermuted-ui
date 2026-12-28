import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { coverageReporter } from "./coverage-reporter.mjs";

async function report(t, summary) {
  const directory = mkdtempSync(join(tmpdir(), "wm-coverage-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const events = summary ? [{ type: "test:coverage", data: { summary } }] : [];
  for await (const output of coverageReporter(events, { directory })) {
    assert.fail(`Unexpected reporter output: ${output}`);
  }
  return (name) => JSON.parse(readFileSync(join(directory, `${name}.json`), "utf8"));
}

test("coverage reporter publishes measured percentages and a per-file report", async (t) => {
  const summary = {
    files: [{ path: "packages/ui-react/src/theme.ts", totalLineCount: 400, coveredLineCount: 381 }],
    totals: { coveredLinePercent: 95.25, coveredBranchPercent: 80, coveredFunctionPercent: 60 },
  };
  const read = await report(t, summary);
  for (const [metric, message, color] of [
    ["lines", "95.3%", "brightgreen"],
    ["branches", "80.0%", "yellow"],
    ["functions", "60.0%", "red"],
  ]) {
    assert.deepEqual(read(metric), {
      schemaVersion: 1,
      label: `React unit ${metric}`,
      message,
      color,
    });
  }
  assert.deepEqual(read("summary"), summary);
  assert.equal(read("ui-react-lines").message, "95.3%");
});

test("package line badges weight file counts and isolate packages on Windows and POSIX", async (t) => {
  const read = await report(t, {
    files: [
      {
        path: "C:\\repo\\packages\\ui-react\\src\\components\\Button.tsx",
        totalLineCount: 90,
        coveredLineCount: 90,
      },
      { path: "/repo/packages/ui-react/src/theme.ts", totalLineCount: 10, coveredLineCount: 0 },
      {
        path: "packages/ui-react-select/src/MultiSelect.tsx",
        totalLineCount: 20,
        coveredLineCount: 10,
      },
      { path: "tests/react.test.js", totalLineCount: 100, coveredLineCount: 100 },
    ],
    totals: { coveredLinePercent: 90.9, coveredBranchPercent: 80, coveredFunctionPercent: 60 },
  });
  assert.deepEqual(read("ui-react-lines"), {
    schemaVersion: 1,
    label: "unit lines",
    message: "90.0%",
    color: "brightgreen",
  });
  assert.deepEqual(read("ui-react-select-lines"), {
    schemaVersion: 1,
    label: "unit lines",
    message: "50.0%",
    color: "red",
  });
  assert.throws(() => read("ui-react-prism-lines"), /ENOENT/);
});

test("package line badges reject missing, invalid, and empty line counts", async (t) => {
  for (const counts of [
    {},
    { totalLineCount: 10, coveredLineCount: -1 },
    { totalLineCount: 10, coveredLineCount: 11 },
    { totalLineCount: 1.5, coveredLineCount: 1 },
  ]) {
    await assert.rejects(
      report(t, {
        files: [{ path: "packages/ui-react/src/theme.ts", ...counts }],
        totals: { coveredLinePercent: 90, coveredBranchPercent: 80, coveredFunctionPercent: 60 },
      }),
      /Invalid line counts/,
    );
  }
  await assert.rejects(
    report(t, {
      files: [{ path: "packages/ui-react/src/theme.ts", totalLineCount: 0, coveredLineCount: 0 }],
      totals: { coveredLinePercent: 100, coveredBranchPercent: 100, coveredFunctionPercent: 100 },
    }),
    /No measured lines/,
  );
});

test("coverage reporter rejects absent, empty, and invalid reports instead of publishing misleading badges", async (t) => {
  await assert.rejects(report(t), /did not produce a coverage report/);
  await assert.rejects(report(t, { files: [], totals: {} }), /No React library files/);
  for (const percent of [undefined, NaN, -1, 101]) {
    await assert.rejects(
      report(t, {
        files: [{ path: "packages/ui-react/src/theme.ts" }],
        totals: { coveredLinePercent: percent },
      }),
      /Invalid lines coverage/,
    );
  }
});
