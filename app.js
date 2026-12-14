(() => {
  const header = document.querySelector("[data-header]");
  const menu = document.getElementById("mobile-menu");
  const toggle = document.querySelector(".menu-button");
  const toggleLabel = toggle?.querySelector(".sr-only");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Sticky navigation, keyboard-safe mobile menu and a small scroll state.
  const setMenu = (open, restoreFocus = false) => {
    if (!menu || !toggle) return;
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (toggleLabel) toggleLabel.textContent = open ? "Close menu" : "Open menu";
    header?.classList.toggle("menu-open", open);
    document.body.classList.toggle("menu-open", open);
    if (open) requestAnimationFrame(() => menu.querySelector("a")?.focus());
    else if (restoreFocus) toggle.focus();
  };

  toggle?.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
  menu?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle?.getAttribute("aria-expanded") === "true") setMenu(false, true);
    if (event.key !== "Tab" || toggle?.getAttribute("aria-expanded") !== "true" || !menu || !toggle) return;
    const focusables = [toggle, ...menu.querySelectorAll("a, button")].filter((item) => !item.hasAttribute("disabled"));
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 760 && toggle?.getAttribute("aria-expanded") === "true") setMenu(false);
  });
  let scrollPending = false;
  const updateHeader = () => {
    if (!scrollPending) {
      scrollPending = true;
      requestAnimationFrame(() => {
        header?.classList.toggle("is-scrolled", window.scrollY > 8);
        scrollPending = false;
      });
    }
  };
  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();

  // Reveal content without shifting layout; leave it visible if the API is absent.
  if (!reducedMotion && "IntersectionObserver" in window) {
    const revealItems = document.querySelectorAll(".feature-detail, .plugin-card, .screen-card, .download-card, .theme-card, .rv-collection, .rv-answer-list article");
    revealItems.forEach((item) => item.classList.add("will-reveal"));
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -36px 0px", threshold: 0.06 });
    revealItems.forEach((item) => revealObserver.observe(item));
  }

  // Release metadata comes from each repository's latest published GitHub release.
  const repositories = { windows: "app", android: "android", ios: "ios" };
  const releaseCacheKey = "redvern.latest-releases.v5";
  const cacheLifetime = 30 * 60 * 1000;
  const retryDelay = 5 * 60 * 1000;
  const releaseStatus = document.querySelector("[data-release-status]");
  const latestReleaseUrl = (repo) => `https://github.com/Redvern/${repo}/releases/latest`;
  const formatSize = (bytes) => {
    if (!Number.isFinite(bytes) || bytes <= 0) return "Size unavailable";
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };
  const formatDate = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  };
  const setText = (attribute, key, value) => {
    document.querySelectorAll(`[${attribute}="${key}"]`).forEach((element) => { element.textContent = value; });
  };
  const setReleaseStatus = (message, state = "info") => {
    if (!releaseStatus) return;
    releaseStatus.textContent = message;
    releaseStatus.dataset.state = state;
  };
  const readCache = () => {
    try {
      const value = JSON.parse(localStorage.getItem(releaseCacheKey) || "null");
      if (!value || typeof value !== "object" || !value.releases || typeof value.releases !== "object") return null;
      return value;
    } catch { return null; }
  };
  const isReleaseUrl = (url, repo, kind = "download") => {
    if (typeof url !== "string") return false;
    try {
      const parsed = new URL(url);
      return parsed.protocol === "https:" && parsed.hostname === "github.com" &&
        (kind === "tag"
          ? parsed.pathname.startsWith(`/Redvern/${repo}/releases/tag/`)
          : parsed.pathname.startsWith(`/Redvern/${repo}/releases/download/`));
    } catch { return false; }
  };
  const isAsset = (asset, repo) => asset && typeof asset.name === "string" &&
    Number.isFinite(asset.size) && typeof asset.url === "string" && isReleaseUrl(asset.url, repo);
  const validCachedRelease = (value, repo) => value && typeof value.version === "string" &&
    typeof value.publishedAt === "string" && isReleaseUrl(value.releaseUrl, repo, "tag");

  const renderRelease = (platform, release) => {
    const repo = platform === "browser" ? repositories.windows : repositories[platform];
    if (!validCachedRelease(release, repo)) return false;
    setText("data-release-version", platform, release.version);
    setText("data-release-date", platform, formatDate(release.publishedAt));

    if (platform === "browser") {
      const fallBack = release.releaseUrl;
      const browserAssets = release.browser ?? {};
      for (const [key, asset] of Object.entries(browserAssets)) {
        const link = document.querySelector(`[data-download="${key}"]`);
        if (!link) continue;
        link.href = isAsset(asset, "app") ? asset.url : fallBack;
        link.setAttribute("aria-label", isAsset(asset, "app") ? `${key === "userscript" ? "Userscript" : "Browser extension"}, ${asset.name}, ${formatSize(asset.size)}` : `View the latest Windows release for ${key}`);
        setText("data-release-size", key, isAsset(asset, "app") ? formatSize(asset.size) : "View release");
      }
      setText("data-release-note", platform, "Browser assets from the Windows release");
      return true;
    }

    const card = document.querySelector(`[data-release-card="${platform}"]`);
    const asset = isAsset(release.asset, repo) ? release.asset : null;
    if (card) {
      card.href = asset ? asset.url : release.releaseUrl;
      card.removeAttribute("aria-disabled");
      card.removeAttribute("tabindex");
      card.target = "_blank";
      card.rel = "noopener";
    }
    setText("data-release-file", platform, asset ? asset.name : "No supported download in this release");
    setText("data-release-action", platform, asset ? (platform === "ios" ? "Download IPA" : "Download") : "View release");
    const signing = { windows: "Unsigned", android: "Debug-signed / sideload", ios: "Unsigned IPA / iOS 17+ / sideload" }[platform];
    setText("data-release-note", platform, asset ? `${signing} / ${formatSize(asset.size)}` : "No matching package found; see GitHub release");
    if (release.change) setText("data-release-change", platform, release.change);
    return Boolean(asset);
  };

  const pickAsset = (assets, patterns, repo) => {
    const candidates = assets.filter((asset) => asset && typeof asset.name === "string" && Number.isFinite(asset.size) &&
      typeof asset.browser_download_url === "string" && isReleaseUrl(asset.browser_download_url, repo));
    for (const pattern of patterns) {
      const matches = candidates.filter((asset) => pattern.test(asset.name));
      if (matches.length === 1) {
        const match = matches[0];
        return { name: match.name, size: match.size, url: match.browser_download_url };
      }
    }
    return null;
  };
  const cleanReleaseText = (body) => {
    const lines = String(body ?? "").split(/\r?\n/).map((line) => line.trim());
    const line = lines.find((item) => item && !/^#/.test(item) && !/^[-*+]\s+/.test(item) && !/^\*\*[^*]+\*\*$/.test(item));
    return (line || "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*_`]/g, "").replace(/\s+/g, " ").trim().slice(0, 160);
  };
  const fetchRelease = async (platform, repo) => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch(`https://api.github.com/repos/Redvern/${repo}/releases/latest`, {
        headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
      const release = await response.json();
      if (!release || release.draft || release.prerelease || typeof release.tag_name !== "string" ||
          !Array.isArray(release.assets) || !isReleaseUrl(release.html_url, repo, "tag") || typeof release.published_at !== "string") {
        throw new Error("GitHub returned an incomplete release");
      }
      const version = release.tag_name.replace(/^v/i, "").trim();
      if (!version) throw new Error("Release tag is empty");
      const releaseAssets = release.assets.filter((item) => item && typeof item.name === "string");
      let asset = null;
      if (platform === "windows") {
        const escapedVersion = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        asset = pickAsset(releaseAssets.filter((item) => !/(debug|portable|test|symbols?)/i.test(item.name)), [new RegExp(`^Redvern-Setup-${escapedVersion}\\.exe$`, "i"), /^Redvern-Setup-[\w.-]+\.exe$/i], repo);
      }
      if (platform === "android") asset = pickAsset(releaseAssets.filter((item) => !/(debug|test|symbols?|source)/i.test(item.name)), [/^Redvern\.apk$/i, /^[\w.-]+\.apk$/i], repo);
      if (platform === "ios") asset = pickAsset(releaseAssets.filter((item) => !/(debug|test|symbols?|source)/i.test(item.name)), [/^Redvern-unsigned\.ipa$/i, /^[\w.-]+\.ipa$/i], repo);
      const browser = platform === "windows" ? {
        userscript: pickAsset(releaseAssets, [/^Redvern\.user\.js$/i], repo),
        extension: pickAsset(releaseAssets, [/^redvern[-.]extension\.zip$/i, /^extension\.zip$/i], repo),
      } : null;
      return {
        version,
        releaseUrl: release.html_url,
        publishedAt: release.published_at,
        name: typeof release.name === "string" ? release.name : "",
        change: cleanReleaseText(release.body),
        asset,
        browser,
      };
    } finally { window.clearTimeout(timeout); }
  };

  const releaseCards = document.querySelectorAll("[data-release-card]");
  if (releaseCards.length || document.querySelector("[data-release-version]")) {
    const cached = readCache();
    const releases = cached?.releases ?? {};
    let anyCached = false;
    for (const [platform, repo] of Object.entries(repositories)) {
      if (validCachedRelease(releases[platform], repo)) { renderRelease(platform, releases[platform]); anyCached = true; }
    }
    const browserRendered = validCachedRelease(releases.windows, repositories.windows) && renderRelease("browser", releases.windows);
    const age = cached && Number.isFinite(cached.savedAt) ? Date.now() - cached.savedAt : Infinity;
    const completeCache = Object.entries(repositories).every(([platform, repo]) => validCachedRelease(releases[platform], repo));
    const fresh = completeCache && age >= 0 && age < cacheLifetime;
    const waitingToRetry = Number.isFinite(cached?.retryAfter) && cached.retryAfter > Date.now();

    if (fresh) {
      setReleaseStatus(`Release details refreshed ${formatDate(new Date(cached.savedAt).toISOString())}.`, "success");
    } else if (waitingToRetry) {
      setReleaseStatus(anyCached ? "Showing saved release details; GitHub could not be reached just now." : "Release details are temporarily unavailable. Use the GitHub release links below.", anyCached ? "warning" : "error");
    } else {
      setReleaseStatus("Checking GitHub for the latest releases…", "loading");
      Promise.allSettled(Object.entries(repositories).map(async ([platform, repo]) => [platform, await fetchRelease(platform, repo)]))
        .then((results) => {
          const next = { ...releases };
          let successes = 0;
          for (let index = 0; index < results.length; index += 1) {
            const result = results[index];
            const [platform] = Object.entries(repositories)[index];
            if (result.status === "fulfilled") {
              const [key, data] = result.value;
              next[key] = data;
              renderRelease(key, data);
              successes += 1;
            } else if (!validCachedRelease(next[platform], repositories[platform])) {
              setText("data-release-version", platform, "Unavailable");
              setText("data-release-date", platform, "Not available");
              setText("data-release-file", platform, "Open GitHub for release details");
              setText("data-release-note", platform, "GitHub could not be reached");
              setText("data-release-action", platform, "View release");
              const card = document.querySelector(`[data-release-card="${platform}"]`);
              if (card) { card.href = latestReleaseUrl(repositories[platform]); card.target = "_blank"; card.rel = "noopener"; }
            }
          }
          if (validCachedRelease(next.windows, repositories.windows)) renderRelease("browser", next.windows);
          try {
            localStorage.setItem(releaseCacheKey, JSON.stringify({
              savedAt: successes === Object.keys(repositories).length ? Date.now() : (cached?.savedAt ?? 0),
              retryAfter: successes === Object.keys(repositories).length ? 0 : Date.now() + retryDelay,
              releases: next,
            }));
          } catch { /* Release cards still work when browser storage is unavailable. */ }
          setReleaseStatus(successes === Object.keys(repositories).length
            ? "Latest versions and release files loaded from GitHub."
            : anyCached || successes > 0
              ? "Some release details could not be refreshed; saved details are shown where available."
              : "GitHub is temporarily unavailable. The links below open each platform’s release page.",
          successes === Object.keys(repositories).length ? "success" : successes > 0 || anyCached ? "warning" : "error");
        });
    }
    if (validCachedRelease(releases.windows, repositories.windows)) renderRelease("browser", releases.windows);
    else if (!browserRendered) {
      setText("data-release-version", "browser", "See Windows release");
      setText("data-release-date", "browser", "Details on GitHub");
      setText("data-release-size", "userscript", "View release");
      setText("data-release-size", "extension", "View release");
    }
  }

  // Plugin search includes every visible label/tag, with a generated category filter.
  const pluginControls = document.querySelector("[data-plugin-controls]");
  const pluginGrid = document.getElementById("plugin-grid");
  if (pluginControls && pluginGrid) {
    const search = pluginControls.querySelector("#plugin-search");
    const stateInputs = [...pluginControls.querySelectorAll('input[name="plugin-state"]')];
    const categorySelect = pluginControls.querySelector("[data-plugin-category]");
    const count = pluginControls.querySelector("[data-plugin-count]");
    const empty = pluginGrid.querySelector("[data-plugin-empty]");
    const clearButtons = document.querySelectorAll("[data-plugin-clear]");
    const cards = [...pluginGrid.querySelectorAll("[data-plugin-card]")];
    const categories = [...new Set(cards.flatMap((card) => [...card.querySelectorAll(".plugin-tag")].map((tag) => tag.textContent.trim())).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    if (categorySelect) categories.forEach((category) => {
      const option = document.createElement("option"); option.value = category; option.textContent = category; categorySelect.append(option);
    });
    pluginControls.hidden = false;
    const applyFilter = () => {
      const query = search?.value.trim().toLocaleLowerCase() ?? "";
      const state = stateInputs.find((input) => input.checked)?.value ?? "all";
      const category = categorySelect?.value ?? "all";
      let shown = 0;
      for (const card of cards) {
        const contents = (card.textContent ?? "").toLocaleLowerCase();
        const hasCategory = category === "all" || [...card.querySelectorAll(".plugin-tag")].some((tag) => tag.textContent.trim() === category);
        const visible = (!query || contents.includes(query)) && (state === "all" || card.dataset.status === state) && hasCategory;
        card.hidden = !visible;
        if (visible) shown += 1;
      }
      const active = Boolean(query) || state !== "all" || category !== "all";
      if (count) count.textContent = active ? `${shown} of ${cards.length} plugins` : `${cards.length} plugins`;
      if (empty) empty.hidden = shown !== 0;
      clearButtons.forEach((button) => { button.hidden = !active; });
    };
    search?.addEventListener("input", applyFilter);
    categorySelect?.addEventListener("change", applyFilter);
    stateInputs.forEach((input) => input.addEventListener("change", applyFilter));
    clearButtons.forEach((button) => button.addEventListener("click", () => {
      if (search) search.value = "";
      if (categorySelect) categorySelect.value = "all";
      stateInputs.forEach((input) => { input.checked = input.value === "all"; });
      applyFilter(); search?.focus();
    }));
    applyFilter();
  }

  // Native dialog lightbox: full, uncropped screenshot with keyboard Escape support.
  const screenImages = document.querySelectorAll(".screen-card img");
  if (screenImages.length && "HTMLDialogElement" in window) {
    const dialog = document.createElement("dialog");
    dialog.className = "screen-lightbox";
    dialog.setAttribute("aria-label", "Screenshot preview");
    dialog.innerHTML = '<button class="screen-lightbox-close" type="button" aria-label="Close screenshot">Close <span aria-hidden="true">×</span></button><figure><img alt=""><figcaption></figcaption></figure>';
    document.body.append(dialog);
    const preview = dialog.querySelector("img");
    const caption = dialog.querySelector("figcaption");
    const close = dialog.querySelector("button");
    let opener = null;
    const openImage = (image) => {
      opener = image;
      preview.src = image.currentSrc || image.src;
      preview.alt = image.alt;
      caption.textContent = image.closest("figure")?.querySelector(".screen-caption")?.textContent.trim() || image.alt;
      dialog.showModal();
      close.focus();
    };
    screenImages.forEach((image) => {
      const button = document.createElement("button");
      button.type = "button"; button.className = "screen-image-button";
      button.setAttribute("aria-label", `Open larger screenshot: ${image.alt}`);
      image.before(button); button.append(image);
      button.addEventListener("click", () => openImage(image));
    });
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener("close", () => opener?.focus());
  }

  document.querySelectorAll("[data-year]").forEach((element) => { element.textContent = String(new Date().getFullYear()); });
})();
