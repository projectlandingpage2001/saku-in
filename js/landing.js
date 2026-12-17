(() => {
  const loader = document.querySelector("#pageLoader");
  if (loader) {
    const startedAt = performance.now();
    let dismissed = false;
    const dismissLoader = () => {
      if (dismissed) return;
      dismissed = true;
      const minimumDuration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 250 : 550;
      const remaining = Math.max(0, minimumDuration - (performance.now() - startedAt));
      window.setTimeout(() => {
        loader.classList.add("is-hidden");
        loader.setAttribute("aria-hidden", "true");
        window.setTimeout(() => loader.remove(), 450);
      }, remaining);
    };

    if (document.readyState === "complete") dismissLoader();
    else window.addEventListener("load", dismissLoader, { once: true });
    window.setTimeout(dismissLoader, 1800);
  }

  const toggle = document.querySelector("#landingThemeToggle");
  const body = document.body;
  const themeKey = "sakuin-theme";

  function updateThemeButton() {
    const dark = body.classList.contains("dark");
    toggle.innerHTML = dark
      ? '<i class="fa-solid fa-sun" aria-hidden="true"></i>'
      : '<i class="fa-solid fa-moon" aria-hidden="true"></i>';
    const label = dark ? "Aktifkan mode terang" : "Aktifkan mode gelap";
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  }

  if (localStorage.getItem(themeKey) === "dark") body.classList.add("dark");
  updateThemeButton();

  toggle.addEventListener("click", () => {
    const dark = body.classList.toggle("dark");
    localStorage.setItem(themeKey, dark ? "dark" : "light");
    updateThemeButton();
  });

})();
