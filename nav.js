// Floating masthead: becomes a pill once the page scrolls; on phones the pill opens into the menu.
(() => {
  const header = document.querySelector(".masthead-float");
  if (!header) return;
  const button = header.querySelector(".menu-toggle");
  const phone = matchMedia("(max-width: 45.999rem)");

  const update = () => header.classList.toggle("is-pill", scrollY > 24);
  addEventListener("scroll", update, { passive: true });
  update();

  const setOpen = (open) => {
    header.classList.toggle("menu-open", open);
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.documentElement.classList.toggle("menu-locked", open);
  };
  button.hidden = false;
  header.classList.add("has-menu");
  button.addEventListener("click", () => setOpen(!header.classList.contains("menu-open")));
  header.addEventListener("click", (event) => { if (event.target.closest("a")) setOpen(false); });
  addEventListener("keydown", (event) => {
    if (event.key === "Escape" && header.classList.contains("menu-open")) {
      setOpen(false);
      button.focus();
    }
  });
  phone.addEventListener("change", () => setOpen(false));
})();
