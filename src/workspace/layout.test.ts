import { describe, expect, it } from "vitest";
import { canToggle, initialLayout, reduceLayout, type Layout, type LayoutAction } from "./layout.ts";
import type { Study } from "./study.ts";

function stubStudy(name: string): Study {
  return { name, createShape: () => { throw new Error("not needed by the reducer"); } };
}

const studyA = stubStudy("A");
const studyB = stubStudy("B");

describe("canToggle", () => {
  it("the root can't collapse while alone", () => {
    expect(canToggle(initialLayout, "studies")).toBe(false);
    expect(canToggle(initialLayout, "study")).toBe(false);
  });

  it("either column collapses from the split", () => {
    const split: Layout = { study: studyA, collapsed: null };
    expect(canToggle(split, "studies")).toBe(true);
    expect(canToggle(split, "study")).toBe(true);
  });

  it("once one column is collapsed, the other can't be", () => {
    const studiesGone: Layout = { study: studyA, collapsed: "studies" };
    expect(canToggle(studiesGone, "studies")).toBe(true);
    expect(canToggle(studiesGone, "study")).toBe(false);

    const studyGone: Layout = { study: studyA, collapsed: "study" };
    expect(canToggle(studyGone, "studies")).toBe(false);
    expect(canToggle(studyGone, "study")).toBe(true);
  });
});

describe("reduceLayout", () => {
  it("opening the first study collapses the studies column", () => {
    const opened = reduceLayout(initialLayout, { kind: "openStudy", study: studyA });
    expect(opened).toEqual({ study: studyA, collapsed: "studies" });
  });

  it("toggling a collapsed column expands it", () => {
    const collapsed: Layout = { study: studyA, collapsed: "studies" };
    const expanded = reduceLayout(collapsed, { kind: "toggle", column: "studies" });
    expect(expanded).toEqual({ study: studyA, collapsed: null });
  });

  it("toggling a visible column from the split collapses it, and then the other can't", () => {
    const split: Layout = { study: studyA, collapsed: null };
    const studyGone = reduceLayout(split, { kind: "toggle", column: "study" });
    expect(studyGone).toEqual({ study: studyA, collapsed: "study" });
    expect(canToggle(studyGone, "studies")).toBe(false);

    const studiesGone = reduceLayout(split, { kind: "toggle", column: "studies" });
    expect(studiesGone).toEqual({ study: studyA, collapsed: "studies" });
    expect(canToggle(studiesGone, "study")).toBe(false);
  });

  it("toggling a column that can't collapse changes nothing", () => {
    const unchanged = reduceLayout(initialLayout, { kind: "toggle", column: "studies" });
    expect(unchanged).toBe(initialLayout);
  });

  it("opening another study from the split keeps the split", () => {
    const split: Layout = { study: studyA, collapsed: null };
    const swapped = reduceLayout(split, { kind: "openStudy", study: studyB });
    expect(swapped).toEqual({ study: studyB, collapsed: null });
  });

  it("opening a study while the study column is collapsed expands it", () => {
    const collapsed: Layout = { study: studyA, collapsed: "study" };
    const swapped = reduceLayout(collapsed, { kind: "openStudy", study: studyB });
    expect(swapped).toEqual({ study: studyB, collapsed: null });
  });

  it("never changes the previous layout", () => {
    const start: Layout = { study: studyA, collapsed: null };
    const actions: LayoutAction[] = [
      { kind: "openStudy", study: studyB },
      { kind: "toggle", column: "studies" },
      { kind: "toggle", column: "studies" },
    ];
    // snapshot what the reducer is given, before each call, then compare after all calls
    const seen: Layout[] = [];
    const snapshots: { study: Study | null; collapsed: string | null }[] = [];
    let layout = start;
    for (const action of actions) {
      seen.push(layout);
      snapshots.push({ study: layout.study, collapsed: layout.collapsed });
      layout = reduceLayout(layout, action);
    }
    seen.forEach((l, i) => expect({ study: l.study, collapsed: l.collapsed }).toEqual(snapshots[i]));
    expect(start).toEqual({ study: studyA, collapsed: null });
    // and a change always yields a new object (seen[i+1] is the result of action i)
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]);
    expect(layout).not.toBe(start);
  });
});
