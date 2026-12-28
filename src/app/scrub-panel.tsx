import { mountable } from "./needs.ts";

export const scrubPanel = mountable({
  name: "Scrub",
  needs: ["motion"],
  component: ({ motion }) => {
    const degrees = ((motion.angleRad.value * 180) / Math.PI).toFixed(1);
    return (
      <div class="scrub">
        <input
          type="range"
          aria-label="Wave generator angle"
          min="0"
          max="360"
          step="0.1"
          value={degrees}
          onInput={(event) => {
            motion.angleRad.value = event.currentTarget.valueAsNumber * (Math.PI / 180);
          }}
        />
        <output>{`${degrees}°`}</output>
      </div>
    );
  },
});
