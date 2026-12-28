import { chromium } from "playwright-core";
import type { Browser, Page } from "playwright-core";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "vite";
import type { ViteDevServer } from "vite";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import type { Field } from "../src/sdf/backend.ts";

// Colors from docs/interfaces.md § Rendering.
const background: readonly [number, number, number] = [255, 255, 255];
const a: readonly [number, number, number] = [158, 202, 225];
const overlap: readonly [number, number, number] = [214, 40, 40];
const backdrop: readonly [number, number, number] = [217, 217, 217];

let vite: ViteDevServer;
let browser: Browser;
let page: Page;
let url = "";

beforeAll(async () => {
  vite = await createServer({ server: { port: 4183 } });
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
  // The page is short because painting is slow.
  page = await browser.newPage({ viewport: { width: 1648, height: 300 } });
  await page.goto(url);
  await page.waitForSelector("main");
});

afterEach(async () => {
  await page.close();
});

function studyButton(name: string) {
  return page.getByRole("region", { name: "Design Selection" }).getByRole("button", { name });
}

async function openStudy(name: string): Promise<void> {
  const button = studyButton(name);
  if ((await button.count()) === 0) throw new Error(`no ${name} study`);
  await button.click();
}

// Two animation frames, so the picture has been painted at the current value.
function frames(): Promise<void> {
  return page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      })
  );
}

async function openStrainWave(): Promise<void> {
  await openStudy("Strain wave");
  await page.waitForSelector('canvas[aria-label="Tooth"]');
  await frames();
}

function slider() {
  return page.getByRole("slider", { name: "Wave generator angle" });
}

async function setAngle(deg: string): Promise<void> {
  await slider().fill(deg);
  await frames();
}

function pixelAt(
  label: string,
  dxPx: number,
  dyPx: number
): Promise<readonly [number, number, number]> {
  return page.evaluate(([l, dx, dy]) => {
    const canvas = document.querySelector<HTMLCanvasElement>(`canvas[aria-label="${l}"]`)!;
    const x = Math.floor(canvas.width / 2 + dx);
    const y = Math.floor(canvas.height / 2 + dy);
    const data = canvas.getContext("2d")!.getImageData(x, y, 1, 1).data;
    return [data[0], data[1], data[2]] as [number, number, number];
  }, [label, dxPx, dyPx] as [string, number, number]);
}

function redPixels(label: string): Promise<number> {
  return page.evaluate(([l, [r, g, b]]: [string, readonly [number, number, number]]) => {
    const canvas = document.querySelector<HTMLCanvasElement>(`canvas[aria-label="${l}"]`)!;
    const data = canvas
      .getContext("2d")!
      .getImageData(0, 0, canvas.width, canvas.height).data;
    let n = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] === r && data[i + 1] === g && data[i + 2] === b) n += 1;
    }
    return n;
  }, [label, overlap] as [string, readonly [number, number, number]]);
}

type Motion = {
  readonly angleRad: { value: number }; // this signals version has no set(); write value
  readonly tooth: { readonly value: { readonly xMm: number; readonly yMm: number } };
};

// A static import would break the type check until the file exists, so load the
// app's own shape through Vite.
async function strainWave(): Promise<{
  readonly motion: Motion;
  readonly fields: { readonly value: { readonly a: Field } };
}> {
  const mod = (await vite.ssrLoadModule("/src/strain-wave/studies.ts")) as unknown as {
    createStrainWave(): {
      readonly motion: Motion;
      readonly fields: { readonly value: { readonly a: Field } };
    };
  };
  return mod.createStrainWave();
}

test("the overlap table in baseline.md is what the tool measures", { timeout: 30_000 }, () => {
  const out = execFileSync("node", ["tools/overlap.ts"], { encoding: "utf8" });
  const doc = readFileSync("docs/baseline.md", "utf8");
  expect(doc).toContain(out.trim());
  const lines = out.trim().split("\n");
  const row59 = lines.find((line) => line.includes("59°"));
  expect(row59).toBeDefined();
  const numbers = (row59!.match(/\d+\.\d+/g) ?? []).map(Number);
  expect(numbers.some((n) => n >= 0.045 && n <= 0.060)).toBe(true);
  expect(lines.at(-1)).toBe("| 90° | none, 0.41 clear |");
});

test("a full turn moves a tooth back by two teeth", { timeout: 30_000 }, async () => {
  const { motion, fields } = await strainWave();

  motion.angleRad.value = 0;
  const { xMm: x0, yMm: y0 } = motion.tooth.value;
  expect(Math.abs(x0 - 37)).toBeLessThan(0.001);
  expect(Math.abs(y0 - 0)).toBeLessThan(0.001);

  motion.angleRad.value = 1.0019;
  const { xMm: x1, yMm: y1 } = motion.tooth.value;
  expect(Math.abs(x1 - 35.5055)).toBeLessThan(0.001);
  expect(Math.abs(y1 + 0.5419)).toBeLessThan(0.001);

  motion.angleRad.value = 2 * Math.PI;
  const { xMm: x2, yMm: y2 } = motion.tooth.value;
  const deg = (Math.atan2(y2, x2) * 180) / Math.PI;
  expect(Math.abs(deg + 9.74)).toBeLessThan(0.05);

  // Field a is unchanged by a full turn, at 100 points on the circle of radius 36.
  const sample = (): number[] => {
    const values: number[] = [];
    for (let i = 0; i < 100; i++) {
      const t = (i / 100) * 2 * Math.PI;
      values.push(fields.value.a(36 * Math.cos(t), 36 * Math.sin(t)));
    }
    return values;
  };
  motion.angleRad.value = 0;
  const before = sample();
  motion.angleRad.value = 2 * Math.PI;
  const after = sample();
  for (let i = 0; i < 100; i++) {
    expect(Math.abs(before[i] - after[i])).toBeLessThanOrEqual(1e-6);
  }
});

test("scrubs a full revolution", { timeout: 30_000 }, async () => {
  await openStrainWave();
  expect(await slider().getAttribute("min")).toBe("0");
  expect(await slider().getAttribute("max")).toBe("360");
  await expect.poll(() => pixelAt("Viewport", 0, 0)).toEqual(backdrop);
  for (const [deg, colour] of [
    ["0", a],
    ["90", background],
    ["180", a],
    ["270", background],
    ["360", a],
  ] as const) {
    await setAngle(deg);
    await expect.poll(() => pixelAt("Viewport", 362, 0)).toEqual(colour);
  }
});

test("follows one tooth all the way round", { timeout: 30_000 }, async () => {
  await openStrainWave();
  for (let deg = 0; deg <= 360; deg += 30) {
    await setAngle(String(deg));
    await expect.poll(() => pixelAt("Tooth", 0, 0)).toEqual(a);
  }
});

test("shows the overlap where baseline.md says", { timeout: 30_000 }, async () => {
  await openStrainWave();
  // 59° of arc from the major axis, where the table says about 0.05 mm overlap.
  await setAngle("57.4");
  expect(await redPixels("Tooth")).toBeGreaterThan(0);
  // 90° of arc from the major axis, where the table says no overlap.
  await setAngle("87.6");
  expect(await redPixels("Tooth")).toBe(0);
});

test("scrubs from the keyboard", { timeout: 30_000 }, async () => {
  await openStrainWave();
  const s = slider();
  await s.focus();
  const outputText = async (): Promise<string> =>
    (await page.locator("output").textContent() ?? "").trim();
  await s.press("End");
  await expect.poll(outputText).toBe("360.0°");
  await s.press("Home");
  await expect.poll(outputText).toBe("0.0°");
  await s.press("ArrowRight");
  await expect.poll(outputText).toBe("0.1°");

  await page.getByRole("region", { name: "Design Selection" }).locator("button.rail").click();
  await studyButton("Gears").click();
  await expect.poll(async () => ({
    slider: await slider().count(),
    canvas: await page.locator("main canvas").count(),
  })).toEqual({ slider: 0, canvas: 1 });
});
