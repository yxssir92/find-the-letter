/* Motion & micro-interactions:
   1. Elastic Overscroll (subtle springy boundary feedback for touch & wheel)
   2. Particle Feedback (crisp 60fps canvas micro-bursts on taps/toggles/buttons)
   3. Hero Zoom (directional spatial zoom transitions between screens) */

import { $, $all } from "./state.js";

var reducedMotion = window.matchMedia
  ? window.matchMedia("(prefers-reduced-motion: reduce)")
  : null;

function isReducedMotion() {
  return !!(reducedMotion && reducedMotion.matches);
}

/* ==========================================================================
   1. PARTICLE FEEDBACK (lightweight 60fps canvas bursts)
   ========================================================================== */
var particles = [];
var particleRaf = null;
var particleLastTs = 0;
var lastTapOrigin = { x: 50, y: 55 }; /* viewport % for hero-zoom origin */

var DEFAULT_PALETTE = ["#ff2e88", "#ff8a3d", "#ffd93d", "#2fd4c4", "#ffffff", "#7b61ff"];

function ensureParticleCanvas() {
  var canvas = $("#fx-particles");
  if (!canvas) return null;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var w = window.innerWidth;
  var h = window.innerHeight;
  var tw = Math.round(w * dpr);
  var th = Math.round(h * dpr);
  if (canvas.width !== tw || canvas.height !== th) {
    canvas.width = tw;
    canvas.height = th;
  }
  return { canvas: canvas, ctx: canvas.getContext("2d"), dpr: dpr, w: w, h: h };
}

function drawSparkle(ctx, x, y, r, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (var i = 0; i < 4; i++) {
    var a = (i * Math.PI) / 2;
    var aMid = a + Math.PI / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(aMid) * r * 0.34, Math.sin(aMid) * r * 0.34);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function stepParticles(ts) {
  particleRaf = null;
  var info = ensureParticleCanvas();
  if (!info || !info.ctx) { particles = []; return; }
  var dt = particleLastTs ? Math.min(0.05, (ts - particleLastTs) / 1000) : 0.016;
  particleLastTs = ts;

  var ctx = info.ctx;
  ctx.setTransform(info.dpr, 0, 0, info.dpr, 0, 0);
  ctx.clearRect(0, 0, info.w, info.h);

  var next = [];
  for (var i = 0; i < particles.length; i++) {
    var p = particles[i];
    p.age += dt;
    if (p.age >= p.life) continue;

    /* Exponential drag + gentle gravity for snappy, physical deceleration */
    var drag = Math.pow(0.06, dt);
    p.vx *= drag;
    p.vy = p.vy * drag + p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vrot * dt;

    var progress = p.age / p.life;
    var alpha = progress < 0.2 ? 1 : (1 - (progress - 0.2) / 0.8);
    var scale = 1 - progress * 0.55;

    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = p.color;
    if (p.shape === "spark") {
      drawSparkle(ctx, p.x, p.y, p.size * 1.45 * scale, p.rot);
    } else if (p.shape === "pill") {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      var rw = p.size * 1.9 * scale;
      var rh = p.size * 0.9 * scale;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-rw / 2, -rh / 2, rw, rh, rh / 2)
                    : ctx.rect(-rw / 2, -rh / 2, rw, rh);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    next.push(p);
  }
  ctx.globalAlpha = 1;
  particles = next;

  if (particles.length) {
    particleRaf = requestAnimationFrame(stepParticles);
  } else {
    particleLastTs = 0;
  }
}

export function burstParticles(x, y, opts) {
  if (isReducedMotion()) return;
  opts = opts || {};
  var count = opts.count || 12;
  var spread = opts.spread || 220;
  var palette = opts.palette || DEFAULT_PALETTE;
  var shapes = ["dot", "spark", "pill"];

  for (var i = 0; i < count; i++) {
    var angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    var speed = spread * (0.45 + Math.random() * 0.7);
    particles.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y + (Math.random() - 0.5) * 6,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (opts.lift || 40),
      gravity: opts.gravity !== undefined ? opts.gravity : 260,
      size: (opts.size || 4.2) * (0.72 + Math.random() * 0.56),
      color: palette[i % palette.length],
      shape: shapes[i % shapes.length],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 9,
      age: 0,
      life: (opts.life || 0.38) * (0.8 + Math.random() * 0.38)
    });
  }

  /* Cap total particles so frantic tapping stays butter-smooth */
  if (particles.length > 90) particles = particles.slice(particles.length - 90);
  if (particleRaf === null) {
    particleLastTs = 0;
    particleRaf = requestAnimationFrame(stepParticles);
  }
}

function recordTapOrigin(x, y) {
  var vw = window.innerWidth || 1;
  var vh = window.innerHeight || 1;
  lastTapOrigin = {
    x: Math.max(22, Math.min(78, (x / vw) * 100)),
    y: Math.max(20, Math.min(80, (y / vh) * 100))
  };
}

function elementCenter(el) {
  var r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function initParticleFeedback() {
  document.addEventListener("click", function (e) {
    var target = e.target && e.target.closest
      ? e.target.closest(
          ".toggle-chip, .time-option, .goal-option, .mode-option, .player-btn, .big-btn, " +
          ".secondary-btn, .tap-zone, .one-more-btn, .stepper-btn, .add-btn, .lang-toggle button, .icon-btn"
        )
      : null;
    if (!target || target.disabled) return;

    var hasPointer = e.clientX > 0 || e.clientY > 0;
    var pt = hasPointer ? { x: e.clientX, y: e.clientY } : elementCenter(target);
    recordTapOrigin(pt.x, pt.y);

    if (target.classList.contains("toggle-chip")) {
      /* Burst right on the checkbox / switch knob */
      var sw = target.querySelector(".toggle-switch");
      var swPt = sw ? elementCenter(sw) : pt;
      burstParticles(swPt.x, swPt.y, {
        count: 13,
        spread: 195,
        size: 3.8,
        life: 0.36,
        palette: ["#ff2e88", "#ff8a3d", "#ffd93d", "#2fd4c4", "#ffffff"]
      });
    } else if (target.classList.contains("player-btn")) {
      /* Celebratory burst in the winning player's avatar colour */
      var av = target.querySelector(".avatar");
      var avColor = av && av.style.background ? av.style.background : "#ff2e88";
      burstParticles(pt.x, pt.y, {
        count: 18,
        spread: 270,
        size: 4.8,
        life: 0.44,
        palette: [avColor, "#ffd93d", "#ffffff", "#ff2e88", "#2fd4c4"]
      });
    } else if (target.classList.contains("big-btn") ||
               target.classList.contains("tap-zone") ||
               target.classList.contains("one-more-btn")) {
      var core = target.classList.contains("tap-zone") ? target.querySelector(".tap-core") : null;
      var ctaPt = core && !hasPointer ? elementCenter(core) : pt;
      burstParticles(ctaPt.x, ctaPt.y, {
        count: 16,
        spread: 255,
        size: 4.5,
        life: 0.42
      });
    } else if (target.classList.contains("time-option") ||
               target.classList.contains("goal-option") ||
               target.classList.contains("mode-option")) {
      burstParticles(pt.x, pt.y, {
        count: 11,
        spread: 185,
        size: 3.8,
        life: 0.34
      });
    } else {
      burstParticles(pt.x, pt.y, {
        count: 8,
        spread: 145,
        size: 3.2,
        life: 0.30
      });
    }
  }, true);
}

/* ==========================================================================
   2. ELASTIC OVERSCROLL (snappy rubber-band spring boundary signal)
   ========================================================================== */
function initElasticOverscroll() {
  var app = $(".app");
  var glowTop = $("#overscroll-top");
  var glowBottom = $("#overscroll-bottom");
  if (!app) return;

  var MAX_PULL = 52;
  var STIFFNESS = 520; /* snappy rubber-band recoil */
  var DAMPING = 21;    /* underdamped for crisp micro-overshoot */

  var pos = 0;
  var vel = 0;
  var springRaf = null;
  var springLastTs = 0;
  var touchStartY = 0;
  var draggingEdge = false;
  var wheelAccum = 0;
  var wheelResetTimer = null;

  function modalActive() {
    return $all(".modal-backdrop:not([hidden]), .fire-backdrop:not([hidden])").length > 0;
  }

  function atTop() {
    return (window.scrollY || document.documentElement.scrollTop || 0) <= 1;
  }

  function atBottom() {
    var doc = document.documentElement;
    var scrollY = window.scrollY || doc.scrollTop || 0;
    return scrollY + window.innerHeight >= doc.scrollHeight - 2;
  }

  function stopSpring() {
    if (springRaf !== null) {
      cancelAnimationFrame(springRaf);
      springRaf = null;
    }
    springLastTs = 0;
  }

  function paintPull(px) {
    pos = px;
    if (Math.abs(px) < 0.08 && Math.abs(vel) < 0.5 && springRaf === null) {
      pos = 0;
      vel = 0;
      app.style.transition = "";
      app.style.transform = "";
      app.style.transformOrigin = "";
      if (glowTop) glowTop.style.opacity = "0";
      if (glowBottom) glowBottom.style.opacity = "0";
      return;
    }
    var ratio = Math.min(1, Math.abs(px) / MAX_PULL);
    var stretch = 1 + ratio * 0.022;
    app.style.transition = "none";
    app.style.transformOrigin = px >= 0 ? "50% 0%" : "50% 100%";
    app.style.transform =
      "translate3d(0," + px.toFixed(2) + "px,0) scaleY(" + stretch.toFixed(4) + ")";

    if (glowTop) glowTop.style.opacity = px > 0.5 ? (ratio * 0.92).toFixed(2) : "0";
    if (glowBottom) glowBottom.style.opacity = px < -0.5 ? (ratio * 0.92).toFixed(2) : "0";
  }

  function springStep(ts) {
    springRaf = null;
    var dt = springLastTs ? Math.min(0.032, (ts - springLastTs) / 1000) : 0.016;
    springLastTs = ts;

    /* Hooke's law spring force pulling back toward 0 */
    var acc = -STIFFNESS * pos - DAMPING * vel;
    vel += acc * dt;
    pos += vel * dt;

    if (Math.abs(pos) < 0.18 && Math.abs(vel) < 4) {
      pos = 0;
      vel = 0;
      paintPull(0);
      return;
    }
    paintPull(pos);
    springRaf = requestAnimationFrame(springStep);
  }

  function rubberBand(delta) {
    return MAX_PULL * Math.tanh(delta / 95);
  }

  function releasePull(kickVel) {
    draggingEdge = false;
    wheelAccum = 0;
    if (Math.abs(pos) < 0.2) {
      stopSpring();
      paintPull(0);
      return;
    }
    if (typeof kickVel === "number") vel = kickVel;
    if (springRaf === null) {
      springLastTs = 0;
      springRaf = requestAnimationFrame(springStep);
    }
  }

  /* Touch rubber-band */
  window.addEventListener("touchstart", function (e) {
    if (isReducedMotion() || modalActive() || e.touches.length !== 1) return;
    if (e.target && e.target.closest && e.target.closest("input[type='range']")) return;
    touchStartY = e.touches[0].clientY;
    draggingEdge = false;
  }, { passive: true });

  window.addEventListener("touchmove", function (e) {
    if (isReducedMotion() || modalActive() || e.touches.length !== 1) return;
    if (e.target && e.target.closest && e.target.closest("input[type='range']")) return;
    var dy = e.touches[0].clientY - touchStartY;
    if (dy > 3 && atTop()) {
      stopSpring();
      draggingEdge = true;
      vel = 0;
      paintPull(rubberBand(dy));
    } else if (dy < -3 && atBottom()) {
      stopSpring();
      draggingEdge = true;
      vel = 0;
      paintPull(rubberBand(dy));
    } else if (draggingEdge) {
      releasePull(0);
    }
  }, { passive: true });

  window.addEventListener("touchend", function () { releasePull(0); }, { passive: true });
  window.addEventListener("touchcancel", function () { releasePull(0); }, { passive: true });

  /* Desktop wheel / trackpad snappy boundary bounce */
  window.addEventListener("wheel", function (e) {
    if (isReducedMotion() || modalActive()) return;
    if (Math.abs(e.deltaY) < 1) return;
    var pushingTop = e.deltaY < 0 && atTop();
    var pushingBottom = e.deltaY > 0 && atBottom();
    if (!pushingTop && !pushingBottom) {
      if (Math.abs(pos) > 0.2) releasePull(0);
      return;
    }
    stopSpring();
    vel = 0;
    wheelAccum = Math.max(-220, Math.min(220, wheelAccum - e.deltaY * 0.95));
    paintPull(rubberBand(wheelAccum));
    if (wheelResetTimer) clearTimeout(wheelResetTimer);
    wheelResetTimer = setTimeout(function () {
      wheelResetTimer = null;
      releasePull(0);
    }, 85);
  }, { passive: true });
}

/* ==========================================================================
   3. HERO ZOOM SCREEN TRANSITIONS
   ========================================================================== */
var SCREEN_ORDER = {
  "screen-setup": 0,
  "screen-ready": 1,
  "screen-enroll": 2,
  "screen-tap": 3,
  "screen-count": 4,
  "screen-letter": 5,
  "screen-winner": 6,
  "screen-timeout": 6,
  "screen-podium": 7
};

var leaveCleanupTimer = null;

function inferDirection(fromId, toId) {
  if (!fromId || fromId === toId) return "none";
  if (toId === "screen-setup") return "back";
  /* Next round (winner/timeout -> count) or undo (winner -> letter) */
  if ((fromId === "screen-winner" || fromId === "screen-timeout") && toId === "screen-count") {
    return "forward";
  }
  if (fromId === "screen-podium" && toId === "screen-tap") {
    return "forward";
  }
  var a = SCREEN_ORDER[fromId];
  var b = SCREEN_ORDER[toId];
  if (a === undefined || b === undefined) return "forward";
  return b >= a ? "forward" : "back";
}

function clearTransitionClasses(el) {
  el.classList.remove(
    "hero-enter-forward",
    "hero-enter-back",
    "hero-leave-forward",
    "hero-leave-back"
  );
}

export function transitionScreen(fromId, toId, direction) {
  var nextEl = $("#" + toId);
  if (!nextEl) return;

  if (leaveCleanupTimer) {
    clearTimeout(leaveCleanupTimer);
    leaveCleanupTimer = null;
  }

  /* Clean any in-flight leaving screens before starting a new transition */
  $all(".screen").forEach(function (s) {
    clearTransitionClasses(s);
    if (s.id !== fromId && s.id !== toId) s.classList.remove("active");
  });

  var prevEl = fromId && fromId !== toId ? $("#" + fromId) : null;
  var dir = direction || inferDirection(fromId, toId);

  if (!prevEl || dir === "none" || isReducedMotion()) {
    if (prevEl) prevEl.classList.remove("active");
    nextEl.classList.add("active");
    window.scrollTo(0, 0);
    return;
  }

  var origin = lastTapOrigin.x.toFixed(1) + "% " + lastTapOrigin.y.toFixed(1) + "%";
  prevEl.style.transformOrigin = origin;
  nextEl.style.transformOrigin = origin;

  /* Outgoing screen zooms out cleanly as an overlay without layout jump */
  prevEl.classList.remove("active");
  prevEl.classList.add(dir === "forward" ? "hero-leave-forward" : "hero-leave-back");

  /* Incoming screen zooms smoothly into focus */
  nextEl.classList.add("active");
  void nextEl.offsetWidth;
  nextEl.classList.add(dir === "forward" ? "hero-enter-forward" : "hero-enter-back");

  window.scrollTo(0, 0);

  leaveCleanupTimer = setTimeout(function () {
    leaveCleanupTimer = null;
    clearTransitionClasses(prevEl);
    clearTransitionClasses(nextEl);
    prevEl.style.transformOrigin = "";
    nextEl.style.transformOrigin = "";
  }, 420);
}

export function initMotion() {
  initParticleFeedback();
  initElasticOverscroll();
}
