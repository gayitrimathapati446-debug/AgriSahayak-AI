import { GoogleGenAI } from '@google/genai';
import { SERVER_CONFIG, getSiteConfig } from '../config.js';

const AUTH_OK_TTL_MS = 30 * 60 * 1000;
const AUTH_FAIL_TTL_MS = 15 * 1000; // Re-probe quickly after transient 503/network errors

const GEMINI_FALLBACK_MODELS = [
  'gemini-3.8-flash',
  'gemini-flash-lite-latest',
  'gemini-3.1-flash-lite-preview',
  'gemini-flash-latest',
  'gemini-3-flash-preview',
  'gemini-3.6-flash',
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite'
];

// Per-model cooldowns tiered by failure class (transient 503 recovers sooner than 429 quota or 404 retired models)
const MODEL_COOLDOWN_UNTIL = new Map();
const MODEL_NOT_FOUND_COOLDOWN_MS = 30 * 60 * 1000;
const MODEL_QUOTA_COOLDOWN_MS = 10 * 60 * 1000;
const MODEL_TRANSIENT_COOLDOWN_MS = 90 * 1000;

function supportsThinkingConfig(modelName = '') {
  const m = String(modelName || '').toLowerCase();
  return /^gemini-(4|3\.8)/.test(m) && !m.includes('lite');
}

function getSafeMaxOutputTokens(baseTokens, modelName) {
  // Thinking models (e.g. gemini-4-hydrogen) count thinking tokens inside maxOutputTokens
  return supportsThinkingConfig(modelName) ? Math.max(baseTokens, 600) : baseTokens;
}

let geminiAuthStatus = {
  tested: false,
  authenticated: false,
  lastCheck: 0,
  error: null,
  mode: 'standard',
  useVertexAi: null,
  activeModel: '',
  keyFingerprint: ''
};

function normalizeGeminiModelId(rawModel) {
  const clean = String(rawModel || '').trim().replace(/^models\//i, '');
  if (!clean) return 'gemini-4-hydrogen';
  if (/^gemini-?4(\.0)?-?hydrogen$/i.test(clean) || /^4(\.0)?-?hydrogen$/i.test(clean)) {
    return 'gemini-4-hydrogen';
  }
  return clean;
}

export function getGeminiModel() {
  return normalizeGeminiModelId(SERVER_CONFIG.geminiModel);
}

function getApiKey() {
  return (process.env.GEMINI_API_KEY || '').trim();
}

function detectKeyMode(apiKey, useVertexAi = null) {
  if (!apiKey) return 'none';
  if (useVertexAi === true) return 'vertex_express';
  if (useVertexAi === false || apiKey.startsWith('AIza')) return 'ai_studio';
  if (apiKey.startsWith('AQ.')) return 'aq_auth_key';
  return 'custom';
}

function getCandidateVertexFlags(apiKey) {
  const forced = (process.env.GEMINI_USE_VERTEXAI || '').trim().toLowerCase();
  if (forced === 'true') return [true];
  if (forced === 'false' || apiKey.startsWith('AIza')) return [false];
  if (
    geminiAuthStatus.authenticated &&
    geminiAuthStatus.keyFingerprint === apiKey.slice(-6) &&
    typeof geminiAuthStatus.useVertexAi === 'boolean'
  ) {
    return [geminiAuthStatus.useVertexAi];
  }
  // Google AI Studio and Vertex AI Express both issue 54-char AQ. keys; try AI Studio first then Vertex Express
  return apiKey.startsWith('AQ.') ? [false, true] : [false];
}

function getFreshActiveModel(apiKey) {
  return (
    geminiAuthStatus.authenticated &&
    geminiAuthStatus.keyFingerprint === apiKey.slice(-6) &&
    geminiAuthStatus.activeModel &&
    (Date.now() - geminiAuthStatus.lastCheck < AUTH_OK_TTL_MS)
  ) ? geminiAuthStatus.activeModel : null;
}

function getCandidateModels(primaryModel, apiKey) {
  const freshActive = getFreshActiveModel(apiKey);

  const allModels = freshActive
    ? [...new Set([freshActive, ...GEMINI_FALLBACK_MODELS, primaryModel].filter(Boolean))]
    : [...new Set([primaryModel, ...GEMINI_FALLBACK_MODELS].filter(Boolean))];

  const now = Date.now();
  const ready = allModels.filter(m => (MODEL_COOLDOWN_UNTIL.get(m) || 0) <= now);
  if (ready.length > 0) return ready;
  // If all models are in cooldown, try transient 503 models first before 429-quota or 404 models
  return [...allModels].sort((a, b) => (MODEL_COOLDOWN_UNTIL.get(a) || 0) - (MODEL_COOLDOWN_UNTIL.get(b) || 0));
}

function noteModelFailure(modelName, err) {
  if (!modelName) return;
  const status = err?.status || err?.code;
  const msg = String(err?.message || '').toLowerCase();
  const ttl = (status === 404 || msg.includes('not found') || msg.includes('no longer available'))
    ? MODEL_NOT_FOUND_COOLDOWN_MS
    : (status === 429 || msg.includes('429') || msg.includes('quota') || msg.includes('resource_exhausted'))
      ? MODEL_QUOTA_COOLDOWN_MS
      : MODEL_TRANSIENT_COOLDOWN_MS;
  MODEL_COOLDOWN_UNTIL.set(modelName, Date.now() + ttl);
}

function isRetryableModelError(err) {
  const status = err?.status || err?.code;
  const msg = String(err?.message || '').toLowerCase();
  return (
    status === 404 ||
    status === 429 ||
    status === 500 ||
    status === 503 ||
    (status === 400 && (msg.includes('thinking') || msg.includes('not supported') || msg.includes('unsupported'))) ||
    msg.includes('timed out') ||
    msg.includes('abort') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('not found') ||
    msg.includes('empty text') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota')
  );
}

async function generateWithAutoClient({ apiKey, primaryModel, requestFactory, timeoutMs, label }) {
  const flags = getCandidateVertexFlags(apiKey);
  const models = getCandidateModels(primaryModel, apiKey);
  const freshActive = getFreshActiveModel(apiKey);
  const attempts = [];
  let lastErr = null;

  for (const useVertexAi of flags) {
    const ai = new GoogleGenAI({
      apiKey,
      ...(useVertexAi ? { vertexai: true } : {})
    });
    let endpointAuthFailed = false;

    for (let idx = 0; idx < models.length; idx++) {
      const candidateModel = models[idx];
      const attemptTimeout = candidateModel === freshActive
        ? timeoutMs
        : (candidateModel === primaryModel ? Math.min(timeoutMs, 15000) : Math.min(timeoutMs, 14000));

      const maxTriesForModel = candidateModel === 'gemini-flash-lite-latest' ? 2 : 1;
      for (let tryNum = 0; tryNum < maxTriesForModel; tryNum++) {
        try {
          const response = await runWithAbortTimeout(
            (abortSignal) => requestFactory(ai, candidateModel, abortSignal),
            attemptTimeout,
            `${label} (${candidateModel})`
          );
          if (!String(response?.text || '').trim()) {
            throw new Error(`Gemini returned empty text for ${candidateModel}`);
          }
          MODEL_COOLDOWN_UNTIL.delete(candidateModel);
          return { response, useVertexAi, model: candidateModel };
        } catch (err) {
          lastErr = err;
          if (isDefinitiveAuthError(err)) {
            attempts.push(`${candidateModel}:AUTH`);
            endpointAuthFailed = true;
            break;
          }
          const is503 = (err?.status || err?.code) === 503 || String(err?.message || '').toLowerCase().includes('high demand');
          if (tryNum + 1 < maxTriesForModel && is503) {
            await new Promise(res => setTimeout(res, 400));
            continue;
          }
          attempts.push(`${candidateModel}:${sanitizeGeminiError(err)}`);
          if (isRetryableModelError(err)) {
            noteModelFailure(candidateModel, err);
            break;
          }
          err.modelSummary = attempts.join(', ');
          throw err;
        }
      }
      if (endpointAuthFailed) break;
    }

    if (!endpointAuthFailed || flags.length === 1) {
      break;
    }
  }
  if (lastErr && typeof lastErr === 'object') {
    lastErr.modelSummary = attempts.join(', ');
  }
  throw lastErr;
}

function isDefinitiveAuthError(err) {
  const msg = String(err?.message || '');
  const status = err?.status || err?.code;
  return (
    status === 401 ||
    status === 403 ||
    msg.includes('UNAUTHENTICATED') ||
    msg.includes('API_KEY_INVALID') ||
    msg.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED') ||
    msg.includes('API key not valid') ||
    msg.includes('PERMISSION_DENIED')
  );
}

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_AUDIO_MIME = new Set(['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/wav', 'audio/mpeg', 'audio/aac', 'audio/flac']);

function normalizeAudioMime(rawMime = 'audio/webm') {
  const base = String(rawMime || 'audio/webm').split(';')[0].trim().toLowerCase();
  return ALLOWED_AUDIO_MIME.has(base) ? base : null;
}

/**
 * Transcribes spoken farmer voice recordings (Kannada, Hindi, or English) via Gemini multimodal audio.
 */
export async function transcribeVoiceAudio({
  audioBase64,
  audioMimeType = 'audio/webm',
  language = 'en'
}) {
  const currentKey = getApiKey();
  const model = getGeminiModel();
  if (!currentKey) {
    return { success: false, error: 'GEMINI_API_KEY is not configured in .env' };
  }

  const mimeType = normalizeAudioMime(audioMimeType);
  if (!mimeType) {
    return { success: false, error: 'Unsupported audio MIME type.' };
  }

  const cleanBase64 = String(audioBase64 || '')
    .replace(/^data:audio\/[a-z0-9.+-]+(?:;[^;,]+)*;base64,/i, '')
    .replace(/^data:video\/[a-z0-9.+-]+(?:;[^;,]+)*;base64,/i, '')
    .trim();

  if (cleanBase64.length < 120) {
    return { success: true, transcript: '', model: 'none', language };
  }

  const estimatedBytes = Math.floor((cleanBase64.length * 3) / 4);
  if (estimatedBytes > 5 * 1024 * 1024) {
    return { success: false, error: 'Audio recording exceeds the 5 MB limit.' };
  }

  const safeLang = language === 'kn' ? 'kn' : language === 'hi' ? 'hi' : 'en';
  const targetScriptLabel = safeLang === 'kn' ? 'Kannada script (ಕನ್ನಡ)' : safeLang === 'hi' ? 'Hindi Devanagari script (हिंदी)' : 'English';
  const promptText = `Transcribe strictly the exact audible human speech in this audio clip into ${targetScriptLabel}. Do NOT hallucinate, guess, or invent any words. If the clip contains only silence, blank audio, noise, or unintelligible sound with no clear human voice, reply strictly with the single token EMPTY_AUDIO.`;

  try {
    const { response, model: resolvedModel } = await generateWithAutoClient({
      apiKey: currentKey,
      primaryModel: model,
      timeoutMs: 16000,
      label: 'Gemini audio transcription',
      requestFactory: (ai, candidateModel, abortSignal) => ai.models.generateContent({
        model: candidateModel,
        contents: [{
          role: 'user',
          parts: [
            { inlineData: { mimeType, data: cleanBase64 } },
            { text: promptText }
          ]
        }],
        config: {
          temperature: 0,
          maxOutputTokens: 400,
          abortSignal
        }
      })
    });

    const rawText = String(response?.text || '').trim();
    if (!rawText || rawText === 'EMPTY_AUDIO' || /^EMPTY_AUDIO\.?$/i.test(rawText)) {
      return { success: true, transcript: '', model: resolvedModel, language: safeLang };
    }
    return {
      success: true,
      transcript: rawText.replace(/^["'`]+|["'`]+$/g, '').trim(),
      model: resolvedModel,
      language: safeLang
    };
  } catch (err) {
    const safeErr = sanitizeGeminiError(err);
    console.warn('[GeminiService] Audio transcription failed:', safeErr);
    return {
      success: false,
      error: safeErr,
      message: getDiagnosticHint(safeErr, detectKeyMode(currentKey)) || 'Unable to transcribe audio.'
    };
  }
}

function sanitizeGeminiError(err) {
  if (isDefinitiveAuthError(err)) return 'INVALID_API_KEY';
  const status = err?.status || err?.code;
  const msg = String(err?.message || '').toLowerCase();
  if (msg.includes('timed out') || msg.includes('abort')) return 'TIMEOUT';
  if (status === 429 || msg.includes('429') || msg.includes('quota') || msg.includes('resource_exhausted')) return 'QUOTA_EXCEEDED';
  if (status === 503 || msg.includes('503') || msg.includes('high demand') || msg.includes('unavailable')) return 'MODEL_OVERLOADED';
  if (status === 404 || msg.includes('not found') || msg.includes('404')) return 'MODEL_UNAVAILABLE';
  return 'GEMINI_UNREACHABLE';
}

function getDiagnosticHint(errorCode, mode) {
  if (errorCode === 'NO_KEY') {
    return 'Set GEMINI_API_KEY in .env (e.g. an AIza... key from Google AI Studio) to enable live Gemini responses.';
  }
  if (errorCode === 'INVALID_API_KEY') {
    return mode === 'aq_auth_key' || mode === 'vertex_express'
      ? 'The configured AQ. key in .env was rejected by Google on both AI Studio and Vertex Express (401 ACCESS_TOKEN_TYPE_UNSUPPORTED). In Google Cloud Console -> Credentials -> Edit API key, ensure API restrictions allow "Generative Language API" (not "Gemini API"), or generate an active AI Studio / Vertex Express key. Note: consumer Jio Google AI Pro plans do not include Developer API keys.'
      : 'The configured GEMINI_API_KEY in .env was rejected by Google (401 Unauthorized). Please replace it with a valid Gemini API key.';
  }
  if (errorCode === 'QUOTA_EXCEEDED') {
    return 'Gemini API quota/rate limit reached (429). Retry shortly or check your Google AI Studio quota.';
  }
  if (errorCode === 'MODEL_OVERLOADED') {
    return 'Google Gemini models are currently experiencing temporary high demand (503). Serving ICAR Agronomy fallback cleanly until load clears.';
  }
  if (errorCode === 'MODEL_UNAVAILABLE') {
    return `Configured model (${getGeminiModel()}) was not found for this API key/project.`;
  }
  if (errorCode === 'TIMEOUT' || errorCode === 'GEMINI_UNREACHABLE') {
    return 'Could not reach Google Gemini API within timeout. Check internet connectivity.';
  }
  return null;
}

function cleanContextField(val, maxLen = 180) {
  return String(val ?? '').replace(/[\r\n\x00-\x1F]/g, ' ').trim().slice(0, maxLen);
}

async function runWithAbortTimeout(factory, ms, label = 'Gemini request') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(`${label} timed out after ${ms}ms`)), ms);
  try {
    return await Promise.race([
      factory(controller.signal),
      new Promise((_, reject) => {
        controller.signal.addEventListener('abort', () => {
          reject(new Error(`${label} timed out after ${ms}ms`));
        }, { once: true });
      })
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Actively verifies if the configured Gemini key authenticates against Gemini 3.8 Flash.
 * Uses 5-minute TTL on success and 60-second TTL on failure so transient errors recover automatically.
 */
export async function verifyGeminiAuth(force = false) {
  const currentKey = getApiKey();
  const model = getGeminiModel();
  const mode = detectKeyMode(currentKey);

  if (!currentKey) {
    return { configured: false, authenticated: false, model, mode: 'none', error: 'NO_KEY', diagnosticHint: getDiagnosticHint('NO_KEY', 'none') };
  }

  const ttl = geminiAuthStatus.authenticated ? AUTH_OK_TTL_MS : AUTH_FAIL_TTL_MS;
  if (!force && geminiAuthStatus.tested && geminiAuthStatus.keyFingerprint === currentKey.slice(-6) && (Date.now() - geminiAuthStatus.lastCheck < ttl)) {
    return {
      configured: true,
      authenticated: geminiAuthStatus.authenticated,
      model: geminiAuthStatus.activeModel || model,
      mode: geminiAuthStatus.mode,
      error: geminiAuthStatus.error,
      diagnosticHint: geminiAuthStatus.authenticated ? null : getDiagnosticHint(geminiAuthStatus.error, geminiAuthStatus.mode)
    };
  }

  try {
    const { response, useVertexAi, model: resolvedModel } = await generateWithAutoClient({
      apiKey: currentKey,
      primaryModel: model,
      timeoutMs: 11000,
      label: 'Gemini auth verification',
      requestFactory: (ai, candidateModel, abortSignal) => ai.models.generateContent({
        model: candidateModel,
        contents: 'Reply with OK.',
        config: {
          maxOutputTokens: getSafeMaxOutputTokens(128, candidateModel),
          ...(supportsThinkingConfig(candidateModel) ? { thinkingConfig: { thinkingLevel: 'LOW' } } : {}),
          abortSignal
        }
      })
    });

    const resolvedMode = detectKeyMode(currentKey, useVertexAi);
    const textOut = (response?.text || '').trim();
    const ok = Boolean(textOut.length > 0);
    geminiAuthStatus = {
      tested: true,
      authenticated: ok,
      lastCheck: Date.now(),
      error: ok ? null : 'EMPTY_RESPONSE',
      mode: resolvedMode,
      useVertexAi,
      activeModel: resolvedModel,
      keyFingerprint: currentKey.slice(-6)
    };
    return {
      configured: true,
      authenticated: ok,
      model: resolvedModel,
      mode: resolvedMode,
      error: geminiAuthStatus.error,
      diagnosticHint: ok ? null : getDiagnosticHint(geminiAuthStatus.error, resolvedMode)
    };
  } catch (err) {
    const safeErr = sanitizeGeminiError(err);
    geminiAuthStatus = {
      tested: true,
      authenticated: false,
      lastCheck: Date.now(),
      error: safeErr,
      mode,
      useVertexAi: null,
      activeModel: '',
      keyFingerprint: currentKey.slice(-6)
    };
    return {
      configured: true,
      authenticated: false,
      model,
      mode,
      error: geminiAuthStatus.error,
      diagnosticHint: getDiagnosticHint(safeErr, mode)
    };
  }
}

/**
 * Fast synchronous check of Gemini availability; reports null authentication until actively verified.
 */
export function checkGeminiStatus() {
  const currentKey = getApiKey();
  const model = getGeminiModel();
  const mode = detectKeyMode(currentKey);
  const isConfigured = Boolean(currentKey && currentKey.length > 10);

  const ttl = geminiAuthStatus.authenticated ? AUTH_OK_TTL_MS : AUTH_FAIL_TTL_MS;
  const isCacheFresh = geminiAuthStatus.tested
    && geminiAuthStatus.keyFingerprint === currentKey.slice(-6)
    && (Date.now() - geminiAuthStatus.lastCheck < ttl);

  const errCode = !isConfigured ? 'NO_KEY' : (isCacheFresh ? geminiAuthStatus.error : null);
  return {
    configured: isConfigured,
    tested: Boolean(isCacheFresh),
    authenticated: !isConfigured ? false : (isCacheFresh ? geminiAuthStatus.authenticated : null),
    model: isCacheFresh && geminiAuthStatus.activeModel ? geminiAuthStatus.activeModel : model,
    mode: isCacheFresh ? geminiAuthStatus.mode : mode,
    error: errCode,
    diagnosticHint: errCode ? getDiagnosticHint(errCode, isCacheFresh ? geminiAuthStatus.mode : mode) : null
  };
}

/**
 * Compresses conversation history and strictly enforces alternating user -> model turn order
 * (ending with a model turn so appending the new user turn never triggers HTTP 400).
 */
function compressHistoryForTokens(history = [], maxTurns = 6) {
  if (!Array.isArray(history) || history.length === 0) return [];

  const recent = history.slice(-maxTurns * 2);
  const normalized = [];

  for (const item of recent) {
    const role = item.role === 'user' ? 'user' : 'model';
    let text = (typeof item.content === 'string' ? item.content : '').trim();
    if (!text) continue;

    const maxLen = role === 'model' ? 700 : 500;
    if (text.length > maxLen) {
      text = text.substring(0, maxLen).replace(/\n+/g, ' ') + '...';
    }

    // Drop leading model turns (Gemini requires conversation to start with 'user')
    if (normalized.length === 0 && role !== 'user') continue;

    // Merge consecutive messages with identical role
    if (normalized.length > 0 && normalized[normalized.length - 1].role === role) {
      normalized[normalized.length - 1].parts[0].text += '\n' + text;
    } else {
      normalized.push({ role, parts: [{ text }] });
    }
  }

  // Ensure the history does not end on 'user' since the caller appends the new 'user' turn next
  while (normalized.length > 0 && normalized[normalized.length - 1].role === 'user') {
    normalized.pop();
  }

  return normalized;
}

/**
 * Generate primary response via Google Gemini 3.8 Flash (@google/genai SDK).
 * Supports text + multimodal crop/soil images in English, Kannada, and Hindi.
 */
export async function generateGeminiResponse({
  userMessage,
  language = 'en',
  ragContext = {},
  conversationHistory = [],
  imageBase64 = null,
  imageType = 'image/jpeg'
}) {
  const currentKey = getApiKey();
  const model = getGeminiModel();
  const mode = detectKeyMode(currentKey);

  if (!currentKey) {
    return {
      success: false,
      error: 'GEMINI_API_KEY is not configured in .env'
    };
  }

  const targetLang = ragContext.targetLangCode || (language === 'kn' ? 'kn' : language === 'hi' ? 'hi' : 'en');

  let systemInstructionText = '';
  if (targetLang === 'kn') {
    systemInstructionText = `ನೀವು ಕೃಷಿಸಹಾಯಕ AI (AgriSahayak AI), ಭಾರತೀಯ ರೈತರಿಗೆ ನಿಖರ ಮತ್ತು ಸಮಗ್ರ ಕೃಷಿ ವಿಜ್ಞಾನ ಸಲಹೆ ನೀಡುವ ಹಿರಿಯ ತಜ್ಞರು.
ಕಟ್ಟುನಿಟ್ಟಾದ ನಿಯಮಗಳು:
1. ಸಂಪೂರ್ಣವಾಗಿ ಸ್ಪಷ್ಟ, ನೈಸರ್ಗಿಕ, ವ್ಯಾಕರಣಬದ್ಧ ಕನ್ನಡ ಲಿಪಿಯಲ್ಲಿ ಉತ್ತರಿಸಿ.
2. ಹಿಂದಿನ ಸಂಭಾಷಣೆಯ ಸಂದರ್ಭವನ್ನು ನೆನಪಿನಲ್ಲಿಟ್ಟುಕೊಂಡು, ರೈತರ ಪ್ರತಿಯೊಂದು ನಿರ್ದಿಷ್ಟ ಪ್ರಶ್ನೆಗೂ (ಅಥವಾ ಮುಂದುವರಿದ ಪ್ರಶ್ನೆಗೆ) ವಿಭಿನ್ನ ಮತ್ತು ನೇರವಾದ ಉತ್ತರ ನೀಡಿ — ಪುನರಾವರ್ತಿತ/ಸಾಮಾನ್ಯ ಉತ್ತರ ನೀಡಬೇಡಿ.
3. ಪ್ರಮುಖ ಕೃಷಿ ಸಲಹೆಗಳನ್ನು ಅಗತ್ಯವಿದ್ದಾಗ ಸ್ಪಷ್ಟವಾದ 5 ವಿಭಾಗಗಳಲ್ಲಿ ವಿವರಿಸಿ:
   1. **ನೇರ ಮತ್ತು ಸ್ಪಷ್ಟ ಉತ್ತರ**
   2. **ವೈಜ್ಞಾನಿಕ ಕಾರಣ ಮತ್ತು ಬೆಳೆ/ಮಣ್ಣಿನ ವಿವರಣೆ**
   3. **ಶಿಫಾರಸು ಮಾಡಿದ ಸಮಗ್ರ ಹಂತಗಳು:** (ರಾಸಾಯನಿಕ ಮತ್ತು ಸಾವಯವ/ಜೈವಿಕ ಎರಡೂ ವಿಧಾನಗಳು, ನಿಖರ ICAR ಪ್ರಮಾಣ kg/acre, ml/L ಅಥವಾ g/L, ಸಿಂಪಡಣೆ/ಹಾಕುವ ವಿಧಾನ, ನೀರಾವರಿ ಹಾಗೂ ಕಟಾವು ಕಾಯುವ ಅವಧಿ PHI ಸಹಿತ)
   4. **ಮುನ್ನೆಚ್ಚರಿಕೆಗಳು ಮತ್ತು ತಪ್ಪಿಸಬೇಕಾದ ಅಂಶಗಳು:** (ಭಾರತದಲ್ಲಿ ನಿಷೇಧಿತ ಸ್ಟ್ರೆಪ್ಟೋಸೈಕ್ಲಿನ್ ಶಿಫಾರಸು ಮಾಡಬೇಡಿ)
   5. **KVK/RSK ಮತ್ತು ಮುಂದಿನ ಕೃಷಿ ಸಲಹೆ**
4. ವಿವರಗಳು (ಬೆಳೆ/ಹಂತ) ಅಪೂರ್ಣವಾಗಿದ್ದರೆ, ಊಹಿಸದೆ ಯಾವ ವಿವರ ಬೇಕು ಎಂದು ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿ.
5. ಕೆಳಗೆ ನೀಡಿರುವ ಪರಿಶೀಲಿಸಿದ RAG, ಹವಾಮಾನ ಮತ್ತು ಎಪಿಎಂಸಿ ಮಾಹಿತಿಯನ್ನು ಆಧರಿಸಿ ನಿಖರ ಉತ್ತರ ನೀಡಿ.`;
  } else if (targetLang === 'hi') {
    systemInstructionText = `आप कृषि सहायक AI (AgriSahayak AI) हैं, भारतीय किसानों के लिए प्रमाणित कृषि विज्ञान सलाहकार।
सख्त निर्देश:
1. उत्तर पूरी तरह से स्वाभाविक, स्पष्ट और शुद्ध हिंदी (देवनागरी) में दें।
2. पिछली बातचीत के संदर्भ को ध्यान में रखें और किसान के प्रत्येक विशिष्ट प्रश्न (या फॉलो-अप प्रश्न) का अलग, सटीक और सीधा उत्तर दें — एक जैसा सामान्य उत्तर न दोहराएं।
3. मुख्य कृषि सलाह को आवश्यकतानुसार 5 स्पष्ट बिंदुओं में लिखें: 1. सीधा समाधान, 2. कारण/विवरण, 3. अनुशंसित कदम (सटीक ICAR मात्रा मिली/लीटर या किलो/एकड़, जैविक व रासायनिक विकल्प एवं प्रतीक्षा अवधि PHI), 4. सावधानियां (भारत में प्रतिबंधित स्ट्रेप्टोसाइक्लिन की सलाह न दें), 5. KVK सलाह।
4. यदि फसल या लक्षण की जानकारी अधूरी है, तो अनुमान लगाने के बजाय स्पष्ट पूछें कि कौन से विवरण चाहिए।
5. नीचे दिए गए सत्यापित RAG, मौसम और APMC मंडी डेटा के आधार पर सटीक सलाह दें।`;
  } else {
    systemInstructionText = `You are AgriSahayak AI, an expert agricultural science advisor for Indian farmers grounded in ICAR, KVK, and State Agricultural University standards.
Strict Rules:
1. Respond in clear, accurate, farmer-friendly English.
2. Remember the conversation history and tailor each reply specifically to the farmer's exact question or follow-up — never give generic or repetitive boilerplate answers.
3. For substantive farming questions, structure clearly into 5 practical points: 1. Direct Answer, 2. Explanation/Cause, 3. Recommended Steps with verified ICAR dosages (ml/L or kg/acre, chemical + organic options) & Pre-Harvest Interval (PHI), 4. Precautions (never recommend Streptocycline, banned in India since Feb 2024), 5. KVK/Agricultural Extension advice.
4. Ground your response in the provided verified RAG, live weather, and APMC mandi context; do not fabricate prices or dosages.
5. If essential crop/stage details are missing, state clearly what details are needed.`;
  }

  const contextParts = [
    ragContext.farmerLocation && ragContext.farmerLocation !== 'Not specified' ? `Location: ${cleanContextField(ragContext.farmerLocation, 140)}` : '',
    ragContext.primaryCrop && ragContext.primaryCrop !== 'Not specified' ? `Crop: ${cleanContextField(ragContext.primaryCrop, 80)}` : '',
    ragContext.soilType && ragContext.soilType !== 'Not specified' ? `Soil: ${cleanContextField(ragContext.soilType, 80)}` : '',
    ragContext.weatherText && ragContext.weatherText !== 'Not requested or unavailable' ? `Weather: ${cleanContextField(ragContext.weatherText, 240)}` : '',
    ragContext.knowledgeText ? `Verified Knowledge & Market Data:\n${String(ragContext.knowledgeText).substring(0, 1800)}` : ''
  ].filter(Boolean).join('\n');

  const contents = compressHistoryForTokens(conversationHistory, 6);
  const userParts = [];

  if (imageBase64 && typeof imageBase64 === 'string') {
    const cleanBase64 = imageBase64.replace(/^data:image\/[a-z0-9.+-]+(?:;[^;,]+)*;base64,/i, '').trim();
    const safeMime = ALLOWED_IMAGE_MIME.has(String(imageType || '').toLowerCase()) ? String(imageType).toLowerCase() : 'image/jpeg';
    if (cleanBase64.length > 32) {
      userParts.push({
        inlineData: {
          mimeType: safeMime,
          data: cleanBase64
        }
      });
    }
  }

  const fullUserText = contextParts
    ? `[Verified Farm Context]\n${contextParts}\n\nFarmer Question: ${userMessage}`
    : userMessage;

  userParts.push({ text: fullUserText });
  contents.push({ role: 'user', parts: userParts });

  const langMaxOutputTokens = targetLang === 'kn' ? 3200 : targetLang === 'hi' ? 2800 : 1800;

  try {
    const { response, useVertexAi, model: resolvedModel } = await generateWithAutoClient({
      apiKey: currentKey,
      primaryModel: model,
      timeoutMs: 20000,
      label: 'Gemini chat',
      requestFactory: (ai, candidateModel, abortSignal) => ai.models.generateContent({
        model: candidateModel,
        contents,
        config: {
          systemInstruction: systemInstructionText,
          ...(supportsThinkingConfig(candidateModel) ? { thinkingConfig: { thinkingLevel: 'LOW' } } : {}),
          maxOutputTokens: langMaxOutputTokens,
          abortSignal
        }
      })
    });

    const replyText = (response?.text || '').trim();
    if (!replyText) {
      throw new Error('Gemini API returned empty text');
    }

    const resolvedMode = detectKeyMode(currentKey, useVertexAi);
    geminiAuthStatus = {
      tested: true,
      authenticated: true,
      lastCheck: Date.now(),
      error: null,
      mode: resolvedMode,
      useVertexAi,
      activeModel: resolvedModel,
      keyFingerprint: currentKey.slice(-6)
    };

    return {
      success: true,
      text: replyText,
      lang: targetLang,
      source: 'gemini',
      model: resolvedModel,
      tokenUsage: response?.usageMetadata || null
    };
  } catch (err) {
    const authErr = isDefinitiveAuthError(err);
    const safeErr = sanitizeGeminiError(err);
    if (authErr) {
      geminiAuthStatus = {
        tested: true,
        authenticated: false,
        lastCheck: Date.now(),
        error: safeErr,
        mode,
        useVertexAi: null,
        keyFingerprint: currentKey.slice(-6)
      };
    }
    console.warn(`[GeminiService] ${model} fallback summary (${err?.modelSummary || safeErr})`);
    return {
      success: false,
      error: safeErr,
      isAuthError: authErr
    };
  }
}

/**
 * Gemini 3.8 Flash Market Intelligence for APMC Mandi prices, MSP comparisons, and selling strategy.
 */
export async function generateGeminiMarketIntelligence({
  cropName,
  district,
  state = getSiteConfig().defaultState,
  modalPrice,
  minPrice,
  maxPrice,
  msp,
  unit = 'Quintal',
  trendDirection = 'Stable',
  trendPercent = 0,
  nearbyMandis = [],
  userQuestion = '',
  language = 'en'
}) {
  const currentKey = getApiKey();
  const model = getGeminiModel();
  if (!currentKey) {
    return { success: false, error: 'GEMINI_API_KEY not configured' };
  }

  const cleanUnit = String(unit || 'Quintal').replace(/^₹\s*\/\s*/i, '').trim() || 'Quintal';
  const isKn = language === 'kn';
  const isHi = language === 'hi';
  const targetLang = isKn ? 'kn' : isHi ? 'hi' : 'en';

  const mspDiff = msp && modalPrice ? modalPrice - msp : null;
  const mspStatus = mspDiff !== null
    ? (mspDiff >= 0 ? `₹${mspDiff}/${cleanUnit} ABOVE MSP` : `₹${Math.abs(mspDiff)}/${cleanUnit} BELOW MSP`)
    : 'MSP Not Specified';

  const nearbyStr = nearbyMandis.length > 0
    ? nearbyMandis.map(m => `${cleanContextField(m.market, 80)}: ₹${m.modalPrice}/${cleanUnit}`).join(', ')
    : 'None';

  let sysPrompt = '';
  if (isKn) {
    sysPrompt = `ನೀವು ಕೃಷಿಸಹಾಯಕ AI ಮಾರುಕಟ್ಟೆ ಸಲಹೆಗಾರ. ಎಪಿಎಂಸಿ ದರಗಳು ಮತ್ತು MSP ಆಧಾರದ ಮೇಲೆ ರೈತರಿಗೆ 5 ಅಂಶಗಳಲ್ಲಿ ಸ್ಪಷ್ಟ ಮಾರಾಟ ಸಲಹೆ ನೀಡಿ: 1. ಮಾರಾಟ ತೀರ್ಪು (ಈಗಲೇ ಮಾರಾಟ ಅಥವಾ ಕಾಯುವುದು), 2. ಬೆಲೆ ಮತ್ತು MSP ವಿಶ್ಲೇಷಣೆ, 3. 15 ದಿನಗಳ ನಿರೀಕ್ಷೆ, 4. ಶೇಖರಣಾ ಮುನ್ನೆಚ್ಚರಿಕೆ, 5. ಗರಿಷ್ಠ ಲಾಭಕ್ಕೆ ಶಿಫಾರಸು. ಸಂಪೂರ್ಣ ಶುದ್ಧ ಕನ್ನಡದಲ್ಲಿ ಉತ್ತರಿಸಿ.`;
  } else if (isHi) {
    sysPrompt = `आप कृषि सहायक AI मंडी सलाहकार हैं। APMC भाव एवं MSP आधार पर किसानों को 5 बिंदुओं में स्पष्ट बिक्री सलाह दें: 1. बिक्री निर्णय (अभी बेचें या रोकें), 2. भाव और MSP विश्लेषण, 3. 15 दिनों का रुझान, 4. भंडारण सावधानियां, 5. अनुशंसित मंडी। शुद्ध हिंदी में उत्तर दें।`;
  } else {
    sysPrompt = `You are AgriSahayak AI Market Intelligence Advisor. Give sharp, accurate 5-point selling advice: 1. Selling Verdict (Sell Now vs Hold/Store), 2. Mandi vs MSP Analysis, 3. 15-Day Trend Outlook, 4. Storage Precautions, 5. Recommended Mandi & Action.`;
  }

  const prompt = `Crop: ${cleanContextField(cropName, 80)} | Location: ${cleanContextField(district, 80)}, ${cleanContextField(state, 80)} | Current Modal: ₹${modalPrice}/${cleanUnit} (Range: ₹${minPrice}-₹${maxPrice}) | MSP: ₹${msp || 'N/A'} (${mspStatus}) | 15-Day Trend: ${cleanContextField(trendDirection, 40)} (${trendPercent}%) | Nearby: ${nearbyStr}\nTopic: ${cleanContextField(userQuestion || 'Should I sell now or hold?', 400)}`;

  try {
    const { response, useVertexAi, model: resolvedModel } = await generateWithAutoClient({
      apiKey: currentKey,
      primaryModel: model,
      timeoutMs: 18000,
      label: 'Gemini market intelligence',
      requestFactory: (ai, candidateModel, abortSignal) => ai.models.generateContent({
        model: candidateModel,
        contents: prompt,
        config: {
          systemInstruction: sysPrompt,
          ...(supportsThinkingConfig(candidateModel) ? { thinkingConfig: { thinkingLevel: 'LOW' } } : {}),
          maxOutputTokens: 1200,
          abortSignal
        }
      })
    });

    const replyText = (response?.text || '').trim();
    if (!replyText) throw new Error('Empty response from Gemini');

    const resolvedMode = detectKeyMode(currentKey, useVertexAi);
    geminiAuthStatus = {
      tested: true,
      authenticated: true,
      lastCheck: Date.now(),
      error: null,
      mode: resolvedMode,
      useVertexAi,
      activeModel: resolvedModel,
      keyFingerprint: currentKey.slice(-6)
    };

    return {
      success: true,
      text: replyText,
      lang: targetLang,
      source: 'gemini',
      model: resolvedModel
    };
  } catch (err) {
    const safeErr = sanitizeGeminiError(err);
    if (isDefinitiveAuthError(err)) {
      geminiAuthStatus = {
        tested: true,
        authenticated: false,
        lastCheck: Date.now(),
        error: safeErr,
        mode: detectKeyMode(currentKey),
        useVertexAi: null,
        keyFingerprint: currentKey.slice(-6)
      };
    }
    return {
      success: false,
      error: safeErr
    };
  }
}

/**
 * Generates Gemini-powered AI Crop Advisory grounded in soil test values, live weather,
 * season, irrigation, and ranked crop recommendations.
 * Supports Kannada (kn), Hindi (hi), and English (en) plus multi-turn follow-up context.
 */
export async function generateGeminiCropAdvisory({
  parameters = {},
  recommendedCrops = [],
  userQuestion = '',
  conversationHistory = [],
  language = 'en'
}) {
  const currentKey = getApiKey();
  const model = getGeminiModel();
  if (!currentKey) {
    return { success: false, error: 'GEMINI_API_KEY is not configured in .env' };
  }

  const targetLang = language === 'kn' ? 'kn' : language === 'hi' ? 'hi' : 'en';
  const topCropsText = (Array.isArray(recommendedCrops) ? recommendedCrops : [])
    .slice(0, 5)
    .map((c, idx) => {
      const name = cleanContextField(c.nameEn || c.name || c.id, 60);
      const score = Number.isFinite(Number(c.matchPercentage)) ? `${c.matchPercentage}%` : 'N/A';
      const water = cleanContextField(c.waterReqEn || c.waterRequirement || '', 60);
      const season = cleanContextField(c.growingSeasonEn || (Array.isArray(c.seasons) ? c.seasons.join('/') : ''), 50);
      return `${idx + 1}. ${name} (Match: ${score}, Water: ${water}, Season: ${season})`;
    })
    .join('\n') || 'No pre-ranked crops supplied.';

  const weather = parameters.weather || {};
  const weatherSummary = (weather.temperature != null || weather.humidity != null || weather.rainfall != null)
    ? `Temp: ${weather.temperature ?? 'N/A'}°C, Humidity: ${weather.humidity ?? 'N/A'}%, Rainfall: ${weather.rainfall ?? 'N/A'}mm${weather.isLive ? ' (Live)' : ''}`
    : 'Unavailable';

  let systemInstructionText = '';
  if (targetLang === 'kn') {
    systemInstructionText = `ನೀವು ಕೃಷಿಸಹಾಯಕ AI (AgriSahayak AI) ಬೆಳೆ ಸಲಹಾ ತಜ್ಞರು.
ನಿಯಮಗಳು:
1. ಸಂಪೂರ್ಣವಾಗಿ ಸ್ಪಷ್ಟ ಮತ್ತು ನೈಸರ್ಗಿಕ ಕನ್ನಡ ಲಿಪಿಯಲ್ಲಿ ಉತ್ತರಿಸಿ.
2. ನೀಡಿರುವ ಮಣ್ಣಿನ ವಿಧ, pH, N-P-K, ಸಾವಯವ ಇಂಗಾಲ, ನೀರಾವರಿ, ಋತು, ಹವಾಮಾನ ಮತ್ತು ಅಗ್ರ ಶಿಫಾರಸು ಮಾಡಿದ ಬೆಳೆಗಳ ಆಧಾರದ ಮೇಲೆ ಪ್ರಾಯೋಗಿಕ ಬೆಳೆ ಸಲಹೆ ನೀಡಿ.
3. ಹಿಂದಿನ ಸಂಭಾಷಣೆ ಇದ್ದರೆ ಅದನ್ನು ನೆನಪಿನಲ್ಲಿಟ್ಟುಕೊಂಡು ರೈತರ ನಿರ್ದಿಷ್ಟ ಪ್ರಶ್ನೆಗೆ ನೇರ, ವಿಭಿನ್ನ ಉತ್ತರ ನೀಡಿ.
4. ಸಾಮಾನ್ಯ ಸಲಹೆಯಾಗಿದ್ದರೆ ಈ 5 ಅಂಶಗಳನ್ನು ಬಳಸಿ: 1. ಅಗ್ರ ಬೆಳೆ ಆಯ್ಕೆ ಮತ್ತು ಕಾರಣ, 2. ಮಣ್ಣಿನ ಸುಧಾರಣೆ ಮತ್ತು ಪೋಷಕಾಂಶ ಸಲಹೆ, 3. ಬಿತ್ತನೆ ಮತ್ತು ಅಂತರ ಬೆಳೆ ಯೋಜನೆ, 4. ನೀರಾವರಿ ಮತ್ತು ಹವಾಮಾನ ಮುನ್ನೆಚ್ಚರಿಕೆ, 5. ಇಳುವರಿ ಮತ್ತು KVK ಸಲಹೆ.
5. ನಿಷೇಧಿತ ಸ್ಟ್ರೆಪ್ಟೋಸೈಕ್ಲಿನ್ ಶಿಫಾರಸು ಮಾಡಬೇಡಿ ಮತ್ತು ಅಂಕಿ-ಅಂಶಗಳನ್ನು ಊಹಿಸಿ ಬದಲಿಸಬೇಡಿ.`;
  } else if (targetLang === 'hi') {
    systemInstructionText = `आप कृषि सहायक AI (AgriSahayak AI) फसल सलाहकार विशेषज्ञ हैं।
नियम:
1. पूरी तरह स्पष्ट और स्वाभाविक हिंदी (देवनागरी) में उत्तर दें।
2. दिए गए मिट्टी के प्रकार, pH, N-P-K, जैविक कार्बन, सिंचाई, मौसम और शीर्ष अनुशंसित फसलों के आधार पर व्यावहारिक फसल सलाह दें।
3. यदि पिछली बातचीत हो तो संदर्भ याद रखते हुए किसान के विशिष्ट प्रश्न का सीधा व अलग उत्तर दें।
4. सामान्य सलाह के लिए 5 स्पष्ट बिंदु दें: 1. शीर्ष फसल चयन व कारण, 2. मिट्टी सुधार और संतुलित खाद, 3. बुवाई व अंतर-फसल योजना, 4. सिंचाई और मौसम सावधानियां, 5. उपज एवं KVK सुझाव।
5. भारत में प्रतिबंधित स्ट्रेप्टोसाइक्लिन की सलाह न दें और दिए गए डेटा को न बदलें।`;
  } else {
    systemInstructionText = `You are AgriSahayak AI Crop Advisory Specialist, grounded in ICAR and State Agricultural University standards.
Rules:
1. Respond in clear, practical, farmer-friendly English.
2. Ground your advice strictly in the provided soil parameters, pH, N-P-K, organic carbon, moisture, irrigation, season, weather, and ranked crops.
3. Maintain conversation context and answer each specific follow-up question distinctly instead of repeating generic text.
4. For general crop advisory, cover 5 concise points: 1. Top Crop Choice & Why, 2. Soil Amendment & Balanced Fertilizer Plan, 3. Sowing & Intercropping/Rotation Strategy, 4. Irrigation & Weather Precautions, 5. Expected Outlook & KVK Extension Tip.
5. Never recommend Streptocycline (banned in India) and do not alter the provided match scores or soil readings.`;
  }

  const contextBlock = [
    `Location: ${cleanContextField(parameters.district, 80)}, ${cleanContextField(parameters.state, 80)}`,
    `Farm Area: ${cleanContextField(parameters.farmArea, 20)} ${cleanContextField(parameters.farmAreaUnit || 'acres', 20)} | Practice: ${cleanContextField(parameters.farmingType || 'Conventional', 40)} | Previous Crop: ${cleanContextField(parameters.previousCrop || 'Fallow', 40)}`,
    `Season: ${cleanContextField(parameters.season, 40)} | Irrigation: ${cleanContextField(parameters.irrigationAvailability, 40)}`,
    `Soil: ${cleanContextField(parameters.soilType, 60)} | pH: ${parameters.soilPh ?? 'N/A'} | N-P-K: ${parameters.nitrogen ?? 'N/A'}-${parameters.phosphorus ?? 'N/A'}-${parameters.potassium ?? 'N/A'} kg/ha | OC: ${parameters.organicCarbon ?? 'N/A'}% | Moisture: ${parameters.soilMoisture ?? 'N/A'}%`,
    `Weather: ${weatherSummary}`,
    `Ranked Suitable Crops:\n${topCropsText}`
  ].join('\n');

  const promptText = userQuestion && String(userQuestion).trim()
    ? `[Farm & Crop Recommendation Context]\n${contextBlock}\n\nFarmer Question: ${String(userQuestion).trim().slice(0, 1000)}`
    : `[Farm & Crop Recommendation Context]\n${contextBlock}\n\nTask: Provide a practical, personalized AI Crop Advisory tailored to these exact farm conditions and ranked crops.`;

  const contents = compressHistoryForTokens(conversationHistory, 6);
  contents.push({ role: 'user', parts: [{ text: promptText }] });

  const langMaxOutputTokens = targetLang === 'kn' ? 2800 : targetLang === 'hi' ? 2400 : 1600;

  try {
    const { response, useVertexAi, model: resolvedModel } = await generateWithAutoClient({
      apiKey: currentKey,
      primaryModel: model,
      timeoutMs: 22000,
      label: 'Gemini crop advisory',
      requestFactory: (ai, candidateModel, abortSignal) => ai.models.generateContent({
        model: candidateModel,
        contents,
        config: {
          systemInstruction: systemInstructionText,
          ...(supportsThinkingConfig(candidateModel) ? { thinkingConfig: { thinkingLevel: 'LOW' } } : {}),
          maxOutputTokens: getSafeMaxOutputTokens(langMaxOutputTokens, candidateModel),
          abortSignal
        }
      })
    });

    const replyText = (response?.text || '').trim();
    if (!replyText) throw new Error('Empty response from Gemini');

    const resolvedMode = detectKeyMode(currentKey, useVertexAi);
    geminiAuthStatus = {
      tested: true,
      authenticated: true,
      lastCheck: Date.now(),
      error: null,
      mode: resolvedMode,
      useVertexAi,
      activeModel: resolvedModel,
      keyFingerprint: currentKey.slice(-6)
    };

    return {
      success: true,
      text: replyText,
      lang: targetLang,
      source: 'gemini',
      model: resolvedModel,
      tokenUsage: response?.usageMetadata || null
    };
  } catch (err) {
    const safeErr = sanitizeGeminiError(err);
    if (isDefinitiveAuthError(err)) {
      geminiAuthStatus = {
        tested: true,
        authenticated: false,
        lastCheck: Date.now(),
        error: safeErr,
        mode: detectKeyMode(currentKey),
        useVertexAi: null,
        activeModel: '',
        keyFingerprint: currentKey.slice(-6)
      };
    }
    console.warn(`[GeminiService] Crop advisory fallback (${err?.modelSummary || safeErr})`);
    return {
      success: false,
      error: safeErr
    };
  }
}

const SOIL_RECOGNITION_SYSTEM_PROMPT = `You are an expert agricultural soil image recognition AI.

Your task is to determine whether an uploaded image contains genuine natural soil or ground material.

ACCEPT the following:
- Black soil
- Red soil
- Sandy soil
- Clay soil
- Loamy soil
- Alluvial soil
- Dry soil
- Wet soil
- Ploughed agricultural land
- Cultivated fields
- Soil with visible furrows
- Bare agricultural land
- Natural sandy ground and desert sand

IMPORTANT:
- Soil does NOT need to contain plants.
- Soil does NOT need to be moist.
- Do not reject an image simply because it has a sandy or brown appearance.
- Do not require crops or vegetation.
- Natural sand is a valid ground material.

REJECT only when the image clearly contains no natural soil or ground material, such as screenshots, indoor flooring, vehicles, buildings, or unrelated objects.

Return strictly structured JSON matching this schema:
{
  "isSoil": true,
  "soilType": "Sandy Soil",
  "confidence": 0.95,
  "reason": "Natural sandy ground with visible soil ridges."
}

If uncertain, return:
{
  "isSoil": false,
  "soilType": "Unknown",
  "confidence": 0.0,
  "reason": "Image is unclear. Please upload a clearer ground image."
}`;

/**
 * Classifies an uploaded soil photo using Gemini multimodal vision and returns
 * strict structured JSON: { isSoil, soilType, confidence, reason }.
 */
export async function classifySoilImageWithGemini({ imageBase64, imageMimeType = 'image/jpeg' }) {
  const currentKey = getApiKey();
  const model = getGeminiModel();
  if (!currentKey) {
    return { success: false, error: 'GEMINI_API_KEY is not configured in .env' };
  }

  const raw = String(imageBase64 || '').trim();
  const mimeMatch = raw.match(/^data:(image\/[a-z0-9.+-]+);base64,/i);
  const detectedMime = mimeMatch ? mimeMatch[1].toLowerCase() : String(imageMimeType || 'image/jpeg').toLowerCase();
  const safeMime = ALLOWED_IMAGE_MIME.has(detectedMime) ? detectedMime : 'image/jpeg';
  const cleanBase64 = raw.replace(/^data:image\/[a-z0-9.+-]+(?:;[^;,]+)*;base64,/i, '').trim();

  if (cleanBase64.length < 100) {
    return {
      success: true,
      model: 'none',
      classification: {
        isSoil: false,
        soilType: 'Unknown',
        confidence: 0.0,
        reason: 'Image is unclear. Please upload a clearer ground image.'
      }
    };
  }

  try {
    const { response, useVertexAi, model: resolvedModel } = await generateWithAutoClient({
      apiKey: currentKey,
      primaryModel: model,
      timeoutMs: 18000,
      label: 'Gemini soil vision classification',
      requestFactory: (ai, candidateModel, abortSignal) => ai.models.generateContent({
        model: candidateModel,
        contents: [{
          role: 'user',
          parts: [
            { inlineData: { mimeType: safeMime, data: cleanBase64 } },
            { text: 'Analyze this image and return only the required JSON object.' }
          ]
        }],
        config: {
          systemInstruction: SOIL_RECOGNITION_SYSTEM_PROMPT,
          responseMimeType: 'application/json',
          temperature: 0,
          maxOutputTokens: getSafeMaxOutputTokens(400, candidateModel),
          ...(supportsThinkingConfig(candidateModel) ? { thinkingConfig: { thinkingLevel: 'LOW' } } : {}),
          abortSignal
        }
      })
    });

    const rawText = String(response?.text || '').trim();
    const cleanedJson = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    let parsed = null;
    try {
      parsed = JSON.parse(cleanedJson);
    } catch {
      const jsonMatch = cleanedJson.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      }
    }

    if (!parsed || typeof parsed !== 'object' || typeof parsed.isSoil !== 'boolean') {
      throw new Error('Malformed JSON response from Gemini soil classifier');
    }

    const isSoil = Boolean(parsed.isSoil);
    const rawConf = Number(parsed.confidence);
    const confidence = Number.isFinite(rawConf)
      ? Math.max(0, Math.min(1, Math.round(rawConf * 100) / 100))
      : (isSoil ? 0.5 : 0.0);
    const soilType = isSoil
      ? cleanContextField(parsed.soilType || 'Loamy Soil', 60)
      : 'Unknown';
    const reason = cleanContextField(
      parsed.reason || (isSoil
        ? `Detected ${soilType.toLowerCase()} ground material.`
        : 'Image is unclear. Please upload a clearer ground image.'),
      240
    );

    const resolvedMode = detectKeyMode(currentKey, useVertexAi);
    geminiAuthStatus = {
      tested: true,
      authenticated: true,
      lastCheck: Date.now(),
      error: null,
      mode: resolvedMode,
      useVertexAi,
      activeModel: resolvedModel,
      keyFingerprint: currentKey.slice(-6)
    };

    return {
      success: true,
      model: resolvedModel,
      classification: { isSoil, soilType, confidence, reason }
    };
  } catch (err) {
    const safeErr = sanitizeGeminiError(err);
    if (isDefinitiveAuthError(err)) {
      geminiAuthStatus = {
        tested: true,
        authenticated: false,
        lastCheck: Date.now(),
        error: safeErr,
        mode: detectKeyMode(currentKey),
        useVertexAi: null,
        keyFingerprint: currentKey.slice(-6)
      };
    }
    console.warn(`[GeminiService] Soil vision fallback (${err?.modelSummary || safeErr})`);
    return {
      success: false,
      error: safeErr
    };
  }
}
