import tokenCss from "@wintermuted/ui-theme/styles/tokens.css?raw";
import baseCss from "@wintermuted/ui-theme/styles/base.css?raw";

export { tokenCss, baseCss };

/**
 * Returns the `--wm-*` custom properties declared in a CSS rule, keyed by property name.
 *
 * Comments are ignored. Only the first rule whose selector matches exactly is read.
 *
 * @param css - The style sheet text to search.
 * @param selector - The exact selector of the rule, such as `:root`.
 * @returns The trimmed values of the rule's `--wm-*` declarations.
 * @throws `Error` if the rule is missing or declares no `--wm-*` properties.
 */
export function readTokenRule(css: string, selector: string): Record<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const body = new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(
    css.replace(/\/\*[\s\S]*?\*\//g, ""),
  )?.[1];
  if (!body) throw new Error(`Missing canonical token rule: ${selector}`);
  const entries = [...body.matchAll(/(--wm-[\w-]+)\s*:\s*([^;]+);/g)];
  if (!entries.length) throw new Error(`Empty canonical token rule: ${selector}`);
  return Object.fromEntries(entries.map(([, name, value]) => [name, value.trim()]));
}

/** The canonical light-theme token values, keyed by custom property name. */
export const lightTokens = readTokenRule(tokenCss, ":root");
/** The canonical dark-theme token values: the light tokens with the dark overrides applied. */
export const darkTokens = { ...lightTokens, ...readTokenRule(tokenCss, '[data-theme="dark"]') };
/** The token values declared for each density (`default`, `compact`, `comfortable`). */
export const densityTokens = Object.fromEntries(
  ["default", "compact", "comfortable"].map((density) => [
    density,
    readTokenRule(tokenCss, `[data-density="${density}"]`),
  ]),
);

/**
 * Shows a table of the canonical tokens of one kind, with their values for each theme or
 * density.
 *
 * Colors get a swatch for each theme and spacing gets a bar of the token's width.
 */
export function TokenCatalog({ kind }: { kind: "colors" | "typography" | "spacing" | "density" }) {
  const names =
    kind === "density"
      ? Object.keys(densityTokens.compact)
      : Object.keys(lightTokens).filter((name) =>
          kind === "colors"
            ? name.startsWith("--wm-color-") || /^--wm-control-(on|on-text|off|thumb)$/.test(name)
            : kind === "typography"
              ? name.startsWith("--wm-font-") || name.startsWith("--wm-text-")
              : name.startsWith("--wm-space-"),
        );
  const columns =
    kind === "density"
      ? ["default", "compact", "comfortable"]
      : kind === "colors"
        ? ["light", "dark"]
        : ["declared"];
  function value(name: string, column: string) {
    if (kind === "density") return densityTokens[column][name];
    return (column === "dark" ? darkTokens : lightTokens)[name];
  }
  return (
    <div
      role="region"
      aria-label={`${kind} token reference`}
      tabIndex={0}
      style={{ overflowX: "auto" }}
    >
      <table style={{ minWidth: kind === "colors" || kind === "density" ? "36rem" : undefined }}>
        <caption>
          {kind === "density"
            ? "Density declarations"
            : `${kind[0].toUpperCase()}${kind.slice(1)} tokens`}{" "}
          from canonical tokens.css
        </caption>
        <thead>
          <tr>
            <th scope="col">Token</th>
            {columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {names.map((name) => (
            <tr key={name}>
              <th scope="row" style={{ textTransform: "none", letterSpacing: "normal" }}>
                <code>{name}</code>
              </th>
              {columns.map((column) => (
                <td key={column}>
                  {kind === "colors" && (
                    <span
                      aria-hidden="true"
                      style={{
                        ...(column === "dark" ? darkTokens : lightTokens),
                        display: "inline-block",
                        width: "var(--wm-space-6)",
                        height: "var(--wm-space-6)",
                        verticalAlign: "middle",
                        marginInlineEnd: "var(--wm-space-2)",
                        border: "1px solid var(--wm-color-border-strong)",
                        background: `linear-gradient(var(${name}), var(${name})), var(--wm-color-bg)`,
                      }}
                    />
                  )}
                  <code>{value(name, column)}</code>
                  {kind === "density" &&
                    value(name, column) === "initial" &&
                    " (component fallback)"}
                  {kind === "spacing" && (
                    <span
                      aria-hidden="true"
                      style={{
                        display: "inline-block",
                        width: `var(${name})`,
                        height: "var(--wm-space-2)",
                        marginInlineStart: "var(--wm-space-3)",
                        background: "var(--wm-color-accent)",
                      }}
                    />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
