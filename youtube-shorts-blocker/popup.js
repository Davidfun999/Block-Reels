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

const fields = {
  enabled: document.getElementById("enabled"),
  youtubeEnabled: document.getElementById("youtubeEnabled"),
  hideShorts: document.getElementById("hideShorts"),
  redirectShorts: document.getElementById("redirectShorts"),
  stopShortsScroll: document.getElementById("stopShortsScroll"),
  redirectMode: document.getElementById("redirectMode"),
  facebookEnabled: document.getElementById("facebookEnabled"),
  hideFacebookReels: document.getElementById("hideFacebookReels"),
  redirectFacebookReels: document.getElementById("redirectFacebookReels"),
  facebookRedirectMode: document.getElementById("facebookRedirectMode")
};

const status = document.getElementById("status");

const setStatus = (text) => {
  status.textContent = text;
  window.clearTimeout(setStatus.timer);
  setStatus.timer = window.setTimeout(() => {
    status.textContent = "Ready";
  }, 1200);
};

const readForm = () => ({
  enabled: fields.enabled.checked,
  youtubeEnabled: fields.youtubeEnabled.checked,
  hideShorts: fields.hideShorts.checked,
  redirectShorts: fields.redirectShorts.checked,
  stopShortsScroll: fields.stopShortsScroll.checked,
  redirectMode: fields.redirectMode.value,
  facebookEnabled: fields.facebookEnabled.checked,
  hideFacebookReels: fields.hideFacebookReels.checked,
  redirectFacebookReels: fields.redirectFacebookReels.checked,
  facebookRedirectMode: fields.facebookRedirectMode.value
});

const writeForm = (settings) => {
  fields.enabled.checked = settings.enabled;
  fields.youtubeEnabled.checked = settings.youtubeEnabled;
  fields.hideShorts.checked = settings.hideShorts;
  fields.redirectShorts.checked = settings.redirectShorts;
  fields.stopShortsScroll.checked = settings.stopShortsScroll;
  fields.redirectMode.value = settings.redirectMode;
  fields.facebookEnabled.checked = settings.facebookEnabled;
  fields.hideFacebookReels.checked = settings.hideFacebookReels;
  fields.redirectFacebookReels.checked = settings.redirectFacebookReels;
  fields.facebookRedirectMode.value = settings.facebookRedirectMode;
};

const save = async () => {
  const settings = readForm();
  await chrome.storage.sync.set(settings);
  setStatus("Saved");
};

const init = async () => {
  const settings = {
    ...DEFAULT_SETTINGS,
    ...(await chrome.storage.sync.get(DEFAULT_SETTINGS))
  };
  writeForm(settings);

  Object.values(fields).forEach((field) => {
    field.addEventListener("change", save);
  });
};

init();
