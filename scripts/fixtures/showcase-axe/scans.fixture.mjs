import { test } from "node:test";

// Shaped like browser-tests/every-page/axe.test.js: one test with a subtest per page and theme.
// SCAN_FIXTURE picks what happens: "pass", "fail" (one scan fails), "teardown" (every scan passes,
// then the suite fails) or "load" (the suite fails before any scan).
const mode = process.env.SCAN_FIXTURE;
if (mode === "load") throw new Error("The suite failed to load");

test("every registered showcase page passes", { concurrency: 2 }, async (t) => {
  await Promise.all(
    ["index.html", "buttons.html"].flatMap((page) =>
      ["light", "dark"].map((theme) =>
        t.test(`${page} (${theme})`, async () => {
          if (mode === "fail" && page === "buttons.html" && theme === "dark")
            throw new Error("axe violations");
        }),
      ),
    ),
  );
  if (mode === "teardown") throw new Error("The browser failed to close");
});
