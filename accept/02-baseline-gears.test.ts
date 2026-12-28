import { chromium } from "playwright-core";
import type { Browser, Page } from "playwright-core";
import { readFileSync } from "node:fs";
import { createServer } from "vite";
import type { ViteDevServer } from "vite";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import type { Field } from "../src/sdf/backend.ts";

// Colors from docs/interfaces.md § Rendering.
const background: readonly [number, number, number] = [255, 255, 255];
const a: readonly [number, number, number] = [158, 202, 225];
const b: readonly [number, number, number] = [199, 233, 192];
const overlap: readonly [number, number, number] = [214, 40, 40];

const outlines = JSON.parse(readFileSync("designs/attempt.outlines.json", "utf8")) as {
  readonly flexspline: readonly (readonly [number, number])[];
  readonly circularSpline: readonly (readonly [number, number])[];
};

let vite: ViteDevServer;
let browser: Browser;
let page: Page;
let url = "";
let canvasLeft = 0;

beforeAll(async () => {
  vite = await createServer({ server: { port: 4182 } });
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

// Sizes the canvas to 800 x 600, reading where the canvas starts first, as the 01 test does.
async function makeCanvas800x600(): Promise<void> {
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
}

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

// The canvas size changes while the study or the column changes, so read it in the page.
function centrePixel(): Promise<readonly [number, number, number]> {
  return page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>("main canvas")!;
    const data = canvas
      .getContext("2d")!
      .getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1).data;
    return [data[0], data[1], data[2]] as [number, number, number];
  });
}

type GearFields = { readonly a: Field; readonly b: Field };

// A static import would break the type check until the file exists, so load the
// app's own shape through Vite.
async function gearFields(): Promise<GearFields> {
  const mod = (await vite.ssrLoadModule("/src/strain-wave/studies.ts")) as unknown as {
    createGears(): { readonly fields: { readonly value: GearFields } };
  };
  return mod.createGears().fields.value;
}

// Points our boundary does not pass within 0.005 mm of. The boundary passes that
// close when the field at the point is 0, or when the field takes both signs among
// the point itself and 32 evenly spaced points on the circle of radius 0.005 around
// it. This does not trust the field's scale.
function boundaryMisses(
  field: Field,
  points: readonly (readonly [number, number])[]
): [number, number][] {
  const r = 0.005;
  const misses: [number, number][] = [];
  for (const [px, py] of points) {
    const centre = field(px, py);
    if (centre === 0) continue;
    let min = centre;
    let max = centre;
    for (let i = 0; i < 32; i++) {
      const t = (i / 32) * 2 * Math.PI;
      const v = field(px + r * Math.cos(t), py + r * Math.sin(t));
      if (v < min) min = v;
      if (v > max) max = v;
    }
    if (!(min < 0 && max > 0)) misses.push([px, py]);
  }
  return misses;
}

test("FreeCAD's flexspline outline is on our boundary", async () => {
  const { a: flexspline } = await gearFields();
  expect(outlines.flexspline.length).toBeGreaterThan(1000);
  expect(boundaryMisses(flexspline, outlines.flexspline)).toEqual([]);
});

test("FreeCAD's circular spline outline is on our boundary", async () => {
  const { b: circularSpline } = await gearFields();
  expect(outlines.circularSpline.length).toBeGreaterThan(1000);
  expect(boundaryMisses(circularSpline, outlines.circularSpline)).toEqual([]);
});

test("draws both gears", async () => {
  await openStudy("Gears");
  await makeCanvas800x600();
  await expect.poll(() => pixel(400, 300)).toEqual(a); // the meshed centre
  await expect.poll(() => pixel(767, 300)).toEqual(a); // a flexspline tooth
  await expect.poll(() => pixel(776, 300)).toEqual(background); // the clearance above it
  await expect.poll(() => pixel(790, 300)).toEqual(b); // the circular spline's rim
  await expect.poll(() => pixel(761, 284)).toEqual(background); // a flexspline gap
});

test("switches between the two studies", async () => {
  await openStudy("Gears");
  await page.getByRole("region", { name: "Design Selection" }).locator("button.rail").click();

  await studyButton("Circles").click();
  await expect(page.getByRole("region", { name: "Circles" }).isVisible()).resolves.toBe(true);
  await expect(page.getByRole("region", { name: "Gears" }).count()).resolves.toBe(0);
  await expect.poll(() => centrePixel()).toEqual(overlap);

  await studyButton("Gears").click();
  await expect(page.getByRole("region", { name: "Gears" }).isVisible()).resolves.toBe(true);
  await expect(page.getByRole("region", { name: "Circles" }).count()).resolves.toBe(0);
  await expect.poll(() => centrePixel()).toEqual(a);
});
