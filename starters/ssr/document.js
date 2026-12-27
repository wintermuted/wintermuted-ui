import { createElement as h } from "react";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { getThemeScript } from "@wintermuted/ui-react/theme";
import { App } from "./app.js";
import { storageKey } from "./theme-config.js";

export function renderDocument({ nonce, cssHrefs, clientSrc }) {
  const markup = renderToString(h(App));
  return (
    "<!doctype html>" +
    renderToStaticMarkup(
      h(
        "html",
        { lang: "en" },
        h(
          "head",
          null,
          h("meta", { charSet: "utf-8" }),
          h("meta", { name: "viewport", content: "width=device-width, initial-scale=1" }),
          h("title", null, "SSR starter"),
          h("script", { nonce, dangerouslySetInnerHTML: { __html: getThemeScript(storageKey) } }),
          ...cssHrefs.map((href) => h("link", { key: href, rel: "stylesheet", href })),
        ),
        h(
          "body",
          null,
          h("div", { id: "root", dangerouslySetInnerHTML: { __html: markup } }),
          h("script", { type: "module", nonce, src: clientSrc }),
        ),
      ),
    )
  );
}
