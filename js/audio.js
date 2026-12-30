/* Web Audio beeps, haptic feedback, screen wake lock, and sound toggle. */

import {
  ICON_SOUND_ON,
  ICON_SOUND_OFF,
  ICON_VOICE_ON,
  ICON_VOICE_OFF
} from "./config.js";
import { state, $ } from "./state.js";
import { t } from "./i18n.js";
import { savePrefs } from "./storage.js";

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

export function stopSpeech() {
  try {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  } catch (e) {}
}

export function speak(text, opts) {
  if (!state.voiceOn || !text) return;
  try {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    window.speechSynthesis.cancel();
    var u = new window.SpeechSynthesisUtterance(text);
    var langTag = state.lang === "de" ? "de-DE" : "en-US";
    u.lang = langTag;
    u.rate = (opts && opts.rate) ? opts.rate : 1.04;
    u.pitch = (opts && opts.pitch) ? opts.pitch : 1.0;
    var voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    var prefix = state.lang === "de" ? "de" : "en";
    for (var i = 0; i < voices.length; i++) {
      if (voices[i].lang && voices[i].lang.toLowerCase().indexOf(prefix) === 0) {
        u.voice = voices[i];
        break;
      }
    }
    window.speechSynthesis.speak(u);
  } catch (e) {}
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
        beep(740, 0.1);
        speak(t().voiceOn);
      } else {
        stopSpeech();
      }
    });
  }
}
