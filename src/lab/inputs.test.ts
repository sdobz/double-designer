import { describe, expect, it } from "vitest";
import { readInputs } from "./inputs.ts";

const file = (yaml: string) => `---\n${yaml}\n---\nWhy.\n`;
const files: Record<string, string> = {
  "assembly.md": file("parts: [motor, reducer]"),
  "parts/motor/small.md": file("ohm: 1"),
  "parts/reducer/round.md": file("teeth: 72"),
  "parts/reducer/square.md": file("teeth: 4"),
  "control/guess.md": file("variant: simulated"),
  "control/bench.md": file("variant: odrive\nfitted: { motor: small, reducer: round }"),
  "experiments/lift.md": file("parameters: [kg]"),
};
const readWith = (parts: string, control: string) => readInputs("try", (path) => {
  const text = { ...files, "procedures/try.md": file(`experiment: lift\nparts: ${parts}\ncontrol: ${control}\nvalues: { kg: 2 }`) }[path];
  if (text === undefined) throw new Error(`no file ${path}`);
  return text;
});

describe("readInputs", () => {
  it("copies the contents of every file the procedure names", () => {
    expect(readWith("{ motor: small, reducer: square }", "guess")).toEqual({
      experiment: { name: "lift", fields: { parameters: ["kg"] } },
      parts: { motor: { name: "small", fields: { ohm: 1 } }, reducer: { name: "square", fields: { teeth: 4 } } },
      control: { name: "guess", fields: { variant: "simulated" } },
      values: { kg: 2 },
    });
  });

  it("rejects parts that are missing, unknown, or have no file", () => {
    expect(() => readWith("{ motor: small }", "guess")).toThrow("parts must name a reducer");
    expect(() => readWith("{ motor: small, reducer: round, wing: x }", "guess")).toThrow("parts names a wing, which the assembly doesn't have");
    expect(() => readWith("{ motor: big, reducer: round }", "guess")).toThrow("no file parts/motor/big.md");
  });

  it("rejects a part that isn't the one fitted to the hardware", () => {
    expect(readWith("{ motor: small, reducer: round }", "bench").control.name).toBe("bench");
    expect(() => readWith("{ motor: small, reducer: square }", "bench")).toThrow("bench has the reducer round fitted, not square");
  });
});
