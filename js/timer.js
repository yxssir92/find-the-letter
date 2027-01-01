/* Search-time picker, countdown ring timer, colour progression, and sway physics. */

import {
  CUSTOM_MIN_SECONDS,
  CUSTOM_MAX_SECONDS,
  TIMER_COLOR_STOPS
} from "./config.js";
import { state, $, $all, esc } from "./state.js";
import { t } from "./i18n.js";
import { playSfx, speakCountdown } from "./audio.js";
import { savePrefs } from "./storage.js";

var reducedMotion = window.matchMedia
  ? window.matchMedia("(prefers-reduced-motion: reduce)")
  : null;

var hooks = {
  onTimeout: null
};

export function setTimerHooks(h) {
  hooks = Object.assign(hooks, h);
}

/* ---------- search-time picker ---------- */
export function selectedSeconds() {
  return state.searchTimeChoice === "custom"
    ? state.customSeconds
    : parseInt(state.searchTimeChoice, 10);
}

export function clampCustomSeconds(v) {
  v = Math.round(v);
  if (isNaN(v)) return state.customSeconds;
  return Math.max(CUSTOM_MIN_SECONDS, Math.min(CUSTOM_MAX_SECONDS, v));
}

export function buildTimePickers() {
  var options = [
    ["60", "🐢", t().time1Min],
    ["30", "🏃", t().time30],
    ["15", "⚡", t().time15],
    ["custom", "✏️", t().timeCustom]
  ];
  $all(".time-picker").forEach(function (picker) {
    var html = '<div class="time-grid" role="group" aria-label="' + esc(t().searchTime) + '">';
    options.forEach(function (o) {
      html += '<button type="button" class="time-option" data-choice="' + o[0] + '" aria-pressed="false">' +
        '<span class="time-emoji" aria-hidden="true">' + o[1] + '</span>' + esc(o[2]) + '</button>';
    });
    html += '</div>' +
      '<div class="custom-panel" hidden>' +
        '<p class="custom-label">' + esc(t().customLabel) + '</p>' +
        '<div class="custom-row">' +
          '<button type="button" class="stepper-btn" data-step="-5" aria-label="' + esc(t().lessTime) + '">−</button>' +
          '<span class="custom-value">' +
            '<input type="number" class="custom-seconds" inputmode="numeric" ' +
              'min="' + CUSTOM_MIN_SECONDS + '" max="' + CUSTOM_MAX_SECONDS + '" step="5" ' +
              'aria-label="' + esc(t().customLabel) + '">' +
            '<span class="custom-unit">' + esc(t().timerUnit) + '</span>' +
          '</span>' +
          '<button type="button" class="stepper-btn" data-step="5" aria-label="' + esc(t().moreTime) + '">+</button>' +
        '</div>' +
        '<input type="range" class="custom-slider" min="' + CUSTOM_MIN_SECONDS +
          '" max="' + CUSTOM_MAX_SECONDS + '" step="5" aria-label="' + esc(t().customLabel) + '">' +
        '<p class="custom-summary"></p>' +
        '<p class="custom-range">' + esc(t().customRange) + '</p>' +
      '</div>';
    picker.innerHTML = html;

    $all(".time-option", picker).forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.searchTimeChoice = btn.getAttribute("data-choice");
        playSfx("tap");
        syncTimePickers(null);
        savePrefs();
      });
    });
    var input = picker.querySelector(".custom-seconds");
    var slider = picker.querySelector(".custom-slider");
    input.addEventListener("input", function () {
      var v = parseInt(input.value, 10);
      if (!isNaN(v) && v >= CUSTOM_MIN_SECONDS && v <= CUSTOM_MAX_SECONDS) {
        state.customSeconds = v;
        state.searchTimeChoice = "custom";
        syncTimePickers(input);
        savePrefs();
      }
    });
    input.addEventListener("change", function () {
      state.customSeconds = clampCustomSeconds(parseInt(input.value, 10));
      state.searchTimeChoice = "custom";
      syncTimePickers(null);
      savePrefs();
    });
    slider.addEventListener("input", function () {
      state.customSeconds = clampCustomSeconds(parseInt(slider.value, 10));
      state.searchTimeChoice = "custom";
      syncTimePickers(slider);
      savePrefs();
    });
    $all(".stepper-btn", picker).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var step = parseInt(btn.getAttribute("data-step"), 10);
        state.customSeconds = clampCustomSeconds(state.customSeconds + step);
        state.searchTimeChoice = "custom";
        playSfx("step", step);
        syncTimePickers(null);
        savePrefs();
      });
    });
  });
}

export function syncTimePickers(keepEl) {
  state.roundSeconds = selectedSeconds();
  var label = t().durationLabel(state.roundSeconds);
  $("#step2-text").textContent = t().step2(label);
  $("#round-timer").setAttribute("aria-label", t().timerLabel(label));
  $all(".change-time-btn").forEach(function (btn) {
    btn.textContent = t().changeTime(label);
  });
  $all(".time-picker").forEach(function (picker) {
    $all(".time-option", picker).forEach(function (btn) {
      var on = btn.getAttribute("data-choice") === state.searchTimeChoice;
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    picker.querySelector(".custom-panel").hidden = state.searchTimeChoice !== "custom";
    var input = picker.querySelector(".custom-seconds");
    var slider = picker.querySelector(".custom-slider");
    if (input !== keepEl) input.value = state.customSeconds;
    if (slider !== keepEl) slider.value = state.customSeconds;
    picker.querySelector(".custom-summary").textContent =
      t().customSummary(t().durationLabel(state.customSeconds));
  });
  if (!state.timerRunning) resetRoundTimer();
}

export function openTimeModal() {
  if (state.timeModalOpen || state.modalOpen) return;
  state.timeModalOpen = true;
  $("#time-modal").hidden = false;
  playSfx("modalOpen");
  try { $("#time-modal-done").focus({ preventScroll: true }); } catch (e) {}
}

export function closeTimeModal() {
  state.timeModalOpen = false;
  $("#time-modal").hidden = true;
}

export function initTimePicker() {
  $all(".change-time-btn").forEach(function (btn) {
    btn.addEventListener("click", openTimeModal);
  });
  $("#time-modal-done").addEventListener("click", function () {
    closeTimeModal();
    playSfx("confirm");
  });
  $("#time-modal").addEventListener("click", function (e) {
    if (e.target === this) closeTimeModal();
  });
}

/* ---------- round timer colour & sway physics ---------- */
export function timerColorAt(secLeft, totalSec) {
  var stops = TIMER_COLOR_STOPS;
  var frac = totalSec > 0 ? Math.max(0, Math.min(1, secLeft / totalSec)) : 0;
  var color = stops[stops.length - 1].slice(1);
  if (frac >= stops[0][0]) {
    color = stops[0].slice(1);
  } else {
    for (var i = 1; i < stops.length; i++) {
      if (frac >= stops[i][0]) {
        var hi = stops[i - 1], lo = stops[i];
        var f = (frac - lo[0]) / (hi[0] - lo[0]);
        color = [0, 1, 2].map(function (k) { return lo[k + 1] + (hi[k + 1] - lo[k + 1]) * f; });
        break;
      }
    }
  }
  if (secLeft < 5) {
    var d = Math.max(0, Math.min(1, (5 - secLeft) / 5));
    color = [
      color[0] * (1 - d),
      color[1] + (90 - color[1]) * d,
      color[2] + (23 - color[2]) * d
    ];
  }
  return color;
}

function roundProgress(remainingMs) {
  return Math.max(0, Math.min(1, 1 - remainingMs / (state.activeRoundSeconds * 1000)));
}

function swingHz(startHz, endHz, progress) {
  return startHz * Math.pow(endHz / startHz, Math.pow(progress, 1.12));
}

function applySway(remainingMs) {
  var wrap = $(".letter-wrap");
  var ls = Math.sin(state.letterPhase);
  if (wrap.classList.contains("is-hard")) {
    wrap.style.transform =
      "translate(" + (13 * ls).toFixed(2) + "px," + (-2 - 7 * ls).toFixed(2) +
      "px) rotate(" + (9 * ls).toFixed(2) + "deg) scale(" +
      (1 + 0.035 * (ls + 1)).toFixed(3) + ")";
  } else {
    wrap.style.transform =
      "translateX(" + (9 * ls).toFixed(2) + "px) rotate(" +
      (5 * ls).toFixed(2) + "deg)";
  }
  var lowWindow = Math.min(10, state.activeRoundSeconds / 3);
  var low = Math.max(0, Math.min(1, (lowWindow - remainingMs / 1000) / lowWindow));
  low = low * low * (3 - 2 * low);
  var ts = Math.sin(state.timerPhase);
  $("#round-timer").style.transform =
    "rotate(" + ((9.5 + 1.5 * low) * ts).toFixed(2) + "deg) scale(" +
    (1 + 0.035 * low * (ts + 1)).toFixed(3) + ")";
}

function swayFrame(ts) {
  state.swayRaf = null;
  if (!state.timerRunning) return;
  if (reducedMotion && reducedMotion.matches) { clearSwayTransforms(); return; }
  var dt = state.swayLastTs ? Math.min(0.1, (ts - state.swayLastTs) / 1000) : 0;
  state.swayLastTs = ts;
  var remainingMs = Math.max(0, state.timerEndAt - Date.now());
  var progress = roundProgress(remainingMs);
  var hardBoost = $(".letter-wrap").classList.contains("is-hard") ? 1.4 : 1;
  state.letterPhase = (state.letterPhase +
    2 * Math.PI * swingHz(0.14, 1.12, progress) * hardBoost * dt) % (2 * Math.PI);
  state.timerPhase = (state.timerPhase +
    2 * Math.PI * swingHz(0.18, 1.32, progress) * dt) % (2 * Math.PI);
  applySway(remainingMs);
  if (remainingMs > 0) state.swayRaf = requestAnimationFrame(swayFrame);
}

export function startSway() {
  if (state.swayRaf !== null || !window.requestAnimationFrame) return;
  if (reducedMotion && reducedMotion.matches) { clearSwayTransforms(); return; }
  state.swayLastTs = 0;
  applySway(state.timerRunning
    ? Math.max(0, state.timerEndAt - Date.now())
    : state.timerRemainingMs);
  state.swayRaf = requestAnimationFrame(swayFrame);
}

export function stopSway() {
  if (state.swayRaf !== null) cancelAnimationFrame(state.swayRaf);
  state.swayRaf = null;
  state.swayLastTs = 0;
}

function clearSwayTransforms() {
  $(".letter-wrap").style.transform = "";
  var el = $("#round-timer");
  if (!el.classList.contains("timer-growing")) el.style.transform = "";
}

export function resetSway() {
  stopSway();
  state.letterPhase = 0;
  state.timerPhase = 0;
  clearSwayTransforms();
}

export function updateTimerDisplay(ms) {
  var sec = Math.max(0, Math.ceil(ms / 1000));
  var el = $("#round-timer");
  if (state.activeRoundSeconds >= 60) {
    var m = Math.floor(sec / 60), r = sec % 60;
    $("#timer-num").textContent = m + ":" + (r < 10 ? "0" : "") + r;
    $("#timer-unit").textContent = t().timerUnitMin;
    el.classList.add("is-long");
  } else {
    $("#timer-num").textContent = sec;
    $("#timer-unit").textContent = t().timerUnit;
    el.classList.remove("is-long");
  }
  var frac = Math.max(0, Math.min(1, ms / (state.activeRoundSeconds * 1000)));
  $("#timer-progress").style.strokeDashoffset = (-282.74 * (1 - frac)).toFixed(1);
  var c = timerColorAt(ms / 1000, state.activeRoundSeconds);
  el.style.setProperty("--timer-color",
    "hsl(" + c[0].toFixed(0) + "," + c[1].toFixed(0) + "%," + c[2].toFixed(0) + "%)");
  el.style.setProperty("--timer-text",
    "hsl(" + c[0].toFixed(0) + "," + c[1].toFixed(0) + "%," + Math.max(20, c[2] - 13).toFixed(0) + "%)");
  el.style.setProperty("--timer-track",
    "hsl(" + c[0].toFixed(0) + "," + Math.min(90, c[1]).toFixed(0) + "%,88%)");
}

export function resetRoundTimer() {
  if (state.timerInterval) { clearInterval(state.timerInterval); state.timerInterval = null; }
  state.timerRunning = false;
  resetSway();
  state.activeRoundSeconds = state.roundSeconds;
  state.timerRemainingMs = state.activeRoundSeconds * 1000;
  state.timerLastBeepSec = -1;
  state.timerWarned10 = false;
  var el = $("#round-timer");
  el.classList.remove("timer-growing", "is-running");
  el.style.left = "";
  el.style.top = "";
  el.style.width = "";
  el.style.height = "";
  el.style.transform = "";
  $("#screen-letter").classList.remove("time-up");
  var urg = $("#urgency-pill");
  if (urg) urg.hidden = true;
  updateTimerDisplay(state.timerRemainingMs);
}

function timerTick() {
  state.timerRemainingMs = state.timerEndAt - Date.now();
  if (state.timerRemainingMs <= 0) {
    state.timerRemainingMs = 0;
    updateTimerDisplay(0);
    if (hooks.onTimeout) hooks.onTimeout();
    return;
  }
  updateTimerDisplay(state.timerRemainingMs);
  var sec = Math.ceil(state.timerRemainingMs / 1000);
  var urg = $("#urgency-pill");
  if (urg) {
    if (sec <= 5 && sec >= 1) {
      urg.textContent = t().urgencyText;
      urg.hidden = false;
    } else {
      urg.hidden = true;
    }
  }
  if (sec <= 5 && sec !== state.timerLastBeepSec) {
    state.timerLastBeepSec = sec;
    playSfx("tick", sec);
    if (sec >= 1) speakCountdown(sec);
  }
}

export function startRoundTimer() {
  resetRoundTimer();
  state.timerEndAt = Date.now() + state.timerRemainingMs;
  state.timerRunning = true;
  $("#round-timer").classList.add("is-running");
  state.timerInterval = setInterval(timerTick, 100);
  startSway();
}

export function resumeRoundTimer() {
  if (state.timerRunning || state.roundOver || state.currentScreen !== "screen-letter") return;
  if (state.timerRemainingMs <= 0) state.timerRemainingMs = 1000;
  state.timerEndAt = Date.now() + state.timerRemainingMs;
  state.timerRunning = true;
  $("#round-timer").classList.add("is-running");
  state.timerInterval = setInterval(timerTick, 100);
  updateTimerDisplay(state.timerRemainingMs);
  startSway();
}

export function stopRoundTimer() {
  var wasRunning = state.timerRunning;
  if (state.timerRunning) state.timerRemainingMs = Math.max(0, state.timerEndAt - Date.now());
  if (state.timerInterval) { clearInterval(state.timerInterval); state.timerInterval = null; }
  state.timerRunning = false;
  stopSway();
  $("#round-timer").classList.remove("is-running");
  var urg = $("#urgency-pill");
  if (urg) urg.hidden = true;
  return wasRunning;
}
