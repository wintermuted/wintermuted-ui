import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const axeSource = await readFile(require.resolve("axe-core/axe.min.js"), "utf8");

// axe 4.14.1 has no wcag22a rules; target-size is wcag22aa and opt-in.
export const ruleTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
export const scanOptions = {
  runOnly: { type: "tag", values: ruleTags },
  rules: { "target-size": { enabled: true } },
};

export function verifyRuleMetadata(rules) {
  for (const tag of ruleTags) {
    assert.ok(
      rules.some((rule) => rule.tags.includes(tag)),
      `axe must support ${tag}`,
    );
  }
  const target = rules.find((rule) => rule.ruleId === "target-size");
  assert.ok(
    target?.tags.includes("wcag22aa") && target.tags.includes("wcag258"),
    "WCAG 2.2 AA target-size (2.5.8) must be available",
  );
  const selected = rules.filter((rule) => rule.tags.some((tag) => ruleTags.includes(tag)));
  assert.ok(
    selected.some((rule) => rule.ruleId === "color-contrast"),
    "Contrast enforcement must remain enabled",
  );
  return selected.map((rule) => rule.ruleId);
}

export function reportAccessibility(results, state, log = console.log) {
  assert.ok(
    Array.isArray(results?.violations) && Array.isArray(results?.incomplete),
    `${state}: axe returned an invalid result`,
  );
  const describe = (result) => ({
    rule: result.id,
    impact: result.impact,
    help: result.helpUrl,
    nodes: result.nodes.map((node) => ({
      target: node.target,
      summary: node.failureSummary,
      checks: [...node.any, ...node.all, ...node.none].map((check) => ({
        id: check.id,
        message: check.message,
        related: check.relatedNodes?.map((related) => related.target),
      })),
    })),
  });
  if (results.incomplete.length) {
    log(
      `${state}: axe requires manual review (not a pass): ${JSON.stringify(results.incomplete.map(describe))}`,
    );
  }
  assert.deepEqual(results.violations.map(describe), [], `${state}: automated axe violations`);
}

export async function accessible(page, state) {
  await page.locator("#storybook-root").evaluate(async (root) => {
    const finite = root
      .getAnimations({ subtree: true })
      .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity);
    await Promise.allSettled(finite.map((animation) => animation.finished));
  });
  if (!(await page.evaluate(() => Boolean(window.wmStorybookGateAxe)))) {
    // Own one instance per preview document, independent of addon-a11y's scans.
    await page.addScriptTag({
      content: `(() => {
      const previous = window.axe;
      ${axeSource}
      window.wmStorybookGateAxe = window.axe;
      window.axe = previous;
    })();`,
    });
    verifyRuleMetadata(await page.evaluate(() => window.wmStorybookGateAxe.getRules()));
  }
  const results = await page.evaluate(async (options) => {
    const { violations, incomplete } = await window.wmStorybookGateAxe.run(
      "#storybook-root",
      options,
    );
    return { violations, incomplete };
  }, scanOptions);
  reportAccessibility(results, `${await page.url()} ${state}`);
}
