(() => {
  const header = document.querySelector("[data-header]");
  const menu = document.getElementById("mobile-menu");
  const toggle = document.querySelector(".menu-button");
  const toggleLabel = toggle?.querySelector(".sr-only");

  const onScroll = () => {
    header?.classList.toggle("is-scrolled", window.scrollY > 8);
  };

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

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
      const target = document.querySelector(link.getAttribute("href"));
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

  document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });
})();
