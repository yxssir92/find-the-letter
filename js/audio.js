/* Web Audio beeps, natural 5-second countdown voice clips, haptic feedback, and wake lock. */

import {
  ICON_SOUND_ON,
  ICON_SOUND_OFF,
  ICON_VOICE_ON,
  ICON_VOICE_OFF
} from "./config.js";
import { state, $ } from "./state.js";
import { t } from "./i18n.js";
import { savePrefs } from "./storage.js";

var countdownAudioCache = {};
var activeCountdownAudio = null;
var GREETING_COUNT = 5;
var lastGreetingIdx = -1;

var ROBOTIC_VOICES =
  /eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|organ|ralph|superstar|trinoids|whisper|wobble|zarvox/i;

export function beep(freq, dur, delay) {
  if (!state.soundOn) return;
  try {
    if (!state.audioCtx) {
      state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (state.audioCtx.state === "suspended") state.audioCtx.resume();
    var o = state.audioCtx.createOscillator();
    var g = state.audioCtx.createGain();
    var start = state.audioCtx.currentTime + (delay || 0);
    o.type = "sine";
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(0.22, start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g);
    g.connect(state.audioCtx.destination);
    o.start(start);
    o.stop(start + dur + 0.05);
  } catch (e) {}
}

export function buzz(pattern) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch (e) {}
}

export function keepAwake() {
  try {
    if (navigator.wakeLock && !state.wakeLock) {
      navigator.wakeLock.request("screen").then(function (w) {
        state.wakeLock = w;
        w.addEventListener("release", function () {
          state.wakeLock = null;
        });
      }).catch(function () {});
    }
  } catch (e) {}
}

function getAudioClip(lang, name) {
  var key = lang + "/" + name;
  if (!countdownAudioCache[key]) {
    var a = new Audio("./audio/" + lang + "/" + name + ".mp3");
    a.preload = "auto";
    countdownAudioCache[key] = a;
  }
  return countdownAudioCache[key];
}

function preloadCountdownClips() {
  var lang = state.lang === "en" ? "en" : "de";
  for (var n = 1; n <= 5; n++) {
    getAudioClip(lang, String(n));
  }
}

function playGreetingClip() {
  if (!state.voiceOn) return;
  stopSpeech();
  var idx;
  do {
    idx = Math.floor(Math.random() * GREETING_COUNT) + 1;
  } while (idx === lastGreetingIdx && GREETING_COUNT > 1);
  lastGreetingIdx = idx;
  var lang = state.lang === "en" ? "en" : "de";
  try {
    var clip = getAudioClip(lang, "hello-" + idx);
    clip.currentTime = 0;
    activeCountdownAudio = clip;
    var p = clip.play();
    if (p && p.catch) p.catch(function () {});
  } catch (e) {}
}

function pickBestSpeechVoice(lang) {
  try {
    if (!window.speechSynthesis || !window.speechSynthesis.getVoices) return null;
    var voices = window.speechSynthesis.getVoices();
    var prefix = lang === "en" ? "en" : "de";
    var matching = voices.filter(function (v) {
      return v.lang && v.lang.toLowerCase().indexOf(prefix) === 0 && !ROBOTIC_VOICES.test(v.name);
    });
    if (!matching.length) return null;
    matching.sort(function (a, b) {
      function score(v) {
        var s = 0;
        if (/natural|neural|online/i.test(v.name)) s += 50;
        if (/ana|gisela|tanja|helena|amala|katja|emma|siri/i.test(v.name)) s += 35;
        if (/google|enhanced|premium/i.test(v.name)) s += 25;
        if (v.localService === false) s += 10;
        return s;
      }
      return score(b) - score(a);
    });
    return matching[0];
  } catch (e) {
    return null;
  }
}

function fallbackSpeakNumber(sec) {
  try {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    window.speechSynthesis.cancel();
    var u = new window.SpeechSynthesisUtterance(String(sec));
    u.lang = state.lang === "en" ? "en-US" : "de-DE";
    u.rate = 1.08;
    u.pitch = 1.15;
    var voice = pickBestSpeechVoice(state.lang);
    if (voice) u.voice = voice;
    window.speechSynthesis.speak(u);
  } catch (e) {}
}

export function stopSpeech() {
  if (activeCountdownAudio) {
    try {
      activeCountdownAudio.pause();
      activeCountdownAudio.currentTime = 0;
    } catch (e) {}
    activeCountdownAudio = null;
  }
  try {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  } catch (e) {}
}

/* Speaks ONLY the final 5 seconds (5, 4, 3, 2, 1) using natural pre-rendered
   neural voice clips (de-DE-TanjaNeural / en-US-AnaNeural), with smart TTS fallback. */
export function speakCountdown(sec) {
  if (!state.voiceOn) return;
  if (sec < 1 || sec > 5) return;
  stopSpeech();
  var lang = state.lang === "en" ? "en" : "de";
  try {
    var clip = getAudioClip(lang, String(sec));
    clip.currentTime = 0;
    activeCountdownAudio = clip;
    var p = clip.play();
    if (p && p.catch) {
      p.catch(function () { fallbackSpeakNumber(sec); });
    }
  } catch (e) {
    fallbackSpeakNumber(sec);
  }
}

export function renderSoundBtn() {
  var btn = $("#sound-btn");
  btn.innerHTML = state.soundOn ? ICON_SOUND_ON : ICON_SOUND_OFF;
  btn.setAttribute("aria-label", state.soundOn ? t().soundOff : t().soundOn);
  btn.classList.toggle("is-muted", !state.soundOn);
}

export function renderVoiceBtn() {
  var btn = $("#voice-btn");
  if (!btn) return;
  btn.innerHTML = state.voiceOn ? ICON_VOICE_ON : ICON_VOICE_OFF;
  btn.setAttribute("aria-label", state.voiceOn ? t().voiceOff : t().voiceOn);
  btn.classList.toggle("is-muted", !state.voiceOn);
}

export function initAudio() {
  if (state.voiceOn) preloadCountdownClips();
  $("#sound-btn").addEventListener("click", function () {
    state.soundOn = !state.soundOn;
    savePrefs();
    renderSoundBtn();
    if (state.soundOn) beep(880, 0.12);
  });
  var voiceBtn = $("#voice-btn");
  if (voiceBtn) {
    voiceBtn.addEventListener("click", function () {
      state.voiceOn = !state.voiceOn;
      savePrefs();
      renderVoiceBtn();
      if (state.voiceOn) {
        preloadCountdownClips();
        playGreetingClip();
      } else {
        stopSpeech();
      }
    });
  }
}
