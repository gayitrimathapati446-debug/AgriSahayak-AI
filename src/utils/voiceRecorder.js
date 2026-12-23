// Universal Browser Microphone Recorder + Server Gemini Audio Transcription Failover
// Replaces failing browser-only Google Web Speech API calls ('network' / 'language-not-supported')
// across Chrome, Edge, Brave, Opera, and Firefox for Kannada, Hindi, and English.

import { apiFetch } from './apiClient';

const SERVER_STT_SESSION_KEY = 'agrisahayak_use_server_stt';
const PREFERRED_AUDIO_MIMES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/ogg',
  'audio/mp4'
];

export function canRecordAudio() {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof window.MediaRecorder !== 'undefined'
  );
}

export function markPreferServerVoice() {
  try {
    sessionStorage.setItem(SERVER_STT_SESSION_KEY, '1');
  } catch {}
}

export function shouldPreferServerVoice() {
  if (typeof window === 'undefined' || !canRecordAudio()) return false;
  if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) return true;
  try {
    if (sessionStorage.getItem(SERVER_STT_SESSION_KEY) === '1') return true;
  } catch {}

  const ua = typeof navigator !== 'undefined' ? String(navigator.userAgent || '') : '';
  const isNonGoogleSpeechChromium = /Edg\/|OPR\/|Opera|SamsungBrowser|Firefox/i.test(ua) || Boolean(navigator?.brave);
  return isNonGoogleSpeechChromium;
}

function pickSupportedAudioMime() {
  if (typeof window === 'undefined' || typeof window.MediaRecorder?.isTypeSupported !== 'function') {
    return '';
  }
  return PREFERRED_AUDIO_MIMES.find(m => window.MediaRecorder.isTypeSupported(m)) || '';
}

function blobToBase64DataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Failed to encode audio recording'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Starts microphone capture with automatic trailing-silence detection + hard duration cap.
 * Returns { stop: () => Promise<{ base64, mimeType, durationMs }>, cancel: () => void }.
 */
export async function startServerVoiceCapture({ onAutoStop, maxDurationMs = 18000 } = {}) {
  if (!canRecordAudio()) {
    throw new Error('AUDIO_CAPTURE_UNSUPPORTED');
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true
    }
  });

  const mimeType = pickSupportedAudioMime();
  let recorder;
  try {
    recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  } catch {
    recorder = new MediaRecorder(stream);
  }

  const chunks = [];
  const startedAt = Date.now();
  let cleaned = false;
  let stopPromise = null;
  let silenceInterval = null;
  let maxTimer = null;
  let audioCtx = null;
  let analyserActive = false;
  let maxRmsObserved = 0;

  const cleanupResources = () => {
    if (cleaned) return;
    cleaned = true;
    if (silenceInterval) {
      clearInterval(silenceInterval);
      silenceInterval = null;
    }
    if (maxTimer) {
      clearTimeout(maxTimer);
      maxTimer = null;
    }
    if (audioCtx) {
      try { audioCtx.close(); } catch {}
      audioCtx = null;
    }
    try {
      stream.getTracks().forEach(track => {
        try { track.stop(); } catch {}
      });
    } catch {}
  };

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  // Optional trailing-silence detector so farmers don't always have to tap Stop manually
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      const buffer = new Uint8Array(analyser.fftSize);
      let heardSpeech = false;
      let silenceMs = 0;
      analyserActive = true;

      silenceInterval = setInterval(() => {
        if (cleaned) return;
        analyser.getByteTimeDomainData(buffer);
        let sumSq = 0;
        for (let i = 0; i < buffer.length; i++) {
          const centered = (buffer[i] - 128) / 128;
          sumSq += centered * centered;
        }
        const rms = Math.sqrt(sumSq / buffer.length);
        if (rms > maxRmsObserved) maxRmsObserved = rms;
        const elapsed = Date.now() - startedAt;

        if (rms > 0.022) {
          heardSpeech = true;
          silenceMs = 0;
        } else if (heardSpeech && elapsed > 1200) {
          silenceMs += 150;
          if (silenceMs >= 1800) {
            if (silenceInterval) {
              clearInterval(silenceInterval);
              silenceInterval = null;
            }
            onAutoStop?.();
          }
        }
      }, 150);
    }
  } catch {
    // Manual stop & maxDurationMs remain active even without AudioContext analyser
  }

  maxTimer = setTimeout(() => {
    if (!cleaned) {
      onAutoStop?.();
    }
  }, maxDurationMs);

  recorder.start(250);

  const stop = () => {
    if (stopPromise) return stopPromise;
    stopPromise = new Promise((resolve, reject) => {
      const finalize = async () => {
        try {
          const durationMs = Date.now() - startedAt;
          const outMime = (recorder.mimeType || mimeType || 'audio/webm').split(';')[0];
          const blob = new Blob(chunks, { type: outMime });
          cleanupResources();
          if (durationMs < 350 || blob.size < 400 || (analyserActive && maxRmsObserved < 0.01)) {
            resolve({ base64: '', mimeType: outMime, durationMs });
            return;
          }
          const base64 = await blobToBase64DataUrl(blob);
          resolve({ base64, mimeType: outMime, durationMs });
        } catch (err) {
          cleanupResources();
          reject(err);
        }
      };

      if (recorder.state === 'inactive') {
        finalize();
        return;
      }

      recorder.onstop = finalize;
      recorder.onerror = () => {
        cleanupResources();
        reject(new Error('Audio recording failed.'));
      };
      try {
        recorder.stop();
      } catch {
        finalize();
      }
    });
    return stopPromise;
  };

  const cancel = () => {
    if (recorder.state !== 'inactive') {
      try {
        recorder.onstop = null;
        recorder.stop();
      } catch {}
    }
    cleanupResources();
  };

  return { stop, cancel };
}

/**
 * Sends recorded microphone audio to backend Gemini transcription (/api/ai/transcribe).
 */
export async function transcribeRecordedAudio({ base64, mimeType, language = 'en', token = null, signal = null }) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await apiFetch('/api/ai/transcribe', {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({
      audioBase64: base64,
      audioMimeType: mimeType,
      language
    })
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.success) {
    throw new Error(data?.message || `Voice transcription failed (HTTP ${res.status})`);
  }
  return String(data.transcript || '').trim();
}

export function getMicCaptureErrorMessage(err, language = 'en') {
  const errName = String(err?.name || err?.message || '');
  if (errName.includes('NotAllowed') || errName.includes('PermissionDenied')) {
    return language === 'kn'
      ? 'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್ಸ್‌ನಲ್ಲಿ ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನೀಡಿ.'
      : language === 'hi'
        ? 'माइक्रोफ़ोन अनुमति अस्वीकार कर दी गई है। कृपया ब्राउज़र सेटिंग्स में माइक्रोफ़ोन की अनुमति दें।'
        : 'Microphone permission was denied. Please allow microphone access in your browser settings.';
  }
  if (errName.includes('NotFound') || errName.includes('DevicesNotFound')) {
    return language === 'kn'
      ? 'ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಮೈಕ್ರೊಫೋನ್ ಪತ್ತೆಯಾಗಿಲ್ಲ.'
      : language === 'hi'
        ? 'आपके डिवाइस पर कोई माइक्रोफ़ोन नहीं मिला।'
        : 'No microphone was detected on your device.';
  }
  return language === 'kn'
    ? 'ಮೈಕ್ರೊಫೋನ್ ಪ್ರಾರಂಭಿಸಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.'
    : language === 'hi'
      ? 'माइक्रोफ़ोन शुरू नहीं हो सका। कृपया नीचे अपना प्रश्न टाइप करें।'
      : 'Unable to initialize microphone. Please type your query below.';
}

export function getSpeechRecognitionErrorMessage(errorCode, voiceLang = 'en-IN', language = 'en') {
  if (errorCode === 'not-allowed' || errorCode === 'service-not-allowed') {
    return getMicCaptureErrorMessage({ name: 'NotAllowedError' }, language);
  }
  if (errorCode === 'no-speech') {
    return language === 'kn'
      ? 'ಯಾವುದೇ ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮೈಕ್ರೊಫೋನ್ ಬಳಿ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ.'
      : language === 'hi'
        ? 'कोई आवाज़ सुनाई नहीं दी। कृपया माइक्रोफ़ोन के पास स्पष्ट बोलें और पुनः प्रयास करें।'
        : 'No speech detected. Please speak clearly into the microphone and try again.';
  }
  if (errorCode === 'audio-capture') {
    return getMicCaptureErrorMessage({ name: 'NotFoundError' }, language);
  }
  if (errorCode === 'language-not-supported') {
    return language === 'kn'
      ? `ಆಯ್ಕೆಮಾಡಿದ ಭಾಷೆ (${voiceLang}) ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಬೆಂಬಲಿತವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.`
      : language === 'hi'
        ? `चयनित भाषा (${voiceLang}) आपके ब्राउज़र में समर्थित नहीं है। कृपया टाइप करें।`
        : `Selected language (${voiceLang}) is not supported by your browser voice engine.`;
  }
  if (errorCode === 'network') {
    return language === 'kn'
      ? 'ಧ್ವನಿ ಸೇವೆಗೆ ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಟೈಪ್ ಮಾಡಿ.'
      : language === 'hi'
        ? 'वॉइस सेवा से कनेक्ट नहीं हो सका। कृपया नीचे अपना प्रश्न टाइप करें।'
        : 'Unable to reach speech service. Please type your question below.';
  }
  return language === 'kn'
    ? `ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಸ್ಥಿತಿ: ${errorCode}. ದಯವಿಟ್ಟು ಮರುಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.`
    : language === 'hi'
      ? `वॉइस इनपुट स्थिति: ${errorCode}। कृपया पुनः प्रयास करें या टाइप करें।`
      : `Speech recognition status: ${errorCode}. Please retry or type your query.`;
}

export async function finalizeAndTranscribeCapture({ recorder, language = 'en', uiLanguage = 'en', token = null }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const { base64, mimeType } = await recorder.stop();
    if (!base64) {
      return { ok: false, errorMessage: getSpeechRecognitionErrorMessage('no-speech', '', uiLanguage) };
    }
    const transcript = await transcribeRecordedAudio({
      base64,
      mimeType,
      language,
      token,
      signal: controller.signal
    });
    if (!transcript) {
      return {
        ok: false,
        errorMessage: uiLanguage === 'kn'
          ? 'ಧ್ವನಿ ಸ್ಪಷ್ಟವಾಗಿ ಅರ್ಥವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಪುನಃ ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.'
          : uiLanguage === 'hi'
            ? 'आवाज़ स्पष्ट नहीं हो सकी। कृपया पुनः बोलें या टाइप करें।'
            : 'Could not transcribe clear speech. Please retry or type below.'
      };
    }
    return { ok: true, transcript };
  } catch (err) {
    console.warn('Server voice transcription error:', err);
    return {
      ok: false,
      errorMessage: uiLanguage === 'kn'
        ? 'ಧ್ವನಿಯನ್ನು ಪಠ್ಯಕ್ಕೆ ಪರಿವರ್ತಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಪುನಃ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.'
        : uiLanguage === 'hi'
          ? 'ऑडियो को टेक्स्ट में बदलने में समस्या आई। कृपया पुनः प्रयास करें या टाइप करें।'
          : 'Unable to transcribe audio recording right now. Please retry or type below.'
    };
  } finally {
    clearTimeout(timeout);
  }
}
