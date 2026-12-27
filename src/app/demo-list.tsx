import { mountable } from "./needs.ts";

export const demoListPanel = mountable({
  name: "DemoList",
  needs: ["demos", "openDemo"],
  component: ({ demos, openDemo }) => (
    <>
      {demos.map((demo) => (
        <button type="button" onClick={() => openDemo(demo)}>
          {demo.name}
        </button>
      ))}
    </>
  ),
});
