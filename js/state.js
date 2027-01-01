/* Shared application state and small DOM utility helpers. */

import { GAME_SCREENS } from "./config.js";

export const state = {
  lang: "de",
  names: ["", ""],
  avatars: ["", ""],
  players: [],
  round: 1,
  lastLetter: "",
  soundOn: true,
  voiceOn: false,
  skipVeryHard: false,
  goalScore: 0, /* 0 = endless, 5, or 10 */
  useCamera: true, /* user preference: play with camera AI or tap-only */
  sessionUseCamera: true, /* active mode for the current game session */
  twistMode: false, /* optional Party-Twist bonus rounds */
  snapshotsOn: true,
  counting: false,
  audioCtx: null,
  wakeLock: null,

  /* Camera state */
  camStream: null,
  camFacing: "user",
  camState: "off", /* off | starting | on | failed */
  camWanted: false,
  camHadStream: false,
  camStartPromise: null,
  camGeneration: 0,
  camError: null, /* {kind, name} of the last camera failure */
  camErrorDismissed: false,
  camDevices: [],
  camDeviceId: null,
  camMirror: true,

  /* Screen & round state */
  currentScreen: "screen-setup",
  currentLetter: "",
  letterDeck: [],
  letterTimer: null,
  spinRun: 0,
  spinTimer: null,
  currentTwist: null,
  lastTwistIdx: -1,
  roundsSinceTwist: 0,
  lastWinner: -1,
  roundResetPending: false,

  /* Search time & round timer */
  searchTimeChoice: "60", /* "60" | "30" | "15" | "custom" */
  customSeconds: 45,
  roundSeconds: 60,
  activeRoundSeconds: 60,
  timerInterval: null,
  timerEndAt: 0,
  timerRemainingMs: 60 * 1000,
  timerRunning: false,
  timerLastBeepSec: -1,
  timerWarned10: false,
  timeModalOpen: false,

  /* Swing animation */
  swayRaf: null,
  swayLastTs: 0,
  letterPhase: 0,
  timerPhase: 0,

  /* Round end & modals */
  roundOver: false,
  timeoutTransition: null,
  modalOpen: false,
  modalReturnScreen: "",
  modalTimerWasRunning: false,

  /* Streak ("on fire") & points */
  streakPlayer: -1,
  streakCount: 0,
  prevStreak: null,
  pendingFire: null,
  brokenStreak: null,
  longestStreaks: [],
  lastFireTextIdx: -1,
  lastComebackTextIdx: -1,
  lastLetterColorIdx: -1,
  lastPoints: 1,

  /* Match stats & local snapshots */
  bestFind: null, /* {playerIdx, name, seconds, letter} */
  lastFindSeconds: null,
  snapshots: [], /* local in-memory JPEG thumbnails for podium */
  goalReached: false,

  /* On-device AI recognition */
  aiState: "idle", /* idle | loading | ready | failed */
  aiPromise: null,
  cocoModel: null,
  mobileModel: null,
  faceReady: false,
  faceDescriptors: [],
  enrollIndex: 0,
  enrollBusy: false,
  detectRun: 0,
  baselineUntil: 0,
  baselineCoco: {},
  baselineMobile: {},
  candidateStreak: { key: "", count: 0, firstAt: 0 },
  ignoreKeys: {},
  recognizedPending: null,
  lastRecognized: null,
  bannerState: null,
  lastWrongKey: "",
  cropCanvas: null
};

export function $(selector) {
  return document.querySelector(selector);
}

export function $all(selector, root) {
  return Array.prototype.slice.call((root || document).querySelectorAll(selector));
}

export function esc(str) {
  return str.replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

export function inGame() {
  return GAME_SCREENS.indexOf(state.currentScreen) >= 0;
}

export function avatarText(player) {
  if (!player) return "";
  return player.avatar || (player.name ? player.name.charAt(0).toUpperCase() : "?");
}
