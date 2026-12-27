import type { Demo } from "./demo.ts";

// Which columns exist, and which one is collapsed. At most one is, so both never can be.
export type ColumnId = "demos" | "demo";
export interface Layout {
  readonly demo: Demo | null;
  readonly collapsed: ColumnId | null;
}
export type LayoutAction = { kind: "openDemo"; demo: Demo } | { kind: "toggle"; column: ColumnId };

export const initialLayout: Layout = { demo: null, collapsed: null };

export function canToggle(layout: Layout, column: ColumnId): boolean {
  if (layout.collapsed === column) return true;
  return layout.demo !== null && layout.collapsed === null;
}

export function reduceLayout(layout: Layout, action: LayoutAction): Layout {
  if (action.kind === "openDemo") {
    if (layout.demo === null) return { demo: action.demo, collapsed: "demos" };
    return { demo: action.demo, collapsed: layout.collapsed === "demo" ? null : layout.collapsed };
  }
  if (!canToggle(layout, action.column)) return layout;
  return { ...layout, collapsed: layout.collapsed === action.column ? null : action.column };
}
