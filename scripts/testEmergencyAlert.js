/**
 * Unit Tests for Emergency Audio Alert Engine (src/utils/emergencyAlertSound.js)
 * Uses a lightweight mocked Web Audio API context to verify:
 * 1. Plays exactly 3 short warning beeps
 * 2. Prevents overlapping beeps on rapid double triggers
 * 3. Respects mute/unmute state
 * 4. Handles suspended AudioContext resume
 * 5. Handles unsupported/missing AudioContext gracefully
 */

import {
  isEmergencyAlertMuted,
  setEmergencyAlertMuted,
  playEmergencyAlert,
  stopEmergencyAlert,
  isEmergencyAlertPlaying
} from '../src/utils/emergencyAlertSound.js';

let passed = 0;
let failed = 0;

function check(name, condition, detail = '') {
  if (condition) {
    console.log(`✅ PASS: ${name}${detail ? ` (${detail})` : ''}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${name}${detail ? ` (${detail})` : ''}`);
    failed++;
  }
}

function createMockAudioCtx(initialState = 'running') {
  const oscLog = [];
  const store = { resumeCalls: 0, oscLog, state: initialState };

  class MockAudioContext {
    constructor() {
      this.state = store.state;
      this.currentTime = 0;
      this.destination = {};
    }
    async resume() {
      store.resumeCalls++;
      this.state = 'running';
      store.state = 'running';
    }
    createOscillator() {
      const osc = {
        type: 'sine',
        startedAt: null,
        stoppedAt: null,
        frequency: {
          setValueAtTime() {},
          exponentialRampToValueAtTime() {}
        },
        connect() {},
        disconnect() {},
        start(t) { this.startedAt = t; },
        stop(t) { this.stoppedAt = t; }
      };
      oscLog.push(osc);
      return osc;
    }
    createGain() {
      return {
        gain: {
          setValueAtTime() {},
          exponentialRampToValueAtTime() {}
        },
        connect() {}
      };
    }
    createBiquadFilter() {
      return {
        type: 'lowpass',
        frequency: { setValueAtTime() {} },
        connect() {}
      };
    }
  }

  return { MockAudioContext, store };
}

function createMockStorage() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); }
  };
}

console.log('--- EMERGENCY AUDIO ALERT TESTS ---\n');

// 1. Missing AudioContext handled gracefully
globalThis.window = { localStorage: createMockStorage() };
const noAudioRes = await playEmergencyAlert();
check('Gracefully reports blocked when AudioContext is unavailable', noAudioRes.played === false && noAudioRes.blocked === true, noAudioRes.reason);

// 2. Plays exactly 3 warning beeps when AudioContext is available (even starting suspended)
const { MockAudioContext, store } = createMockAudioCtx('suspended');
globalThis.window = { AudioContext: MockAudioContext, localStorage: createMockStorage() };
const firstPlay = await playEmergencyAlert();
check('Resumes suspended AudioContext before playback', store.resumeCalls === 1, `resumeCalls=${store.resumeCalls}`);
check('Plays exactly 3 short emergency beeps', firstPlay.played === true && store.oscLog.length === 3, `beeps=${store.oscLog.length}`);
check('Reports playing state during beep sequence', isEmergencyAlertPlaying() === true);

// 3. Prevents overlapping sounds on rapid repeated errors
const overlapRes = await playEmergencyAlert();
check('Prevents overlapping sounds when already playing', overlapRes.played === false && overlapRes.skipped === true && store.oscLog.length === 3, overlapRes.reason);

// 4. Stop clears active state cleanly
stopEmergencyAlert();
check('stopEmergencyAlert clears active playing lock', isEmergencyAlertPlaying() === false);

// 5. Mute blocks playback & persists
setEmergencyAlertMuted(true);
check('Mute state persisted as true', isEmergencyAlertMuted() === true);
const mutedRes = await playEmergencyAlert();
check('Muted alert does not play sound', mutedRes.played === false && mutedRes.muted === true, mutedRes.reason);

// 6. Unmute restores state
setEmergencyAlertMuted(false);
check('Unmute state persisted as false', isEmergencyAlertMuted() === false);

// 7. Explicit force replay bypasses automatic cooldown
const replayRes = await playEmergencyAlert({ force: true });
check('Forced replay plays immediately after stop', replayRes.played === true && store.oscLog.length === 6, `totalBeeps=${store.oscLog.length}`);
stopEmergencyAlert();

// Clean up global mock
delete globalThis.window;

console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
