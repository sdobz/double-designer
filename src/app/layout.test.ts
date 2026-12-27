import { describe, expect, it } from "vitest";
import { canToggle, initialLayout, reduceLayout, type Layout, type LayoutAction } from "./layout.ts";
import type { Demo } from "./demo.ts";

function stubDemo(name: string): Demo {
  return { name, createShape: () => { throw new Error("not needed by the reducer"); } };
}

const demoA = stubDemo("A");
const demoB = stubDemo("B");

describe("canToggle", () => {
  it("the root can't collapse while alone", () => {
    expect(canToggle(initialLayout, "demos")).toBe(false);
    expect(canToggle(initialLayout, "demo")).toBe(false);
  });

  it("either column collapses from the split", () => {
    const split: Layout = { demo: demoA, collapsed: null };
    expect(canToggle(split, "demos")).toBe(true);
    expect(canToggle(split, "demo")).toBe(true);
  });

  it("once one column is collapsed, the other can't be", () => {
    const demosGone: Layout = { demo: demoA, collapsed: "demos" };
    expect(canToggle(demosGone, "demos")).toBe(true);
    expect(canToggle(demosGone, "demo")).toBe(false);

    const demoGone: Layout = { demo: demoA, collapsed: "demo" };
    expect(canToggle(demoGone, "demos")).toBe(false);
    expect(canToggle(demoGone, "demo")).toBe(true);
  });
});

describe("reduceLayout", () => {
  it("opening the first demo collapses the demos column", () => {
    const opened = reduceLayout(initialLayout, { kind: "openDemo", demo: demoA });
    expect(opened).toEqual({ demo: demoA, collapsed: "demos" });
  });

  it("toggling a collapsed column expands it", () => {
    const collapsed: Layout = { demo: demoA, collapsed: "demos" };
    const expanded = reduceLayout(collapsed, { kind: "toggle", column: "demos" });
    expect(expanded).toEqual({ demo: demoA, collapsed: null });
  });

  it("toggling a visible column from the split collapses it, and then the other can't", () => {
    const split: Layout = { demo: demoA, collapsed: null };
    const demoGone = reduceLayout(split, { kind: "toggle", column: "demo" });
    expect(demoGone).toEqual({ demo: demoA, collapsed: "demo" });
    expect(canToggle(demoGone, "demos")).toBe(false);

    const demosGone = reduceLayout(split, { kind: "toggle", column: "demos" });
    expect(demosGone).toEqual({ demo: demoA, collapsed: "demos" });
    expect(canToggle(demosGone, "demo")).toBe(false);
  });

  it("toggling a column that can't collapse changes nothing", () => {
    const unchanged = reduceLayout(initialLayout, { kind: "toggle", column: "demos" });
    expect(unchanged).toBe(initialLayout);
  });

  it("opening another demo from the split keeps the split", () => {
    const split: Layout = { demo: demoA, collapsed: null };
    const swapped = reduceLayout(split, { kind: "openDemo", demo: demoB });
    expect(swapped).toEqual({ demo: demoB, collapsed: null });
  });

  it("opening a demo while the demo column is collapsed expands it", () => {
    const collapsed: Layout = { demo: demoA, collapsed: "demo" };
    const swapped = reduceLayout(collapsed, { kind: "openDemo", demo: demoB });
    expect(swapped).toEqual({ demo: demoB, collapsed: null });
  });

  it("never changes the previous layout", () => {
    const start: Layout = { demo: demoA, collapsed: null };
    const actions: LayoutAction[] = [
      { kind: "openDemo", demo: demoB },
      { kind: "toggle", column: "demos" },
      { kind: "toggle", column: "demos" },
    ];
    // snapshot what the reducer is given, before each call, then compare after all calls
    const seen: Layout[] = [];
    const snapshots: { demo: Demo | null; collapsed: string | null }[] = [];
    let layout = start;
    for (const action of actions) {
      seen.push(layout);
      snapshots.push({ demo: layout.demo, collapsed: layout.collapsed });
      layout = reduceLayout(layout, action);
    }
    seen.forEach((l, i) => expect({ demo: l.demo, collapsed: l.collapsed }).toEqual(snapshots[i]));
    expect(start).toEqual({ demo: demoA, collapsed: null });
    // and a change always yields a new object (seen[i+1] is the result of action i)
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]);
    expect(layout).not.toBe(start);
  });
});
