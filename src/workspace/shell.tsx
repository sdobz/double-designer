import { useLayoutEffect, useMemo, useReducer, useRef } from "preact/hooks";
import type { ComponentChildren, JSX } from "preact";
import { Mount, Provide } from "./context.tsx";
import type { Study } from "./study.ts";
import { studyListPanel } from "./study-list.tsx";
import { canToggle, initialLayout, reduceLayout } from "./layout.ts";
import { mountable } from "./needs.ts";
import { scrubPanel } from "./slider.tsx";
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

function studyWorkspace(props: { study: Study }): JSX.Element {
  const shape = useMemo(() => props.study.createShape(), [props.study]);
  const motion = shape.motion;
  return (
    <Provide values={{ shape, motion }}>
      <div class="study">
        <div class="views">
          <Mount item={viewportPanel} />
          {motion !== undefined && <Mount item={toothPanel} />}
        </div>
        {motion !== undefined && <Mount item={scrubPanel} />}
      </div>
    </Provide>
  );
}

const studyWorkspaceMount = mountable({
  name: "Study",
  needs: ["study"],
  component: studyWorkspace,
});

export function Shell(props: { studies: readonly Study[] }): JSX.Element {
  const [layout, dispatch] = useReducer(reduceLayout, initialLayout);
  const openStudy = (study: Study) => dispatch({ kind: "openStudy", study });

  return (
    <main>
      <Provide values={{ studies: props.studies, openStudy }}>
        <Column
          title="Design Selection"
          expanded={layout.collapsed !== "studies"}
          canToggle={canToggle(layout, "studies")}
          onToggle={() => dispatch({ kind: "toggle", column: "studies" })}
        >
          <Mount item={studyListPanel} />
        </Column>
        {layout.study !== null && (
          <Column
            title={layout.study.name}
            expanded={layout.collapsed !== "study"}
            canToggle={canToggle(layout, "study")}
            onToggle={() => dispatch({ kind: "toggle", column: "study" })}
          >
            <Provide key={layout.study.name} values={{ study: layout.study }}>
              <Mount item={studyWorkspaceMount} />
            </Provide>
          </Column>
        )}
      </Provide>
    </main>
  );
}
