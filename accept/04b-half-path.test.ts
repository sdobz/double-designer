import { chromium } from "playwright-core";
import type { Browser, Page } from "playwright-core";
import { execFileSync } from "node:child_process";
import { createServer } from "vite";
import type { ViteDevServer } from "vite";
import { afterAll, beforeAll, expect, test } from "vitest";

let vite: ViteDevServer;
let browser: Browser;
let page: Page;

beforeAll(async () => {
  vite = await createServer({ server: { port: 4185 } });
  await vite.listen();
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    headless: true,
    args: ["--no-sandbox"],
  });
  page = await browser.newPage({ viewport: { width: 1600, height: 700 } });
  await page.addInitScript(() => { // counts compiled shaders, to show that sliders never cause one
    const link = WebGL2RenderingContext.prototype.linkProgram;
    Object.assign(window, { links: 0 });
    WebGL2RenderingContext.prototype.linkProgram = function (program) {
      (window as unknown as { links: number }).links++;
      link.call(this, program);
    };
  });
  await page.goto(vite.resolvedUrls!.local[0]);
  const button = page.getByRole("button", { name: "Half-path tooth" });
  await page.waitForSelector("main");
  if ((await button.count()) === 0) throw new Error("no Half-path tooth study");
  await button.click();
  await page.waitForSelector('canvas[aria-label="Tooth"]');
  await frames();
});

afterAll(async () => {
  await browser.close();
  await vite.close();
});

function frames(): Promise<void> {
  return page.evaluate(() => new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  }));
}

function picture(): Promise<{ hash: number; red: number }> {
  return page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('canvas[aria-label="Tooth"]')!;
    const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
    let hash = 0;
    let red = 0;
    for (let i = 0; i < data.length; i += 4) {
      hash = (Math.imul(hash, 31) + data[i] + 7 * data[i + 2]) | 0;
      if (data[i] === 214 && data[i + 1] === 40 && data[i + 2] === 40) red++;
    }
    return { hash, red };
  });
}

async function readouts(): Promise<Record<string, string>> {
  const pairs = await page.locator("dl.readouts > div").evaluateAll((rows) =>
    rows.map((row) => [row.querySelector("dt")!.textContent!, row.querySelector("dd")!.textContent!]));
  return Object.fromEntries(pairs) as Record<string, string>;
}

const links = () => page.evaluate(() => (window as unknown as { links: number }).links);

async function setSlider(name: string, value: string): Promise<void> {
  await page.getByRole("slider", { name }).fill(value);
  await frames();
}

test("shows the numbers of docs/flex-spline-geometry.md", async () => {
  const shown = await readouts();
  expect(shown["Reduction"]).toBe("36:1");
  expect(shown["Module m"]).toBe("1.000 mm");
  expect(shown["Displacement"]).toBe("0.750 mm");
  expect(shown["Bending strain"]).toMatch(/^0\.07\d%$/);
  expect(Math.abs(parseFloat(shown["Smallest flank angle"]) - 23.8)).toBeLessThan(2.5);
});

test("shows no overlap while scrubbing", { timeout: 30_000 }, async () => {
  for (let deg = 0; deg <= 180; deg += 15) {
    await setSlider("Wave generator angle", String(deg));
    expect((await picture()).red, `at ${deg}°`).toBe(0);
  }
  await setSlider("Wave generator angle", "0");
});

test("every slider changes the picture live, without compiling", { timeout: 30_000 }, async () => {
  const compiled = await links();
  expect(compiled).toBeGreaterThan(0);
  for (const [name, value, back] of [
    ["Wave generator angle", "20", "0"],
    ["Flexspline teeth", "100", "72"],
    ["Displacement", "0.9", "0.75"],
    ["Contact ends at", "60", "45"],
    ["Engagement", "0.8", "1.2"],
    ["Clearance per side", "0.1", "0.03"],
    ["Wall under teeth", "1.4", "0.8"],
    ["Wheel tip radius", "0.1", "0.3"],
  ] as const) {
    const before = await picture();
    await setSlider(name, value);
    expect((await picture()).hash, name).not.toBe(before.hash);
    if (name === "Flexspline teeth") expect((await readouts())["Reduction"]).toBe("50:1");
    await setSlider(name, back);
    expect((await picture()).hash, `${name} and back`).toBe(before.hash);
  }
  expect(await links()).toBe(compiled);
});

test("the tool finds no overlap with at most 0.05 mm of clearance", { timeout: 30_000 }, () => {
  const out = execFileSync("node", ["tools/actuator/half-path.ts"], { encoding: "utf8" });
  expect(Number(/clearanceMm=([\d.]+)/.exec(out)![1])).toBeLessThanOrEqual(0.05);
  expect(out).toContain("no overlap");
});
