(() => {
  // Right-clicking the masthead logo is the conventional shortcut to a brand kit.
  const logo = document.querySelector(".masthead .wordmark");
  const onBrandPage = document.body.classList.contains("brand-page");
  logo?.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    if (!onBrandPage) location.href = "brand.html";
  });

  const status = document.querySelector(".copy-status");
  document.querySelectorAll(".swatches button").forEach((swatch) => {
    swatch.addEventListener("click", async () => {
      const hex = swatch.dataset.hex.toUpperCase();
      try {
        await navigator.clipboard.writeText(hex);
        status.textContent = `Copied ${hex}.`;
      } catch {
        status.textContent = `Copy ${hex} from the swatch.`;
      }
    });
  });
})();
