/* High-quality Web Audio synth sound engine (marimba, bells, chimes, cartoon
   twin-bell alarm with warm room reverb & master compressor), plus pre-rendered
   natural 5-second countdown & greeting voice clips, haptics, and wake lock. */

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
var activeAlarmNodes = null;
var masterBus = null;
var reverbSend = null;
var noiseBuffer = null;
var GREETING_COUNT = 5;
var lastGreetingIdx = -1;

var ROBOTIC_VOICES =
  /eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|organ|ralph|superstar|trinoids|whisper|wobble|zarvox/i;

/* ==========================================================================
   WEB AUDIO MASTER ENGINE (compressor + synthetic warm room reverb)
   ========================================================================== */
function ensureAudio() {
  if (!state.audioCtx) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    state.audioCtx = new AC();
  }
  var ctx = state.audioCtx;
  if (ctx.state === "suspended") {
    try { ctx.resume(); } catch (e) {}
  }
  if (!masterBus) {
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.14;
    comp.connect(ctx.destination);

    var dry = ctx.createGain();
    dry.gain.value = 0.92;
    dry.connect(comp);
    masterBus = dry;

    /* Lightweight procedural warm room impulse (~0.38s stereo tail) */
    try {
      var len = Math.floor(ctx.sampleRate * 0.38);
      var ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (var ch = 0; ch < 2; ch++) {
        var data = ir.getChannelData(ch);
        for (var i = 0; i < len; i++) {
          var decay = Math.pow(1 - i / len, 2.7);
          data[i] = (Math.random() * 2 - 1) * decay;
        }
      }
      var convolver = ctx.createConvolver();
      convolver.buffer = ir;

      var wetFilter = ctx.createBiquadFilter();
      wetFilter.type = "lowpass";
      wetFilter.frequency.value = 3400;

      var wetGain = ctx.createGain();
      wetGain.gain.value = 0.22;

      convolver.connect(wetFilter);
      wetFilter.connect(wetGain);
      wetGain.connect(comp);
      reverbSend = convolver;
    } catch (e) {
      reverbSend = null;
    }
  }
  return ctx;
}

function getNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  var len = Math.floor(ctx.sampleRate * 0.6);
  var buf = ctx.createBuffer(1, len, ctx.sampleRate);
  var data = buf.getChannelData(0);
  for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  noiseBuffer = buf;
  return buf;
}

function routeNode(node, wetAmount) {
  node.connect(masterBus);
  if (reverbSend && wetAmount > 0) {
    var ctx = state.audioCtx;
    var send = ctx.createGain();
    send.gain.value = wetAmount;
    node.connect(send);
    send.connect(reverbSend);
  }
}

/* Warm woody marimba / kalimba pluck with harmonic body */
function playMarimba(freq, dur, delay, vol, wet) {
  var ctx = ensureAudio();
  if (!ctx) return;
  var t0 = ctx.currentTime + (delay || 0);
  var v = vol || 0.22;

  var out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, t0);
  out.gain.linearRampToValueAtTime(v, t0 + 0.006);
  out.gain.exponentialRampToValueAtTime(v * 0.35, t0 + dur * 0.38);
  out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  routeNode(out, wet !== undefined ? wet : 0.35);

  var o1 = ctx.createOscillator();
  o1.type = "triangle";
  o1.frequency.setValueAtTime(freq * 1.018, t0);
  o1.frequency.exponentialRampToValueAtTime(freq, t0 + 0.018);

  /* Classic marimba 4th-harmonic wooden overtone (very short) */
  var o2 = ctx.createOscillator();
  var g2 = ctx.createGain();
  o2.type = "sine";
  o2.frequency.setValueAtTime(freq * 3.98, t0);
  g2.gain.setValueAtTime(0.18, t0);
  g2.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(0.06, dur * 0.35));

  /* Soft octave warmth */
  var o3 = ctx.createOscillator();
  var g3 = ctx.createGain();
  o3.type = "sine";
  o3.frequency.setValueAtTime(freq * 2, t0);
  g3.gain.setValueAtTime(0.22, t0);
  g3.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.55);

  var filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(Math.min(5500, freq * 5), t0);
  filter.frequency.exponentialRampToValueAtTime(Math.min(2600, freq * 2.4), t0 + dur);

  o1.connect(filter);
  o2.connect(g2); g2.connect(filter);
  o3.connect(g3); g3.connect(filter);
  filter.connect(out);

  o1.start(t0); o1.stop(t0 + dur + 0.04);
  o2.start(t0); o2.stop(t0 + dur + 0.04);
  o3.start(t0); o3.stop(t0 + dur + 0.04);
}

/* Sparkling glockenspiel / celesta chime */
function playBell(freq, dur, delay, vol, wet) {
  var ctx = ensureAudio();
  if (!ctx) return;
  var t0 = ctx.currentTime + (delay || 0);
  var v = vol || 0.16;

  var out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, t0);
  out.gain.linearRampToValueAtTime(v, t0 + 0.004);
  out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  routeNode(out, wet !== undefined ? wet : 0.55);

  var ratios = [
    { r: 1, g: 0.72, d: 1.0 },
    { r: 2.0, g: 0.24, d: 0.65 },
    { r: 2.756, g: 0.14, d: 0.42 },
    { r: 5.4, g: 0.06, d: 0.2 }
  ];
  ratios.forEach(function (p) {
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(freq * p.r, t0);
    g.gain.setValueAtTime(p.g, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * p.d);
    o.connect(g);
    g.connect(out);
    o.start(t0);
    o.stop(t0 + dur + 0.04);
  });
}

/* Short filtered percussive click / whoosh */
function playNoiseBurst(dur, delay, cutoff, q, vol, type) {
  var ctx = ensureAudio();
  if (!ctx) return;
  var t0 = ctx.currentTime + (delay || 0);
  var src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  var filt = ctx.createBiquadFilter();
  filt.type = type || "bandpass";
  filt.frequency.setValueAtTime(cutoff || 1800, t0);
  if (q) filt.Q.value = q;

  var g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol || 0.12, t0 + Math.min(0.012, dur * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

  src.connect(filt);
  filt.connect(g);
  routeNode(g, 0.25);
  src.start(t0);
  src.stop(t0 + dur + 0.03);
}

/* Gentle pitch-glide pop for UI switches */
function playBubble(fStart, fEnd, dur, vol) {
  var ctx = ensureAudio();
  if (!ctx) return;
  var t0 = ctx.currentTime;
  var o = ctx.createOscillator();
  var g = ctx.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(fStart, t0);
  o.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur * 0.85);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol || 0.18, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  routeNode(g, 0.2);
  o.start(t0);
  o.stop(t0 + dur + 0.03);
}

/* ==========================================================================
   SEMANTIC GAME SOUND EFFECTS
   ========================================================================== */
export function playSfx(name, arg) {
  if (!state.soundOn) return;
  try {
    if (name === "tap") {
      playMarimba(660, 0.085, 0, 0.18, 0.2);
    } else if (name === "step") {
      var stepFreq = arg > 0 ? 740 : 587;
      playMarimba(stepFreq, 0.075, 0, 0.16, 0.18);
    } else if (name === "toggleOn") {
      playBubble(500, 820, 0.095, 0.17);
      playBell(1046.5, 0.14, 0.035, 0.09, 0.35);
    } else if (name === "toggleOff") {
      playBubble(660, 420, 0.095, 0.15);
    } else if (name === "confirm") {
      playMarimba(523.25, 0.16, 0, 0.20, 0.35);
      playMarimba(659.25, 0.18, 0.06, 0.20, 0.38);
      playBell(1046.5, 0.26, 0.11, 0.13, 0.5);
    } else if (name === "modalOpen") {
      playMarimba(587.33, 0.16, 0, 0.16, 0.35);
      playBell(880, 0.22, 0.04, 0.10, 0.45);
    } else if (name === "countdown") {
      /* 3 -> G4, 2 -> A4, 1 -> bright B4 with shimmer */
      var n = arg || 3;
      var f = n === 1 ? 783.99 : (n === 2 ? 659.25 : 587.33);
      playNoiseBurst(0.025, 0, 2200, 2.2, 0.09);
      playMarimba(f, 0.19, 0, 0.26, 0.35);
      if (n === 1) playBell(f * 2, 0.24, 0.02, 0.12, 0.5);
    } else if (name === "letter") {
      /* Bright, energetic "GO!" chord burst */
      playMarimba(523.25, 0.28, 0, 0.22, 0.4);
      playMarimba(783.99, 0.30, 0.045, 0.22, 0.42);
      playBell(1046.5, 0.42, 0.085, 0.18, 0.6);
      playBell(1318.5, 0.48, 0.12, 0.16, 0.65);
    } else if (name === "hardLetter") {
      /* Magical rainbow harp glissando for 2-point hard letters */
      var notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1318.5, 1567.98];
      notes.forEach(function (freq, idx) {
        playBell(freq, 0.38, idx * 0.036, 0.13, 0.65);
      });
      playMarimba(523.25, 0.32, 0, 0.18, 0.4);
    } else if (name === "tick") {
      /* Crisp mechanical stopwatch tick, rising subtly from 5 down to 1 */
      var sec = arg || 5;
      var pitch = 880 + (5 - Math.max(1, Math.min(5, sec))) * 85;
      playNoiseBurst(0.018, 0, 3200, 3.0, 0.11);
      playBell(pitch, 0.11, 0, 0.13, 0.22);
    } else if (name === "hold") {
      /* Soft shimmering lock-on chime */
      playBell(987.77, 0.18, 0, 0.13, 0.5);
      playBell(1479.98, 0.22, 0.045, 0.09, 0.55);
    } else if (name === "recognized") {
      /* Crisp camera shutter + bright match confirmation */
      playNoiseBurst(0.03, 0, 2600, 1.5, 0.10);
      playBell(1174.66, 0.24, 0.02, 0.16, 0.55);
      playBell(1567.98, 0.36, 0.09, 0.18, 0.65);
    } else if (name === "enrollOk") {
      playMarimba(659.25, 0.18, 0, 0.20, 0.35);
      playBell(1046.5, 0.28, 0.08, 0.15, 0.55);
    } else if (name === "error") {
      playMarimba(349.23, 0.14, 0, 0.18, 0.22);
      playMarimba(293.66, 0.18, 0.09, 0.16, 0.22);
    } else if (name === "undo") {
      playMarimba(587.33, 0.14, 0, 0.18, 0.3);
      playMarimba(440, 0.20, 0.07, 0.17, 0.32);
    } else if (name === "reset") {
      playMarimba(523.25, 0.12, 0, 0.16, 0.25);
      playMarimba(392.0, 0.16, 0.06, 0.15, 0.28);
    } else if (name === "win") {
      /* Festive marimba + bell victory fanfare */
      playMarimba(523.25, 0.22, 0, 0.22, 0.4);
      playMarimba(659.25, 0.22, 0.095, 0.22, 0.4);
      playMarimba(783.99, 0.24, 0.19, 0.23, 0.45);
      playMarimba(1046.5, 0.46, 0.29, 0.24, 0.55);
      playBell(1046.5, 0.55, 0.29, 0.18, 0.7);
      playBell(1567.98, 0.62, 0.35, 0.14, 0.75);
    } else if (name === "fire") {
      /* Warm whoosh + rising power-up fanfare */
      playNoiseBurst(0.28, 0, 900, 0.9, 0.14, "lowpass");
      playMarimba(523.25, 0.2, 0.04, 0.22, 0.4);
      playMarimba(659.25, 0.2, 0.13, 0.22, 0.4);
      playMarimba(783.99, 0.24, 0.22, 0.23, 0.45);
      playBell(1046.5, 0.55, 0.31, 0.20, 0.7);
      playBell(1318.5, 0.55, 0.36, 0.16, 0.75);
      playBell(1567.98, 0.60, 0.41, 0.14, 0.8);
    } else if (name === "podium") {
      /* Grand trophy celebration fanfare */
      var chord = [
        [523.25, 0], [659.25, 0.09], [783.99, 0.18],
        [1046.5, 0.28], [1174.66, 0.36], [1318.5, 0.44], [1567.98, 0.52]
      ];
      chord.forEach(function (pair, i) {
        if (i < 4) playMarimba(pair[0], 0.36, pair[1], 0.21, 0.45);
        playBell(pair[0], 0.65, pair[1] + 0.01, 0.15, 0.75);
      });
    }
  } catch (e) {}
}

/* Backwards-compatible helper (now uses warm marimba tone) */
export function beep(freq, dur, delay) {
  if (!state.soundOn) return;
  try {
    playMarimba(freq || 660, Math.max(0.08, dur || 0.12), delay || 0, 0.18, 0.28);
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

/* ==========================================================================
   NATURAL 5-SECOND COUNTDOWN & GREETING VOICE CLIPS
   ========================================================================== */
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

/* ==========================================================================
   CARTOON TWIN-BELL ALARM CLOCK (rich brass harmonics + hammer strike)
   ========================================================================== */
export function stopAlarmRing() {
  if (!activeAlarmNodes) return;
  var nodes = activeAlarmNodes;
  activeAlarmNodes = null;
  try {
    var ctx = state.audioCtx;
    if (ctx && nodes.master) {
      var now = ctx.currentTime;
      nodes.master.gain.cancelScheduledValues(now);
      nodes.master.gain.setValueAtTime(Math.max(0.0001, nodes.master.gain.value), now);
      nodes.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    }
    setTimeout(function () {
      nodes.oscillators.forEach(function (osc) {
        try { osc.stop(); osc.disconnect(); } catch (e) {}
      });
      try { if (nodes.master) nodes.master.disconnect(); } catch (e) {}
    }, 80);
  } catch (e) {}
}

export function playAlarmRing() {
  stopAlarmRing();
  if (!state.soundOn) return;
  try {
    var ctx = ensureAudio();
    if (!ctx) return;
    var now = ctx.currentTime;
    var totalDur = 4.8;

    var master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.24, now + 0.045);
    master.gain.setValueAtTime(0.24, now + 1.9);
    master.gain.exponentialRampToValueAtTime(0.07, now + 3.15);
    master.gain.exponentialRampToValueAtTime(0.0001, now + totalDur);
    routeNode(master, 0.45);

    /* Smooth metallic bell clapper (sine+triangle LFO for richer acoustic ring) */
    var clapperGain = ctx.createGain();
    clapperGain.gain.value = 0.56;
    clapperGain.connect(master);

    var lfo = ctx.createOscillator();
    var lfoDepth = ctx.createGain();
    lfo.type = "triangle";
    lfo.frequency.setValueAtTime(22, now);
    lfo.frequency.linearRampToValueAtTime(14, now + totalDur);
    lfoDepth.gain.value = 0.44;
    lfo.connect(lfoDepth);
    lfoDepth.connect(clapperGain.gain);

    /* Subtle left/right twin-bell pitch wobble as the hammer alternates bells */
    var pitchLfo = ctx.createOscillator();
    var pitchDepth = ctx.createGain();
    pitchLfo.type = "sine";
    pitchLfo.frequency.setValueAtTime(11, now);
    pitchLfo.frequency.linearRampToValueAtTime(7, now + totalDur);
    pitchDepth.gain.value = 26;
    pitchLfo.connect(pitchDepth);

    /* Warm lowpass to remove any harsh digital buzz while keeping brass shimmer */
    var bellFilter = ctx.createBiquadFilter();
    bellFilter.type = "lowpass";
    bellFilter.frequency.setValueAtTime(6200, now);
    bellFilter.frequency.exponentialRampToValueAtTime(2400, now + totalDur);
    bellFilter.connect(clapperGain);

    var partials = [
      { freq: 1568, gain: 0.40 },
      { freq: 2390, gain: 0.28 },
      { freq: 3280, gain: 0.18 },
      { freq: 4460, gain: 0.10 },
      { freq: 5620, gain: 0.05 }
    ];
    var oscs = [lfo, pitchLfo];
    partials.forEach(function (p) {
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = p.freq;
      pitchDepth.connect(o.frequency);
      g.gain.value = p.gain;
      o.connect(g);
      g.connect(bellFilter);
      o.start(now);
      o.stop(now + totalDur + 0.08);
      oscs.push(o);
    });
    lfo.start(now);
    lfo.stop(now + totalDur + 0.08);
    pitchLfo.start(now);
    pitchLfo.stop(now + totalDur + 0.08);

    /* Crisp initial brass strike transient */
    playNoiseBurst(0.035, 0, 3800, 1.8, 0.10);

    var record = { master: master, oscillators: oscs };
    activeAlarmNodes = record;
    setTimeout(function () {
      if (activeAlarmNodes === record) activeAlarmNodes = null;
    }, (totalDur + 0.15) * 1000);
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
  if (state.voiceOn) preloadCountdownClips();
  $("#sound-btn").addEventListener("click", function () {
    state.soundOn = !state.soundOn;
    savePrefs();
    renderSoundBtn();
    if (state.soundOn) playSfx("toggleOn");
    else stopAlarmRing();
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
