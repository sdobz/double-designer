import { describe, expect, it } from "vitest";
import { signal } from "@preact/signals";
import type { Field } from "../sdf/backend.ts";
import { mount, mountable, type Available } from "./needs.ts";
import type { Study, Shape } from "./study.ts";

// --- stubs ---
const zeroField: Field = () => 0;
const stubShape: Shape = {
  fields: signal({ a: zeroField, b: zeroField }),
  grab: () => null,
};
const stubStudy: Study = { name: "stub", createShape: () => stubShape };
const otherStudy: Study = { name: "other", createShape: () => stubShape };

describe("mountable and mount", () => {
  it("passes every declared need to the component", () => {
    let seen: unknown;
    const panel = mountable({
      name: "Panel",
      needs: ["study"],
      component: (given) => { seen = given; return "rendered"; },
    });
    const out = mount(panel, { study: stubStudy });
    expect(out).toBe("rendered");
    expect(seen).toEqual({ study: stubStudy });
  });

  it("throws naming the panel and the key when a need is missing", () => {
    const panel = mountable({
      name: "Panel",
      needs: ["study"],
      component: () => null,
    });
    expect(() => mount(panel, {})).toThrowError("Panel is missing needs: study");
  });

  it("names every missing key when several needs are missing", () => {
    const panel = mountable({
      name: "Two",
      needs: ["study", "shape"],
      component: () => null,
    });
    expect(() => mount(panel, { study: stubStudy })).toThrowError("Two is missing needs: shape");
    expect(() => mount(panel, {})).toThrowError("Two is missing needs: study, shape");
  });

  it("does not throw when a wanted key is absent", () => {
    const panel = mountable({
      name: "Wants",
      needs: ["study"],
      wants: ["shape"],
      component: (given) => (given.shape === undefined ? "no shape" : "shape"),
    });
    expect(mount(panel, { study: stubStudy })).toBe("no shape");
    expect(mount(panel, { study: stubStudy, shape: stubShape })).toBe("shape");
  });

  it("gives the component only the keys it declared", () => {
    const panel = mountable({
      name: "Only",
      needs: ["study"],
      wants: ["shape"],
      component: (given) => Object.keys(given).sort().join("|"),
    });
    const available: Available = {
      study: stubStudy,
      shape: stubShape,
      studies: [stubStudy, otherStudy],
      openStudy: () => {},
    };
    expect(mount(panel, available)).toBe("shape|study");
    expect(mount(panel, { study: stubStudy })).toBe("study");
  });
});

describe("types", () => {
  it("rejects a component of a mountable that needs study being called with {}", () => {
    const panel = mountable({
      name: "NeedsStudy",
      needs: ["study"],
      component: (given) => given.study?.name, // ?. keeps the type-only call below safe at runtime
    });
    // @ts-expect-error — the component of a mountable that needs study cannot be called with {}
    void panel.component({});
  });

  it("rejects a component whose parameter names a key the mountable does not provide", () => {
    // pinned to Mountable<"study"> so the check is contextual, not inferred
    const wrong: import("./needs.ts").Mountable<"study"> = {
      name: "Wrong",
      needs: ["study"],
      // @ts-expect-error — a mountable that needs only study cannot promise its component a shape
      component: (given: { shape: Shape }) => null,
    };
    void wrong;
  });

  it("rejects using a wanted value without checking it for undefined", () => {
    const neverCalled = mountable({
      name: "UncheckedWant",
      needs: ["study"],
      wants: ["shape"],
      // @ts-expect-error — a wanted key may be absent, so given.shape must be checked before use
      component: (given) => given.shape.grab(0, 0),
    });
    void neverCalled;
  });
});
