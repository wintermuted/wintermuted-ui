import assert from "node:assert/strict";
import { test } from "node:test";
import { registerTestModules } from "../react/setup.js";

// Mirrors tests/react-components.test.js when one module's imports settle after another
// module's tests could already have finished.
await registerTestModules([
  Promise.resolve().then(() => test("early module test", () => {})),
  new Promise((resolve) => setTimeout(resolve, 250)).then(() => {
    test("late module test still resolves styles in the shared document", () => {
      const element = document.createElement("div");
      element.style.direction = "rtl";
      document.body.append(element);
      assert.equal(getComputedStyle(element).direction, "rtl");
      element.remove();
    });
  }),
]);
