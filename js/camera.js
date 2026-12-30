/* Camera stream lifecycle, error classification, device switching, and status UI. */

import { state, $, inGame } from "./state.js";
import { t } from "./i18n.js";
import { keepAwake } from "./audio.js";

var hooks = {
  onCamStarted: null,
  onCamFailed: null,
  onCamStarting: null
};

export function setCameraHooks(h) {
  hooks = Object.assign(hooks, h);
}

export function camStreamLive() {
  return !!state.camStream && state.camStream.getVideoTracks().some(function (track) {
    return track.readyState === "live" && !track.muted;
  });
}

/* "Live" means a moving picture, not just a granted stream: object and
   face recognition must never run on a black or frozen frame. */
export function camLive() {
  var video = $("#cam");
  return camStreamLive() && video.videoWidth > 0 &&
    video.readyState >= 2 && !video.paused;
}

export function camErrorInfo() {
  var all = t().camErr || {};
  return all[state.camError ? state.camError.kind : "unknown"] || all.unknown ||
    { short: "", title: "", text: "" };
}

export function renderCamNote() {
  var note = $("#cam-note");
  if (state.camError) {
    var info = camErrorInfo();
    note.textContent = info.title + " – " + info.text;
  } else if (!note.hidden) {
    note.textContent = t().camDenied;
  }
}

export function renderCamError() {
  var panel = $("#cam-error");
  var showPanel = !!state.camError && state.camState === "failed" && inGame() && !state.camErrorDismissed;
  panel.classList.toggle("show", showPanel);
  document.body.classList.toggle("cam-error-open", showPanel);
  if (!showPanel) return;
  var info = camErrorInfo();
  $("#cam-error-title").textContent = info.title;
  $("#cam-error-text").textContent = info.text;
  var tech = $("#cam-error-tech");
  tech.textContent = state.camError.name ? t().camTech + ": " + state.camError.name : "";
  tech.hidden = !state.camError.name;
  var retry = $("#cam-retry");
  retry.textContent = t().camRetry;
  retry.disabled = state.camState === "starting";
  $("#cam-dismiss").textContent = t().camPlayWithout;
}

export function renderCamStatus() {
  var btn = $("#cam-status");
  btn.className = "cam-status is-" + state.camState;
  $("#cam-status-text").textContent =
    state.camState === "on" ? t().camOn :
    state.camState === "starting" ? t().camStartingStatus :
    (state.camState === "failed" && state.camError) ? t().camPillFailed(camErrorInfo().short) :
    t().camOffRetry;
  $("#flip-cam").disabled = state.camState === "starting";
  renderCamError();
}

export function updateCamVisibility() {
  var noCam = !state.sessionUseCamera;
  document.body.classList.toggle("in-game", inGame());
  document.body.classList.toggle("no-camera-mode", noCam);
  document.body.classList.toggle("cam-starting", !noCam && state.camState === "starting");
  document.body.classList.toggle(
    "cam-visible",
    !noCam && inGame() && (camLive() || (camStreamLive() && state.camState === "on"))
  );
  document.body.classList.toggle("cam-mirror", state.camMirror);
  var multi = state.camDevices.length > 1 ||
    (state.camDevices.length === 0 && window.matchMedia &&
      window.matchMedia("(pointer:coarse)").matches);
  document.body.classList.toggle("cam-multi", !noCam && multi);
  renderCamStatus();
}

function setCamState(next) {
  state.camState = next;
  updateCamVisibility();
}

function camFailed(kind, name) {
  state.camError = { kind: kind || "unknown", name: name || "" };
  state.camErrorDismissed = false;
  renderCamNote();
  $("#cam-note").hidden = false;
  setCamState("failed");
  if (hooks.onCamFailed) hooks.onCamFailed();
}

function camPolicyBlocked() {
  try {
    var pp = document.permissionsPolicy || document.featurePolicy;
    if (pp && pp.allowsFeature) return pp.allowsFeature("camera") === false;
  } catch (e) {}
  return false;
}

function classifyCamError(e) {
  if (!window.isSecureContext) return "insecure";
  if (camPolicyBlocked()) return "blocked";
  var n = e && e.name;
  if (n === "NotAllowedError" || n === "SecurityError") return "denied";
  if (n === "NotFoundError" || n === "OverconstrainedError") return "notfound";
  if (n === "NotReadableError" || n === "AbortError" || n === "TrackStartError") return "busy";
  if (n === "TypeError") return "unsupported";
  return "unknown";
}

function camConstraintAttempts() {
  if (state.camDeviceId) {
    return [
      { video: { deviceId: { exact: state.camDeviceId }, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false },
      { video: { deviceId: { exact: state.camDeviceId } }, audio: false },
      { video: true, audio: false }
    ];
  }
  return [
    { video: { facingMode: { ideal: state.camFacing }, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false },
    { video: { facingMode: { ideal: state.camFacing } }, audio: false },
    { video: true, audio: false }
  ];
}

function requestCamStream() {
  var attempts = camConstraintAttempts();
  var lastError = null;
  function tryNext(i) {
    if (i >= attempts.length) {
      return Promise.reject(lastError || new Error("camera"));
    }
    return navigator.mediaDevices.getUserMedia(attempts[i]).catch(function (e) {
      lastError = e;
      var n = e && e.name;
      if (n === "OverconstrainedError" || n === "NotFoundError" ||
          n === "NotReadableError" || n === "AbortError") {
        return tryNext(i + 1);
      }
      throw e;
    });
  }
  return tryNext(0);
}

function waitForVideoFrames(video, timeoutMs) {
  return new Promise(function (resolve) {
    var done = false;
    var started = Date.now();
    var events = ["loadedmetadata", "loadeddata", "canplay", "playing", "resize"];
    function ready() {
      return video.videoWidth > 0 && video.readyState >= 2 && !video.paused;
    }
    function finish(ok) {
      if (done) return;
      done = true;
      clearInterval(timer);
      events.forEach(function (ev) { video.removeEventListener(ev, check); });
      resolve(ok);
    }
    function check() {
      if (ready()) { finish(true); return; }
      if (Date.now() - started > timeoutMs) { finish(false); return; }
      if (video.paused) {
        try {
          var p = video.play();
          if (p && p.catch) p.catch(function () {});
        } catch (e) {}
      }
    }
    events.forEach(function (ev) { video.addEventListener(ev, check); });
    var timer = setInterval(check, 60);
    check();
  });
}

function refreshCamDevices() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
  navigator.mediaDevices.enumerateDevices().then(function (list) {
    state.camDevices = list.filter(function (d) { return d.kind === "videoinput"; });
    updateCamVisibility();
  }).catch(function () {});
}

function onCamStarted() {
  state.camHadStream = true;
  state.camError = null;
  state.camErrorDismissed = false;
  $("#cam-note").hidden = true;
  var track = state.camStream && state.camStream.getVideoTracks()[0];
  var settings = (track && track.getSettings) ? track.getSettings() : {};
  if (settings.deviceId) state.camDeviceId = settings.deviceId;
  state.camMirror = settings.facingMode ? settings.facingMode === "user"
    : state.camFacing === "user";
  setCamState("on");
  refreshCamDevices();
  if (hooks.onCamStarted) hooks.onCamStarted();
}

function onTrackEnded() {
  if (camStreamLive()) return;
  state.camStream = null;
  $("#cam").srcObject = null;
  if (state.camWanted) camFailed("ended", "");
  else setCamState("off");
}

function onTrackMuted(track) {
  setTimeout(function () {
    if (track.muted && track.readyState === "live" &&
        state.camWanted && inGame() && state.camState === "on") {
      camFailed("busy", "");
    }
  }, 900);
}

function onTrackUnmuted() {
  if (state.camWanted && inGame() && state.camState === "failed" && state.camState !== "starting") {
    startCamera();
  }
}

export function startCamera() {
  if (camLive()) {
    state.camError = null;
    $("#cam-note").hidden = true;
    setCamState("on");
    return Promise.resolve(true);
  }
  if (state.camStartPromise) return state.camStartPromise;
  state.camWanted = true;
  state.camErrorDismissed = false;
  if (!window.isSecureContext) {
    camFailed("insecure", "");
    return Promise.resolve(false);
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    camFailed("unsupported", "");
    return Promise.resolve(false);
  }
  setCamState("starting");
  if (hooks.onCamStarting) hooks.onCamStarting();
  var generation = ++state.camGeneration;
  var attempt = (async function () {
    try {
      var video = $("#cam");
      video.muted = true;
      video.playsInline = true;
      if (state.camStream) {
        if (video.srcObject !== state.camStream) video.srcObject = state.camStream;
        var revived = await waitForVideoFrames(video, 1200);
        if (generation !== state.camGeneration) return false;
        if (revived && camStreamLive()) {
          onCamStarted();
          return true;
        }
        state.camStream.getTracks().forEach(function (tr) { tr.stop(); });
        state.camStream = null;
        video.srcObject = null;
      }
      var stream = await requestCamStream();
      if (generation !== state.camGeneration) {
        stream.getTracks().forEach(function (tr) { tr.stop(); });
        return false;
      }
      state.camStream = stream;
      stream.getVideoTracks().forEach(function (track) {
        track.addEventListener("ended", onTrackEnded);
        track.addEventListener("mute", function () { onTrackMuted(track); });
        track.addEventListener("unmute", onTrackUnmuted);
      });
      video.srcObject = stream;
      try {
        var immediatePlay = video.play();
        if (immediatePlay && immediatePlay.catch) immediatePlay.catch(function () {});
      } catch (e) {}
      var frames = await waitForVideoFrames(video, 3500);
      if (generation !== state.camGeneration) {
        stream.getTracks().forEach(function (tr) { tr.stop(); });
        if (state.camStream === stream) state.camStream = null;
        return false;
      }
      if (!frames || !camStreamLive()) {
        stream.getTracks().forEach(function (tr) { tr.stop(); });
        state.camStream = null;
        video.srcObject = null;
        camFailed("noframes", "");
        return false;
      }
      onCamStarted();
      return true;
    } catch (e) {
      if (generation !== state.camGeneration) return false;
      state.camStream = null;
      camFailed(classifyCamError(e), (e && e.name) ? e.name : "");
      return false;
    }
  })();
  state.camStartPromise = attempt;
  attempt.then(function () {
    if (state.camStartPromise === attempt) state.camStartPromise = null;
  });
  return attempt;
}

export function stopCamera(keepWanted) {
  state.camGeneration++;
  state.camStartPromise = null;
  if (state.camStream) {
    state.camStream.getTracks().forEach(function (track) { track.stop(); });
    state.camStream = null;
  }
  $("#cam").srcObject = null;
  state.camError = null;
  state.camErrorDismissed = false;
  if (!keepWanted) {
    state.camWanted = false;
    state.camHadStream = false;
  }
  setCamState("off");
}

export function retryCamera() {
  if (state.camState === "on" || state.camState === "starting") return;
  state.camErrorDismissed = false;
  startCamera();
}

function resumeCamera() {
  if (!inGame()) return;
  keepAwake();
  if (camLive()) {
    var playPromise = $("#cam").play();
    if (playPromise && playPromise.catch) playPromise.catch(function () {});
  } else if (state.camWanted && state.camHadStream && state.camState !== "starting") {
    startCamera();
  }
}

export function initCamera() {
  $("#cam-status").addEventListener("click", retryCamera);
  $("#cam-retry").addEventListener("click", retryCamera);
  $("#detect-retry").addEventListener("click", retryCamera);
  $("#cam-dismiss").addEventListener("click", function () {
    state.camErrorDismissed = true;
    renderCamError();
  });
  $("#flip-cam").addEventListener("click", function () {
    if (state.camState === "starting") return;
    var prevFacing = state.camFacing;
    var prevDevice = state.camDeviceId;
    if (state.camDevices.length > 1) {
      var idx = -1;
      state.camDevices.forEach(function (d, i) { if (d.deviceId === state.camDeviceId) idx = i; });
      state.camDeviceId = state.camDevices[(idx + 1) % state.camDevices.length].deviceId;
    } else {
      state.camDeviceId = null;
      state.camFacing = prevFacing === "user" ? "environment" : "user";
    }
    stopCamera(true);
    startCamera().then(function (ok) {
      if (!ok && (state.camDeviceId !== prevDevice || state.camFacing !== prevFacing)) {
        state.camDeviceId = prevDevice;
        state.camFacing = prevFacing;
        startCamera();
      }
    });
  });

  window.addEventListener("pagehide", function () { stopCamera(true); });
  window.addEventListener("pageshow", resumeCamera);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) resumeCamera();
  });

  try {
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: "camera" }).then(function (status) {
        status.onchange = function () {
          if (status.state === "granted" && state.camWanted && inGame() &&
              !camLive() && state.camState !== "starting") {
            startCamera();
          }
        };
      }).catch(function () {});
    }
  } catch (e) {}

  try {
    if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener("devicechange", function () {
        refreshCamDevices();
        if (state.camWanted && inGame() && state.camState === "failed" &&
            state.camError && state.camError.kind === "notfound") {
          startCamera();
        }
      });
    }
  } catch (e) {}
}
