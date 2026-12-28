import { useLayoutEffect, useMemo, useReducer, useRef } from "preact/hooks";
import type { ComponentChildren, JSX } from "preact";
import { Mount, Provide } from "./context.tsx";
import type { Demo } from "./demo.ts";
import { demoListPanel } from "./demo-list.tsx";
import { canToggle, initialLayout, reduceLayout } from "./layout.ts";
import { mountable } from "./needs.ts";
import { scrubPanel } from "./scrub-panel.tsx";
import { toothPanel } from "./tooth-panel.tsx";
import { viewportPanel } from "./viewport-panel.tsx";

function Column(props: {
  title: string;
  expanded: boolean;
  canToggle: boolean;
  onToggle: () => void;
  children: ComponentChildren;
}): JSX.Element {
  const railRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!props.expanded && contentRef.current?.contains(document.activeElement)) {
      railRef.current?.focus();
    }
  }, [props.expanded]);

  return (
    <section class={props.expanded ? "workspace" : "workspace collapsed"} aria-label={props.title}>
      <button
        ref={railRef}
        type="button"
        class="rail"
        aria-expanded={props.expanded}
        disabled={!props.canToggle}
        onClick={props.onToggle}
      >
        {props.title}
      </button>
      <div ref={contentRef} class="content" hidden={!props.expanded}>
        {props.children}
      </div>
    </section>
  );
}

function demoWorkspace(props: { demo: Demo }): JSX.Element {
  const shape = useMemo(() => props.demo.createShape(), [props.demo]);
  const motion = shape.motion;
  return (
    <Provide values={{ shape, motion }}>
      <div class="demo">
        <div class="views">
          <Mount item={viewportPanel} />
          {motion !== undefined && <Mount item={toothPanel} />}
        </div>
        {motion !== undefined && <Mount item={scrubPanel} />}
      </div>
    </Provide>
  );
}

const demoWorkspaceMount = mountable({
  name: "Demo",
  needs: ["demo"],
  component: demoWorkspace,
});

export function Shell(props: { demos: readonly Demo[] }): JSX.Element {
  const [layout, dispatch] = useReducer(reduceLayout, initialLayout);
  const openDemo = (demo: Demo) => dispatch({ kind: "openDemo", demo });

  return (
    <main>
      <Provide values={{ demos: props.demos, openDemo }}>
        <Column
          title="Design Selection"
          expanded={layout.collapsed !== "demos"}
          canToggle={canToggle(layout, "demos")}
          onToggle={() => dispatch({ kind: "toggle", column: "demos" })}
        >
          <Mount item={demoListPanel} />
        </Column>
        {layout.demo !== null && (
          <Column
            title={layout.demo.name}
            expanded={layout.collapsed !== "demo"}
            canToggle={canToggle(layout, "demo")}
            onToggle={() => dispatch({ kind: "toggle", column: "demo" })}
          >
            <Provide key={layout.demo.name} values={{ demo: layout.demo }}>
              <Mount item={demoWorkspaceMount} />
            </Provide>
          </Column>
        )}
      </Provide>
    </main>
  );
}
