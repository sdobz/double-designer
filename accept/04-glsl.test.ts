import { chromium } from "playwright-core";
import type { Browser, Page } from "playwright-core";
import { createServer } from "vite";
import type { ViteDevServer } from "vite";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";

// docs/interfaces.md § GLSL. The finest thing the machine shop measures is 0.001 inch, 25 times this.
const TOLERANCE_MM = 0.001;

let vite: ViteDevServer;
let browser: Browser;
let page: Page;
let url = "";

beforeAll(async () => {
  vite = await createServer({ server: { port: 4184 } });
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
  page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
});

afterEach(async () => {
  await page.close();
});

// Runs in the page. For every study, view and slider setting, draws each shape's distance to a float texture
// and compares it with JavaScript at the same points: over the whole view, and zoomed right in on an outline.
async function compareBackends(toleranceMm: number) {
  const load = new Function("path", "return import(path)") as (path: string) => Promise<unknown>; // hidden from vitest, which rewrites import()
  const { studies } = (await load("/src/studies.ts")) as typeof import("../src/studies.ts");
  const { lower } = (await load("/src/sdf/shape.ts")) as typeof import("../src/sdf/shape.ts");
  const { toJs } = (await load("/src/sdf/to-js.ts")) as typeof import("../src/sdf/to-js.ts");
  const { toGlsl, glslMath } = (await load("/src/sdf/to-glsl.ts")) as typeof import("../src/sdf/to-glsl.ts");

  const N = 160; // samples across and down
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2")!;
  gl.getExtension("EXT_color_buffer_float");
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
  const texture = gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture;
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, N, N);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.viewport(0, 0, N, N);

  const report: { where: string; samples: number; nearOutline: number; worstMm: number; wrongSide: number }[] = [];
  for (const study of studies) {
    const { scene, views, sliders } = study.open();
    const layers = [...scene.solids, ...scene.backdrops];
    for (const [index, { shape }] of layers.entries()) {
      const graph = lower(shape);
      const js = toJs(graph);
      const glsl = toGlsl(graph, "distanceMm");
      const program = gl.createProgram();
      for (const [type, source] of [
        [gl.VERTEX_SHADER, "void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0); }"],
        [gl.FRAGMENT_SHADER, `precision highp float; uniform vec3 view; out vec4 o; ${glslMath}\n${glsl.source}
          void main() { vec2 p = view.xy + (gl_FragCoord.xy - ${N / 2}.0) * view.z; o = vec4(distanceMm(p.x, p.y)); }`],
      ] as const) {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, `#version 300 es\n${source}`);
        gl.compileShader(s);
        gl.attachShader(program, s);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("the shader does not link");
      gl.useProgram(program);

      const result = { where: `${study.name}, shape ${index}`, samples: 0, nearOutline: 0, worstMm: 0, wrongSide: 0 };
      report.push(result);
      for (const at of [0, 0.123, 0.4, 0.66, 0.9, 1]) {
        for (const s of sliders) s.value.value = s.min + at * (s.max - s.min);
        const field = js.bind(scene.params.value);
        gl.uniform1fv(gl.getUniformLocation(program, glsl.uniform), glsl.values(scene.params.value));

        const compare = (cx: number, cy: number, mmPerSample: number): readonly [number, number] | null => {
          gl.uniform3f(gl.getUniformLocation(program, "view"), cx, cy, mmPerSample);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          const got = new Float32Array(N * N * 4);
          gl.readPixels(0, 0, N, N, gl.RGBA, gl.FLOAT, got);
          let outline: readonly [number, number] | null = null;
          for (let j = 0; j < N; j++) {
            let previous = NaN;
            for (let i = 0; i < N; i++) {
              const x = cx + (i + 0.5 - N / 2) * mmPerSample;
              const y = cy + (j + 0.5 - N / 2) * mmPerSample;
              const want = field(x, y);
              const have = got[(j * N + i) * 4];
              result.samples++;
              if (Math.abs(want) < 0.1) {
                result.nearOutline++;
                result.worstMm = Math.max(result.worstMm, Math.abs(want - have));
              }
              if (Math.abs(want) > toleranceMm && want < 0 !== have < 0) result.wrongSide++;
              if (previous * want < 0) { // the outline is between this sample and the last: close in on it
                let lo = x - mmPerSample;
                let hi = x;
                for (let k = 0; k < 40; k++) {
                  const mid = (lo + hi) / 2;
                  if (field(mid, y) < 0 === previous < 0) lo = mid;
                  else hi = mid;
                }
                outline = [lo, y];
              }
              previous = want;
            }
          }
          return outline;
        };
        for (const view of views) {
          const cx = view.start.centerXMm + (view.follow?.value.xMm ?? 0);
          const cy = view.start.centerYMm + (view.follow?.value.yMm ?? 0);
          const outline = compare(cx, cy, 1000 / N / view.start.pxPerMm);
          if (outline !== null) compare(outline[0], outline[1], 0.0001); // one sample per pixel at full zoom
        }
      }
    }
  }
  return report;
}

test("GLSL agrees with JavaScript for every shape of every study", { timeout: 60_000 }, async () => {
  await page.goto(url);
  const report = await page.evaluate(compareBackends, TOLERANCE_MM);
  console.log(report.map((r) => `${r.where}: ${r.worstMm.toExponential(1)} mm over ${r.nearOutline} of ${r.samples}`).join("\n"));
  expect(report.length).toBe(10);
  for (const r of report) {
    expect(r.nearOutline, r.where).toBeGreaterThan(1000);
    expect(r.worstMm, r.where).toBeLessThan(TOLERANCE_MM);
    expect(r.wrongSide, r.where).toBe(0);
  }
});

test("scrubs full screen without stalling", { timeout: 60_000 }, async () => {
  await page.goto(url);
  await page.getByRole("button", { name: "Strain wave" }).click();
  await page.waitForSelector('canvas[aria-label="Tooth"]');
  const medianMs = await page.evaluate(async () => {
    const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!;
    const canvas = document.querySelector<HTMLCanvasElement>("main canvas")!;
    const frame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
    await frame();
    const times: number[] = [];
    for (let i = 1; i <= 15; i++) {
      const start = performance.now();
      slider.value = String(i * 20);
      slider.dispatchEvent(new Event("input", { bubbles: true }));
      await frame();
      await frame();
      canvas.getContext("2d")!.getImageData(0, 0, 1, 1); // waits for the drawing to finish
      times.push(performance.now() - start);
    }
    return times.sort((a, b) => a - b)[7];
  });
  console.log(`median ${medianMs.toFixed(0)} ms for two frames`);
  // Chromium draws in software here, so this only rules out painting in JavaScript, which took over a second.
  expect(medianMs).toBeLessThan(400);
});

test("says so when WebGL is missing, and the rest still works", async () => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext as (...args: unknown[]) => unknown;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: unknown[]) {
      return args[0] === "webgl2" ? null : original.apply(this, args);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.goto(url);
  await page.getByRole("button", { name: "Circles" }).click();
  await expect.poll(() => page.getByRole("alert").allTextContents()).toEqual(["Can't draw: WebGL 2 is not available"]);
  await page.getByRole("region", { name: "Design Selection" }).locator("button.rail").click();
  await page.getByRole("button", { name: "Gears" }).click();
  await expect.poll(() => page.getByRole("region", { name: "Gears" }).count()).toBe(1);
});
