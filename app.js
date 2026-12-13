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

  const releaseCards = [...document.querySelectorAll("[data-release-card]")];
  if (releaseCards.length || document.querySelector("[data-release-version]")) {
    const releaseCacheKey = "redvern.latest-releases.v3";
    const cacheLifetime = 15 * 60 * 1000;
    const repositories = {
      windows: "app",
      android: "android",
      ios: "ios",
    };

    const formatSize = (bytes) => {
      if (!Number.isFinite(bytes) || bytes < 0) return "";
      if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const formatDate = (value) => {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return "";
      return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
    };

    const getCachedReleases = () => {
      try {
        const cached = JSON.parse(localStorage.getItem(releaseCacheKey) || "null");
        return cached && typeof cached === "object" ? cached : null;
      } catch {
        return null;
      }
    };

    const setText = (selector, platform, value) => {
      document.querySelectorAll(`[${selector}="${platform}"]`).forEach((element) => {
        element.textContent = value;
      });
    };

    // Every page ships the last known release values in its markup. A failed
    // check leaves them alone: a GitHub rate limit must not blank the page or
    // turn a working download into a dead card.
    const renderRelease = (platform, release) => {
      const card = document.querySelector(`[data-release-card="${platform}"]`);
      const allowedRepo = platform === "browser" ? "app" : repositories[platform];
      const url = platform === "browser" ? release?.releaseUrl : release?.url;
      const validUrl = typeof url === "string" &&
        (platform === "browser"
          ? /^https:\/\/github\.com\/Redvern\/app\/releases\/tag\//i.test(url)
          : new RegExp(`^https://github\\.com/Redvern/${allowedRepo}/releases/download/`, "i").test(url));
      if (!release || typeof release.version !== "string" || !validUrl) return;

      setText("data-release-version", platform, release.version);
      setText("data-release-note", platform, platform === "browser"
        ? "Userscript + extension are in the Windows release"
        : release.note);
      setText("data-release-action", platform, platform === "browser" ? "Release" : release.action);
      if (platform === "browser") {
        for (const [key, asset] of Object.entries(release.browser ?? {})) {
          if (!asset) continue;
          const link = document.querySelector(`[data-download="${key}"]`);
          if (link) link.href = asset.browser_download_url;
          setText("data-release-size", key, formatSize(asset.size));
        }
        const browserDate = formatDate(release.publishedAt);
        if (browserDate) setText("data-release-date", platform, browserDate);
        return;
      }
      setText("data-release-file", platform, release.file);
      if (platform === "windows" && release.change) setText("data-release-change", platform, release.change);
      const date = formatDate(release.publishedAt);
      if (date) setText("data-release-date", platform, date);
      if (!card) return;
      card.href = url;
      card.setAttribute("aria-disabled", "false");
      card.removeAttribute("tabindex");
      if (release.external) {
        card.target = "_blank";
        card.rel = "noopener";
      } else {
        card.removeAttribute("target");
        card.removeAttribute("rel");
      }
    };

    const renderReleases = (releases) => {
      for (const platform of [...Object.keys(repositories), "browser"]) {
        renderRelease(platform, platform === "browser" ? releases.windows : releases[platform]);
      }
    };

    const selectAsset = (assets, platform, version) => {
      const usable = assets.filter((asset) =>
        asset && typeof asset.name === "string" &&
        typeof asset.browser_download_url === "string" &&
        /^https:\/\/github\.com\/Redvern\/(app|android|ios)\/releases\/download\//i.test(asset.browser_download_url)
      );
      if (platform === "windows") {
        const installers = usable.filter((asset) =>
          /^Redvern-Setup-[\w.-]+\.exe$/i.test(asset.name) &&
          !/(portable|debug|test|symbols?)/i.test(asset.name)
        );
        const expectedName = `Redvern-Setup-${version}.exe`.toLowerCase();
        const matchingVersion = installers.find((asset) => asset.name.toLowerCase() === expectedName);
        if (matchingVersion) return matchingVersion;
        return installers.length === 1 ? installers[0] : null;
      }
      const packages = usable.filter((asset) => {
        const extension = platform === "android" ? ".apk" : ".ipa";
        return asset.name.toLowerCase().endsWith(extension) &&
          !/(debug|test|dev|symbols?|source)/i.test(asset.name);
      });
      if (platform === "android") {
        const named = packages.find((asset) => /^Redvern\.apk$/i.test(asset.name));
        return named || (packages.length === 1 ? packages[0] : null);
      }
      const named = packages.find((asset) => /^Redvern-unsigned\.ipa$/i.test(asset.name));
      return named || (packages.length === 1 ? packages[0] : null);
    };

    const fetchRelease = async (platform, repo) => {
      const response = await fetch(`https://api.github.com/repos/Redvern/${repo}/releases/latest`, {
        headers: { Accept: "application/vnd.github+json" },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
      const release = await response.json();
      if (!release || release.draft || release.prerelease || typeof release.tag_name !== "string" ||
          !Array.isArray(release.assets) || typeof release.html_url !== "string") {
        throw new Error("Invalid release response");
      }
      const version = release.tag_name.replace(/^v/i, "");
      if (!version) throw new Error("Release tag has no version");
      const asset = selectAsset(release.assets, platform, version);
      if (!asset) throw new Error("No supported release asset");
      const cleanText = (line) => line
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[*_`]/g, "")
        .replace(/\s+/g, " ")
        .trim();
      const lines = String(release.body ?? "").split(/\r?\n/).map((line) => line.trim());
      const intro = lines.find((line) => line &&
        !/^#/.test(line) &&
        !/^[-*+]\s+/.test(line) &&
        !/^\*\*[^*]+\*\*$/.test(line));
      const bullet = lines.find((line) => /^[-*+]\s+/.test(line));
      const change = cleanText(intro || bullet || "").slice(0, 160);
      const assetLink = (pattern) => release.assets.find((candidate) =>
        candidate && typeof candidate.name === "string" && pattern.test(candidate.name) &&
        typeof candidate.browser_download_url === "string" &&
        /^https:\/\/github\.com\/Redvern\/app\/releases\/download\//i.test(candidate.browser_download_url));
      const notes = {
        windows: "Unsigned",
        android: "Debug-signed / sideload",
        ios: "Unsigned IPA / iOS 17+ / sideload",
      };
      return {
        version,
        file: asset.name,
        note: [notes[platform], formatSize(asset.size)].filter(Boolean).join(" / "),
        action: platform === "ios" ? "Download IPA" : "Download",
        url: asset.browser_download_url,
        releaseUrl: release.html_url,
        name: typeof release.name === "string" ? release.name : "",
        publishedAt: typeof release.published_at === "string" ? release.published_at : "",
        change,
        browser: platform === "windows" ? {
          userscript: assetLink(/^Redvern\.user\.js$/i),
          extension: assetLink(/^Redvern\.extension\.zip$/i),
        } : null,
      };
    };

    const cached = getCachedReleases();
    const cacheAge = cached && Number.isFinite(cached.savedAt) ? Date.now() - cached.savedAt : -1;
    const cacheIsFresh = cacheAge >= 0 && cacheAge < cacheLifetime;
    if (cached?.releases) renderReleases(cached.releases);

    if (!cacheIsFresh) {
      Promise.allSettled(Object.entries(repositories).map(async ([platform, repo]) => [
        platform,
        await fetchRelease(platform, repo),
      ])).then((results) => {
        const releases = {};
        for (let index = 0; index < results.length; index += 1) {
          const result = results[index];
          const platform = Object.keys(repositories)[index];
          if (result.status === "fulfilled") {
            const [key, release] = result.value;
            releases[key] = release;
          } else if (cached?.releases?.[platform]) {
            releases[platform] = cached.releases[platform];
          }
        }
        renderReleases(releases);
        try {
          if (Object.keys(releases).length) {
            localStorage.setItem(releaseCacheKey, JSON.stringify({ savedAt: Date.now(), releases }));
          }
        } catch {
          // Storage can be disabled or full; live release links still work.
        }
      });
    } else {
      renderReleases(cached.releases);
    }
  }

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
