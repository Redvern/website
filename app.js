(() => {
  document.documentElement.classList.add("js");

  const header = document.querySelector("[data-header]");
  const menu = document.getElementById("mobile-menu");
  const toggle = document.querySelector(".menu-button");
  const toggleLabel = toggle?.querySelector(".sr-only");
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const onScroll = () => {
    header?.classList.toggle("is-scrolled", window.scrollY > 8);
  };

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const setMenu = (open, restoreFocus = false) => {
    if (!menu || !toggle || !toggleLabel) return;
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggleLabel.textContent = open ? "Close menu" : "Open menu";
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

  menu?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
  });

  menu?.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const items = [...menu.querySelectorAll("a, button")].filter((item) => !item.hasAttribute("disabled"));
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

  const reveal = document.querySelectorAll("[data-reveal]");

  if (!prefersReduced && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

    reveal.forEach((element) => observer.observe(element));
  } else {
    reveal.forEach((element) => element.classList.add("is-visible"));
  }

  document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });
})();
