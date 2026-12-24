// Multilingual Web Speech Synthesis + Automatic Server Audio MP3 Failover
// Prevents silent failures and OS-missing-voice errors on Kannada / Hindi / English playback.

import { apiFetch } from './apiClient';

const KANNADA_SCRIPT_REGEX = /[\u0C80-\u0CFF]/;
const HINDI_SCRIPT_REGEX = /[\u0900-\u097F]/;

function waitForVoices(synth, timeoutMs = 450) {
  return new Promise((resolve) => {
    if (!synth || typeof synth.getVoices !== 'function') {
      resolve([]);
      return;
    }
    const existing = synth.getVoices();
    if (Array.isArray(existing) && existing.length > 0) {
      resolve(existing);
      return;
    }
    let settled = false;
    const finish = (list) => {
      if (settled) return;
      settled = true;
      resolve(Array.isArray(list) ? list : []);
    };
    const timer = setTimeout(() => {
      finish(synth.getVoices());
    }, timeoutMs);

    const onChanged = () => {
      const updated = synth.getVoices();
      if (Array.isArray(updated) && updated.length > 0) {
        clearTimeout(timer);
        if (typeof synth.removeEventListener === 'function') {
          synth.removeEventListener('voiceschanged', onChanged);
        }
        finish(updated);
      }
    };

    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', onChanged, { once: true });
    }
  });
}

export function resolveSpeechLang(text = '', fallbackLang = 'en') {
  if (KANNADA_SCRIPT_REGEX.test(text)) return 'kn-IN';
  if (HINDI_SCRIPT_REGEX.test(text)) return 'hi-IN';
  if (fallbackLang === 'kn') return 'kn-IN';
  if (fallbackLang === 'hi') return 'hi-IN';
  return 'en-IN';
}

export function pickMatchingVoice(voices = [], langTag = 'en-IN') {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const target = String(langTag || 'en-IN').toLowerCase();
  const base = target.split('-')[0];
  return (
    voices.find(v => String(v.lang || '').toLowerCase() === target) ||
    voices.find(v => String(v.lang || '').toLowerCase().startsWith(`${base}-`)) ||
    voices.find(v => String(v.lang || '').toLowerCase() === base) ||
    null
  );
}

export function splitSpeechChunks(text = '', maxLen = 165) {
  const clean = String(text || '')
    .replace(/[*#_`•]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return [];

  const sentences = clean.split(/(?<=[।.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
  const chunks = [];
  let buffer = '';

  for (const sentence of sentences) {
    if (sentence.length > maxLen) {
      if (buffer) {
        chunks.push(buffer);
        buffer = '';
      }
      const words = sentence.split(/\s+/);
      let part = '';
      for (const word of words) {
        if ((part ? `${part} ${word}` : word).length > maxLen) {
          if (part) chunks.push(part);
          part = word;
        } else {
          part = part ? `${part} ${word}` : word;
        }
      }
      if (part) chunks.push(part);
    } else if ((buffer ? `${buffer} ${sentence}` : sentence).length > maxLen) {
      chunks.push(buffer);
      buffer = sentence;
    } else {
      buffer = buffer ? `${buffer} ${sentence}` : sentence;
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

/**
 * Speaks text cleanly via local browser SpeechSynthesis when a matching regional voice exists,
 * or transparently falls back to server-generated MP3 audio (/api/ai/speak) in this browser.
 */
export async function speakMultilingualText({
  synth,
  text,
  preferredLang = 'en',
  onStart,
  onEnd,
  onError,
  onNoVoice
}) {
  if (!text) {
    onEnd?.();
    return () => {};
  }

  let cancelled = false;
  let activeAudio = null;
  let activeObjectUrl = null;
  const fetchController = new AbortController();

  const cleanupAudio = () => {
    fetchController.abort();
    if (activeAudio) {
      try {
        activeAudio.pause();
        activeAudio.src = '';
      } catch {}
      activeAudio = null;
    }
    if (activeObjectUrl) {
      try { URL.revokeObjectURL(activeObjectUrl); } catch {}
      activeObjectUrl = null;
    }
  };

  try {
    if (synth) {
      try { synth.cancel(); } catch {}
    }

    const targetLang = resolveSpeechLang(text, preferredLang);
    const voices = synth ? await waitForVoices(synth) : [];
    if (cancelled) return () => {};

    const matchedVoice = pickMatchingVoice(voices, targetLang);

    // If browser lacks regional voice (e.g. kn-IN on Windows Chrome) OR synth unavailable -> use server MP3 TTS!
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined' || !matchedVoice) {
      try {
        const res = await apiFetch('/api/ai/speak', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: fetchController.signal,
          body: JSON.stringify({
            text,
            language: targetLang.slice(0, 2)
          })
        });
        if (!res.ok) {
          throw new Error(`Server TTS returned HTTP ${res.status}`);
        }
        const blob = await res.blob();
        if (cancelled) return cleanupAudio;
        if (!blob || blob.size === 0) {
          throw new Error('Empty audio payload');
        }

        const url = URL.createObjectURL(blob);
        activeObjectUrl = url;
        const audio = new Audio(url);
        activeAudio = audio;

        audio.onended = () => {
          cleanupAudio();
          if (!cancelled) onEnd?.();
        };
        audio.onerror = (e) => {
          cleanupAudio();
          if (!cancelled) {
            onError?.(e);
            onEnd?.();
          }
        };

        try {
          await audio.play();
          if (!cancelled) onStart?.();
        } catch (playErr) {
          cleanupAudio();
          // Browser blocked auto-play without a direct click — reset cleanly so clicking Listen Again works
          if (String(playErr?.name || '').includes('NotAllowed')) {
            if (!cancelled) onEnd?.();
          } else {
            throw playErr;
          }
        }
        return () => {
          cancelled = true;
          cleanupAudio();
        };
      } catch (serverTtsErr) {
        cleanupAudio();
        if (!cancelled) {
          if (serverTtsErr?.name !== 'AbortError') {
            if (targetLang === 'kn-IN') {
              onNoVoice?.(targetLang);
            } else {
              onError?.(serverTtsErr);
            }
          }
          onEnd?.();
        }
        return () => {
          cancelled = true;
          cleanupAudio();
        };
      }
    }

    const chunks = splitSpeechChunks(text, 165);
    if (chunks.length === 0) {
      onEnd?.();
      return () => {};
    }

    let started = false;
    let index = 0;

    const speakNext = () => {
      if (cancelled || index >= chunks.length) {
        if (!cancelled) onEnd?.();
        return;
      }
      const utterance = new SpeechSynthesisUtterance(chunks[index]);
      utterance.lang = targetLang;
      utterance.voice = matchedVoice;
      utterance.rate = targetLang === 'kn-IN' ? 0.9 : 0.94;
      utterance.pitch = 1.0;

      utterance.onstart = () => {
        if (!started) {
          started = true;
          onStart?.();
        }
      };
      utterance.onend = () => {
        if (cancelled) return;
        index += 1;
        speakNext();
      };
      utterance.onerror = (err) => {
        if (cancelled) return;
        onError?.(err);
        onEnd?.();
      };

      synth.speak(utterance);
    };

    speakNext();
  } catch (err) {
    if (!cancelled) {
      onError?.(err);
      onEnd?.();
    }
  }

  return () => {
    cancelled = true;
    cleanupAudio();
    if (synth) {
      try { synth.cancel(); } catch {}
    }
  };
}
