import { chromium } from "playwright-core";
import type { Browser, Page } from "playwright-core";
import { createServer } from "vite";
import type { ViteDevServer } from "vite";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";

// Colors from docs/interfaces.md § Rendering.
const background: readonly [number, number, number] = [255, 255, 255];
const a: readonly [number, number, number] = [158, 202, 225];
const b: readonly [number, number, number] = [199, 233, 192];
const overlap: readonly [number, number, number] = [214, 40, 40];

// Disc a is centred on pixel (340, 300), disc b on (460, 300), radius 100 px.
const A = { x: 340, y: 300 };
const B = { x: 460, y: 300 };
const R = 100;

let vite: ViteDevServer;
let browser: Browser;
let page: Page;
let url = "";
let canvasLeft = 0;

beforeAll(async () => {
  vite = await createServer({ server: { port: 4180 } });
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
  await page.waitForSelector("main");
  await page.getByRole("button", { name: "Circles" }).click();
  const canvas = await page.waitForSelector("main canvas", { timeout: 3000 }).catch(() => null);
  if (canvas === null) throw new Error("no canvas in the page");
  canvasLeft = (await page.locator("main canvas").boundingBox())!.x;
  await page.setViewportSize({ width: 800 + canvasLeft, height: 600 });
  await expect.poll(async () => {
    const size = await page.evaluate(() => {
      const c = document.querySelector<HTMLCanvasElement>("main canvas")!;
      return [c.width, c.height] as [number, number];
    });
    return size[0] === 800 && size[1] === 600;
  }).toBe(true);
});

afterEach(async () => {
  await page.close();
});

function pixel(x: number, y: number): Promise<readonly [number, number, number]> {
  return page.evaluate(
    ([px, py]) => {
      const canvas = document.querySelector<HTMLCanvasElement>("main canvas")!;
      const data = canvas.getContext("2d")!.getImageData(px, py, 1, 1).data;
      return [data[0], data[1], data[2]] as [number, number, number];
    },
    [x, y] as [number, number]
  );
}

function overlapPixels(): Promise<number> {
  return page.evaluate((rgb: readonly [number, number, number]) => {
    const canvas = document.querySelector<HTMLCanvasElement>("main canvas")!;
    const img = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
    let count = 0;
    for (let i = 0; i < img.data.length; i += 4) {
      if (img.data[i] === rgb[0] && img.data[i + 1] === rgb[1] && img.data[i + 2] === rgb[2]) count++;
    }
    return count;
  }, overlap);
}

function overlapMismatches(): Promise<number> {
  const geom: [readonly [number, number, number], number, number, number, number, number] = [
    overlap, A.x, A.y, B.x, B.y, R,
  ];
  return page.evaluate(([rgb, ax, ay, bx, by, r]) => {
      const canvas = document.querySelector<HTMLCanvasElement>("main canvas")!;
      const img = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
      const inside = (cx: number, cy: number, px: number, py: number) => {
        const dx = px + 0.5 - cx;
        const dy = py + 0.5 - cy;
        return Math.hypot(dx, dy) < r;
      };
      const outlineDistance = (cx: number, cy: number, px: number, py: number) => {
        const dx = px + 0.5 - cx;
        const dy = py + 0.5 - cy;
        return Math.abs(Math.hypot(dx, dy) - r);
      };
    let bad = 0;
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        if (outlineDistance(ax, ay, x, y) <= 1 || outlineDistance(bx, by, x, y) <= 1) continue;
        const i = (y * canvas.width + x) * 4;
            const isOverlap =
          img.data[i] === rgb[0] && img.data[i + 1] === rgb[1] && img.data[i + 2] === rgb[2];
        const expected = inside(ax, ay, x, y) && inside(bx, by, x, y);
        if (isOverlap !== expected) bad++;
      }
    }
    return bad;
  }, geom);
}

async function drag(x0: number, y0: number, x1: number, y1: number): Promise<void> {
  await page.mouse.move(x0 + canvasLeft, y0);
  await page.mouse.down();
  await page.mouse.move(x1 + canvasLeft, y1, { steps: 10 });
  await page.mouse.up();
}

test("shows two circles with a red overlap", async () => {
  await expect.poll(() => pixel(300, 300)).toEqual(a);
  await expect.poll(() => pixel(500, 300)).toEqual(b);
  await expect.poll(() => pixel(400, 300)).toEqual(overlap);
  await expect.poll(() => pixel(10, 10)).toEqual(background);
  await expect.poll(() => overlapMismatches()).toBe(0);
});

test("dragging a circle updates the overlap", async () => {
  await drag(500, 300, 620, 300);
  await expect.poll(() => pixel(400, 300)).toEqual(a);
  await expect.poll(() => overlapPixels()).toBe(0);
  await drag(620, 300, 560, 300);
  await expect.poll(() => pixel(430, 300)).toEqual(overlap);
  await expect.poll(() => pixel(400, 300)).toEqual(a);
});

test("dragging the background pans", async () => {
  await drag(400, 50, 400, 150);
  await expect.poll(() => pixel(400, 400)).toEqual(overlap);
  await expect.poll(() => pixel(400, 210)).toEqual(background);
});

test("the wheel zooms about the pointer", async () => {
  const before = await overlapPixels();
  await page.mouse.move(440 + canvasLeft, 300);
  await page.mouse.wheel(0, -500);
  await expect.poll(async () => {
    const after = await overlapPixels();
    return after > 2 * before;
  }).toBe(true);
  await expect.poll(() => pixel(436, 300)).toEqual(overlap);
  await expect.poll(() => pixel(444, 300)).toEqual(b);
});
