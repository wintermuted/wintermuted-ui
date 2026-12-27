import test from "node:test";
import assert from "node:assert/strict";
import axe from "axe-core";
import {
  reportAccessibility,
  ruleTags,
  scanOptions,
  verifyRuleMetadata,
} from "../packages/storybook/tests/accessibility.mjs";
import { accessibilityChecks } from "../packages/storybook/tests/accessibility-cases.mjs";
import { axeOptions } from "../browser-tests/helpers/axe.js";

test("selected rules include real WCAG 2.2 metadata and explicitly enable opt-in rules", () => {
  const rules = axe.getRules();
  const selected = verifyRuleMetadata(rules);
  assert.ok(selected.includes("target-size"));
  assert.ok(selected.includes("color-contrast"));
  for (const rule of rules.filter((rule) =>
    rule.tags.some((tag) => /^wcag22(?:a|aa)$/.test(tag)),
  )) {
    assert.ok(
      rule.tags.some((tag) => ruleTags.includes(tag)),
      `Unselected WCAG 2.2 rule ${rule.ruleId}`,
    );
    if (!rule.enabled)
      assert.equal(scanOptions.rules[rule.ruleId]?.enabled, true, `Opt-in rule ${rule.ruleId}`);
  }
  assert.throws(
    () => verifyRuleMetadata(rules.filter((rule) => rule.ruleId !== "target-size")),
    /wcag22aa/,
  );
});

test("showcase page scans enforce the same WCAG 2.2 AA policy as the Storybook gate", () => {
  assert.deepEqual(axeOptions, scanOptions);
});

test("violations and malformed scans fail; incompletes retain actionable manual review evidence", () => {
  const finding = {
    id: "target-size",
    impact: "serious",
    helpUrl: "https://dequeuniversity.com/rules/axe/4.14/target-size",
    nodes: [
      {
        target: ["#small"],
        any: [
          {
            id: "target-size",
            message: "Check spacing manually",
            relatedNodes: [{ target: ["#nearby"] }],
          },
        ],
        all: [],
        none: [],
      },
    ],
  };
  const logs = [];
  reportAccessibility({ violations: [], incomplete: [finding] }, "open overlay (dark)", (message) =>
    logs.push(message),
  );
  assert.match(logs[0], /open overlay \(dark\).*manual review \(not a pass\)/);
  assert.match(logs[0], /#small.*Check spacing manually.*#nearby/);
  assert.match(logs[0], /https:\/\/dequeuniversity/);
  assert.throws(
    () => reportAccessibility({ violations: [finding], incomplete: [] }, "probe"),
    /automated axe violations/,
  );
  assert.throws(() => reportAccessibility({ violations: [] }, "probe"), /invalid result/);
});

test("expanded coverage is bounded to unique canonical local component, integration and Pagination recipe stories", () => {
  const ids = accessibilityChecks.map((check) => check.id);
  assert.equal(new Set(ids).size, ids.length);
  const paginationIds = [
    ...[
      "first",
      "last",
      "one-page",
      "disabled",
      "huge-count",
      "comfortable",
      "rtl",
      "playground",
    ].map((story) => `components-pagination--${story}`),
    "recipes-composition--paginated-document-list",
  ];
  const paginationChecks = ids.filter(
    (id) => id.startsWith("components-pagination--") || id.startsWith("recipes-"),
  );
  assert.deepEqual([...paginationChecks].sort(), [...paginationIds].sort());
  const existingChecks = ids.filter((id) => !paginationIds.includes(id));
  assert.ok(
    existingChecks.length > 0 && existingChecks.length <= 15,
    "Keep the existing additional matrix explicitly bounded",
  );
  for (const check of accessibilityChecks) {
    assert.match(
      check.id,
      /^(?:components-[a-z]+--[a-z-]+|integrations-react-runtimes--editable|recipes-composition--paginated-document-list)$/,
    );
    assert.equal(typeof check.run, "function");
  }
});
