(() => {
  const form = document.forms.namedItem("waitlist");
  const fields = form.querySelector(".fields");
  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector(".form-status");
  const liveSignup = form.querySelector(".live-signup");
  const liveSite = ["https://sourcehub.news", "https://www.sourcehub.news"].includes(location.origin);
  const inputs = [form.elements.namedItem("email")];
  const messages = {
    email: "Enter a complete email address."
  };

  form.noValidate = true;

  function clearError(input) {
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
  }

  function validate() {
    inputs.forEach(clearError);
    for (const input of inputs) {
      input.value = input.value.trim();
      if (!input.validity.valid) {
        status.textContent = messages[input.name];
        input.setAttribute("aria-invalid", "true");
        input.setAttribute("aria-describedby", status.id);
        input.focus();
        return false;
      }
    }
    return true;
  }

  async function post(path, type, body) {
    try {
      return await fetch(path, {
        method: "POST",
        headers: { "Content-Type": type },
        body,
        signal: AbortSignal.timeout(12000)
      });
    } catch {
      return null;
    }
  }

  async function saveSignup(data) {
    if (!["http:", "https:"].includes(location.protocol)) return false;

    const response = await post("/api/waitlist", "application/json", JSON.stringify({
      email: data.get("email"),
      company: data.get("bot-field")
    }));
    if (response?.status === 204) return true;
    if (response?.ok && response.headers.get("Content-Type")?.includes("application/json")) {
      const result = await response.json().catch(() => null);
      if (result?.ok === true || result?.success === true) return true;
    }

    // Netlify removes data-netlify when it registers a form during deployment.
    // A generic static preview can return its homepage for *every* POST.
    if (!liveSite && form.hasAttribute("data-netlify")) return false;
    const backup = await post("/", "application/x-www-form-urlencoded", new URLSearchParams(data).toString());
    return backup?.ok === true;
  }

  form.addEventListener("input", event => {
    if (event.target.hasAttribute("aria-invalid")) {
      clearError(event.target);
      status.textContent = "";
    }
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (button.disabled || form.hasAttribute("data-complete")) return;
    liveSignup.hidden = true;
    if (!validate()) return;

    const data = new FormData(form);
    button.disabled = true;
    inputs.forEach(input => { input.readOnly = true; });
    button.firstChild.textContent = "Sending… ";
    status.textContent = "Sending your signup…";
    const saved = await saveSignup(data);

    if (saved) {
      form.setAttribute("data-complete", "");
      fields.hidden = true;
      status.textContent = "You’re on the list. We’ll write when The Source is live.";
      status.focus({ preventScroll: true });
      return;
    }

    button.disabled = false;
    inputs.forEach(input => { input.readOnly = false; });
    button.firstChild.textContent = "Send ";
    status.textContent = liveSite
      ? "We couldn’t save your signup. Please try again."
      : "We couldn’t save your signup here. Try again or use the live waitlist.";
    liveSignup.hidden = liveSite;
  });
})();
