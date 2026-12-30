/* On-device object recognition (COCO-SSD + MobileNet) and face enrollment/matching (face-api). */

import { state, $ } from "./state.js";
import { t } from "./i18n.js";
import { COCO_WORDS, wordsFor, matchedWord, mobileEntry } from "./words.js";
import { beep, buzz } from "./audio.js";
import { camLive, camErrorInfo } from "./camera.js";
import { stopRoundTimer } from "./timer.js";

var hooks = {
  onDeclareWinner: null,
  onShowScreen: null,
  onAfterEnroll: null
};

export function setRecognitionHooks(h) {
  hooks = Object.assign(hooks, h);
}

function loadScript(src) {
  return new Promise(function (resolve, reject) {
    var s = document.createElement("script");
    s.src = src;
    s.onload = function () { resolve(true); };
    s.onerror = function () { reject(new Error("load failed")); };
    document.head.appendChild(s);
  });
}

export function loadAI() {
  if (state.aiPromise) return state.aiPromise;
  state.aiState = "loading";
  state.aiPromise = (async function () {
    try {
      await loadScript("https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.17.0/dist/tf.min.js");
      await loadScript("https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js");
      await loadScript("https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js");
    } catch (e) { /* object models unavailable; face may still load */ }
    try {
      await loadScript("https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.13/dist/face-api.js");
    } catch (e) { /* face recognition unavailable */ }
    var jobs = [];
    if (window.cocoSsd) {
      jobs.push(window.cocoSsd.load({ base: "lite_mobilenet_v2" })
        .then(function (m) { state.cocoModel = m; }).catch(function () {}));
    }
    if (window.mobilenet) {
      jobs.push(window.mobilenet.load()
        .then(function (m) { state.mobileModel = m; }).catch(function () {}));
    }
    if (window.faceapi) {
      var base = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.13/model";
      jobs.push(Promise.all([
        window.faceapi.nets.tinyFaceDetector.loadFromUri(base),
        window.faceapi.nets.faceLandmark68TinyNet.loadFromUri(base),
        window.faceapi.nets.faceRecognitionNet.loadFromUri(base)
      ]).then(function () { state.faceReady = true; }).catch(function () {}));
    }
    await Promise.all(jobs);
    state.aiState = (state.cocoModel || state.mobileModel) ? "ready" : "failed";
    if (state.currentScreen === "screen-letter" && state.bannerState && state.bannerState.kind === "loading") {
      setBanner("searching", state.aiState === "ready" ? "searching" : "failed");
    }
    if (state.currentScreen === "screen-enroll") renderEnroll();
    return state.aiState;
  })();
  return state.aiPromise;
}

/* ---------- detection banner ---------- */
export function setBanner(type, kind, word) {
  state.bannerState = { type: type, kind: kind, word: word || "", letter: state.currentLetter };
  renderBanner();
}

export function hideBanner() {
  state.bannerState = null;
  $("#detect-banner").className = "detect-banner";
  $("#detect-retry").hidden = true;
}

export function renderBanner() {
  var el = $("#detect-banner");
  if (!state.bannerState) { el.className = "detect-banner"; return; }
  var s = state.bannerState, text = "";
  if (s.kind === "loading") text = t().detectLoading;
  else if (s.kind === "failed") text = t().detectFailed;
  else if (s.kind === "camoff") text = state.camError ? t().detectCamOffReason(camErrorInfo().short) : t().detectCamOff;
  else if (s.kind === "camstarting") text = t().camStartingStatus;
  else if (s.kind === "baseline") text = t().detectBaseline;
  else if (s.kind === "searching") text = t().detectSearching(s.letter);
  else if (s.kind === "wrong") text = t().detectWrong(s.word, s.letter);
  else if (s.kind === "hold") text = t().detectHold(s.word);
  else if (s.kind === "facecheck") text = t().detectFaceCheck(s.word, s.letter);
  else if (s.kind === "who") text = t().detectWho(s.word, s.letter);
  $("#detect-text").textContent = text;
  el.className = "detect-banner show" + (s.type ? " is-" + s.type : "");
  var retryBtn = $("#detect-retry");
  retryBtn.hidden = s.kind !== "camoff";
  if (s.kind === "camoff") {
    retryBtn.textContent = t().camRetry;
    retryBtn.disabled = state.camState === "starting";
  }
}

/* ---------- live bounding-box overlay over the camera ---------- */
export function clearDetectionOverlay() {
  var canvas = $("#detect-overlay");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawDetectionOverlay(bbox, label, isMatch) {
  var canvas = $("#detect-overlay");
  var video = $("#cam");
  if (!canvas || !video || !video.videoWidth || !video.videoHeight) return;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var vw = window.innerWidth;
  var vh = window.innerHeight;
  if (canvas.width !== Math.round(vw * dpr) || canvas.height !== Math.round(vh * dpr)) {
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
  }
  var ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, vw, vh);
  if (!bbox) return;

  /* Map video coordinates onto object-fit: cover viewport */
  var scale = Math.max(vw / video.videoWidth, vh / video.videoHeight);
  var offsetX = (vw - video.videoWidth * scale) / 2;
  var offsetY = (vh - video.videoHeight * scale) / 2;
  var x = bbox[0] * scale + offsetX;
  var y = bbox[1] * scale + offsetY;
  var w = bbox[2] * scale;
  var h = bbox[3] * scale;
  if (state.camMirror) {
    x = vw - (x + w);
  }

  var stroke = isMatch ? "#2fe07a" : "#ffb35c";
  var fill = isMatch ? "rgba(47, 224, 122, 0.14)" : "rgba(255, 179, 92, 0.12)";
  var pillBg = isMatch ? "#00b873" : "#c76400";

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = stroke;
  ctx.stroke();

  if (label) {
    var text = isMatch ? ("✓ " + label) : label;
    ctx.font = '800 16px "Nunito", system-ui, sans-serif';
    var tw = ctx.measureText(text).width;
    var padX = 12;
    var pillW = tw + padX * 2;
    var pillH = 30;
    var px = Math.max(10, Math.min(vw - pillW - 10, x));
    var py = y > pillH + 16 ? (y - pillH - 8) : (y + 10);
    drawRoundedRect(ctx, px, py, pillW, pillH, 999);
    ctx.fillStyle = pillBg;
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "middle";
    ctx.fillText(text, px + padX, py + pillH / 2 + 1);
  }
  ctx.restore();
}

/* ---------- detection loop ---------- */
export function startDetection() {
  var run = ++state.detectRun;
  clearDetectionOverlay();
  if (!state.sessionUseCamera) {
    hideBanner();
    return;
  }
  state.baselineCoco = {};
  state.baselineMobile = {};
  state.baselineUntil = Date.now() + 1500;
  state.candidateStreak = { key: "", count: 0, firstAt: 0 };
  state.lastWrongKey = "";
  state.recognizedPending = null;
  $("#winner-grid").classList.remove("needs-name");
  if (!camLive()) {
    setBanner(
      state.camState === "starting" ? "searching" : "",
      state.camState === "starting" ? "camstarting" : "camoff"
    );
  } else if (state.aiState === "failed") {
    setBanner("", "failed");
  } else if (state.aiState !== "ready") {
    setBanner("searching", "loading");
    loadAI();
  } else {
    setBanner("searching", "baseline");
  }
  setTimeout(function () { detectStep(run); }, 250);
}

export function stopDetection() {
  state.detectRun++;
  state.recognizedPending = null;
  $("#winner-grid").classList.remove("needs-name");
  clearDetectionOverlay();
  hideBanner();
}

function isIgnored(key) {
  return state.ignoreKeys[key] && state.ignoreKeys[key] > Date.now();
}

async function detectStep(run) {
  if (run !== state.detectRun || state.currentScreen !== "screen-letter" ||
      state.recognizedPending || state.roundOver) return;
  if (state.modalOpen) {
    setTimeout(function () { detectStep(run); }, 400);
    return;
  }
  var delay = 160;
  try {
    if (!camLive()) {
      var offKind = state.camState === "starting" ? "camstarting" : "camoff";
      if (!state.bannerState || state.bannerState.kind !== offKind) {
        setBanner(offKind === "camstarting" ? "searching" : "", offKind);
      }
      delay = 700;
    } else if (state.aiState === "failed") {
      if (!state.bannerState || state.bannerState.kind !== "failed") setBanner("", "failed");
      return;
    } else if (state.aiState !== "ready") {
      if (!state.bannerState || state.bannerState.kind !== "loading") setBanner("searching", "loading");
      loadAI();
      delay = 600;
    } else {
      await detectOnce(run);
    }
  } catch (e) { /* a bad frame must never kill the game */ }
  if (run === state.detectRun && state.currentScreen === "screen-letter" && !state.recognizedPending) {
    setTimeout(function () { detectStep(run); }, delay);
  }
}

async function detectOnce(run) {
  var video = $("#cam");
  if (!video.videoWidth || video.readyState < 2) return;
  var inBaseline = Date.now() < state.baselineUntil;
  var personPresent = false;
  var candidate = null;
  var wrong = null;

  if (state.cocoModel) {
    var preds = await state.cocoModel.detect(video, 12, 0.4);
    if (run !== state.detectRun) return;
    var vw = video.videoWidth, vh = video.videoHeight;
    preds.forEach(function (p) {
      if (p.class === "person" && p.score >= 0.5) personPresent = true;
    });
    preds.forEach(function (p) {
      if (p.class === "person") return;
      var entry = COCO_WORDS[p.class];
      if (!entry) return;
      var area = (p.bbox[2] * p.bbox[3]) / (vw * vh);
      var cx = (p.bbox[0] + p.bbox[2] / 2) / vw;
      var cy = (p.bbox[1] + p.bbox[3] / 2) / vh;
      if (inBaseline) {
        if (!state.baselineCoco[p.class] || area > state.baselineCoco[p.class]) {
          state.baselineCoco[p.class] = area;
        }
        return;
      }
      var centered = cx > 0.16 && cx < 0.84 && cy > 0.10 && cy < 0.90;
      var broughtCloser = !state.baselineCoco[p.class] || area > state.baselineCoco[p.class] * 1.9;
      if (!centered || !broughtCloser) return;
      if (!personPresent && area < 0.16) return;
      var match = matchedWord(entry, state.currentLetter);
      if (match && p.score >= 0.55 && area >= 0.03 &&
          !isIgnored(match.toLowerCase()) && !isIgnored(p.class)) {
        if (!candidate || p.score > candidate.score) {
          candidate = { word: match, classKey: p.class, score: p.score, source: "coco", bbox: p.bbox };
        }
      } else if (!match && p.score >= 0.62 && area >= 0.05) {
        if (!wrong || p.score > wrong.score) {
          wrong = { word: wordsFor(entry)[0], classKey: p.class, score: p.score, bbox: p.bbox };
        }
      }
    });
  }

  if (state.mobileModel && !candidate) {
    if (!state.cropCanvas) {
      state.cropCanvas = document.createElement("canvas");
      state.cropCanvas.width = 224;
      state.cropCanvas.height = 224;
    }
    var vw2 = video.videoWidth, vh2 = video.videoHeight;
    var size = Math.min(vw2, vh2) * 0.78;
    state.cropCanvas.getContext("2d").drawImage(
      video,
      (vw2 - size) / 2, (vh2 - size) / 2, size, size,
      0, 0, 224, 224
    );
    var classes = await state.mobileModel.classify(state.cropCanvas, 5);
    if (run !== state.detectRun) return;
    classes.forEach(function (c) {
      var entry = mobileEntry(c.className);
      if (inBaseline) {
        if (!state.baselineMobile[c.className] || c.probability > state.baselineMobile[c.className]) {
          state.baselineMobile[c.className] = c.probability;
        }
        return;
      }
      if (candidate || !entry) return;
      var match = matchedWord(entry, state.currentLetter);
      var base = state.baselineMobile[c.className] || 0;
      if (match && c.probability >= 0.28 && c.probability > base + 0.18 &&
          (personPresent || c.probability >= 0.55) &&
          !isIgnored(match.toLowerCase())) {
        candidate = { word: match, classKey: c.className, score: c.probability, source: "mobile" };
      } else if (!match && !wrong && c.probability >= 0.68 && personPresent) {
        wrong = { word: wordsFor(entry)[0], classKey: c.className, score: c.probability };
      }
    });
  }

  if (run !== state.detectRun || state.currentScreen !== "screen-letter") return;
  if (inBaseline) {
    clearDetectionOverlay();
    if (!state.bannerState || state.bannerState.kind !== "baseline") setBanner("searching", "baseline");
    return;
  }
  if (candidate) {
    drawDetectionOverlay(candidate.bbox || null, candidate.word, true);
    var key = candidate.word.toLowerCase();
    if (state.candidateStreak.key === key) state.candidateStreak.count++;
    else state.candidateStreak = { key: key, count: 1, firstAt: Date.now() };
    state.lastWrongKey = "";
    if (state.candidateStreak.count >= 2) {
      confirmObject(candidate);
    } else {
      setBanner("hold", "hold", candidate.word);
      beep(1175, 0.1);
    }
    return;
  }
  state.candidateStreak = { key: "", count: 0, firstAt: 0 };
  if (wrong) {
    drawDetectionOverlay(wrong.bbox || null, wrong.word, false);
    if (state.lastWrongKey !== wrong.classKey) {
      state.lastWrongKey = wrong.classKey;
      buzz(60);
    }
    if (!state.bannerState || state.bannerState.kind !== "wrong" || state.bannerState.word !== wrong.word) {
      setBanner("wrong", "wrong", wrong.word);
    }
  } else {
    clearDetectionOverlay();
    state.lastWrongKey = "";
    if (!state.bannerState || state.bannerState.kind !== "searching") setBanner("searching", "searching");
  }
}

function confirmObject(candidate) {
  if (state.roundOver || state.modalOpen || state.currentScreen !== "screen-letter") return;
  var run = ++state.detectRun;
  state.recognizedPending = candidate;
  stopRoundTimer();
  state.candidateStreak = { key: "", count: 0, firstAt: 0 };
  $("#live").textContent = candidate.word;
  beep(1318, 0.14);
  beep(1568, 0.2, 0.1);
  buzz([50, 40, 90]);
  var enrolled = state.faceDescriptors.some(function (d) { return !!d; });
  if (!enrolled || !state.faceReady) {
    askWho(candidate);
    return;
  }
  setBanner("match", "facecheck", candidate.word);
  identifyWinnerFace().then(function (idx) {
    (function settle() {
      if (run !== state.detectRun || state.currentScreen !== "screen-letter" ||
          state.recognizedPending !== candidate) return;
      if (state.modalOpen) { setTimeout(settle, 400); return; }
      if (idx >= 0 && hooks.onDeclareWinner) hooks.onDeclareWinner(idx, candidate);
      else askWho(candidate);
    })();
  }).catch(function () {
    if (run === state.detectRun && state.currentScreen === "screen-letter" &&
        state.recognizedPending === candidate) {
      askWho(candidate);
    }
  });
}

function askWho(candidate) {
  setBanner("match", "who", candidate.word);
  $("#winner-grid").classList.add("needs-name");
}

function faceDistance(a, b) {
  var sum = 0;
  for (var i = 0; i < a.length; i++) {
    var d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

async function identifyWinnerFace() {
  var video = $("#cam");
  for (var attempt = 0; attempt < 4; attempt++) {
    if (!camLive()) return -1;
    var faces = await window.faceapi
      .detectAllFaces(video, new window.faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 }))
      .withFaceLandmarks(true)
      .withFaceDescriptors();
    if (faces && faces.length) {
      faces.sort(function (a, b) {
        return (b.detection.box.width * b.detection.box.height) -
               (a.detection.box.width * a.detection.box.height);
      });
      var descriptor = faces[0].descriptor;
      var best = -1, bestDist = Infinity, secondDist = Infinity;
      state.faceDescriptors.forEach(function (saved, i) {
        if (!saved) return;
        var d = faceDistance(descriptor, saved);
        if (d < bestDist) { secondDist = bestDist; bestDist = d; best = i; }
        else if (d < secondDist) { secondDist = d; }
      });
      if (best >= 0 && bestDist < 0.58 && secondDist - bestDist > 0.04) return best;
      if (best >= 0 && bestDist < 0.5) return best;
    }
    await new Promise(function (r) { setTimeout(r, 300); });
  }
  return -1;
}

/* ---------- face enrollment ---------- */
export function startEnroll() {
  state.enrollIndex = 0;
  state.faceDescriptors = state.players.map(function () { return null; });
  loadAI();
  renderEnroll();
  if (hooks.onShowScreen) hooks.onShowScreen("screen-enroll");
}

export function renderEnroll() {
  if (!state.players.length || state.enrollIndex >= state.players.length) return;
  var p = state.players[state.enrollIndex];
  var avatar = $("#enroll-avatar");
  avatar.textContent = p.name.charAt(0).toUpperCase();
  avatar.style.background = p.color;
  $("#enroll-name").textContent = p.name;
  $("#enroll-progress").textContent = t().enrollProgress(state.enrollIndex + 1, state.players.length);
  $("#enroll-capture").textContent = t().enrollCapture(p.name);
  if (!state.enrollBusy) {
    $("#enroll-status").textContent =
      state.aiState === "failed" ? t().enrollFailed :
      state.aiState !== "ready" ? t().enrollLoading : t().enrollReady;
  }
}

function finishEnroll() {
  state.enrollBusy = false;
  if (hooks.onAfterEnroll) hooks.onAfterEnroll();
}

function nextEnroll() {
  state.enrollBusy = false;
  state.enrollIndex++;
  if (state.enrollIndex >= state.players.length) finishEnroll();
  else renderEnroll();
}

export function initEnroll() {
  $("#enroll-capture").addEventListener("click", async function () {
    if (state.enrollBusy) return;
    state.enrollBusy = true;
    var btn = $("#enroll-capture");
    btn.disabled = true;
    $("#enroll-status").textContent = t().enrollSearching;
    try {
      await loadAI();
      if (!state.faceReady || !camLive()) {
        $("#enroll-status").textContent = state.faceReady ? t().enrollNoFace : t().enrollFailed;
        return;
      }
      var found = [];
      for (var attempt = 0; attempt < 3 && found.length < 2; attempt++) {
        var result = await window.faceapi
          .detectSingleFace($("#cam"), new window.faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 }))
          .withFaceLandmarks(true)
          .withFaceDescriptor();
        if (result && result.descriptor) found.push(result.descriptor);
        if (found.length < 2) await new Promise(function (r) { setTimeout(r, 280); });
      }
      if (!found.length) {
        $("#enroll-status").textContent = t().enrollNoFace;
        beep(440, 0.16);
        return;
      }
      var avg = new Float32Array(found[0].length);
      found.forEach(function (d) {
        for (var i = 0; i < d.length; i++) avg[i] += d[i] / found.length;
      });
      state.faceDescriptors[state.enrollIndex] = avg;
      beep(880, 0.12);
      beep(1175, 0.16, 0.1);
      buzz(50);
      nextEnroll();
    } catch (e) {
      $("#enroll-status").textContent = t().enrollNoFace;
    } finally {
      state.enrollBusy = false;
      btn.disabled = false;
      if (state.currentScreen === "screen-enroll") renderEnroll();
    }
  });

  $("#enroll-skip-player").addEventListener("click", function () {
    if (state.enrollBusy) return;
    state.faceDescriptors[state.enrollIndex] = null;
    nextEnroll();
  });

  $("#enroll-skip-all").addEventListener("click", function () {
    if (state.enrollBusy) return;
    finishEnroll();
  });
}
