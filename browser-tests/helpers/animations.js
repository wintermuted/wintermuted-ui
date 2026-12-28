// Waits until every finite animation in the page, or within one element, has finished.
// Chromium can report a transition's playState as "finished" while its `finished`
// promise never resolves, so this polls playState instead of awaiting that promise
// and fails after `timeout` instead of hanging the test.
export async function settleAnimations(page, { within, timeout = 5000 } = {}) {
  const scope = within ? await within.elementHandle() : null;
  try {
    await page.waitForFunction(
      (scope) =>
        (scope ? scope.getAnimations({ subtree: true }) : document.getAnimations()).every(
          (animation) =>
            animation.playState === "finished" ||
            animation.effect?.getComputedTiming().iterations === Infinity,
        ),
      scope,
      { polling: "raf", timeout },
    );
  } catch (error) {
    if (error.name !== "TimeoutError") throw error;
    const running = await page.evaluate(
      (scope) =>
        (scope ? scope.getAnimations({ subtree: true }) : document.getAnimations())
          .filter(
            (animation) =>
              animation.playState !== "finished" &&
              animation.effect?.getComputedTiming().iterations !== Infinity,
          )
          .map((animation) =>
            [
              animation.constructor.name,
              animation.animationName ?? animation.transitionProperty,
              "on",
              animation.effect?.target?.tagName ?? "?",
              `(${animation.playState})`,
            ]
              .filter(Boolean)
              .join(" "),
          ),
      scope,
    );
    throw new Error(`Animations did not finish within ${timeout} ms: ${running.join("; ")}`, {
      cause: error,
    });
  } finally {
    await scope?.dispose();
  }
}
