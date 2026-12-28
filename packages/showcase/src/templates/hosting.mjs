import { readFileSync } from "node:fs";

function directoryUrl(value, name) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be an absolute https URL: ${value}`);
  }
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash)
    throw new Error(
      `${name} must be an https URL without credentials, query or fragment: ${value}`,
    );
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  return url.href;
}

// The deployment root that the SITE_URL deploy setting names, with a trailing slash, such as
// https://example.com/ or https://example.com/docs/. The showcase is served at its `showcase/`.
// Unset or empty, there is no site URL, and pages omit the tags that need an absolute URL.
export function deploymentUrl(value = process.env.SITE_URL) {
  return value === undefined || value === "" ? undefined : directoryUrl(value, "SITE_URL");
}

// The other Wintermuted apps that the showcase links to and Storybook composes, keyed by ID.
// apps.json sets each app's URL once, so it changes in one place when the app moves.
export const apps = Object.fromEntries(
  Object.entries(JSON.parse(readFileSync(new URL("../apps.json", import.meta.url), "utf8"))).map(
    ([id, app]) => {
      if (!/^[a-z0-9-]+$/.test(id) || typeof app.title !== "string" || !app.title)
        throw new Error(`Invalid app in apps.json: ${id}`);
      const url = directoryUrl(app.url, `The URL of app ${id}`);
      if (url !== app.url) throw new Error(`App ${id} needs a directory URL: ${app.url}`);
      if (app.storybook !== undefined && !/^(?:[a-z0-9-]+\/)+$/.test(app.storybook))
        throw new Error(`App ${id} needs a relative Storybook directory: ${app.storybook}`);
      return [id, app];
    },
  ),
);

// Each `href="app:<id>"` becomes that app's URL. Each `src="site-badge:<path>"` becomes a
// shields.io badge for the JSON at <path> relative to the showcase. Without a site URL there is
// nothing published to describe, so the badge says "not published" and its alt text says so too.
export function resolveHostedUrls(html, site, file) {
  html = html.replace(/\bhref="app:([^"]*)"/g, (_, id) => {
    if (!Object.hasOwn(apps, id)) throw new Error(`Unknown app link in ${file}: ${id}`);
    return `href="${apps[id].url}"`;
  });
  html = html.replace(/\bsrc="site-badge:([^"]+)"(\s+)alt="([^"]+)"/g, (_, path, space, alt) => {
    if (site.url) {
      const endpoint = encodeURIComponent(new URL(path, site.url).href);
      return `src="https://img.shields.io/endpoint?url=${endpoint}"${space}alt="${alt}"`;
    }
    const label = encodeURIComponent(alt.replaceAll("-", "--").replaceAll("_", "__"));
    return `src="https://img.shields.io/badge/${label}-not%20published-6e7781"${space}alt="${alt}: not published"`;
  });
  if (/\b(?:href|src)="(?:app|site-badge):/.test(html))
    throw new Error(`Unresolved app link or site badge in ${file}`);
  return html;
}
