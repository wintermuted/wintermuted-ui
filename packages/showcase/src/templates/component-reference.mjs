import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { posix, resolve } from "node:path";
import { escapeHtml } from "./layout.mjs";

const repositoryUrl = "https://github.com/wintermuted/wintermuted-ui/blob/main/";
const sectionTitles = ["Selection intent", "Imports and CSS", "Runnable HTML and React examples",
  "API", "Styling hooks and states", "Keyboard and accessibility", "Limitations", "Alternatives", "Storybook"];

function notes(readme, name, heading) {
  const start = `<!-- reference: ${name} -->`, end = `<!-- /reference: ${name} -->`;
  assert.equal(readme.split(start).length, 2, `Missing or duplicate reference notes: ${name}`);
  assert.equal(readme.split(end).length, 2, `Missing or duplicate reference end: ${name}`);
  const body = readme.slice(readme.indexOf(start) + start.length, readme.indexOf(end));
  const match = body.match(new RegExp(`(?:^|\\n)#{3,4} ${heading}\\n([\\s\\S]*?)(?=\\n#{3,4} |$)`));
  assert.ok(match?.[1].trim(), `Missing reference section: ${name}: ${heading}`);
  return match[1].trim().replace(/\n/g, " ");
}

export function referenceSections(root, entry, identity) {
  assert.ok(entry.reference, `No unified reference configured: ${entry.name}`);
  const read = path => readFileSync(resolve(root, ...path.split("/")), "utf8").replace(/\r\n/g, "\n");
  const directory = entry.package.replace("@wintermuted/", "");
  const readme = read(`packages/${directory}/README.md`);
  const example = read(`packages/showcase/src/examples/reference/${entry.reference.example}.tsx`).trim();
  assert.ok(example.includes(`export default function ${entry.reference.example}()`), `Missing runnable reference export: ${entry.name}`);
  const paragraph = text => ({ text });
  const link = (label, url) => ({ links: [[label, url]] });
  const nativeElement = entry.props.inherited.join(" ").match(/HTML(\w+)Element/)?.[1].toLowerCase();
  const inherited = entry.props.delegated
    ? [["Delegated react-select Props, generics and callbacks", "https://react-select.com/props"],
      ["Vendor TypeScript contract (match installed version)", "https://react-select.com/typescript"]]
    : [["Inherited React DOM props", "https://react.dev/reference/react-dom/components/common"],
      ["Native HTML element APIs", `https://developer.mozilla.org/en-US/docs/Web/HTML/Element${nativeElement ? `/${nativeElement}` : ""}`]];
  const sections = [
    [paragraph(entry.purpose)],
    [paragraph(`Package: \`${entry.package}@${entry.packageVersion}\`. CSS: \`${entry.css.package}@${entry.css.packageVersion}\`. Load CSS explicitly; React never injects it.`),
      { code: `import { ${entry.name} } from "${entry.importPath}";\nimport "${entry.css.aggregate}";`, language: "tsx" },
      paragraph("The aggregate is the simpler safe alternative. For modular imports:"),
      { code: entry.css.importPlan.snippet, language: "js" }, paragraph(entry.css.note),
      link("Import planning and compositions", "./css-imports.md"),
      paragraph(`Required peers: ${Object.entries(entry.peers).map(([name, range]) => `\`${name}: ${range}\``).join(", ")}.`)],
    [paragraph("This live React example imports the public package. Its complete source below is the same module that runs here; interactions only change local demonstration state."),
      { example: entry.reference.example }, { code: example, language: "tsx" },
      { links: [[entry.reference.html[1], entry.reference.html[0]]] }],
    [paragraph(entry.contract), paragraph(entry.props.note),
      { table: { headers: ["Explicit library prop", "Type / callback", "Required", "Documented default"],
        rows: entry.props.explicit.map(prop => [
          `\`${prop.name}\``, `\`${prop.type.replace(/\s+/g, " ")}\`${prop.callback ? " (callback)" : ""}`,
          prop.required ? "Yes" : "No", prop.default === null ? "Unknown (not documented)" : prop.default,
        ]) } },
      paragraph(entry.props.explicit.length ? "Inherited attributes are not exhaustively listed. Unknown means no documented @default annotation, not an inferred runtime value."
        : "No explicit wrapper-defined props. All properties, requiredness and callbacks are delegated; vendor defaults are unknown here. The README contract above documents adapter-specific behavior."),
      paragraph(`Inherited/delegated types: ${entry.props.inherited.map(type => `\`${type}\``).join(", ") || "None"}.`),
      { links: inherited }, link("Canonical prop declarations", entry.props.source),
      link("Installed-package integration contract", `${repositoryUrl}packages/${directory}/README.md`) ],
    [paragraph(notes(readme, entry.name, "Styling hooks and states"))],
    [paragraph(notes(readme, entry.name, "Keyboard and accessibility")), paragraph(entry.accessibility)],
    [paragraph(notes(readme, entry.name, "Limitations")), link("Platform requirements and recovery", "./supported-platforms.md")],
    [entry.alternatives.length ? { links: entry.alternatives.map(name => [name, `./components/${name}.md`]) }
      : paragraph("No direct component alternative; compose semantic native HTML when appropriate.")],
    [paragraph(identity.kind === "release"
      ? "Storybook is not archived in sealed releases. These links open revision-pinned source, not a live release-matched playground."
      : "Live Storybook belongs to this source deployment, not a published npm release; standalone archives do not include it."),
      { links: identity.kind === "release" ? [["Pinned Storybook source", entry.stories.source]]
        : entry.stories.examples.map(story => [story.name, story.url]) }],
  ];
  assert.equal(sections.length, sectionTitles.length);
  return sections.map((blocks, index) => ({ title: sectionTitles[index], blocks }));
}

const markdownCell = text => inline(text).replaceAll("\\", "&#92;").replaceAll("|", "&#124;");
export function referenceMarkdown(entry, sections, identity) {
  const output = `agent-docs/components/${entry.name}.md`;
  return `# ${entry.name}\n\n${identityNotice(identity)}\n\n${sections.map(section =>
    `## ${section.title}\n\n${section.blocks.map(block => {
      if (block.text) return block.text;
      if (block.code !== undefined) return `\`\`\`${block.language}\n${block.code}\n\`\`\``;
      if (block.example) return `[Run this example](../../${entry.reference.file}#examples).`;
      if (block.links) return block.links.map(([label, url]) => `[${label}](${referenceUrl(url, output)})`).join(" | ");
      return block.table.rows.length ? `| ${block.table.headers.join(" | ")} |\n| ${block.table.headers.map(() => "---").join(" | ")} |\n${block.table.rows.map(row => `| ${row.map(markdownCell).join(" | ")} |`).join("\n")}` : "";
    }).join("\n\n")}`).join("\n\n")}\n`;
}

function identityNotice(identity) {
  return `Documentation: ${identity.kind}. Source revision: \`${identity.sourceRevision}\`${identity.sourceDirty ? " (modified working tree; source links identify the base commit)" : ""}. Manifest versions alone do not prove npm publication.`;
}

function inline(text) {
  return text.split(/(`[^`]+`|\[[^\]]+\]\([^)]+\))/g).map(part => {
    if (part.startsWith("`")) return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      assert.match(link[2], /^(?:https:\/\/|\.{1,2}\/|#)/, "Unsupported reference link");
      return `<a href="${escapeHtml(link[2])}">${escapeHtml(link[1])}</a>`;
    }
    return escapeHtml(part);
  }).join("");
}

function referenceUrl(url, output) {
  if (/^https:\/\//.test(url)) return url;
  const target = new URL(url, "https://reference.invalid/showcase/agent-docs/component-catalog.json");
  return `${posix.relative(posix.dirname(`/showcase/${output}`), target.pathname)}${target.pathname.endsWith("/") ? "/" : ""}${target.search}${target.hash}`;
}

export function referenceHtml(entry, sections, identity) {
  return `<article class="component-reference" data-component-reference="${escapeHtml(entry.name)}">
<header class="page-header"><h1 class="page-title">${escapeHtml(entry.name)}</h1>
<p>${inline(identityNotice(identity))}</p>
<p><a href="./agent-docs/components/${entry.name}.md">Markdown reference</a> | <a href="./agent-docs/component-catalog.json">Catalog JSON</a></p></header>
<nav aria-label="Reference sections">${sections.map((section, index) => `<a href="#${index === 2 ? "examples" : `reference-${index}`}">${escapeHtml(section.title)}</a>`).join(" &middot; ")}</nav>
${sections.map((section, index) => `<section id="${index === 2 ? "examples" : `reference-${index}`}"><h2>${escapeHtml(section.title)}</h2>
${section.blocks.map(block => {
    if (block.text) return `<p>${inline(block.text)}</p>`;
    if (block.code !== undefined) return `<pre class="code-block" tabindex="0" aria-label="${escapeHtml(section.title)} ${escapeHtml(block.language)} source"><code>${escapeHtml(block.code)}</code></pre>`;
    if (block.example) return `<div class="reference-example" data-reference-example="${escapeHtml(block.example)}"><p>Loading interactive React example...</p></div><noscript>JavaScript is required for the React example. Source and HTML destinations remain available.</noscript>`;
    if (block.links) return `<p>${block.links.map(([label, url]) => `<a href="${escapeHtml(referenceUrl(url, entry.reference.file))}">${escapeHtml(label)}</a>`).join(" | ")}</p>`;
    return block.table.rows.length ? `<div class="reference-table" tabindex="0" role="region" aria-label="Explicit library props"><table><caption>Explicit library props for ${escapeHtml(entry.name)}</caption><thead><tr>${block.table.headers.map(cell => `<th scope="col">${escapeHtml(cell)}</th>`).join("")}</tr></thead><tbody>${block.table.rows.map(row => `<tr>${row.map(cell => `<td>${inline(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : "";
  }).join("\n")}</section>`).join("\n")}</article>`;
}

export function replaceReferenceHtml(html, entry, identity) {
  const pattern = new RegExp(`<article\\b[^>]*data-component-reference="${entry.name}"[^>]*>[\\s\\S]*?<\\/article>`, "g");
  assert.equal([...html.matchAll(pattern)].length, 1, `Missing or duplicate built reference: ${entry.name}`);
  return html.replace(pattern, () => referenceHtml(entry, entry.reference.sections, identity));
}
