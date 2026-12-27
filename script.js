(() => {
  "use strict";
  const artwork = document.getElementById("artwork");
  const orb = document.getElementById("orb");
  const slider = document.getElementById("opacity");
  const output = document.getElementById("opacity-value");
  const swatches = [...document.querySelectorAll("[data-color]")];
  const reset = document.getElementById("reset");
  function setColor(button) {
    artwork.style.setProperty("--demo-accent", button.dataset.color);
    for (const item of swatches) item.setAttribute("aria-pressed", String(item === button));
  }
  function setOpacity() {
    const value = Math.max(0, Math.min(100, Number(slider.value)));
    orb.style.opacity = String(value / 100);
    output.value = value + "%";
  }
  for (const button of swatches) button.addEventListener("click", () => setColor(button));
  slider.addEventListener("input", setOpacity);
  reset.addEventListener("click", () => {
    setColor(swatches[0]);
    slider.value = "100";
    setOpacity();
  });
  setColor(swatches[0]);
  setOpacity();
})();