import { describe, expect, it } from "vitest";
import { signal } from "@preact/signals";
import type { Field } from "../sdf/backend.ts";
import { mount, mountable, type Available } from "./needs.ts";
import type { Demo, Shape } from "./demo.ts";

// --- stubs ---
const zeroField: Field = () => 0;
const stubShape: Shape = {
  fields: signal({ a: zeroField, b: zeroField }),
  grab: () => null,
};
const stubDemo: Demo = { name: "stub", createShape: () => stubShape };
const otherDemo: Demo = { name: "other", createShape: () => stubShape };

describe("mountable and mount", () => {
  it("passes every declared need to the component", () => {
    let seen: unknown;
    const panel = mountable({
      name: "Panel",
      needs: ["demo"],
      component: (given) => { seen = given; return "rendered"; },
    });
    const out = mount(panel, { demo: stubDemo });
    expect(out).toBe("rendered");
    expect(seen).toEqual({ demo: stubDemo });
  });

  it("throws naming the panel and the key when a need is missing", () => {
    const panel = mountable({
      name: "Panel",
      needs: ["demo"],
      component: () => null,
    });
    expect(() => mount(panel, {})).toThrowError("Panel is missing needs: demo");
  });

  it("names every missing key when several needs are missing", () => {
    const panel = mountable({
      name: "Two",
      needs: ["demo", "shape"],
      component: () => null,
    });
    expect(() => mount(panel, { demo: stubDemo })).toThrowError("Two is missing needs: shape");
    expect(() => mount(panel, {})).toThrowError("Two is missing needs: demo, shape");
  });

  it("does not throw when a wanted key is absent", () => {
    const panel = mountable({
      name: "Wants",
      needs: ["demo"],
      wants: ["shape"],
      component: (given) => (given.shape === undefined ? "no shape" : "shape"),
    });
    expect(mount(panel, { demo: stubDemo })).toBe("no shape");
    expect(mount(panel, { demo: stubDemo, shape: stubShape })).toBe("shape");
  });

  it("gives the component only the keys it declared", () => {
    const panel = mountable({
      name: "Only",
      needs: ["demo"],
      wants: ["shape"],
      component: (given) => Object.keys(given).sort().join("|"),
    });
    const available: Available = {
      demo: stubDemo,
      shape: stubShape,
      demos: [stubDemo, otherDemo],
      openDemo: () => {},
    };
    expect(mount(panel, available)).toBe("demo|shape");
    expect(mount(panel, { demo: stubDemo })).toBe("demo");
  });
});

describe("types", () => {
  it("rejects a component of a mountable that needs demo being called with {}", () => {
    const panel = mountable({
      name: "NeedsDemo",
      needs: ["demo"],
      component: (given) => given.demo?.name, // ?. keeps the type-only call below safe at runtime
    });
    // @ts-expect-error — the component of a mountable that needs demo cannot be called with {}
    void panel.component({});
  });

  it("rejects a component whose parameter names a key the mountable does not provide", () => {
    // pinned to Mountable<"demo"> so the check is contextual, not inferred
    const wrong: import("./needs.ts").Mountable<"demo"> = {
      name: "Wrong",
      needs: ["demo"],
      // @ts-expect-error — a mountable that needs only demo cannot promise its component a shape
      component: (given: { shape: Shape }) => null,
    };
    void wrong;
  });

  it("rejects using a wanted value without checking it for undefined", () => {
    const neverCalled = mountable({
      name: "UncheckedWant",
      needs: ["demo"],
      wants: ["shape"],
      // @ts-expect-error — a wanted key may be absent, so given.shape must be checked before use
      component: (given) => given.shape.grab(0, 0),
    });
    void neverCalled;
  });
});
