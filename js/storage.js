/* Safe localStorage persistence for players, language, audio, and game preferences. */

import { CUSTOM_MIN_SECONDS, CUSTOM_MAX_SECONDS } from "./config.js";
import { state } from "./state.js";

var STORAGE_KEY = "find-the-letter.prefs.v1";

export function loadPrefs() {
  try {
    var raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    var data = JSON.parse(raw);
    if (!data || typeof data !== "object") return;

    if (data.lang === "de" || data.lang === "en") {
      state.lang = data.lang;
    }
    if (typeof data.soundOn === "boolean") {
      state.soundOn = data.soundOn;
    }
    /* v2 changed voiceOn default to false (5-second countdown voice only). */
    if (data.prefsVersion >= 2 && typeof data.voiceOn === "boolean") {
      state.voiceOn = data.voiceOn;
    }
    if (typeof data.skipVeryHard === "boolean") {
      state.skipVeryHard = data.skipVeryHard;
    }
    if (data.goalScore === 0 || data.goalScore === 5 || data.goalScore === 10) {
      state.goalScore = data.goalScore;
    }
    if (typeof data.snapshotsOn === "boolean") {
      state.snapshotsOn = data.snapshotsOn;
    }
    if (typeof data.useCamera === "boolean") {
      state.useCamera = data.useCamera;
    }
    if (typeof data.twistMode === "boolean") {
      state.twistMode = data.twistMode;
    }
    if (Array.isArray(data.names)) {
      var clean = data.names
        .slice(0, 6)
        .map(function (n) { return typeof n === "string" ? n.slice(0, 16) : ""; });
      while (clean.length < 2) clean.push("");
      state.names = clean;
    }
    if (Array.isArray(data.avatars)) {
      var cleanAv = data.avatars
        .slice(0, 6)
        .map(function (a) { return typeof a === "string" ? a.slice(0, 4) : ""; });
      while (cleanAv.length < state.names.length) cleanAv.push("");
      state.avatars = cleanAv.slice(0, state.names.length);
    } else {
      state.avatars = state.names.map(function () { return ""; });
    }
    if (data.searchTimeChoice === "60" || data.searchTimeChoice === "30" ||
        data.searchTimeChoice === "15" || data.searchTimeChoice === "custom") {
      state.searchTimeChoice = data.searchTimeChoice;
    }
    if (typeof data.customSeconds === "number" && !isNaN(data.customSeconds)) {
      state.customSeconds = Math.max(
        CUSTOM_MIN_SECONDS,
        Math.min(CUSTOM_MAX_SECONDS, Math.round(data.customSeconds))
      );
    }
  } catch (e) {
    /* Storage disabled or malformed; fall back to defaults silently. */
  }
}

export function savePrefs() {
  try {
    var payload = {
      prefsVersion: 2,
      lang: state.lang,
      soundOn: state.soundOn,
      voiceOn: state.voiceOn,
      skipVeryHard: state.skipVeryHard,
      goalScore: state.goalScore,
      useCamera: state.useCamera,
      twistMode: state.twistMode,
      snapshotsOn: state.snapshotsOn,
      names: state.names,
      avatars: state.avatars,
      searchTimeChoice: state.searchTimeChoice,
      customSeconds: state.customSeconds
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (e) {
    /* Ignore quota / private-browsing errors. */
  }
}
