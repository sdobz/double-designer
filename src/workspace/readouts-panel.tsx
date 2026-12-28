import { mountable } from "./needs.ts";

export const readoutsPanel = mountable({
  name: "Readouts",
  needs: ["readouts"],
  component: ({ readouts }) => (
    <dl class="readouts" aria-label="Readouts">
      {readouts.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  ),
});
