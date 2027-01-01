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

/* ---------- All-Time Family Hall of Fame (localStorage) ---------- */
var RECORDS_KEY = "find-the-letter.records.v1";

function emptyRecords() {
  return {
    fastestFind: null, /* { name, avatar, color, seconds, letter } */
    longestStreak: null, /* { name, avatar, color, count } */
    champions: {}, /* { key: { name, avatar, color, wins } } */
    totalGames: 0,
    totalRounds: 0
  };
}

export function loadRecords() {
  try {
    var raw = window.localStorage.getItem(RECORDS_KEY);
    if (!raw) return emptyRecords();
    var d = JSON.parse(raw);
    if (!d || typeof d !== "object") return emptyRecords();
    return {
      fastestFind: d.fastestFind || null,
      longestStreak: d.longestStreak || null,
      champions: (d.champions && typeof d.champions === "object") ? d.champions : {},
      totalGames: typeof d.totalGames === "number" ? d.totalGames : 0,
      totalRounds: typeof d.totalRounds === "number" ? d.totalRounds : 0
    };
  } catch (e) {
    return emptyRecords();
  }
}

function saveRecords(rec) {
  try {
    window.localStorage.setItem(RECORDS_KEY, JSON.stringify(rec));
  } catch (e) {}
}

export function resetRecords() {
  try {
    window.localStorage.removeItem(RECORDS_KEY);
  } catch (e) {}
}

export function recordRoundWin(entry) {
  var rec = loadRecords();
  var prevFastest = rec.fastestFind;
  var prevStreak = rec.longestStreak;
  var newFastest = false;
  var newStreak = false;

  rec.totalRounds += 1;

  if (typeof entry.seconds === "number" && entry.seconds > 0) {
    if (!prevFastest || entry.seconds < prevFastest.seconds) {
      if (prevFastest) newFastest = true;
      rec.fastestFind = {
        name: entry.name,
        avatar: entry.avatar || "",
        color: entry.color || "#ff2e88",
        seconds: Math.round(entry.seconds * 10) / 10,
        letter: entry.letter || ""
      };
    }
  }

  if (typeof entry.streak === "number" && entry.streak >= 2) {
    if (!prevStreak || entry.streak > prevStreak.count) {
      if (prevStreak) newStreak = true;
      rec.longestStreak = {
        name: entry.name,
        avatar: entry.avatar || "",
        color: entry.color || "#ff2e88",
        count: entry.streak
      };
    }
  }

  saveRecords(rec);
  return { newFastest: newFastest, newStreak: newStreak };
}

export function recordGameChampion(entry) {
  var rec = loadRecords();
  rec.totalGames += 1;
  if (entry && entry.name) {
    var key = entry.name.trim().toLowerCase();
    var existing = rec.champions[key];
    rec.champions[key] = {
      name: entry.name,
      avatar: entry.avatar || (existing ? existing.avatar : ""),
      color: entry.color || (existing ? existing.color : "#ff2e88"),
      wins: (existing ? existing.wins : 0) + 1
    };
  }
  saveRecords(rec);
}
