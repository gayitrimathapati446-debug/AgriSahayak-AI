/**
 * Emergency Audio Alert Engine for Invalid Soil Images
 *
 * Uses the Web Audio API to play three short, clear, noticeable emergency warning
 * beeps whenever an invalid or non-soil image is captured or uploaded.
 *
 * Features:
 * - Cross-browser desktop & mobile AudioContext handling (incl. webkitAudioContext)
 * - User-gesture unlock helper to satisfy browser autoplay policies
 * - Overlap prevention via active playback lock + cooldown
 * - Persistent mute / unmute state in localStorage
 * - Optional mobile vibration feedback when supported
 * - Safe no-op guards in non-browser environments (Node/SSR)
 */

const MUTE_STORAGE_KEY = 'agrisahayak_soil_alert_muted';
const BEEP_COUNT = 3;
const BEEP_DURATION_SEC = 0.16;
const BEEP_GAP_SEC = 0.11;
const BEEP_FREQ_HZ = 880;
const BEEP_END_FREQ_HZ = 740;
const TOTAL_PATTERN_MS = Math.ceil((BEEP_COUNT * BEEP_DURATION_SEC + (BEEP_COUNT - 1) * BEEP_GAP_SEC + 0.08) * 1000);

let sharedAudioCtx = null;
let isPlaying = false;
let lastTriggerTime = 0;
let playingResetTimer = null;
let activeOscillators = [];
let memoryMuted = false;

function getWindow() {
  return typeof window !== 'undefined' ? window : null;
}

function getAudioContextConstructor() {
  const win = getWindow();
  if (!win) return null;
  return win.AudioContext || win.webkitAudioContext || null;
}

function ensureAudioContext() {
  if (sharedAudioCtx && sharedAudioCtx.state !== 'closed') {
    return sharedAudioCtx;
  }
  const AudioCtx = getAudioContextConstructor();
  if (!AudioCtx) return null;
  try {
    sharedAudioCtx = new AudioCtx();
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/**
 * Reads persisted mute preference (defaults to unmuted / false).
 */
export function isEmergencyAlertMuted() {
  const win = getWindow();
  if (!win) return memoryMuted;
  try {
    return win.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return memoryMuted;
  }
}

/**
 * Updates and persists mute preference. Immediately stops active sound when muted.
 */
export function setEmergencyAlertMuted(muted) {
  const nextMuted = Boolean(muted);
  memoryMuted = nextMuted;
  const win = getWindow();
  if (win) {
    try {
      win.localStorage.setItem(MUTE_STORAGE_KEY, nextMuted ? '1' : '0');
    } catch {
      // Ignore storage quota/privacy errors
    }
  }
  if (nextMuted) {
    stopEmergencyAlert();
  }
  return nextMuted;
}

/**
 * Call inside a user gesture handler (click/tap) so mobile Safari and Chrome
 * allow subsequent emergency audio playback after async image validation.
 */
export async function unlockEmergencyAudio() {
  const ctx = ensureAudioContext();
  if (!ctx) return false;
  try {
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      await ctx.resume();
    }
    return ctx.state === 'running';
  } catch {
    return false;
  }
}

/**
 * Stops any active emergency warning oscillators and clears the overlap lock.
 */
export function stopEmergencyAlert() {
  if (playingResetTimer) {
    clearTimeout(playingResetTimer);
    playingResetTimer = null;
  }
  for (const osc of activeOscillators) {
    try {
      osc.stop();
      osc.disconnect?.();
    } catch {
      // Oscillator may already have stopped
    }
  }
  activeOscillators = [];
  isPlaying = false;
}

/**
 * Plays three short emergency warning beeps.
 * Prevents overlapping playback if multiple validation errors happen rapidly.
 *
 * @param {Object} [options]
 * @param {boolean} [options.force=false] - Bypass mute flag (used for explicit test/replay clicks)
 * @param {Function} [options.onEnded] - Optional callback invoked once the 3-beep sequence ends
 * @returns {Promise<{ played: boolean, muted: boolean, blocked: boolean, skipped?: boolean, beeps?: number, reason?: string }>}
 */
export async function playEmergencyAlert(options = {}) {
  const { force = false, onEnded } = options;

  if (!force && isEmergencyAlertMuted()) {
    return { played: false, muted: true, blocked: false, reason: 'MUTED' };
  }

  const nowMs = Date.now();
  if (isPlaying || (!force && nowMs - lastTriggerTime < TOTAL_PATTERN_MS - 120)) {
    return { played: false, muted: false, blocked: false, skipped: true, reason: 'ALREADY_PLAYING' };
  }

  const ctx = ensureAudioContext();
  if (!ctx) {
    return { played: false, muted: false, blocked: true, reason: 'AUDIO_UNSUPPORTED' };
  }

  try {
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      await ctx.resume();
    }
  } catch {
    return { played: false, muted: false, blocked: true, reason: 'AUTOPLAY_BLOCKED' };
  }

  if (ctx.state && ctx.state !== 'running') {
    return { played: false, muted: false, blocked: true, reason: 'AUTOPLAY_BLOCKED' };
  }

  isPlaying = true;
  lastTriggerTime = Date.now();
  activeOscillators = [];

  try {
    const startAt = Number(ctx.currentTime) || 0;

    for (let i = 0; i < BEEP_COUNT; i++) {
      const beepStart = startAt + i * (BEEP_DURATION_SEC + BEEP_GAP_SEC);
      const beepEnd = beepStart + BEEP_DURATION_SEC;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Triangle/square blend: clear and urgent without harsh clipping
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(BEEP_FREQ_HZ, beepStart);
      osc.frequency.exponentialRampToValueAtTime(BEEP_END_FREQ_HZ, beepEnd);

      // Gentle low-pass filter softens piercing harmonics on phone speakers
      let outputNode = osc;
      if (typeof ctx.createBiquadFilter === 'function') {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2200, beepStart);
        osc.connect(filter);
        outputNode = filter;
      }

      gain.gain.setValueAtTime(0.0001, beepStart);
      gain.gain.exponentialRampToValueAtTime(0.28, beepStart + 0.015);
      gain.gain.setValueAtTime(0.26, Math.max(beepStart + 0.02, beepEnd - 0.025));
      gain.gain.exponentialRampToValueAtTime(0.0001, beepEnd);

      outputNode.connect(gain);
      gain.connect(ctx.destination);

      osc.start(beepStart);
      osc.stop(beepEnd + 0.01);
      activeOscillators.push(osc);
    }

    // Subtle mobile vibration pattern alongside the 3 warning beeps
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([160, 100, 160, 100, 160]);
      }
    } catch {
      // Ignore vibration permission errors
    }

    playingResetTimer = setTimeout(() => {
      activeOscillators = [];
      isPlaying = false;
      playingResetTimer = null;
      if (typeof onEnded === 'function') {
        onEnded();
      }
    }, TOTAL_PATTERN_MS);

    return { played: true, muted: false, blocked: false, beeps: BEEP_COUNT };
  } catch {
    stopEmergencyAlert();
    return { played: false, muted: false, blocked: true, reason: 'PLAYBACK_ERROR' };
  }
}

/**
 * Exposes lock state for UI / diagnostics.
 */
export function isEmergencyAlertPlaying() {
  return isPlaying;
}
