import { chromium, firefox, webkit } from "playwright";

export const engines = [chromium, firefox, webkit];

export async function launchEngine(engine, t) {
  const browser = await engine.launch({ headless: true });
  t.diagnostic(`${engine.name()} ${browser.version()}`);
  return browser;
}
