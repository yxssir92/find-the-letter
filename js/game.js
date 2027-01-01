/* Core UI orchestration, game flow, scoreboards, streaks, and modals. */

import {
  COLORS,
  AVATAR_CHOICES,
  LETTERS,
  HARD_LETTERS,
  VERY_HARD_LETTERS,
  LETTER_COLORS,
  BG_LETTER_SPOTS,
  CROWN_ICON
} from "./config.js";
import { state, $, $all, esc, avatarText } from "./state.js";
import { t } from "./i18n.js";
import {
  loadPrefs,
  savePrefs,
  loadRecords,
  resetRecords,
  recordRoundWin,
  recordGameChampion
} from "./storage.js";
import { initMotion, transitionScreen, burstParticles } from "./motion.js";
import {
  playSfx,
  buzz,
  keepAwake,
  stopSpeech,
  playAlarmRing,
  stopAlarmRing,
  renderSoundBtn,
  renderVoiceBtn,
  initAudio
} from "./audio.js";
import {
  setCameraHooks,
  camLive,
  renderCamNote,
  renderCamStatus,
  updateCamVisibility,
  startCamera,
  stopCamera,
  initCamera
} from "./camera.js";
import {
  setTimerHooks,
  clampCustomSeconds,
  buildTimePickers,
  syncTimePickers,
  closeTimeModal,
  initTimePicker,
  updateTimerDisplay,
  resetRoundTimer,
  startRoundTimer,
  resumeRoundTimer,
  stopRoundTimer
} from "./timer.js";
import {
  setRecognitionHooks,
  loadAI,
  setBanner,
  hideBanner,
  renderBanner,
  clearDetectionOverlay,
  startDetection,
  stopDetection,
  startEnroll,
  renderEnroll,
  initEnroll
} from "./recognition.js";

/* ---------- background floating letters ---------- */
function initBgLetters() {
  var wrap = $("#bgLetters");
  BG_LETTER_SPOTS.forEach(function (s, i) {
    var el = document.createElement("span");
    el.textContent = s[0];
    el.style.left = s[1];
    el.style.top = s[2];
    el.style.fontSize = s[3] + "px";
    el.style.animationDelay = (i * 0.7) + "s";
    wrap.appendChild(el);
  });
}

/* ---------- screens ---------- */
function show(id, direction) {
  var prev = state.currentScreen;
  state.currentScreen = id;
  transitionScreen(prev, id, direction);
  updateCamVisibility();
}

function renderSkipHardToggle() {
  var btn = $("#skip-hard-toggle");
  if (!btn) return;
  btn.classList.toggle("on", state.skipVeryHard);
  btn.setAttribute("aria-pressed", state.skipVeryHard ? "true" : "false");
}

function renderTwistToggle() {
  var btn = $("#twist-toggle");
  if (!btn) return;
  btn.classList.toggle("on", state.twistMode);
  btn.setAttribute("aria-pressed", state.twistMode ? "true" : "false");
}

function renderSnapshotsToggle() {
  var btn = $("#snapshots-toggle");
  if (!btn) return;
  btn.classList.toggle("on", state.snapshotsOn);
  btn.setAttribute("aria-pressed", state.snapshotsOn ? "true" : "false");
}

function renderGoalPicker() {
  $all(".goal-option").forEach(function (btn) {
    var val = parseInt(btn.getAttribute("data-goal"), 10);
    btn.textContent = val === 0 ? t().goalEndless : t().goalPoints(val);
    var on = state.goalScore === val;
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });
}

function renderCameraModePicker() {
  $all(".mode-option").forEach(function (btn) {
    var isCam = btn.getAttribute("data-cam-mode") === "on";
    btn.textContent = isCam ? t().modeWithCam : t().modeWithoutCam;
    var on = state.useCamera === isCam;
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });
  var step3 = $("#step3-text");
  if (step3) step3.textContent = state.useCamera ? t().step3 : t().step3NoCam;
  var twistBtn = $("#twist-toggle");
  if (twistBtn) {
    twistBtn.addEventListener("click", function () {
      state.twistMode = !state.twistMode;
      savePrefs();
      renderTwistToggle();
      playSfx(state.twistMode ? "toggleOn" : "toggleOff");
    });
  }

  var snapBtn = $("#snapshots-toggle");
  if (snapBtn) snapBtn.hidden = !state.useCamera;
}

function renderFallbackLabel() {
  var el = $("#fallback-label");
  if (!el) return;
  el.textContent = state.sessionUseCamera ? t().fallbackLabel : t().fallbackLabelNoCam;
}

/* ---------- i18n ---------- */
function applyLang() {
  document.documentElement.lang = state.lang;
  $all("[data-i18n]").forEach(function (el) {
    var v = t()[el.getAttribute("data-i18n")];
    if (typeof v === "string") el.textContent = v;
  });
  $("#add-player").textContent = t().addPlayer;
  $("#start-game").textContent = t().start;
  $("#ready-btn").textContent = t().readyBtn;
  $("#next-round").textContent = state.goalReached ? t().toPodiumBtn : t().nextRound;
  $("#timeout-next").textContent = t().nextRound;
  buildTimePickers();
  syncTimePickers(null);
  renderGoalPicker();
  renderCameraModePicker();
  renderFallbackLabel();
  renderSkipHardToggle();
  renderTwistToggle();
  renderSnapshotsToggle();
  $("#lang-de").classList.toggle("on", state.lang === "de");
  $("#lang-en").classList.toggle("on", state.lang === "en");
  renderSoundBtn();
  renderVoiceBtn();
  var recBtn = $("#records-btn");
  if (recBtn) recBtn.setAttribute("aria-label", t().recordsBtnLabel);
  $("#flip-cam").setAttribute("aria-label", t().flipCam);
  renderCamStatus();
  renderCamNote();
  renderPlayerInputs();
  renderScoreboards();
  renderRoundTags();
  renderBanner();
  if (state.currentScreen === "screen-enroll") renderEnroll();
}

/* ---------- setup: players ---------- */
function renderPlayerInputs() {
  var wrap = $("#player-inputs");
  wrap.innerHTML = "";
  while (state.avatars.length < state.names.length) state.avatars.push("");
  state.names.forEach(function (name, i) {
    var row = document.createElement("div");
    row.className = "player-row";
    var customAv = state.avatars[i] || "";
    var initial = (name.trim().charAt(0) || String(i + 1)).toUpperCase();
    var display = customAv || initial;
    row.innerHTML =
      '<button type="button" class="avatar avatar-btn" style="background:' + COLORS[i] + '" title="' + esc(t().changeAvatar) + '" aria-label="' + esc(t().changeAvatar) + '">' + esc(display) + '</button>' +
      '<input type="text" maxlength="16" autocomplete="off" value="' + esc(name) + '" placeholder="' + esc(t().playerPh(i + 1)) + '" aria-label="' + esc(t().playerPh(i + 1)) + '">' +
      '<button type="button" class="remove-btn" aria-label="' + esc(t().removePlayer) + '" ' + (state.names.length <= 2 ? "disabled" : "") + '>×</button>';
    var avBtn = row.querySelector(".avatar-btn");
    var input = row.querySelector("input");
    avBtn.addEventListener("click", function () {
      var cur = state.avatars[i] || "";
      var idx = AVATAR_CHOICES.indexOf(cur);
      var next = AVATAR_CHOICES[(idx + 1) % AVATAR_CHOICES.length];
      state.avatars[i] = next;
      avBtn.textContent = next || (input.value.trim().charAt(0) || String(i + 1)).toUpperCase();
      avBtn.classList.remove("avatar-pop");
      void avBtn.offsetWidth;
      avBtn.classList.add("avatar-pop");
      playSfx("tap");
      savePrefs();
    });
    input.addEventListener("input", function () {
      state.names[i] = input.value;
      if (!state.avatars[i]) {
        avBtn.textContent = (input.value.trim().charAt(0) || String(i + 1)).toUpperCase();
      }
      savePrefs();
    });
    row.querySelector(".remove-btn").addEventListener("click", function () {
      if (state.names.length <= 2) return;
      state.names.splice(i, 1);
      state.avatars.splice(i, 1);
      savePrefs();
      renderPlayerInputs();
    });
    wrap.appendChild(row);
  });
  $("#add-player").disabled = state.names.length >= 6;
}

/* ---------- round tags & scoreboard ---------- */
function renderRoundTags() {
  $all("[data-round-tag]").forEach(function (el) { el.textContent = t().round(state.round); });
}

function renderScoreboards() {
  var max = state.players.reduce(function (m, p) { return Math.max(m, p.score); }, 0);
  var roundLabel = state.goalScore > 0
    ? t().roundWithGoal(state.round, state.goalScore)
    : t().round(state.round);
  var html = '<div class="sb-head"><span>' + esc(t().scoreboard) + '</span><span>' + esc(roundLabel) + '</span></div>';
  state.players.forEach(function (p, i) {
    var onFire = state.streakCount >= 2 && state.streakPlayer === i;
    html += '<div class="sb-row">' +
      '<span class="avatar" style="background:' + p.color + '">' + esc(avatarText(p)) + '</span>' +
      '<span class="sb-name-wrap">' +
        (onFire ? '<span class="streak-crown" aria-hidden="true">👑</span>' : "") +
        '<span class="sb-name">' + esc(p.name) + '</span>' +
      '</span>' +
      (max > 0 && p.score === max && !onFire ? CROWN_ICON : "") +
      '<span class="sb-pts">' + p.score + '</span></div>';
  });
  $all("[data-scoreboard]").forEach(function (el) { el.innerHTML = html; });
}

/* ---------- timeout ---------- */
function handleTimeout() {
  if (state.roundOver || state.currentScreen !== "screen-letter" || state.modalOpen) return;
  state.roundOver = true;
  stopRoundTimer();
  state.timerRemainingMs = 0;
  updateTimerDisplay(0);
  stopDetection();
  if (state.letterTimer) { clearTimeout(state.letterTimer); state.letterTimer = null; }
  state.streakPlayer = -1;
  state.streakCount = 0;
  state.pendingFire = null;
  state.brokenStreak = null;
  stopSpeech();
  playAlarmRing();
  buzz([140, 60, 140, 60, 220]);
  $("#live").textContent = t().timeoutTitle + " " + t().timeoutText;

  var screen = $("#screen-letter");
  var el = $("#round-timer");
  var rect = el.getBoundingClientRect();
  screen.classList.add("time-up");
  el.classList.add("timer-growing");
  el.style.left = rect.left + "px";
  el.style.top = rect.top + "px";
  el.style.width = rect.width + "px";
  el.style.height = rect.height + "px";
  void el.offsetWidth;
  el.style.left = "50%";
  el.style.top = "42%";
  el.style.transform = "translate(-50%,-50%) scale(2.7) rotate(-4deg)";

  var reduced = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  state.timeoutTransition = setTimeout(function () {
    state.timeoutTransition = null;
    renderScoreboards();
    renderRoundTags();
    show("screen-timeout");
    resetRoundTimer();
    var clockEl = $("#timeout-clock");
    if (clockEl) {
      clockEl.classList.remove("is-ringing");
      void clockEl.offsetWidth;
      clockEl.classList.add("is-ringing");
    }
    var nextBtn = $("#timeout-next");
    nextBtn.disabled = true;
    setTimeout(function () { nextBtn.disabled = false; }, 600);
  }, reduced ? 700 : 1850);
}

/* ---------- streak ("on fire") ---------- */
function resetStreak() {
  state.streakPlayer = -1;
  state.streakCount = 0;
  state.prevStreak = null;
  state.pendingFire = null;
  state.brokenStreak = null;
  state.longestStreaks = [];
  state.lastFireTextIdx = -1;
  state.lastComebackTextIdx = -1;
}

function isStreakMilestone(n) {
  return n === 2 || (n >= 5 && n % 5 === 0);
}

function pickMessage(list, lastIdx) {
  if (list.length < 2) return 0;
  var idx;
  do { idx = Math.floor(Math.random() * list.length); } while (idx === lastIdx);
  return idx;
}

function renderWinnerStreak() {
  var onFire = state.lastWinner >= 0 && state.streakPlayer === state.lastWinner && state.streakCount >= 2;
  $("#winner-crown").hidden = !onFire;
  var pill = $("#streak-pill");
  pill.hidden = !onFire;
  if (onFire) pill.textContent = t().streakPill(state.streakCount);
}

function showFireOverlay() {
  var msg = state.pendingFire;
  state.pendingFire = null;
  var p = msg ? state.players[msg.player] : state.players[state.streakPlayer];
  if (!p) { advanceToNextRound(); return; }
  var title, text;
  if (msg && msg.kind === "comeback") {
    var ci = pickMessage(t().comebackTexts, state.lastComebackTextIdx);
    state.lastComebackTextIdx = ci;
    title = t().comebackTitles[ci % t().comebackTitles.length](p.name);
    text = t().comebackTexts[ci](p.name, msg.other, msg.target);
  } else {
    var count = msg ? msg.count : state.streakCount;
    var fi = pickMessage(t().fireTexts, state.lastFireTextIdx);
    state.lastFireTextIdx = fi;
    title = t().fireTitles[fi % t().fireTitles.length](p.name);
    text = t().fireTexts[fi](count);
  }
  $("#fire-title").textContent = title;
  $("#fire-text").textContent = text;
  var rain = $("#fire-rain");
  rain.innerHTML = "";
  for (var i = 0; i < 44; i++) {
    var flame = document.createElement("span");
    flame.textContent = "🔥";
    flame.style.left = (Math.random() * 96) + "%";
    flame.style.fontSize = (22 + Math.random() * 34) + "px";
    flame.style.animationDuration = (1.9 + Math.random() * 1.7) + "s";
    flame.style.animationDelay = (Math.random() * 0.9) + "s";
    flame.style.setProperty("--drift", Math.round(-150 + Math.random() * 300) + "px");
    flame.style.setProperty("--spin", Math.round(-170 + Math.random() * 340) + "deg");
    rain.appendChild(flame);
  }
  $("#fire-overlay").hidden = false;
  $("#live").textContent = title + " " + text;
  playSfx("fire");
  buzz([60, 40, 60, 40, 140]);
  try { $("#fire-go").focus({ preventScroll: true }); } catch (e) {}
}

function hideFireOverlay() {
  $("#fire-overlay").hidden = true;
  $("#fire-rain").innerHTML = "";
}

/* ---------- next round / end game ---------- */
function advanceToNextRound() {
  if (state.roundResetPending) {
    state.round = 1;
    state.roundResetPending = false;
  } else {
    state.round += 1;
  }
  renderRoundTags();
  startCountdown();
}

function goNextRound() {
  if (state.goalReached) {
    showPodium();
    return;
  }
  if (state.pendingFire && state.players[state.pendingFire.player]) {
    showFireOverlay();
    return;
  }
  state.pendingFire = null;
  advanceToNextRound();
}

function captureSnapshot(playerIdx, recognized, seconds) {
  if (!state.snapshotsOn || !camLive()) return false;
  try {
    var video = $("#cam");
    if (!video || !video.videoWidth || !video.videoHeight) return false;
    var maxW = 420;
    var scale = Math.min(1, maxW / video.videoWidth);
    var w = Math.max(1, Math.round(video.videoWidth * scale));
    var h = Math.max(1, Math.round(video.videoHeight * scale));
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var ctx = c.getContext("2d");
    if (state.camMirror) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, w, h);
    var dataUrl = c.toDataURL("image/jpeg", 0.78);
    var p = state.players[playerIdx];
    state.snapshots.push({
      dataUrl: dataUrl,
      playerName: p.name,
      playerColor: p.color,
      letter: state.currentLetter,
      word: recognized ? recognized.word : "",
      seconds: seconds,
      round: state.round
    });
    return true;
  } catch (e) {
    return false;
  }
}

function dataUrlToBlob(dataUrl) {
  var parts = dataUrl.split(",");
  var mime = (parts[0].match(/:(.*?);/) || [])[1] || "image/jpeg";
  var bin = atob(parts[1]);
  var arr = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

async function shareOrSaveSnapshot(snap, btn) {
  if (!snap || !snap.dataUrl) return;
  playSfx("tap");
  var safeName = (snap.playerName || "player").replace(/[^a-z0-9_-]/gi, "").slice(0, 14) || "player";
  var filename = "find-the-letter-" + snap.letter + "-" + safeName + ".jpg";
  try {
    var blob = dataUrlToBlob(snap.dataUrl);
    if (navigator.share && typeof File === "function") {
      var file = new File([blob], filename, { type: "image/jpeg" });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "Find the Letter",
          text: t().sharePhotoText(snap.playerName, snap.letter)
        });
        return;
      }
    }
  } catch (e) {
    if (e && e.name === "AbortError") return;
  }
  /* Fallback: direct image download */
  try {
    var a = document.createElement("a");
    a.href = snap.dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (btn) {
      var orig = btn.textContent;
      btn.textContent = t().photoSaved;
      btn.disabled = true;
      setTimeout(function () {
        btn.textContent = orig;
        btn.disabled = false;
      }, 1500);
    }
  } catch (e) {}
}

function showPodium() {
  state.counting = false;
  stopSpeech();
  stopAlarmRing();
  var clockEl = $("#timeout-clock");
  if (clockEl) clockEl.classList.remove("is-ringing");
  stopDetection();
  clearLetterCompact();
  if (state.timeoutTransition) { clearTimeout(state.timeoutTransition); state.timeoutTransition = null; }
  resetRoundTimer();
  state.roundOver = true;
  hideFireOverlay();
  closeTimeModal();

  var ranked = state.players.map(function (p, idx) {
    return {
      idx: idx,
      name: p.name,
      avatar: p.avatar || "",
      score: p.score,
      color: p.color,
      longest: state.longestStreaks[idx] || 0
    };
  }).sort(function (a, b) {
    if (b.score !== a.score) return b.score - a.score;
    return b.longest - a.longest;
  });

  var isTie = ranked.length > 1 && ranked[0].score === ranked[1].score;
  $("#podium-title").textContent = isTie
    ? t().podiumTie
    : t().podiumWinner(ranked[0].name);

  /* Visual podium order: 2nd (left), 1st (center), 3rd (right) */
  var slots = [];
  if (ranked[1]) slots.push({ place: 2, medal: "🥈", p: ranked[1] });
  if (ranked[0]) slots.push({ place: 1, medal: "🥇", p: ranked[0] });
  if (ranked[2]) slots.push({ place: 3, medal: "🥉", p: ranked[2] });

  $("#podium-stage").innerHTML = slots.map(function (s) {
    return '<div class="podium-col place-' + s.place + '">' +
      '<div class="podium-medal" aria-hidden="true">' + s.medal + '</div>' +
      '<span class="avatar" style="background:' + s.p.color + '">' + esc(avatarText(s.p)) + '</span>' +
      '<div class="podium-name">' + esc(s.p.name) + '</div>' +
      '<div class="podium-bar"><span class="podium-pts">' + s.p.score + '</span></div>' +
    '</div>';
  }).join("");

  var rest = ranked.slice(3);
  var restEl = $("#podium-rest");
  if (rest.length) {
    restEl.hidden = false;
    restEl.innerHTML = rest.map(function (p, idx) {
      return '<div class="podium-rest-row">' +
        '<span class="podium-rank">' + (idx + 4) + '.</span>' +
        '<span class="avatar" style="background:' + p.color + '">' + esc(avatarText(p)) + '</span>' +
        '<span class="podium-rest-name">' + esc(p.name) + '</span>' +
        '<span class="sb-pts">' + p.score + '</span>' +
      '</div>';
    }).join("");
  } else {
    restEl.hidden = true;
    restEl.innerHTML = "";
  }

  /* Match highlights */
  var bestStreakVal = 0, bestStreakName = "";
  state.players.forEach(function (p, idx) {
    var l = state.longestStreaks[idx] || 0;
    if (l > bestStreakVal) { bestStreakVal = l; bestStreakName = p.name; }
  });
  var statsHtml = '';
  if (state.bestFind) {
    statsHtml += '<div class="stat-card">' +
      '<div class="stat-label">' + esc(t().statFastest) + '</div>' +
      '<div class="stat-val">' + esc(t().statSec(state.bestFind.seconds)) + '</div>' +
      '<div class="stat-sub">' + esc(state.bestFind.name + " (" + state.bestFind.letter + ")") + '</div>' +
    '</div>';
  }
  if (bestStreakVal > 0) {
    statsHtml += '<div class="stat-card">' +
      '<div class="stat-label">' + esc(t().statStreak) + '</div>' +
      '<div class="stat-val">' + esc(t().statWins(bestStreakVal)) + '</div>' +
      '<div class="stat-sub">' + esc(bestStreakName) + '</div>' +
    '</div>';
  }
  statsHtml += '<div class="stat-card">' +
    '<div class="stat-label">' + esc(t().statRounds) + '</div>' +
    '<div class="stat-val">' + state.round + '</div>' +
    '<div class="stat-sub">' + esc(state.goalScore > 0 ? t().goalPoints(state.goalScore) : t().goalEndless) + '</div>' +
  '</div>';
  $("#podium-stats").innerHTML = statsHtml;

  /* Local snapshot gallery */
  var galSec = $("#podium-gallery-section");
  var galEl = $("#podium-gallery");
  if (state.snapshots.length) {
    galSec.hidden = false;
    galEl.innerHTML = state.snapshots.map(function (snap, idx) {
      var cap = snap.playerName + " · " + snap.letter +
        (snap.word ? (" (" + snap.word + ")") : "");
      return '<figure class="gallery-card">' +
        '<img src="' + snap.dataUrl + '" alt="' + esc(cap) + '">' +
        '<figcaption>' +
          '<span class="gallery-badge" style="background:' + snap.playerColor + '">' + esc(snap.letter) + '</span>' +
          '<span class="gallery-meta">' +
            '<strong>' + esc(snap.playerName) + '</strong>' +
            '<span>' + esc(t().statSec(snap.seconds)) + (snap.word ? (" · " + esc(snap.word)) : "") + '</span>' +
          '</span>' +
        '</figcaption>' +
        '<button type="button" class="gallery-share-btn" data-snap-idx="' + idx + '">' + esc(t().sharePhoto) + '</button>' +
      '</figure>';
    }).join("");
    $all(".gallery-share-btn", galEl).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var sIdx = parseInt(btn.getAttribute("data-snap-idx"), 10);
        shareOrSaveSnapshot(state.snapshots[sIdx], btn);
      });
    });
  } else {
    galSec.hidden = true;
    galEl.innerHTML = "";
  }

  show("screen-podium");
  confettiBurst($("#podium-confetti"));
  playSfx("podium");
  buzz([70, 40, 70, 40, 180]);

  /* Persist champion into all-time Hall of Fame */
  if (!isTie && ranked[0] && ranked[0].score > 0) {
    recordGameChampion({
      name: ranked[0].name,
      avatar: ranked[0].avatar,
      color: ranked[0].color
    });
  } else if (ranked.some(function (p) { return p.score > 0; })) {
    recordGameChampion(null);
  }
}

/* ---------- Hall of Fame modal ---------- */
var recordsModalOpen = false;

function renderRecordsModal() {
  var rec = loadRecords();
  var body = $("#records-body");
  var resetBtn = $("#records-reset");
  var champs = Object.keys(rec.champions).map(function (k) {
    return rec.champions[k];
  }).sort(function (a, b) { return b.wins - a.wins; }).slice(0, 3);

  var hasAny = rec.fastestFind || rec.longestStreak || champs.length || rec.totalRounds > 0;
  if (resetBtn) resetBtn.hidden = !hasAny;

  if (!hasAny) {
    body.innerHTML = '<p class="records-empty">' + esc(t().recordsEmpty) + '</p>';
    return;
  }

  var html = '<div class="records-list">';
  if (rec.fastestFind) {
    var ff = rec.fastestFind;
    html += '<div class="record-card">' +
      '<div class="record-label">' + esc(t().recordsFastest) + '</div>' +
      '<div class="record-main">' +
        '<span class="avatar" style="background:' + ff.color + '">' + esc(avatarText(ff)) + '</span>' +
        '<span class="record-name">' + esc(ff.name) + ' (' + esc(ff.letter) + ')</span>' +
        '<span class="record-val">' + esc(t().statSec(ff.seconds)) + '</span>' +
      '</div>' +
    '</div>';
  }
  if (rec.longestStreak) {
    var ls = rec.longestStreak;
    html += '<div class="record-card">' +
      '<div class="record-label">' + esc(t().recordsStreak) + '</div>' +
      '<div class="record-main">' +
        '<span class="avatar" style="background:' + ls.color + '">' + esc(avatarText(ls)) + '</span>' +
        '<span class="record-name">' + esc(ls.name) + '</span>' +
        '<span class="record-val">' + esc(t().statWins(ls.count)) + '</span>' +
      '</div>' +
    '</div>';
  }
  if (champs.length) {
    var medals = ["🥇", "🥈", "🥉"];
    html += '<div class="record-card">' +
      '<div class="record-label">' + esc(t().recordsChampions) + '</div>' +
      champs.map(function (c, idx) {
        return '<div class="record-main">' +
          '<span class="record-medal" aria-hidden="true">' + medals[idx] + '</span>' +
          '<span class="avatar" style="background:' + c.color + '">' + esc(avatarText(c)) + '</span>' +
          '<span class="record-name">' + esc(c.name) + '</span>' +
          '<span class="record-val">' + esc(t().recordsWinCount(c.wins)) + '</span>' +
        '</div>';
      }).join("") +
    '</div>';
  }
  html += '</div>';
  html += '<p class="records-totals">' + esc(t().recordsTotals(rec.totalGames, rec.totalRounds)) + '</p>';
  body.innerHTML = html;
}

function openRecordsModal() {
  if (recordsModalOpen || state.modalOpen || state.timeModalOpen) return;
  recordsModalOpen = true;
  renderRecordsModal();
  $("#records-modal").hidden = false;
  playSfx("modalOpen");
  try { $("#records-close").focus({ preventScroll: true }); } catch (e) {}
}

function closeRecordsModal() {
  recordsModalOpen = false;
  $("#records-modal").hidden = true;
}

function clearLetterCompact() {
  if (state.letterTimer) { clearTimeout(state.letterTimer); state.letterTimer = null; }
  if (state.spinTimer) { clearTimeout(state.spinTimer); state.spinTimer = null; }
  state.spinRun++;
  $("#screen-letter").classList.remove("compact", "is-spinning");
  $("#the-letter").classList.remove("is-spinning");
}

function endGameToSetup() {
  state.counting = false;
  stopSpeech();
  stopAlarmRing();
  var clockEl = $("#timeout-clock");
  if (clockEl) clockEl.classList.remove("is-ringing");
  stopDetection();
  clearLetterCompact();
  if (state.timeoutTransition) { clearTimeout(state.timeoutTransition); state.timeoutTransition = null; }
  resetRoundTimer();
  state.roundOver = false;
  state.lastWinner = -1;
  state.lastRecognized = null;
  state.bestFind = null;
  state.lastFindSeconds = null;
  state.snapshots = [];
  state.goalReached = false;
  state.currentTwist = null;
  state.roundsSinceTwist = 0;
  resetStreak();
  renderWinnerStreak();
  state.faceDescriptors = [];
  $("#undo-point").hidden = true;
  $("#find-time-pill").hidden = true;
  var atp = $("#alltime-pill");
  if (atp) atp.hidden = true;
  state.modalOpen = false;
  $("#end-modal").hidden = true;
  closeTimeModal();
  hideFireOverlay();
  stopCamera(false);
  show("screen-setup");
}

function openEndModal() {
  if (state.modalOpen) return;
  state.modalReturnScreen = state.currentScreen;
  state.modalTimerWasRunning = state.currentScreen === "screen-letter" ? stopRoundTimer() : false;
  state.modalOpen = true;
  $("#end-modal").hidden = false;
  playSfx("modalOpen");
  try { $("#end-one-more").focus({ preventScroll: true }); } catch (e) {}
}

function closeEndModalResume() {
  $("#end-modal").hidden = true;
  state.modalOpen = false;
  if (state.modalReturnScreen === "screen-letter" && state.modalTimerWasRunning &&
      !state.roundOver && !state.recognizedPending) {
    resumeRoundTimer();
  }
  state.modalTimerWasRunning = false;
}

/* ---------- game flow ---------- */
function startCountdown() {
  if (state.counting) return;
  state.counting = true;
  stopSpeech();
  stopAlarmRing();
  var clockEl = $("#timeout-clock");
  if (clockEl) clockEl.classList.remove("is-ringing");
  stopDetection();
  clearLetterCompact();
  resetRoundTimer();
  state.roundOver = false;
  keepAwake();
  show("screen-count");
  var num = $("#count-num");
  var n = 3;
  function tick() {
    num.textContent = n;
    num.classList.remove("pop");
    void num.offsetWidth;
    num.classList.add("pop");
    $("#live").textContent = n;
    playSfx("countdown", n);
    buzz(35);
    if (n === 1) {
      setTimeout(showLetter, 1000);
    } else {
      n--;
      setTimeout(tick, 1000);
    }
  }
  tick();
}

/* ---------- letter deck (shuffled, no repeats until exhausted) ---------- */
function refillLetterDeck() {
  var pool = LETTERS.split("").filter(function (ch) {
    return !(state.skipVeryHard && VERY_HARD_LETTERS.indexOf(ch) >= 0);
  });
  var deck = pool.length ? pool : LETTERS.split("");
  for (var i = deck.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  /* Avoid drawing the exact same letter twice across deck boundaries. */
  if (deck.length > 1 && deck[deck.length - 1] === state.lastLetter) {
    var swapIdx = Math.floor(Math.random() * (deck.length - 1));
    var last = deck[deck.length - 1];
    deck[deck.length - 1] = deck[swapIdx];
    deck[swapIdx] = last;
  }
  state.letterDeck = deck;
}

function drawNextLetter() {
  if (!state.letterDeck.length) refillLetterDeck();
  return state.letterDeck.pop();
}

function showLetter() {
  state.counting = false;
  var letter = drawNextLetter();
  state.lastLetter = letter;
  state.currentLetter = letter;
  clearLetterCompact();

  var el = $("#the-letter");
  var screen = $("#screen-letter");
  var colorIdx;
  do { colorIdx = Math.floor(Math.random() * LETTER_COLORS.length); }
  while (colorIdx === state.lastLetterColorIdx);
  state.lastLetterColorIdx = colorIdx;

  var hard = HARD_LETTERS.indexOf(letter) >= 0;
  var badge = $("#hard-badge");
  var twistBadge = $("#twist-badge");
  badge.hidden = true;
  if (twistBadge) twistBadge.hidden = true;
  state.currentTwist = null;
  el.classList.remove("is-hard", "letter-pop");
  el.parentNode.classList.remove("is-hard");

  /* Pick an optional Party-Twist roughly every 2-3 rounds (starting Round 2+) */
  var roundTwist = null;
  if (state.twistMode && state.round >= 2) {
    if (state.roundsSinceTwist >= 2 || Math.random() < 0.38) {
      var list = t().twists || [];
      if (list.length) {
        var ti = pickMessage(list, state.lastTwistIdx);
        state.lastTwistIdx = ti;
        roundTwist = list[ti];
        state.roundsSinceTwist = 0;
      }
    } else {
      state.roundsSinceTwist += 1;
    }
  } else if (state.twistMode) {
    state.roundsSinceTwist = 1;
  }

  state.ignoreKeys = {};
  renderRoundTags();
  renderWinnerGrid();
  resetRoundTimer();
  hideBanner();
  renderFallbackLabel();
  show("screen-letter");

  function lockFinalLetter() {
    screen.classList.remove("is-spinning");
    el.classList.remove("is-spinning");
    el.textContent = letter;
    el.style.setProperty("--letter-color", LETTER_COLORS[colorIdx][0]);
    el.style.setProperty("--letter-shadow", LETTER_COLORS[colorIdx][1]);
    el.classList.toggle("is-hard", hard);
    el.parentNode.classList.toggle("is-hard", hard);
    badge.textContent = t().hardBadge;
    badge.hidden = !hard;
    state.currentTwist = roundTwist;
    if (twistBadge) {
      if (roundTwist) {
        twistBadge.textContent = roundTwist.label;
        twistBadge.hidden = false;
      } else {
        twistBadge.hidden = true;
      }
    }
    el.classList.remove("letter-pop");
    void el.offsetWidth;
    el.classList.add("letter-pop");
    $("#find-text").textContent = state.sessionUseCamera
      ? t().findText(letter)
      : t().findTextNoCam(letter);
    $("#live").textContent = letter;
    state.roundOver = false;
    startRoundTimer();
    if (state.sessionUseCamera) startDetection();
    else hideBanner();
    playSfx(hard ? "hardLetter" : "letter");
    buzz([70, 40, 140]);

    if (state.sessionUseCamera) {
      state.letterTimer = setTimeout(function () {
        state.letterTimer = null;
        if (state.currentScreen !== "screen-letter") return;
        screen.classList.add("compact");
        $("#find-text").textContent = t().showText(state.currentLetter);
      }, 2600);
    }
  }

  var reduced = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) {
    lockFinalLetter();
    return;
  }

  /* Gameshow roulette spin (~700ms decelerating wheel before locking the letter) */
  var mySpin = ++state.spinRun;
  var delays = [45, 52, 60, 70, 84, 102, 126, 155];
  var stepIdx = 0;
  var prevChar = "";
  state.roundOver = true; /* prevent accidental tap during the 0.7s spin */
  screen.classList.add("is-spinning");
  el.classList.add("is-spinning");
  $("#find-text").textContent = t().countText;

  function spinStep() {
    if (mySpin !== state.spinRun || state.currentScreen !== "screen-letter") return;
    if (stepIdx >= delays.length) {
      state.spinTimer = null;
      lockFinalLetter();
      return;
    }
    var ch;
    do { ch = LETTERS.charAt(Math.floor(Math.random() * 26)); }
    while (ch === prevChar || (stepIdx === delays.length - 1 && ch === letter));
    prevChar = ch;
    var c = LETTER_COLORS[(colorIdx + stepIdx + 1) % LETTER_COLORS.length];
    el.textContent = ch;
    el.style.setProperty("--letter-color", c[0]);
    el.style.setProperty("--letter-shadow", c[1]);
    playSfx("wheelTick", stepIdx);
    var wait = delays[stepIdx++];
    state.spinTimer = setTimeout(spinStep, wait);
  }
  spinStep();
}

function renderWinnerGrid() {
  var grid = $("#winner-grid");
  grid.innerHTML = "";
  state.players.forEach(function (p, i) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "player-btn";
    var onFire = state.streakCount >= 2 && state.streakPlayer === i;
    btn.innerHTML =
      '<span class="avatar" style="background:' + p.color + '">' + esc(avatarText(p)) + '</span>' +
      '<span class="btn-name-wrap">' +
        (onFire ? '<span class="streak-crown" aria-hidden="true">👑</span>' : "") +
        '<span class="pname">' + esc(p.name) + '</span>' +
      '</span>';
    btn.addEventListener("click", function () { declareWinner(i); });
    grid.appendChild(btn);
  });
}

function declareWinner(i, recognized) {
  if (state.roundOver || state.modalOpen || state.currentScreen !== "screen-letter") return;
  state.roundOver = true;
  stopRoundTimer();
  if (state.letterTimer) { clearTimeout(state.letterTimer); state.letterTimer = null; }
  recognized = recognized || state.recognizedPending;
  state.detectRun++;
  state.recognizedPending = null;
  clearDetectionOverlay();
  $("#winner-grid").classList.remove("needs-name");
  hideBanner();

  var basePts = HARD_LETTERS.indexOf(state.currentLetter) >= 0 ? 2 : 1;
  state.lastPoints = (state.currentTwist && state.currentTwist.doublePoints)
    ? basePts * 2
    : basePts;
  state.players[i].score += state.lastPoints;
  state.lastWinner = i;
  $("#plus-points").textContent = t().pointsLabel(state.lastPoints);

  /* Measure how fast the object was found */
  var elapsedSec = Math.max(
    0.1,
    (state.activeRoundSeconds * 1000 - state.timerRemainingMs) / 1000
  );
  state.lastFindSeconds = elapsedSec;
  var prevBestFind = state.bestFind ? Object.assign({}, state.bestFind) : null;
  var isRecord = !!state.bestFind && elapsedSec < state.bestFind.seconds;
  if (!state.bestFind || elapsedSec < state.bestFind.seconds) {
    state.bestFind = {
      playerIdx: i,
      name: state.players[i].name,
      seconds: elapsedSec,
      letter: state.currentLetter
    };
  }
  var timePill = $("#find-time-pill");
  timePill.textContent = isRecord ? t().findTimeRecord(elapsedSec) : t().findTime(elapsedSec);
  timePill.hidden = false;

  var capturedSnap = captureSnapshot(i, recognized, elapsedSec);

  state.prevStreak = {
    player: state.streakPlayer,
    count: state.streakCount,
    pending: state.pendingFire,
    broken: state.brokenStreak,
    longest: state.longestStreaks.slice(),
    points: state.lastPoints,
    bestFind: prevBestFind,
    capturedSnap: capturedSnap
  };
  if (state.streakPlayer === i) {
    state.streakCount += 1;
  } else {
    if (state.streakPlayer >= 0 && state.streakCount >= 2) {
      state.brokenStreak = { player: state.streakPlayer, count: state.streakCount };
    }
    state.streakPlayer = i;
    state.streakCount = 1;
  }
  state.longestStreaks[i] = Math.max(state.longestStreaks[i] || 0, state.streakCount);
  state.pendingFire = null;
  if (isStreakMilestone(state.streakCount)) {
    if (state.streakCount === 2 && state.brokenStreak && state.brokenStreak.player !== i &&
        state.players[state.brokenStreak.player]) {
      state.pendingFire = {
        kind: "comeback",
        player: i,
        count: state.streakCount,
        other: state.players[state.brokenStreak.player].name,
        target: Math.max(state.brokenStreak.count, state.longestStreaks[state.brokenStreak.player] || 0)
      };
    } else {
      state.pendingFire = { kind: "milestone", player: i, count: state.streakCount };
    }
  }
  renderWinnerStreak();
  var recResult = recordRoundWin({
    name: state.players[i].name,
    avatar: state.players[i].avatar,
    color: state.players[i].color,
    seconds: elapsedSec,
    letter: state.currentLetter,
    streak: state.streakCount
  });
  var alltimePill = $("#alltime-pill");
  if (alltimePill) {
    if (recResult.newFastest) {
      alltimePill.textContent = t().allTimeFastestPill;
      alltimePill.hidden = false;
    } else if (recResult.newStreak) {
      alltimePill.textContent = t().allTimeStreakPill;
      alltimePill.hidden = false;
    } else {
      alltimePill.hidden = true;
    }
  }
  state.lastRecognized = recognized || null;
  $("#undo-point").hidden = false;
  $("#winner-name").textContent = state.players[i].name;
  var pill = $("#recognized-pill");
  if (recognized) {
    pill.textContent = t().recognizedPill(recognized.word, state.currentLetter);
    pill.hidden = false;
    $("#winner-sub").textContent = t().winnerTextRecognized;
  } else {
    pill.hidden = true;
    $("#winner-sub").textContent = state.sessionUseCamera ? t().winnerText : t().winnerTextNoCam;
  }
  state.goalReached = state.goalScore > 0 && state.players[i].score >= state.goalScore;
  var nextBtn = $("#next-round");
  nextBtn.textContent = state.goalReached ? t().toPodiumBtn : t().nextRound;
  renderScoreboards();
  show("screen-winner", "forward");

  nextBtn.disabled = true;
  setTimeout(function () { nextBtn.disabled = false; }, 700);
  confettiBurst();
  if (recognized) {
    burstParticles(window.innerWidth / 2, window.innerHeight * 0.34, {
      count: 22,
      spread: 310,
      size: 5,
      life: 0.48,
      palette: [state.players[i].color, "#2fe07a", "#ffd93d", "#ffffff"]
    });
  }
  playSfx("win");
  buzz([60, 40, 60, 40, 160]);
}

function confettiBurst(target) {
  var wrap = target || $("#confetti");
  if (!wrap) return;
  wrap.innerHTML = "";
  var cols = ["#ff2e88", "#ff8a3d", "#ffd93d", "#2fd4c4", "#ffffff", "#7b61ff"];
  for (var i = 0; i < 70; i++) {
    var piece = document.createElement("i");
    piece.style.left = (Math.random() * 100) + "%";
    piece.style.background = cols[i % cols.length];
    piece.style.animationDuration = (1.6 + Math.random() * 1.6) + "s";
    piece.style.animationDelay = (Math.random() * 0.5) + "s";
    piece.style.transform = "rotate(" + (Math.random() * 180) + "deg)";
    if (i % 3 === 0) piece.style.borderRadius = "50%";
    wrap.appendChild(piece);
  }
}

/* ---------- wire all modules & event listeners ---------- */
export function initApp() {
  loadPrefs();
  initBgLetters();
  initMotion();
  initAudio();
  initCamera();
  initTimePicker();
  initEnroll();

  setCameraHooks({
    onCamStarted: function () {
      /* Load AI models only after the camera stream is live so model
         downloads/WebGL shader compilation never stall iPhone camera startup. */
      if (state.sessionUseCamera) loadAI();
      if (state.currentScreen === "screen-letter" && !state.recognizedPending) startDetection();
      else if (state.currentScreen === "screen-enroll") renderEnroll();
    },
    onCamFailed: function () {
      if (state.currentScreen === "screen-letter" && !state.recognizedPending) {
        setBanner("", "camoff");
      }
    },
    onCamStarting: function () {
      if (state.currentScreen === "screen-letter" && !state.recognizedPending) {
        setBanner("searching", "camstarting");
      }
    }
  });

  setTimerHooks({
    onTimeout: handleTimeout
  });

  setRecognitionHooks({
    onDeclareWinner: declareWinner,
    onShowScreen: show,
    onAfterEnroll: function () {
      renderScoreboards();
      renderRoundTags();
      show("screen-tap");
    }
  });

  $("#lang-de").addEventListener("click", function () { state.lang = "de"; savePrefs(); applyLang(); playSfx("tap"); });
  $("#lang-en").addEventListener("click", function () { state.lang = "en"; savePrefs(); applyLang(); playSfx("tap"); });

  $all(".goal-option").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.goalScore = parseInt(btn.getAttribute("data-goal"), 10) || 0;
      savePrefs();
      renderGoalPicker();
      playSfx("tap");
    });
  });

  $all(".mode-option").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.useCamera = btn.getAttribute("data-cam-mode") === "on";
      savePrefs();
      renderCameraModePicker();
      playSfx("tap");
    });
  });

  var skipHardBtn = $("#skip-hard-toggle");
  if (skipHardBtn) {
    skipHardBtn.addEventListener("click", function () {
      state.skipVeryHard = !state.skipVeryHard;
      state.letterDeck = [];
      savePrefs();
      renderSkipHardToggle();
      playSfx(state.skipVeryHard ? "toggleOn" : "toggleOff");
    });
  }

  var twistBtn = $("#twist-toggle");
  if (twistBtn) {
    twistBtn.addEventListener("click", function () {
      state.twistMode = !state.twistMode;
      savePrefs();
      renderTwistToggle();
      playSfx(state.twistMode ? "toggleOn" : "toggleOff");
    });
  }

  var snapBtn = $("#snapshots-toggle");
  if (snapBtn) {
    snapBtn.addEventListener("click", function () {
      state.snapshotsOn = !state.snapshotsOn;
      savePrefs();
      renderSnapshotsToggle();
      playSfx(state.snapshotsOn ? "toggleOn" : "toggleOff");
    });
  }

  $("#podium-play-again").addEventListener("click", function () {
    state.players.forEach(function (p) { p.score = 0; });
    state.round = 1;
    state.lastLetter = "";
    state.currentLetter = "";
    state.letterDeck = [];
    state.lastWinner = -1;
    state.roundResetPending = false;
    state.roundOver = false;
    state.bestFind = null;
    state.lastFindSeconds = null;
    state.snapshots = [];
    state.goalReached = false;
    state.currentTwist = null;
    state.roundsSinceTwist = 0;
    resetStreak();
    resetRoundTimer();
    renderWinnerStreak();
    $("#undo-point").hidden = true;
    $("#find-time-pill").hidden = true;
    var atp1 = $("#alltime-pill");
    if (atp1) atp1.hidden = true;
    renderScoreboards();
    renderRoundTags();
    playSfx("confirm");
    show("screen-tap");
  });

  $("#podium-to-setup").addEventListener("click", function () {
    endGameToSetup();
  });

  $("#add-player").addEventListener("click", function () {
    if (state.names.length >= 6) return;
    state.names.push("");
    state.avatars.push("");
    savePrefs();
    renderPlayerInputs();
    playSfx("tap");
    var inputs = $all("#player-inputs input");
    if (inputs.length) inputs[inputs.length - 1].focus();
  });

  $("#fire-go").addEventListener("click", function () {
    hideFireOverlay();
    advanceToNextRound();
  });

  $("#end-pause").addEventListener("click", function () {
    $("#end-modal").hidden = true;
    state.modalOpen = false;
    state.modalTimerWasRunning = false;
    var anyScore = state.players.some(function (p) { return p.score > 0; });
    if (anyScore) showPodium();
    else endGameToSetup();
  });

  $("#end-one-more").addEventListener("click", function () {
    var from = state.modalReturnScreen;
    var wasRunning = state.modalTimerWasRunning;
    $("#end-modal").hidden = true;
    state.modalOpen = false;
    state.modalTimerWasRunning = false;
    playSfx("confirm");
    if (from === "screen-winner" || from === "screen-timeout") {
      goNextRound();
    } else if (from === "screen-tap") {
      startCountdown();
    } else if (from === "screen-letter" && wasRunning && !state.roundOver && !state.recognizedPending) {
      resumeRoundTimer();
    }
  });

  $("#end-modal").addEventListener("click", function (e) {
    if (e.target === this) closeEndModalResume();
  });

  var recBtn = $("#records-btn");
  if (recBtn) recBtn.addEventListener("click", openRecordsModal);
  $("#records-close").addEventListener("click", function () {
    closeRecordsModal();
    playSfx("tap");
  });
  $("#records-modal").addEventListener("click", function (e) {
    if (e.target === this) closeRecordsModal();
  });
  $("#records-reset").addEventListener("click", function () {
    resetRecords();
    playSfx("reset");
    renderRecordsModal();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && state.modalOpen) closeEndModalResume();
    else if (e.key === "Escape" && state.timeModalOpen) closeTimeModal();
    else if (e.key === "Escape" && recordsModalOpen) closeRecordsModal();
  });

  $("#start-game").addEventListener("click", function () {
    if (state.searchTimeChoice === "custom") {
      var typed = document.querySelector(".time-picker .custom-seconds");
      if (typed) state.customSeconds = clampCustomSeconds(parseInt(typed.value, 10));
    }
    syncTimePickers(null);
    var seen = {};
    state.players = state.names.map(function (name, i) {
      var label = name.trim() || t().playerPh(i + 1);
      if (seen[label.toLowerCase()]) label = label + " " + (i + 1);
      seen[label.toLowerCase()] = true;
      return { name: label, avatar: state.avatars[i] || "", score: 0, color: COLORS[i] };
    });
    state.round = 1;
    state.lastLetter = "";
    state.currentLetter = "";
    state.letterDeck = [];
    savePrefs();
    state.lastWinner = -1;
    state.roundResetPending = false;
    state.roundOver = false;
    state.bestFind = null;
    state.lastFindSeconds = null;
    state.snapshots = [];
    state.goalReached = false;
    state.currentTwist = null;
    state.roundsSinceTwist = 0;
    resetStreak();
    resetRoundTimer();
    renderWinnerStreak();
    state.faceDescriptors = state.players.map(function () { return null; });
    state.ignoreKeys = {};
    state.lastRecognized = null;
    state.sessionUseCamera = state.useCamera;
    stopDetection();
    $("#undo-point").hidden = true;
    $("#find-time-pill").hidden = true;
    clearLetterCompact();
    renderFallbackLabel();
    renderScoreboards();
    renderRoundTags();
    playSfx("confirm");
    if (state.sessionUseCamera) {
      show("screen-ready", "forward");
    } else {
      stopCamera(false);
      keepAwake();
      show("screen-tap", "forward");
    }
  });

  $("#ready-btn").addEventListener("click", function () {
    var btn = $("#ready-btn");
    if (btn.disabled) return;
    btn.disabled = true;
    btn.textContent = t().camStarting;
    state.sessionUseCamera = true;
    keepAwake();
    playSfx("confirm");
    /* Never trap players on a slow/blocked camera prompt: after 4.5s, play on;
       if the camera finishes starting shortly after, the live feed kicks in. */
    var timeout = new Promise(function (resolve) {
      setTimeout(function () { resolve(false); }, 4500);
    });
    Promise.race([startCamera(), timeout]).then(function () {
      btn.disabled = false;
      btn.textContent = t().readyBtn;
      if (!state.sessionUseCamera || state.currentScreen !== "screen-ready") return;
      renderScoreboards();
      renderRoundTags();
      if (camLive()) startEnroll();
      else show("screen-tap", "forward");
    });
  });

  $("#ready-no-cam").addEventListener("click", function () {
    var btn = $("#ready-btn");
    btn.disabled = false;
    btn.textContent = t().readyBtn;
    state.sessionUseCamera = false;
    stopCamera(false);
    keepAwake();
    renderFallbackLabel();
    renderScoreboards();
    renderRoundTags();
    playSfx("confirm");
    show("screen-tap", "forward");
  });

  $("#tap-zone").addEventListener("click", startCountdown);

  $("#undo-point").addEventListener("click", function () {
    if (state.lastWinner < 0) return;
    stopSpeech();
    state.players[state.lastWinner].score =
      Math.max(0, state.players[state.lastWinner].score - state.lastPoints);
    state.lastWinner = -1;
    if (state.prevStreak) {
      state.streakPlayer = state.prevStreak.player;
      state.streakCount = state.prevStreak.count;
      state.pendingFire = state.prevStreak.pending;
      state.brokenStreak = state.prevStreak.broken;
      state.longestStreaks = state.prevStreak.longest;
      state.bestFind = state.prevStreak.bestFind || null;
      if (state.prevStreak.capturedSnap && state.snapshots.length) {
        state.snapshots.pop();
      }
      state.prevStreak = null;
    } else {
      resetStreak();
    }
    state.goalReached = false;
    $("#next-round").textContent = t().nextRound;
    $("#find-time-pill").hidden = true;
    var atp2 = $("#alltime-pill");
    if (atp2) atp2.hidden = true;
    renderWinnerStreak();
    $("#undo-point").hidden = true;
    if (state.lastRecognized) {
      var until = Date.now() + 10000;
      state.ignoreKeys[state.lastRecognized.word.toLowerCase()] = until;
      if (state.lastRecognized.classKey) state.ignoreKeys[state.lastRecognized.classKey] = until;
      state.lastRecognized = null;
    }
    if (state.sessionUseCamera) {
      $("#screen-letter").classList.add("compact");
      $("#find-text").textContent = t().showText(state.currentLetter);
    } else {
      $("#find-text").textContent = t().findTextNoCam(state.currentLetter);
    }
    renderScoreboards();
    renderWinnerGrid();
    show("screen-letter", "back");
    state.roundOver = false;
    resumeRoundTimer();
    if (state.sessionUseCamera) startDetection();
    playSfx("undo");
  });

  $("#next-round").addEventListener("click", goNextRound);
  $("#timeout-next").addEventListener("click", goNextRound);
  $("#skip-letter").addEventListener("click", startCountdown);

  $all("[data-action]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var action = btn.getAttribute("data-action");
      if (action === "back-setup") {
        endGameToSetup();
      } else if (action === "end-game") {
        openEndModal();
      } else if (action === "reset-scores") {
        state.players.forEach(function (p) { p.score = 0; });
        state.lastWinner = -1;
        state.bestFind = null;
        state.lastFindSeconds = null;
        state.snapshots = [];
        state.goalReached = false;
        $("#next-round").textContent = t().nextRound;
        $("#find-time-pill").hidden = true;
        resetStreak();
        renderWinnerStreak();
        var atp3 = $("#alltime-pill");
        if (atp3) atp3.hidden = true;
        $("#undo-point").hidden = true;
        state.round = 1;
        state.roundResetPending = state.currentScreen === "screen-winner" ||
          state.currentScreen === "screen-timeout";
        renderScoreboards();
        renderRoundTags();
        playSfx("reset");
      }
    });
  });

  applyLang();
}
