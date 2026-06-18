(() => {
  const DEFAULT_SETTINGS = {
    enabled: true,
    youtubeEnabled: true,
    hideShorts: true,
    redirectShorts: true,
    stopShortsScroll: true,
    redirectMode: "home",
    facebookEnabled: true,
    hideFacebookReels: true,
    redirectFacebookReels: true,
    facebookRedirectMode: "home"
  };

  const SHORTS_URL_RE = /^\/shorts\/([^/?#]+)/;
  const FACEBOOK_REELS_URL_RE = /^\/(?:reel|reels)(?:\/|$)|\/reels_tab(?:\/|$)/;
  const FACEBOOK_REELS_TEXT_RE = /(^|\s)(reels?|thước phim|thuoc phim|video ngắn|video ngan)(\s|$)/i;
  const FACEBOOK_PROTECTED_UI_SELECTOR = [
    '[aria-label*="Thông báo"]',
    '[aria-label*="Notifications"]',
    '[aria-label*="Messenger"]',
    '[aria-label*="Menu"]',
    '[aria-label*="Tài khoản"]',
    '[aria-label*="Account"]',
    '[data-pagelet*="Notifications"]',
    '[role="dialog"]',
    '[role="menu"]',
    '[role="listbox"]'
  ].join(",");
  const HIDDEN_CLASS = "ysb-hidden";
  const BLOCK_SCREEN_ID = "ysb-block-screen";
  const SHORTS_SECTION_TEXT = /(^|\s)(shorts|short)(\s|$)/i;

  let settings = { ...DEFAULT_SETTINGS };
  let observer = null;
  let scheduled = false;
  let lastUrl = location.href;

  const getChrome = () => globalThis.chrome;

  const loadSettings = async () => {
    const api = getChrome();
    if (!api?.storage?.sync) {
      settings = { ...DEFAULT_SETTINGS };
      return;
    }

    settings = {
      ...DEFAULT_SETTINGS,
      ...(await api.storage.sync.get(DEFAULT_SETTINGS))
    };
  };

  const saveSettings = async (nextSettings) => {
    const api = getChrome();
    settings = { ...settings, ...nextSettings };
    if (api?.storage?.sync) {
      await api.storage.sync.set(settings);
    }
  };

  const isShortsUrl = () => SHORTS_URL_RE.test(location.pathname);

  const isYouTube = () => /(^|\.)youtube\.com$/.test(location.hostname);

  const isFacebook = () => /(^|\.)facebook\.com$/.test(location.hostname);

  const isFacebookReelsUrl = () => {
    if (FACEBOOK_REELS_URL_RE.test(location.pathname)) {
      return true;
    }

    const params = new URLSearchParams(location.search);
    return params.get("sk") === "reels" || params.get("v") === "reels";
  };

  const getShortId = () => {
    const match = location.pathname.match(SHORTS_URL_RE);
    return match ? match[1] : "";
  };

  const redirectTarget = () => {
    const shortId = getShortId();

    if (settings.redirectMode === "watch" && shortId) {
      return `https://www.youtube.com/watch?v=${encodeURIComponent(shortId)}`;
    }

    if (settings.redirectMode === "subscriptions") {
      return "https://www.youtube.com/feed/subscriptions";
    }

    return "https://www.youtube.com/";
  };

  const facebookRedirectTarget = () => {
    if (settings.facebookRedirectMode === "profile") {
      return "https://www.facebook.com/me";
    }

    if (settings.facebookRedirectMode === "block") {
      return "";
    }

    return "https://www.facebook.com/";
  };

  const blockShortsPage = () => {
    if (!settings.enabled || !settings.youtubeEnabled || !settings.redirectShorts || !isShortsUrl()) {
      removeBlockScreen();
      return false;
    }

    const target = redirectTarget();
    if (settings.redirectMode === "block") {
      showBlockScreen();
      return true;
    }

    location.replace(target);
    return true;
  };

  const blockFacebookReelsPage = () => {
    if (!settings.enabled || !settings.facebookEnabled || !settings.redirectFacebookReels || !isFacebookReelsUrl()) {
      removeBlockScreen();
      return false;
    }

    const target = facebookRedirectTarget();
    if (settings.facebookRedirectMode === "block") {
      showBlockScreen("Facebook Reels blocked", "This page was stopped by Short Video Blocker.", [
        { label: "Go home", action: "facebook-home" },
        { label: "Go profile", action: "facebook-profile", secondary: true }
      ]);
      return true;
    }

    location.replace(target);
    return true;
  };

  const showBlockScreen = (title = "Shorts blocked", body = "This page was stopped by YouTube Shorts Blocker.", actions = [
    { label: "Go home", action: "home" },
    { label: "Open regular player", action: "watch", secondary: true }
  ]) => {
    if (document.getElementById(BLOCK_SCREEN_ID) || !document.body) {
      return;
    }

    const buttons = actions.map((action) => `
      <button class="ysb-block-screen__button${action.secondary ? " ysb-block-screen__button--secondary" : ""}" type="button" data-ysb-action="${action.action}">${action.label}</button>
    `).join("");

    const screen = document.createElement("div");
    screen.id = BLOCK_SCREEN_ID;
    screen.className = "ysb-block-screen";
    screen.innerHTML = `
      <div class="ysb-block-screen__panel">
        <h1 class="ysb-block-screen__title">${title}</h1>
        <p class="ysb-block-screen__body">${body}</p>
        <div class="ysb-block-screen__actions">
          ${buttons}
        </div>
      </div>
    `;

    screen.addEventListener("click", (event) => {
      const action = event.target?.dataset?.ysbAction;
      if (action === "home") {
        location.assign("https://www.youtube.com/");
      }
      if (action === "watch") {
        const shortId = getShortId();
        location.assign(shortId ? `https://www.youtube.com/watch?v=${encodeURIComponent(shortId)}` : "https://www.youtube.com/");
      }
      if (action === "facebook-home") {
        location.assign("https://www.facebook.com/");
      }
      if (action === "facebook-profile") {
        location.assign("https://www.facebook.com/me");
      }
    });

    document.documentElement.append(screen);
  };

  const removeBlockScreen = () => {
    document.getElementById(BLOCK_SCREEN_ID)?.remove();
  };

  const closestRenderable = (element) => {
    if (!element || element === document.documentElement || element === document.body) {
      return null;
    }

    return element.closest([
      "ytd-rich-item-renderer",
      "ytd-video-renderer",
      "ytd-grid-video-renderer",
      "ytd-compact-video-renderer",
      "ytd-reel-item-renderer",
      "ytd-rich-shelf-renderer",
      "ytd-reel-shelf-renderer",
      "ytd-shelf-renderer",
      "ytm-rich-item-renderer",
      "ytm-video-with-context-renderer",
      "ytm-reel-shelf-renderer"
    ].join(","));
  };

  const hide = (element) => {
    if (element) {
      element.classList.add(HIDDEN_CLASS);
    }
  };

  const isFacebookProtectedUi = (element) => {
    return !!element?.closest?.(FACEBOOK_PROTECTED_UI_SELECTOR);
  };

  const hideFacebookElement = (element) => {
    if (!element || isFacebookProtectedUi(element)) {
      return;
    }

    hide(element);
  };

  const restoreFacebookProtectedUi = () => {
    document.querySelectorAll(FACEBOOK_PROTECTED_UI_SELECTOR).forEach((element) => {
      element.classList.remove(HIDDEN_CLASS);
      element.querySelectorAll?.(`.${HIDDEN_CLASS}`).forEach((child) => {
        child.classList.remove(HIDDEN_CLASS);
      });
    });
  };

  const unhideAll = () => {
    document.querySelectorAll(`.${HIDDEN_CLASS}`).forEach((element) => {
      element.classList.remove(HIDDEN_CLASS);
    });
  };

  const hideShortsLinks = () => {
    document.querySelectorAll('a[href*="/shorts/"]').forEach((link) => {
      hide(closestRenderable(link) || link);
    });
  };

  const hideShortsNavigation = () => {
    document.querySelectorAll([
      'a[title="Shorts"]',
      'a[aria-label="Shorts"]',
      'a[href="/shorts"]',
      'a[href^="/shorts/"]',
      'ytd-mini-guide-entry-renderer a[href*="shorts"]',
      'ytd-guide-entry-renderer a[href*="shorts"]',
      'ytm-pivot-bar-item-renderer a[href*="shorts"]'
    ].join(",")).forEach((link) => {
      hide(link.closest([
        "ytd-guide-entry-renderer",
        "ytd-mini-guide-entry-renderer",
        "ytm-pivot-bar-item-renderer",
        "tp-yt-paper-item",
        "a"
      ].join(",")) || link);
    });
  };

  const hideShortsShelves = () => {
    document.querySelectorAll([
      "ytd-rich-shelf-renderer",
      "ytd-reel-shelf-renderer",
      "ytd-shelf-renderer",
      "ytm-reel-shelf-renderer"
    ].join(",")).forEach((shelf) => {
      const text = shelf.textContent || "";
      const hasShortsLink = !!shelf.querySelector('a[href*="/shorts/"]');
      if (hasShortsLink || SHORTS_SECTION_TEXT.test(text)) {
        hide(shelf);
      }
    });
  };

  const stopShortsScroll = () => {
    if (!settings.stopShortsScroll || !isShortsUrl()) {
      return;
    }

    const reels = [
      ...document.querySelectorAll("ytd-reel-video-renderer, ytd-shorts-video-renderer, ytm-shorts-lockup-view-model")
    ];

    reels.slice(1).forEach(hide);
  };

  const facebookLinkIsReel = (link) => {
    const href = link.getAttribute("href") || "";
    return /(^|\/)(reel|reels)(\/|$|\?)/i.test(href) || /reels_tab/i.test(href);
  };

  const facebookClosestBlock = (element) => {
    if (!element || element === document.documentElement || element === document.body) {
      return null;
    }

    if (isFacebookProtectedUi(element)) {
      return null;
    }

    const article = element.closest('[role="article"]');
    if (article) {
      return article;
    }

    const semanticBlock = element.closest([
      '[data-pagelet^="FeedUnit"]',
      '[data-pagelet*="Reels"]',
      '[aria-posinset]',
      '[role="region"]'
    ].join(","));
    if (semanticBlock && semanticBlock !== document.body) {
      return semanticBlock;
    }

    let node = element;
    for (let depth = 0; depth < 4 && node?.parentElement && node.parentElement !== document.body; depth += 1) {
      node = node.parentElement;
    }
    return node;
  };

  const hideFacebookReelsLinks = () => {
    document.querySelectorAll("a[href]").forEach((link) => {
      if (facebookLinkIsReel(link)) {
        hideFacebookElement(facebookClosestBlock(link) || link);
      }
    });
  };

  const hideFacebookReelsNavigation = () => {
    document.querySelectorAll("a[aria-label], [role='link'][aria-label], [role='tab'][aria-label]").forEach((element) => {
      const label = element.getAttribute("aria-label") || "";
      if (FACEBOOK_REELS_TEXT_RE.test(label)) {
        hideFacebookElement(element.closest("a, [role='link'], [role='tab']") || element);
      }
    });
  };

  const hideFacebookReelsTextBlocks = () => {
    document.querySelectorAll('[role="heading"], h1, h2, h3, span').forEach((element) => {
      const text = (element.textContent || "").trim();
      if (!text || text.length > 80 || !FACEBOOK_REELS_TEXT_RE.test(text)) {
        return;
      }

      const block = facebookClosestBlock(element);
      if (block && block.querySelector('a[href*="/reel"], a[href*="/reels"], a[href*="reels_tab"], video')) {
        hideFacebookElement(block);
      }
    });
  };

  const cleanFacebookPage = () => {
    if (!settings.enabled || !settings.facebookEnabled) {
      removeBlockScreen();
      unhideAll();
      return;
    }

    restoreFacebookProtectedUi();

    if (blockFacebookReelsPage()) {
      return;
    }

    if (settings.hideFacebookReels) {
      hideFacebookReelsLinks();
      hideFacebookReelsNavigation();
      hideFacebookReelsTextBlocks();
    }
  };

  const cleanPage = () => {
    scheduled = false;

    if (!settings.enabled) {
      removeBlockScreen();
      unhideAll();
      return;
    }

    if (isFacebook()) {
      cleanFacebookPage();
      return;
    }

    if (!isYouTube()) {
      return;
    }

    if (!settings.youtubeEnabled) {
      removeBlockScreen();
      unhideAll();
      return;
    }

    if (blockShortsPage()) {
      return;
    }

    if (settings.hideShorts) {
      hideShortsLinks();
      hideShortsNavigation();
      hideShortsShelves();
    }

    stopShortsScroll();
  };

  const scheduleClean = () => {
    if (scheduled) {
      return;
    }

    scheduled = true;
    requestAnimationFrame(cleanPage);
  };

  const startObserver = () => {
    if (observer || !document.documentElement) {
      return;
    }

    observer = new MutationObserver(scheduleClean);
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  };

  const patchHistory = () => {
    const notify = () => setTimeout(() => window.dispatchEvent(new Event("ysb-location-change")), 0);
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    history.pushState = function pushState(...args) {
      const result = originalPushState.apply(this, args);
      notify();
      return result;
    };

    history.replaceState = function replaceState(...args) {
      const result = originalReplaceState.apply(this, args);
      notify();
      return result;
    };

    window.addEventListener("popstate", notify);
  };

  const handleLocationChange = () => {
    if (lastUrl !== location.href) {
      lastUrl = location.href;
      scheduleClean();
    }
  };

  const listenForSettings = () => {
    const api = getChrome();
    api?.storage?.onChanged?.addListener((changes, areaName) => {
      if (areaName !== "sync") {
        return;
      }

      const next = {};
      Object.keys(DEFAULT_SETTINGS).forEach((key) => {
        if (changes[key]) {
          next[key] = changes[key].newValue;
        }
      });
      settings = { ...settings, ...next };
      scheduleClean();
    });

    api?.runtime?.onMessage?.addListener((message, _sender, sendResponse) => {
      if (message?.type === "YSB_GET_SETTINGS") {
        sendResponse(settings);
        return;
      }

      if (message?.type === "YSB_SET_SETTINGS") {
        saveSettings(message.settings || {}).then(() => {
          scheduleClean();
          sendResponse(settings);
        });
        return true;
      }
    });
  };

  const init = async () => {
    await loadSettings();
    listenForSettings();
    patchHistory();

    window.addEventListener("ysb-location-change", handleLocationChange);
    window.addEventListener("yt-navigate-finish", scheduleClean);
    document.addEventListener("DOMContentLoaded", () => {
      startObserver();
      scheduleClean();
    });

    startObserver();
    scheduleClean();
  };

  init();
})();
