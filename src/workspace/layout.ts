import type { Study } from "./study.ts";

// Which columns exist, and which one is collapsed. At most one is, so both never can be.
export type ColumnId = "studies" | "study";
export interface Layout {
  readonly study: Study | null;
  readonly collapsed: ColumnId | null;
}
export type LayoutAction = { kind: "openStudy"; study: Study } | { kind: "toggle"; column: ColumnId };

export const initialLayout: Layout = { study: null, collapsed: null };

export function canToggle(layout: Layout, column: ColumnId): boolean {
  if (layout.collapsed === column) return true;
  return layout.study !== null && layout.collapsed === null;
}

export function reduceLayout(layout: Layout, action: LayoutAction): Layout {
  if (action.kind === "openStudy") {
    if (layout.study === null) return { study: action.study, collapsed: "studies" };
    return { study: action.study, collapsed: layout.collapsed === "study" ? null : layout.collapsed };
  }
  if (!canToggle(layout, action.column)) return layout;
  return { ...layout, collapsed: layout.collapsed === action.column ? null : action.column };
}
