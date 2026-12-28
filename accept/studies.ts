import type { ViteDevServer } from "vite";
import type { Field } from "../src/sdf/to-js.ts";
import type { StudyContent } from "../src/workspace/study.ts";

// The app's own studies, loaded through Vite because they import JSON.
export async function openStudy(vite: ViteDevServer, name: string): Promise<StudyContent> {
  const { studies } = (await vite.ssrLoadModule("/src/studies.ts")) as typeof import("../src/studies.ts");
  const study = studies.find((s) => s.name === name);
  if (study === undefined) throw new Error(`no ${name} study`);
  return study.open();
}

// The reference distance of each solid, at the study's current parameters.
export async function solidFields(vite: ViteDevServer, { scene }: StudyContent): Promise<Field[]> {
  const { lower } = (await vite.ssrLoadModule("/src/sdf/shape.ts")) as typeof import("../src/sdf/shape.ts");
  const { toJs } = (await vite.ssrLoadModule("/src/sdf/to-js.ts")) as typeof import("../src/sdf/to-js.ts");
  return scene.solids.map(({ shape }) => toJs(lower(shape)).bind(scene.params.value));
}
