import { chromium } from "playwright-core";
import type { Browser, Locator, Page } from "playwright-core";
import { createServer } from "vite";
import type { ViteDevServer } from "vite";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";

// Written before the Design Selection shell exists: every test must fail,
// and only because the workspace region is missing.

let vite: ViteDevServer;
let browser: Browser;
let page: Page;
let url = "";

beforeAll(async () => {
  vite = await createServer({ server: { port: 4181 } });
  await vite.listen();
  url = vite.resolvedUrls!.local[0];
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    headless: true,
    args: ["--no-sandbox"],
  });
});

afterAll(async () => {
  await browser.close();
  await vite.close();
});

beforeEach(async () => {
  page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  await page.goto(url);
  const region = page.getByRole("region", { name: "Design Selection" });
  await region.waitFor({ state: "visible", timeout: 3000 }).catch(() => null);
  if (!(await region.isVisible())) throw new Error("no Design Selection workspace");
});

afterEach(async () => {
  await page.close();
});

function region(name: string): Locator {
  return page.getByRole("region", { name });
}

function rail(name: string): Locator {
  return region(name).locator("button.rail");
}

function box(name: string): Promise<{ x: number; width: number; height: number }> {
  return region(name).boundingBox().then((b) => {
    if (b === null) throw new Error(`no box for region ${name}`);
    return { x: b.x, width: b.width, height: b.height };
  });
}

function demoButton(): Locator {
  return region("Design Selection").getByRole("button", { name: "Circles" });
}

// 1 px of tolerance.
function near(value: number, expected: number): boolean {
  return Math.abs(value - expected) <= 1;
}

function focused(locator: Locator): Promise<boolean> {
  return locator.evaluate((el) => el === document.activeElement);
}

test("only Design Selection on load", async () => {
  await expect
    .poll(() => box("Design Selection").then((b) => [near(b.x, 0), near(b.width, 800), near(b.height, 600)]))
    .resolves.toEqual([true, true, true]);
  expect(await page.getByRole("region").count()).toBe(1);
  expect(await page.locator("canvas").count()).toBe(0);
  await expect(rail("Design Selection").isDisabled()).resolves.toBe(true);
});

test("choosing the circles opens them to the right", async () => {
  await demoButton().click();
  await expect.poll(() => box("Design Selection").then((b) => b.width <= 61)).resolves.toBe(true);
  await expect(rail("Design Selection").getAttribute("aria-expanded")).resolves.toBe("false");
  await expect
    .poll(() =>
      Promise.all([box("Design Selection"), box("Circles")]).then(([ds, c]) => [
        near(c.x, ds.x + ds.width),
        near(c.x + c.width, 800),
      ])
    )
    .resolves.toEqual([true, true]);
  await expect.poll(() => region("Circles").locator("canvas").first().isVisible()).resolves.toBe(true);
});

test("expanding Design Selection splits the screen evenly", async () => {
  await demoButton().click();
  await expect.poll(() => box("Design Selection").then((b) => b.width <= 61)).resolves.toBe(true);
  await rail("Design Selection").click();
  await expect.poll(() => box("Design Selection").then((b) => near(b.width, 400))).resolves.toBe(true);
  await expect.poll(() => box("Circles").then((b) => near(b.width, 400))).resolves.toBe(true);
});

test("either collapses by hand, never both", async () => {
  await demoButton().click();
  await expect.poll(() => box("Design Selection").then((b) => b.width <= 61)).resolves.toBe(true);
  await rail("Design Selection").click();
  await expect.poll(() => box("Circles").then((b) => near(b.width, 400))).resolves.toBe(true);

  await rail("Circles").click();
  await expect.poll(() => box("Circles").then((b) => b.width <= 61)).resolves.toBe(true);
  await expect
    .poll(() => box("Design Selection").then((b) => near(b.x, 0) && near(b.x + b.width, 800)))
    .resolves.toBe(true);
  await expect.poll(() => rail("Design Selection").isDisabled()).resolves.toBe(true);

  await rail("Circles").click();
  await expect.poll(() => box("Circles").then((b) => near(b.width, 400))).resolves.toBe(true);
  await expect.poll(() => box("Design Selection").then((b) => near(b.width, 400))).resolves.toBe(true);

  await rail("Design Selection").click();
  await expect.poll(() => box("Design Selection").then((b) => b.width <= 61)).resolves.toBe(true);
  await expect.poll(() => rail("Circles").isDisabled()).resolves.toBe(true);
});

test("works from the keyboard", async () => {
  await expect(rail("Design Selection").isDisabled()).resolves.toBe(true);
  await page.keyboard.press("Tab");
  await expect(focused(demoButton())).resolves.toBe(true);

  await page.keyboard.press("Enter");
  await expect.poll(() => box("Circles").then((b) => near(b.x + b.width, 800) && b.width >= 739)).resolves.toBe(true);
  await expect(focused(rail("Design Selection"))).resolves.toBe(true);

  await page.keyboard.press("Enter");
  await expect.poll(() => box("Design Selection").then((b) => near(b.width, 400))).resolves.toBe(true);
  await expect.poll(() => box("Circles").then((b) => near(b.width, 400))).resolves.toBe(true);

  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(focused(rail("Circles"))).resolves.toBe(true);

  await page.keyboard.press("Space");
  await expect.poll(() => box("Circles").then((b) => b.width <= 61)).resolves.toBe(true);

  await page.keyboard.press("Space");
  await expect.poll(() => box("Circles").then((b) => near(b.width, 400))).resolves.toBe(true);
  await expect.poll(() => box("Design Selection").then((b) => near(b.width, 400))).resolves.toBe(true);
});
