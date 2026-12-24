// Web Audio API Notification Sound Engine for AgriSahayak AI
// Generates crisp, self-contained chimes without external audio assets.
// Safely resumes suspended AudioContexts and disconnects nodes on completion.

let sharedAudioCtx = null;

async function getReadyAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    try {
      await sharedAudioCtx.resume();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

function attachCleanup(osc, ...nodes) {
  osc.onended = () => {
    try { osc.disconnect(); } catch {}
    for (const node of nodes) {
      try { node.disconnect(); } catch {}
    }
  };
}

/**
 * Play a notification chime when a nutrient alert is triggered.
 */
export async function playNutrientAlertSound(isMuted = false) {
  if (isMuted) return;

  try {
    const ctx = await getReadyAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(523.25, now);
    gain1.gain.setValueAtTime(0.18, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    attachCleanup(osc1, gain1);
    osc1.start(now);
    osc1.stop(now + 0.23);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(659.25, now + 0.12);
    gain2.gain.setValueAtTime(0.22, now + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.40);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    attachCleanup(osc2, gain2);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.41);
  } catch (err) {
    console.warn('AudioContext notification tone was prevented or unsupported:', err);
  }
}

let activeSoilBeep = null;

/**
 * Stop any currently playing critical soil alert sound immediately.
 */
export function stopCriticalSoilAlertSound() {
  if (!activeSoilBeep) return;
  try {
    const { gain, osc, filter, ctx, timerId } = activeSoilBeep;
    if (timerId) clearTimeout(timerId);

    if (gain && ctx) {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.linearRampToValueAtTime(0.0001, now + 0.02);
      setTimeout(() => {
        try { osc?.stop(); } catch {}
        try { osc?.disconnect(); } catch {}
        try { filter?.disconnect(); } catch {}
        try { gain?.disconnect(); } catch {}
      }, 25);
    }
  } catch (err) {
    console.warn('Error stopping soil alert sound:', err);
  } finally {
    activeSoilBeep = null;
  }
}

/**
 * Play a short, sharp, repeating electronic sensor warning beep ("Trr! Trr! Trr!")
 * when a critical soil test warning is triggered.
 */
export async function playCriticalSoilAlertSound(isMuted = false) {
  stopCriticalSoilAlertSound();
  if (isMuted) return;

  try {
    const ctx = await getReadyAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const totalDuration = 0.42;

    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2400, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2600, now);
    filter.Q.setValueAtTime(2.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);

    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.160;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.24, t + 0.003);
      gain.gain.setValueAtTime(0.24, t + 0.022);
      gain.gain.linearRampToValueAtTime(0.03, t + 0.025);

      gain.gain.linearRampToValueAtTime(0.24, t + 0.029);
      gain.gain.setValueAtTime(0.24, t + 0.048);
      gain.gain.linearRampToValueAtTime(0.03, t + 0.051);

      gain.gain.linearRampToValueAtTime(0.24, t + 0.055);
      gain.gain.setValueAtTime(0.24, t + 0.078);
      gain.gain.linearRampToValueAtTime(0.0001, t + 0.085);
      gain.gain.setValueAtTime(0.0001, t + 0.085);
    }

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    attachCleanup(osc, filter, gain);

    osc.start(now);
    osc.stop(now + totalDuration);

    const timerId = setTimeout(() => {
      if (activeSoilBeep && activeSoilBeep.timerId === timerId) {
        activeSoilBeep = null;
      }
    }, (totalDuration + 0.06) * 1000);

    activeSoilBeep = { ctx, gain, osc, filter, timerId };
  } catch (err) {
    console.warn('AudioContext critical soil warning beep was prevented or unsupported:', err);
  }
}

/**
 * Play a distinctive 3-tone chime for critical irrigation alerts.
 */
export async function playCriticalIrrigationSound(isMuted = false) {
  if (isMuted) return;

  try {
    const ctx = await getReadyAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const notes = [
      { type: 'sine', freq: 523.25, start: 0, end: 0.18, gain: 0.22 },
      { type: 'triangle', freq: 659.25, start: 0.10, end: 0.30, gain: 0.25 },
      { type: 'sine', freq: 783.99, start: 0.22, end: 0.50, gain: 0.28 }
    ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = n.type;
      osc.frequency.setValueAtTime(n.freq, now + n.start);
      gain.gain.setValueAtTime(n.gain, now + n.start);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.end);
      osc.connect(gain);
      gain.connect(ctx.destination);
      attachCleanup(osc, gain);
      osc.start(now + n.start);
      osc.stop(now + n.end + 0.01);
    }
  } catch (err) {
    console.warn('AudioContext irrigation alert sound was prevented or unsupported:', err);
  }
}
