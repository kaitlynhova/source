// Loaded in the head without defer so the saved theme is applied before first paint.
(() => {
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const paper = { light: "#e9e6df", dark: "#1c1c1a" };

  const saved = () => {
    try {
      const theme = localStorage.getItem("theme");
      return theme in paper ? theme : null;
    } catch {
      return null;
    }
  };
  const apply = (theme) => {
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", paper[theme]);
    document.querySelector(".theme-toggle")?.setAttribute("aria-pressed", theme === "dark");
  };

  apply(saved() ?? (system.matches ? "dark" : "light"));
  system.addEventListener("change", (event) => {
    if (!saved()) apply(event.matches ? "dark" : "light");
  });

  document.addEventListener("DOMContentLoaded", () => {
    const toggle = document.querySelector(".theme-toggle");
    if (!toggle) return;
    toggle.hidden = false;
    apply(root.dataset.theme);
    toggle.addEventListener("click", () => {
      const theme = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("theme", theme); } catch {}
      apply(theme);
    });
  });
})();
