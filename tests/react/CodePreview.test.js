import { test } from "node:test";
import assert from "node:assert/strict";
import { React, h, render, screen, userEvent } from "./setup.js";
const { CodePreview, Button } = await import("@wintermuted/ui-react");

test("CodePreview forwards root props/ref and composes interactive preview and code nodes in order", async () => {
  const ref = React.createRef(),
    user = userEvent.setup();
  let clicks = 0;
  const source = h(
    "pre",
    { "aria-label": "Button source" },
    h("code", null, "<button>Run</button>"),
  );
  const view = render(
    h(
      CodePreview,
      {
        ref,
        id: "preview",
        className: "host-preview",
        dir: "rtl",
        style: { maxWidth: "20rem" },
        "aria-label": "Run example",
        code: source,
      },
      h(Button, { onClick: () => clicks++ }, "Run"),
    ),
  );
  const root = view.container.firstElementChild;
  assert.equal(ref.current, root);
  assert.equal(root.id, "preview");
  assert.equal(root.dir, "rtl");
  assert.equal(root.getAttribute("aria-label"), "Run example");
  assert.equal(root.style.maxWidth, "20rem");
  assert.ok(root.classList.contains("host-preview"));
  assert.deepEqual(
    [...root.children].map((node) => node.className),
    ["wm-code-preview-demo", "wm-code-preview-source"],
  );
  const button = screen.getByRole("button", { name: "Run" });
  assert.equal(root.firstElementChild.contains(button), true);
  assert.equal(root.lastElementChild.querySelector("code").textContent, "<button>Run</button>");
  await user.click(button);
  assert.equal(clicks, 1);
  assert.equal(document.activeElement, button);
});

test("CodePreview code updates retain preview input state and focus without remounting", async () => {
  const user = userEvent.setup();
  let mounts = 0;
  function PreviewInput() {
    React.useEffect(() => {
      mounts++;
    }, []);
    return h("input", { "aria-label": "Preview name", defaultValue: "Project" });
  }
  const example = (code) =>
    h(CodePreview, { code: h("pre", null, h("code", null, code)) }, h(PreviewInput));
  const view = render(example("First source"));
  const input = screen.getByRole("textbox", { name: "Preview name" });
  await user.type(input, " draft");
  view.rerender(example("Updated source"));
  assert.equal(screen.getByRole("textbox"), input);
  assert.equal(input.value, "Project draft");
  assert.equal(document.activeElement, input);
  assert.equal(mounts, 1);
  assert.equal(
    view.container.querySelector(".wm-code-preview-source").textContent,
    "Updated source",
  );
});
