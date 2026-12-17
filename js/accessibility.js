(() => {
  const storageKey = "sakuin-font-scale";
  const minScale = 0.5;
  const maxScale = 2;
  const fontSizeInput = document.querySelector("[data-font-size-input]");
  let scale = Number(localStorage.getItem(storageKey));
  if (!Number.isFinite(scale) || scale < minScale || scale > maxScale) scale = 1;

  function applyScale() {
    document.documentElement.style.zoom = `${Math.round(scale * 100)}%`;
    if (fontSizeInput && document.activeElement !== fontSizeInput) {
      fontSizeInput.value = String(Math.round(scale * 100));
    }
  }

  function updateScaleFromInput() {
    if (!fontSizeInput) return;
    const percent = Number(fontSizeInput.value);
    if (!Number.isFinite(percent) || fontSizeInput.value.trim() === "" || percent < 50 || percent > 200) return;
    scale = Math.round(percent) / 100;
    localStorage.setItem(storageKey, String(scale));
    document.documentElement.style.zoom = `${Math.round(scale * 100)}%`;
  }

  function normalizeScaleInput() {
    if (!fontSizeInput) return;
    const percent = Number(fontSizeInput.value);
    if (!Number.isFinite(percent) || fontSizeInput.value.trim() === "") {
      fontSizeInput.value = String(Math.round(scale * 100));
      return;
    }
    scale = Math.min(maxScale, Math.max(minScale, Math.round(percent) / 100));
    localStorage.setItem(storageKey, String(scale));
    fontSizeInput.value = String(Math.round(scale * 100));
    applyScale();
  }

  fontSizeInput?.addEventListener("input", updateScaleFromInput);
  fontSizeInput?.addEventListener("change", normalizeScaleInput);
  fontSizeInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") event.preventDefault();
  });
  document.querySelectorAll("[data-font-size-reset]").forEach(button => {
    button.addEventListener("click", () => {
      scale = 1;
      localStorage.setItem(storageKey, "1");
      applyScale();
    });
  });

  const settingsBackdrop = document.querySelector("#fontSettingsBackdrop");
  document.querySelectorAll("[data-open-font-settings]").forEach(button => {
    button.addEventListener("click", () => settingsBackdrop?.classList.remove("hidden"));
  });
  document.querySelectorAll("[data-close-font-settings]").forEach(button => {
    button.addEventListener("click", () => settingsBackdrop?.classList.add("hidden"));
  });
  settingsBackdrop?.addEventListener("click", event => {
    if (event.target === settingsBackdrop) settingsBackdrop.classList.add("hidden");
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") settingsBackdrop?.classList.add("hidden");
  });

  applyScale();
})();
