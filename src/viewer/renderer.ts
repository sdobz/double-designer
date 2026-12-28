// Draws a scene with WebGL. Browsers allow only a few WebGL contexts, so every viewer draws on one hidden canvas
// and copies the result to its own.
import type { Params } from "../sdf/graph.ts";
import { lower } from "../sdf/shape.ts";
import { glslMath, toGlsl } from "../sdf/to-glsl.ts";
import type { Camera } from "./camera.ts";
import { colors, type Scene } from "./scene.ts";

interface Renderer {
  draw(target: CanvasRenderingContext2D, camera: Camera, params: Params): void; // throws if it can't
  dispose(): void;
}

let shared: WebGL2RenderingContext | null = null;

// The browser can take a context away, for example when the graphics driver restarts. Then the next drawing gets a new one.
function sharedContext(): WebGL2RenderingContext {
  if (shared === null || shared.isContextLost()) {
    shared = document.createElement("canvas").getContext("webgl2", { alpha: false, antialias: false, depth: false });
  }
  if (shared === null) throw new Error("WebGL 2 is not available");
  return shared;
}

const vertexSource = `#version 300 es
void main() { // one triangle that covers everything
  gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0);
}`;

function vec3(rgb: readonly number[]): string {
  return `vec3(${rgb.map((c) => `${c}.0 / 255.0`).join(", ")})`;
}

function link(gl: WebGL2RenderingContext, fragmentSource: string): WebGLProgram {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(`the shader does not compile: ${gl.getShaderInfoLog(shader)}`);
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader); // freed with the program
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`the shader does not link: ${gl.getProgramInfoLog(program)}`);
  }
  return program;
}

export function createRenderer(scene: Scene): Renderer {
  const backdrops = scene.backdrops.map(({ shape, color }, i) => ({ name: `backdrop${i}`, color, glsl: toGlsl(lower(shape), `backdrop${i}`) }));
  const solids = scene.solids.map(({ shape, color }, i) => ({ name: `solid${i}`, color, glsl: toGlsl(lower(shape), `solid${i}`) }));
  const layers = [...backdrops, ...solids];
  const fragmentSource = `#version 300 es
precision highp float;
uniform vec2 centerMm;
uniform vec2 halfSizePx;
uniform float mmPerPx;
out vec4 color;
${glslMath}
${layers.map(({ glsl }) => glsl.source).join("\n")}
void main() {
  vec2 p = centerMm + (gl_FragCoord.xy - halfSizePx) * mmPerPx;
  vec3 c = ${vec3(colors.background)};
  int solids = 0;
${backdrops.map((l) => `  if (${l.name}(p.x, p.y) < 0.0) c = ${vec3(l.color)};`).join("\n")}
${solids.map((l) => `  if (${l.name}(p.x, p.y) < 0.0) { c = ${vec3(l.color)}; solids++; }`).join("\n")}
  color = vec4(solids > 1 ? ${vec3(colors.overlap)} : c, 1.0);
}`;

  let built: { readonly gl: WebGL2RenderingContext; readonly program: WebGLProgram } | null = null;

  return {
    draw(target, camera, params) {
      const gl = sharedContext();
      if (built?.gl !== gl) built = { gl, program: link(gl, fragmentSource) };
      const { program } = built;
      const { width, height } = target.canvas;
      const source = gl.canvas;
      if (source.width < width) source.width = width; // only ever grows, so viewers of different sizes don't fight
      if (source.height < height) source.height = height;

      gl.viewport(0, 0, width, height);
      gl.useProgram(program);
      gl.uniform2f(gl.getUniformLocation(program, "centerMm"), camera.centerXMm, camera.centerYMm);
      gl.uniform2f(gl.getUniformLocation(program, "halfSizePx"), width / 2, height / 2);
      gl.uniform1f(gl.getUniformLocation(program, "mmPerPx"), 1 / camera.pxPerMm);
      for (const { glsl } of layers) gl.uniform1fv(gl.getUniformLocation(program, glsl.uniform), glsl.values(params));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // WebGL's origin is the bottom left corner. This must happen before the browser next clears the hidden canvas.
      target.drawImage(source, 0, source.height - height, width, height, 0, 0, width, height);
    },
    dispose() {
      if (built !== null) built.gl.deleteProgram(built.program);
      built = null;
    },
  };
}
