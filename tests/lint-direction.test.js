import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import stylelint from "stylelint";

const configFile = fileURLToPath(new URL("../.stylelintrc.json", import.meta.url));
const codeFilename = fileURLToPath(
  new URL("../packages/ui-theme/styles/components/fixture.css", import.meta.url),
);

async function physical(declaration) {
  const { results } = await stylelint.lint({
    code: `.fixture {\n  ${declaration};\n}\n`,
    configFile,
    codeFilename,
  });
  return (
    results[0].warnings.filter(
      (warning) => warning.rule === "declaration-property-value-disallowed-list",
    ).length > 0
  );
}

test("theme Stylelint rejects physical horizontal values that properties alone don't reveal", async () => {
  for (const declaration of [
    "background-position: right 0.45rem center",
    'background: url("chevron.svg") no-repeat left 0.5rem center',
    "background: linear-gradient(to right, red, blue)",
    "transform-origin: left center",
    "margin: 0 1rem 0 0",
    "padding: 0 0 0 1rem",
    "border-width: 0 1px 1px 0",
    "inset: 0 auto 0 0",
  ])
    assert.equal(await physical(declaration), true, declaration);
  for (const declaration of [
    "padding: 0.5rem 1rem",
    "margin: 0 auto 1rem",
    "padding: var(--wm-control-padding-block, var(--wm-space-2)) var(--wm-control-padding-inline, var(--wm-space-3))",
    "background: linear-gradient(180deg, red, blue)",
    "background-position: center",
    "inset: 0",
  ])
    assert.equal(await physical(declaration), false, declaration);
});
