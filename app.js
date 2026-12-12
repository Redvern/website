(() => {
  const header = document.querySelector("[data-header]");
  const menu = document.getElementById("mobile-menu");
  const toggle = document.querySelector(".menu-button");
  const toggleLabel = toggle?.querySelector(".sr-only");

  const setMenu = (open, restoreFocus = false) => {
    if (!menu || !toggle || !toggleLabel) return;
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggleLabel.textContent = open ? "close menu" : "open menu";
    header?.classList.toggle("menu-open", open);
    document.body.classList.toggle("menu-open", open);
    if (open) {
      requestAnimationFrame(() => menu.querySelector("a")?.focus());
    } else if (restoreFocus) {
      toggle.focus();
    }
  };

  toggle?.addEventListener("click", () => {
    setMenu(toggle.getAttribute("aria-expanded") !== "true");
  });

  const focusables = () =>
    [toggle, ...menu.querySelectorAll("a, button")].filter((item) => item && !item.hasAttribute("disabled"));

  menu?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      setMenu(false);
      const href = link.getAttribute("href") || "";
      if (!href.startsWith("#")) return;
      const target = document.querySelector(href);
      if (target) target.focus({ preventScroll: true });
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || toggle?.getAttribute("aria-expanded") !== "true") return;
    const items = focusables();
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle?.getAttribute("aria-expanded") === "true") {
      setMenu(false, true);
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 760 && toggle?.getAttribute("aria-expanded") === "true") {
      setMenu(false);
    }
  });

  const pluginFilter = document.querySelector("[data-plugin-controls]");
  const pluginGrid = document.getElementById("plugin-grid");

  if (pluginFilter && pluginGrid) {
    const pluginSearch = pluginFilter.querySelector("#plugin-search");
    const stateInputs = [...pluginFilter.querySelectorAll('input[name="plugin-state"]')];
    const pluginCount = pluginFilter.querySelector("[data-plugin-count]");
    const pluginEmpty = pluginGrid.querySelector("[data-plugin-empty]");
    const clearButtons = document.querySelectorAll("[data-plugin-clear]");
    const pluginCards = [...pluginGrid.querySelectorAll("[data-plugin-card]")];
    const total = pluginCards.length;

    pluginFilter.hidden = false;

    const applyPluginFilter = () => {
      const query = pluginSearch.value.trim().toLowerCase();
      const state = stateInputs.find((input) => input.checked)?.value ?? "all";
      let shown = 0;

      for (const card of pluginCards) {
        const text = (card.textContent ?? "").toLowerCase();
        const matchesText = !query || text.includes(query);
        const matchesState = state === "all" || card.dataset.status === state;
        const visible = matchesText && matchesState;
        card.hidden = !visible;
        if (visible) shown += 1;
      }

      const active = Boolean(query) || state !== "all";
      pluginCount.textContent = active ? `${shown} of ${total} plugins` : `${total} plugins`;
      pluginEmpty.hidden = shown !== 0;
      clearButtons.forEach((button) => {
        button.hidden = !active;
      });
    };

    pluginSearch.addEventListener("input", applyPluginFilter);
    stateInputs.forEach((input) => input.addEventListener("change", applyPluginFilter));
    clearButtons.forEach((button) => {
      button.addEventListener("click", () => {
        pluginSearch.value = "";
        stateInputs.forEach((input) => {
          input.checked = input.value === "all";
        });
        applyPluginFilter();
        pluginSearch.focus();
      });
    });

    applyPluginFilter();
  }

  document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });
})();
