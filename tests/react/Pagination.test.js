import { test } from "node:test";
import assert from "node:assert/strict";
import { React, h, render, screen, fireEvent, userEvent } from "./setup.js";
import { renderToStaticMarkup } from "react-dom/server";
const { Pagination } = await import("@wintermuted/ui-react");
const defaults = {
  currentPage: 6,
  totalPages: 20,
  onPageChange: () => {},
  label: "Documents",
  previousLabel: "Previous page",
  nextLabel: "Next page",
  pageLabel: (page, current) => `Page ${page}${current ? ", current page" : ""}`,
};
function numbers(container) {
  return [...container.querySelectorAll("button")]
    .map((node) => node.textContent)
    .filter(Boolean)
    .map(Number);
}

test("Pagination renders bounded first/middle/last/one/zero pages with correct boundaries", () => {
  const { container, rerender } = render(h(Pagination, defaults));
  for (const [currentPage, totalPages, expected] of [
    [1, 20, [1, 2, 3, 4, 5, 20]],
    [6, 20, [1, 4, 5, 6, 7, 8, 20]],
    [20, 20, [1, 16, 17, 18, 19, 20]],
    [1, 1, [1]],
  ]) {
    rerender(h(Pagination, { ...defaults, currentPage, totalPages }));
    assert.deepEqual(numbers(container), expected);
    assert.equal(screen.getByRole("button", { name: "Previous page" }).disabled, currentPage === 1);
    assert.equal(
      screen.getByRole("button", { name: "Next page" }).disabled,
      currentPage === totalPages,
    );
    assert.equal(container.querySelector('[aria-current="page"]').textContent, String(currentPage));
  }
  rerender(h(Pagination, { ...defaults, currentPage: 1, totalPages: 0 }));
  assert.equal(container.innerHTML, "");
});

test("Pagination rejects invalid contracts including non-safe integers without callbacks", () => {
  let calls = 0;
  for (const invalid of [
    { totalPages: -1 },
    { totalPages: NaN },
    { totalPages: Infinity },
    { totalPages: 2.5 },
    { totalPages: Number.MAX_SAFE_INTEGER + 1 },
    { currentPage: 0 },
    { currentPage: -1 },
    { currentPage: NaN },
    { currentPage: Infinity },
    { currentPage: 1.5 },
    { currentPage: 21 },
    { currentPage: 2, totalPages: 0 },
    { windowSize: 0 },
    { windowSize: 10 },
    { windowSize: 2.5 },
    { windowSize: NaN },
    { windowSize: Infinity },
  ]) {
    assert.throws(
      () =>
        renderToStaticMarkup(
          h(Pagination, {
            ...defaults,
            ...invalid,
            onPageChange: () => calls++,
          }),
        ),
      RangeError,
    );
  }
  assert.equal(calls, 0);
});

test("Pagination huge counts and configurable windows never expand by total pages", () => {
  const { container, rerender } = render(h(Pagination, defaults));
  for (const windowSize of [1, 2, 5, 9]) {
    for (const currentPage of [1, 4500000000000000, Number.MAX_SAFE_INTEGER]) {
      rerender(
        h(Pagination, {
          ...defaults,
          totalPages: Number.MAX_SAFE_INTEGER,
          currentPage,
          windowSize,
        }),
      );
      const pages = numbers(container);
      assert.ok(pages.length <= windowSize + 2);
      assert.equal(pages[0], 1);
      assert.equal(pages.at(-1), Number.MAX_SAFE_INTEGER);
      assert.ok(pages.includes(currentPage));
      assert.deepEqual(
        pages,
        [...new Set(pages)].sort((a, b) => a - b),
      );
      assert.ok(container.querySelectorAll(".wm-pagination-ellipsis").length <= 2);
    }
  }
});

test("Pagination requests changes only on activation and waits for controlled updates", async () => {
  const user = userEvent.setup();
  const calls = [];
  const ref = React.createRef();
  const { container, rerender } = render(
    h(Pagination, {
      ...defaults,
      ref,
      className: "custom",
      dir: "rtl",
      "data-owner": "app",
      onPageChange: (page) => calls.push(page),
    }),
  );
  assert.equal(ref.current, screen.getByRole("navigation", { name: "Documents" }));
  assert.ok(ref.current.classList.contains("custom"));
  assert.equal(ref.current.dir, "rtl");
  assert.equal(ref.current.dataset.owner, "app");
  const seven = screen.getByRole("button", { name: "Page 7", exact: true });
  await user.click(seven);
  assert.deepEqual(calls, [7]);
  assert.equal(container.querySelector('[aria-current="page"]').textContent, "6");
  rerender(
    h(Pagination, { ...defaults, currentPage: 7, onPageChange: (page) => calls.push(page) }),
  );
  assert.equal(document.activeElement, seven);
  assert.equal(seven.getAttribute("aria-current"), "page");
  await user.keyboard("{Enter} ");
  assert.deepEqual(calls, [7], "Current page activation must not request redundant changes");
  await user.click(screen.getByRole("button", { name: "Previous page" }));
  await user.click(screen.getByRole("button", { name: "Next page" }));
  assert.deepEqual(calls, [7, 6, 8]);
});

test("Pagination disabled buttons and ellipses are not interactive", async () => {
  const calls = [];
  const { container } = render(
    h(Pagination, { ...defaults, disabled: true, onPageChange: (page) => calls.push(page) }),
  );
  for (const button of screen.getAllByRole("button")) {
    assert.equal(button.type, "button");
    assert.equal(button.disabled, true);
    fireEvent.click(button);
  }
  for (const gap of container.querySelectorAll(".wm-pagination-ellipsis")) {
    assert.equal(gap.getAttribute("aria-hidden"), "true");
    assert.equal(gap.tabIndex, -1);
  }
  assert.deepEqual(calls, []);
  await userEvent.setup().tab();
  assert.equal(document.activeElement, document.body);
});

test("Pagination native keyboard activation changes controlled state and preserves ascending RTL order", async () => {
  function Host() {
    const [currentPage, setPage] = React.useState(1);
    return h(Pagination, {
      ...defaults,
      currentPage,
      totalPages: 3,
      dir: "rtl",
      onPageChange: setPage,
    });
  }
  const { container } = render(h(Host));
  const user = userEvent.setup();
  await user.tab();
  assert.equal(
    document.activeElement,
    screen.getByRole("button", { name: "Page 1, current page" }),
  );
  await user.tab();
  await user.keyboard("{Enter}");
  assert.equal(
    document.activeElement,
    screen.getByRole("button", { name: "Page 2, current page" }),
  );
  await user.keyboard("{ArrowRight}");
  assert.equal(container.querySelector('[aria-current="page"]').textContent, "2");
  await user.tab();
  await user.keyboard(" ");
  assert.equal(container.querySelector('[aria-current="page"]').textContent, "3");
  assert.deepEqual(numbers(container), [1, 2, 3]);
});

test("Pagination writes page numbers in the locale's digits, defaulting to the document language", (t) => {
  t.after(() => {
    document.documentElement.lang = "";
  });
  const { container, rerender } = render(
    h(Pagination, { ...defaults, currentPage: 1, totalPages: 12, locale: "ar-EG" }),
  );
  assert.equal(container.querySelector('[aria-current="page"]').textContent, "١");
  assert.equal(screen.getByRole("button", { name: "Page 12" }).textContent, "١٢");
  document.documentElement.lang = "ar-EG";
  rerender(h(Pagination, { ...defaults, currentPage: 1, totalPages: 12 }));
  assert.equal(screen.getByRole("button", { name: "Page 12" }).textContent, "١٢");
  document.documentElement.lang = "en";
  rerender(h(Pagination, { ...defaults, currentPage: 1, totalPages: 12345 }));
  assert.equal(screen.getByRole("button", { name: "Page 12345" }).textContent, "12345");
});
