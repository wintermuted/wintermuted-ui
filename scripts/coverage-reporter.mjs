import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

export async function* coverageReporter(events, { directory = resolve("coverage") } = {}) {
  let reported = false;
  for await (const event of events) {
    if (event.type !== "test:coverage") continue;
    const { summary } = event.data;
    assert.ok(summary.files.length > 0, "No React library files were included in coverage");
    const badges = [
      ["lines", "coveredLinePercent"],
      ["branches", "coveredBranchPercent"],
      ["functions", "coveredFunctionPercent"],
    ].map(([metric, key]) => {
      const percent = summary.totals[key];
      assert.ok(
        Number.isFinite(percent) && percent >= 0 && percent <= 100,
        `Invalid ${metric} coverage`,
      );
      return [
        metric,
        {
          schemaVersion: 1,
          label: `React unit ${metric}`,
          message: `${percent.toFixed(1)}%`,
          color: percent >= 90 ? "brightgreen" : percent >= 75 ? "yellow" : "red",
        },
      ];
    });
    const packages = new Map();
    for (const file of summary.files) {
      const match = file.path
        .replaceAll("\\", "/")
        .match(/(?:^|\/)packages\/(ui-react(?:-select)?)\/src\//);
      if (!match) continue;
      const totals = packages.get(match[1]) ?? { covered: 0, total: 0 };
      assert.ok(
        Number.isInteger(file.totalLineCount) &&
          Number.isInteger(file.coveredLineCount) &&
          file.totalLineCount >= 0 &&
          file.coveredLineCount >= 0 &&
          file.coveredLineCount <= file.totalLineCount,
        `Invalid line counts for ${file.path}`,
      );
      totals.covered += file.coveredLineCount;
      totals.total += file.totalLineCount;
      packages.set(match[1], totals);
    }
    for (const [name, { covered, total }] of packages) {
      assert.ok(total > 0, `No measured lines for ${name}`);
      const percent = (covered / total) * 100;
      badges.push([
        `${name}-lines`,
        {
          schemaVersion: 1,
          label: "unit lines",
          message: `${percent.toFixed(1)}%`,
          color: percent >= 90 ? "brightgreen" : percent >= 75 ? "yellow" : "red",
        },
      ]);
    }
    mkdirSync(directory, { recursive: true });
    for (const [metric, badge] of badges) {
      writeFileSync(resolve(directory, `${metric}.json`), `${JSON.stringify(badge)}\n`);
    }
    writeFileSync(resolve(directory, "summary.json"), `${JSON.stringify(summary, null, 2)}\n`);
    reported = true;
  }
  assert.ok(reported, "The test runner did not produce a coverage report");
}

export default coverageReporter;
