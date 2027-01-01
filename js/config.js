/* Static configuration, palettes, constants, and inline SVG icons. */

export const COLORS = ["#ff2e88", "#7b61ff", "#ff8a3d", "#00b8a9", "#3d9bff", "#8ac926"];
export const AVATAR_CHOICES = ["", "🦊", "🦁", "🐼", "🦄", "🦖", "🐙", "🐸", "🚀", "⚡", "👑"];
export const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const HARD_LETTERS = "XYZWQV";
export const VERY_HARD_LETTERS = "QXY";

export const LETTER_COLORS = [
  ["#ff2e88", "rgba(184,29,99,.55)"],
  ["#ff8a3d", "rgba(200,90,10,.55)"],
  ["#ffb800", "rgba(190,120,0,.55)"],
  ["#1fbf6b", "rgba(10,130,70,.55)"],
  ["#00b8a9", "rgba(0,130,120,.55)"],
  ["#3d9bff", "rgba(20,90,200,.55)"],
  ["#7b61ff", "rgba(80,50,200,.55)"],
  ["#e83e8c", "rgba(170,20,90,.55)"]
];

export const CUSTOM_MIN_SECONDS = 5;
export const CUSTOM_MAX_SECONDS = 300;

export const GAME_SCREENS = [
  "screen-enroll",
  "screen-tap",
  "screen-count",
  "screen-letter",
  "screen-winner",
  "screen-timeout"
];

/* Timer colour stops: [share of time left, hue, saturation, lightness]. */
export const TIMER_COLOR_STOPS = [
  [1, 140, 65, 42],
  [0.71, 100, 65, 42],
  [0.51, 55, 95, 45],
  [0.31, 28, 92, 47],
  [0.17, 0, 85, 46],
  [0, 0, 90, 23]
];

export const BG_LETTER_SPOTS = [
  ["A", "4%", "6%", 90],
  ["B", "84%", "4%", 70],
  ["K", "90%", "38%", 110],
  ["M", "2%", "44%", 64],
  ["Z", "8%", "78%", 100],
  ["Q", "86%", "80%", 84],
  ["X", "70%", "60%", 56],
  ["R", "22%", "90%", 60]
];

export const ICON_SOUND_ON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.4 5.6a9 9 0 0 1 0 12.8"/></svg>';

export const ICON_SOUND_OFF =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" stroke="none"/><path d="m16 9 6 6M22 9l-6 6"/></svg>';

export const ICON_VOICE_ON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z" fill="currentColor" stroke="none"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v3M8 21h8"/></svg>';

export const ICON_VOICE_OFF =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a3 3 0 0 0-3 3v4.5M15 9.5V6a3 3 0 0 0-3-3M9 11a3 3 0 0 0 5.1 2.1M19 10v1a7 7 0 0 1-1.1 3.8M5 10v1a7 7 0 0 0 10.6 6M12 18v3M8 21h8M3 3l18 18"/></svg>';

export const CROWN_ICON =
  '<svg class="crown" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 18h18l-1.6-9.2-4.9 4L12 5.4 9.5 12.8l-4.9-4L3 18Zm0 2h18v1.6H3V20Z"/></svg>';
