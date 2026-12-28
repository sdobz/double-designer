import { mountable } from "./needs.ts";

export const sliderPanel = mountable({
  name: "Slider",
  needs: ["slider"],
  component: ({ slider }) => {
    const decimals = Math.max(0, -Math.floor(Math.log10(slider.step)));
    const shown = slider.value.value.toFixed(decimals);
    return (
      <div class="slider">
        <span aria-hidden="true">{slider.label}</span>
        <input
          type="range"
          aria-label={slider.label}
          min={slider.min}
          max={slider.max}
          step={slider.step}
          value={shown}
          onInput={(event) => {
            slider.value.value = event.currentTarget.valueAsNumber;
          }}
        />
        <output>{`${shown}${slider.unit}`}</output>
      </div>
    );
  },
});
