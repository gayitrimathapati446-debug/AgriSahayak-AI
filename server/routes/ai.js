import express from 'express';
import { db } from '../db.js';
import { optionalAuthenticateToken } from './auth.js';
import { SERVER_CONFIG, getSiteConfig, getCurrentSeason } from '../config.js';
import { processAIChat, resolveLocalizedLocation, localizeCropDisplayName } from '../services/aiService.js';
import { verifyGeminiAuth, transcribeVoiceAudio } from '../services/geminiService.js';
import { AGRICULTURAL_KNOWLEDGE_BASE } from '../services/agriculturalKnowledgeBase.js';
import { validateSoilImageBuffer } from '../services/soilImageValidator.js';

const router = express.Router();
const ALLOWED_CHAT_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

function safeContextStr(val, maxLen = 80) {
  return typeof val === 'string' ? val.replace(/[\r\n\x00-\x1F]/g, ' ').trim().slice(0, maxLen) : '';
}

function sanitizeChatContext(userContext, location) {
  const src = {
    ...(userContext && typeof userContext === 'object' ? userContext : {}),
    ...(location && typeof location === 'object' ? location : {})
  };
  const out = {};
  for (const key of ['fullName', 'state', 'district', 'taluk', 'village', 'primaryCrop', 'secondaryCrop', 'soilType', 'soilPh']) {
    const clean = safeContextStr(src[key], 80);
    if (clean) out[key] = clean;
  }
  if (typeof src.soilPh === 'number' && Number.isFinite(src.soilPh)) out.soilPh = src.soilPh;
  return out;
}

// GET /api/ai/status - Returns health and connectivity of Gemini API (only LLM) & RAG
router.get('/status', async (req, res) => {
  try {
    const geminiStatus = await verifyGeminiAuth();
    const isGeminiActive = Boolean(geminiStatus.configured && geminiStatus.authenticated);

    // Strip any partial API key characters from public status endpoint
    const safeGeminiStatus = {
      role: 'primary',
      configured: Boolean(geminiStatus.configured),
      authenticated: Boolean(geminiStatus.authenticated),
      model: geminiStatus.model || SERVER_CONFIG.geminiModel,
      mode: geminiStatus.mode || 'standard',
      error: isGeminiActive ? null : (geminiStatus.error || null),
      diagnosticHint: isGeminiActive ? null : (geminiStatus.diagnosticHint || null)
    };

    const activeEngine = isGeminiActive ? 'gemini' : 'expert_agronomy';

    res.json({
      success: true,
      engine: activeEngine,
      priorityOrder: ['gemini', 'expert_agronomy'],
      gemini: safeGeminiStatus,
      rag: {
        knowledgeBaseLoaded: true,
        articlesCount: AGRICULTURAL_KNOWLEDGE_BASE.length
      }
    });
  } catch (err) {
    console.error('AI status check error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to verify AI status'
    });
  }
});

// GET /api/ai/suggestions - Dynamic context-aware farming prompt chips tailored to crop, district, season & language
router.get('/suggestions', (req, res) => {
  try {
    const siteCfg = getSiteConfig();
    const lang = ['en', 'kn', 'hi'].includes(req.query.language) ? req.query.language : 'en';
    const rawCrop = (typeof req.query.crop === 'string' && req.query.crop.trim()) ? req.query.crop.trim() : siteCfg.defaultCrop;
    const rawDistrict = (typeof req.query.district === 'string' && req.query.district.trim()) ? req.query.district.trim() : siteCfg.defaultDistrict;
    const crop = localizeCropDisplayName(rawCrop, lang);
    const district = resolveLocalizedLocation(rawDistrict, siteCfg.defaultState, lang).district || rawDistrict;
    const seasonObj = getCurrentSeason();
    const season = (typeof req.query.season === 'string' && req.query.season.trim()) ? req.query.season.trim() : seasonObj.id;
    const seasonKn = seasonObj.kn;
    const seasonHi = seasonObj.hi;

    let suggestions = [];
    if (lang === 'kn') {
      suggestions = [
        `${district} ಜಿಲ್ಲೆಯಲ್ಲಿ ${seasonKn} ಹಂಗಾಮಿಗೆ ${crop} ಬೆಳೆಯುವ ಉತ್ತಮ ವಿಧಾನ ಮತ್ತು ಗೊಬ್ಬರ ಪ್ರಮಾಣ ಏನು?`,
        `${crop} ಎಲೆಗಳ ಮೇಲೆ ಹಳದಿ ಕಲೆಗಳು ಮತ್ತು ಕೀಟ ಬಾಧೆಗೆ ICAR ಶಿಫಾರಸು ಮಾಡಿದ ಪರಿಹಾರ ತಿಳಿಸಿ.`,
        `ಮಣ್ಣಿನ pH ಮತ್ತು ಸಾವಯವ ಇಂಗಾಲ ಹೆಚ್ಚಿಸಲು ಜೈವಿಕ ಗೊಬ್ಬರಗಳ ಬಳಕೆ ಹೇಗೆ ಮಾಡಬೇಕು?`,
        `PM-KISAN ಮತ್ತು ಫಸಲ್ ಬಿಮಾ (PMFBY) ಯೋಜನೆಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಲು ಬೇಕಾದ ದಾಖಲೆಗಳು ಯಾವುವು?`,
        `${district} ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ${crop} ಬೆಲೆ ಮತ್ತು ಮಾರಾಟದ ಸೂಕ್ತ ಸಮಯ ತಿಳಿಸಿ.`
      ];
    } else if (lang === 'hi') {
      suggestions = [
        `${district} जिले में ${seasonHi} सीजन के लिए ${crop} की उन्नत खेती और खाद की सही मात्रा क्या है?`,
        `${crop} की पत्तियों में पीलापन और कीट प्रकोप के लिए ICAR प्रमाणित उपचार बताएं।`,
        `मिट्टी का pH सुधारने और जैविक कार्बन बढ़ाने के लिए सबसे अच्छे उपाय क्या हैं?`,
        `PM-KISAN और फसल बीमा (PMFBY) योजना में आवेदन के लिए कौन-से दस्तावेज चाहिए?`,
        `${district} मंडी में ${crop} के भाव और बेचने का सही समय क्या है?`
      ];
    } else {
      suggestions = [
        `Best ICAR fertilizer schedule and pest management for ${crop} in ${district} during ${season} season?`,
        `My ${crop} leaves are turning yellow with dark spots — what is the safe scientific treatment?`,
        `How can I correct acidic or alkaline soil pH and improve soil organic carbon?`,
        `How do I check eligibility and apply for PM-KISAN and PMFBY crop insurance?`,
        `What is the optimal drip irrigation and harvesting schedule for ${crop} in ${district}?`
      ];
    }

    res.json({
      success: true,
      language: lang,
      context: { crop, district, season },
      suggestions
    });
  } catch (err) {
    console.error('AI suggestions error:', err);
    res.status(500).json({ success: false, message: 'Failed to generate AI suggestions.' });
  }
});

// GET /api/ai/history - Retrieve authenticated farmer's recent persisted AI chat history
router.get('/history', optionalAuthenticateToken, (req, res) => {
  try {
    if (req.authError) {
      return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
    }
    if (!req.user?.id) {
      return res.json({ success: true, messages: [] });
    }
    const records = db.filter('aiConversations', c => c.userId === req.user.id)
      .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0))
      .slice(-20);

    const messages = [];
    for (const rec of records) {
      messages.push({
        id: `${rec.id}_u`,
        role: 'user',
        content: rec.userMessage,
        timestamp: rec.createdAt
      });
      messages.push({
        id: `${rec.id}_a`,
        role: 'assistant',
        content: rec.replyText,
        source: rec.source,
        model: rec.model,
        ragSources: rec.ragSources || [],
        timestamp: rec.createdAt
      });
    }

    res.json({ success: true, count: messages.length, messages });
  } catch (err) {
    console.error('AI history fetch error:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve AI conversation history.' });
  }
});

// DELETE /api/ai/history - Clear authenticated farmer's persisted AI conversation history
router.delete('/history', optionalAuthenticateToken, (req, res) => {
  try {
    if (req.authError) {
      return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
    }
    if (!req.user?.id) {
      return res.json({ success: true, cleared: 0 });
    }
    const cleared = db.removeWhere('aiConversations', c => c.userId === req.user.id);
    res.json({ success: true, cleared });
  } catch (err) {
    console.error('AI history clear error:', err);
    res.status(500).json({ success: false, message: 'Failed to clear AI conversation history.' });
  }
});

// POST /api/ai/chat - Process farming consultation via Gemini 3.8 Flash (primary) -> Expert RAG fallback
router.post('/chat', optionalAuthenticateToken, async (req, res) => {
  try {
    const body = req.body || {};
    const {
      message = '',
      language = 'en',
      conversationHistory = [],
      userContext = null,
      location = null,
      liveWeather = null,
      imageBase64 = null,
      imageType = 'image/jpeg',
      imageName = ''
    } = body;

    const trimmedMsg = (typeof message === 'string' ? message : '').trim();

    if (!trimmedMsg && !imageBase64) {
      return res.status(400).json({
        success: false,
        message: 'Message content or an image is required to consult the Agriculture Assistant.'
      });
    }

    if (trimmedMsg.length > 4000) {
      return res.status(400).json({
        success: false,
        message: 'Message is too long. Please keep questions under 4,000 characters.'
      });
    }

    const safeHistory = Array.isArray(conversationHistory)
      ? conversationHistory
          .filter(m => m && typeof m.content === 'string' && m.content.trim())
          .slice(-12)
          .map(m => ({
            role: m.role === 'user' ? 'user' : 'assistant',
            content: m.content.trim().slice(0, 1200)
          }))
      : [];
    const safeLang = ['en', 'kn', 'hi'].includes(language) ? language : 'en';
    const mergedUserContext = sanitizeChatContext(userContext, location);

    let validatedImageBase64 = null;
    let validatedImageType = 'image/jpeg';
    if (imageBase64 !== null && imageBase64 !== undefined && imageBase64 !== '') {
      if (typeof imageBase64 !== 'string') {
        return res.status(400).json({ success: false, message: 'Invalid image payload format.' });
      }
      const cleanMime = typeof imageType === 'string' ? imageType.trim().toLowerCase() : 'image/jpeg';
      if (!ALLOWED_CHAT_IMAGE_MIME.has(cleanMime)) {
        return res.status(400).json({ success: false, message: 'Unsupported image MIME type. Use JPEG, PNG, or WebP.' });
      }
      const imgCheck = validateSoilImageBuffer(imageBase64, null);
      if (!imgCheck.isValid) {
        return res.status(400).json({
          success: false,
          message: imgCheck.messageEn || 'Invalid image payload.'
        });
      }
      validatedImageBase64 = imageBase64;
      validatedImageType = cleanMime;
    }

    const effectivePrompt = trimmedMsg || (safeLang === 'kn'
      ? 'ಈ ಚಿತ್ರವನ್ನು ವಿಶ್ಲೇಷಿಸಿ ಬೆಳೆ/ಮಣ್ಣಿನ ಸಮಸ್ಯೆ ಮತ್ತು ಪರಿಹಾರ ತಿಳಿಸಿ.'
      : safeLang === 'hi'
        ? 'इस पौधे या मिट्टी की तस्वीर का विश्लेषण कर समाधान बताएं।'
        : 'Please analyze this plant/crop/soil image and provide diagnostic guidance and solutions.');

    const aiResult = await processAIChat({
      message: effectivePrompt,
      language: safeLang,
      conversationHistory: safeHistory,
      userContext: mergedUserContext,
      liveWeather,
      imageBase64: validatedImageBase64,
      imageType: validatedImageType,
      imageName: typeof imageName === 'string' ? imageName.slice(0, 120) : ''
    });

    // Persist chat exchange to DB atomically for authenticated users (keeping last 30 turns per user)
    if (req.user?.id && aiResult?.text) {
      try {
        db.transaction(() => {
          db.insert('aiConversations', {
            userId: req.user.id,
            language: safeLang,
            userMessage: effectivePrompt.slice(0, 1000),
            replyText: String(aiResult.text).slice(0, 6000),
            source: aiResult.source || 'expert_agronomy',
            model: aiResult.model || aiResult.source || 'deterministic',
            ragSources: Array.isArray(aiResult.citations)
              ? aiResult.citations.slice(0, 5)
              : (Array.isArray(aiResult.ragSources) ? aiResult.ragSources.slice(0, 5) : [])
          });
          const existing = db.filter('aiConversations', c => c.userId === req.user.id)
            .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
          if (existing.length > 30) {
            const staleIds = new Set(existing.slice(30).map(r => r.id));
            db.removeWhere('aiConversations', c => staleIds.has(c.id));
          }
        });
      } catch (persistErr) {
        console.warn('AI chat persistence warning:', persistErr.message);
      }
    }

    res.json({
      success: true,
      reply: aiResult
    });
  } catch (err) {
    console.error('AI chat endpoint error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to generate AI response.'
    });
  }
});

// POST /api/ai/transcribe - Transcribe Kannada / Hindi / English audio recordings via Gemini multimodal audio
router.post('/transcribe', optionalAuthenticateToken, async (req, res) => {
  try {
    const { audioBase64 = '', audioMimeType = 'audio/webm', language = 'en' } = req.body || {};
    if (typeof audioBase64 !== 'string' || !audioBase64.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Audio payload is required for transcription.'
      });
    }
    const safeLang = ['en', 'kn', 'hi'].includes(language) ? language : 'en';
    const result = await transcribeVoiceAudio({
      audioBase64,
      audioMimeType,
      language: safeLang
    });

    if (!result.success) {
      return res.status(result.error === 'Unsupported audio MIME type.' || result.error === 'Audio recording exceeds the 5 MB limit.' ? 400 : 503).json({
        success: false,
        error: result.error || 'TRANSCRIPTION_UNAVAILABLE',
        message: result.message || result.error || 'Unable to transcribe audio recording.'
      });
    }

    res.json({
      success: true,
      transcript: result.transcript || '',
      model: result.model || '',
      language: safeLang
    });
  } catch (err) {
    console.error('Voice transcription endpoint error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to process voice recording.'
    });
  }
});

// Helper to split cleaned speech text into <=175-char chunks at natural boundaries
function chunkTtsText(rawText = '', maxLen = 175, maxChunks = 6) {
  const clean = String(rawText || '')
    .replace(/[*#_`•]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen * maxChunks);
  if (!clean) return [];

  const parts = clean.split(/(?<=[।.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
  const chunks = [];
  let buf = '';
  for (const part of parts) {
    if (part.length > maxLen) {
      if (buf) { chunks.push(buf); buf = ''; }
      for (const w of part.split(/\s+/)) {
        if ((buf ? `${buf} ${w}` : w).length > maxLen) {
          if (buf) chunks.push(buf);
          buf = w;
        } else {
          buf = buf ? `${buf} ${w}` : w;
        }
      }
    } else if ((buf ? `${buf} ${part}` : part).length > maxLen) {
      chunks.push(buf);
      buf = part;
    } else {
      buf = buf ? `${buf} ${part}` : part;
    }
    if (chunks.length >= maxChunks) break;
  }
  if (buf && chunks.length < maxChunks) chunks.push(buf);
  return chunks.slice(0, maxChunks);
}

// POST /api/ai/speak - Synthesize natural Kannada / Hindi / English audio (audio/mpeg) when browser lacks a local voice pack
router.post('/speak', optionalAuthenticateToken, async (req, res) => {
  try {
    const { text = '', language = 'en' } = req.body || {};
    const safeText = typeof text === 'string' ? text.trim() : '';
    if (!safeText) {
      return res.status(400).json({ success: false, message: 'Text is required for audio synthesis.' });
    }

    const tl = /[\u0C80-\u0CFF]/.test(safeText)
      ? 'kn'
      : /[\u0900-\u097F]/.test(safeText)
        ? 'hi'
        : (language === 'kn' ? 'kn' : language === 'hi' ? 'hi' : 'en');

    const chunks = chunkTtsText(safeText, 175, 6);
    if (chunks.length === 0) {
      return res.status(400).json({ success: false, message: 'No speakable text found.' });
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);
    try {
      const mp3Buffers = await Promise.all(
        chunks.map(async (chunk) => {
          const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(chunk)}&tl=${tl}&client=tw-ob`;
          const r = await fetch(url, {
            signal: controller.signal,
            headers: { 'User-Agent': 'Mozilla/5.0' }
          });
          if (!r.ok) throw new Error(`TTS provider HTTP ${r.status}`);
          return Buffer.from(await r.arrayBuffer());
        })
      );

      const combined = Buffer.concat(mp3Buffers);
      if (combined.length === 0) {
        throw new Error('Empty audio buffer');
      }
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'no-store');
      res.send(combined);
    } finally {
      clearTimeout(timeoutId);
    }
  } catch (err) {
    console.warn('TTS synthesis error:', err.message);
    res.status(503).json({
      success: false,
      message: 'Speech audio synthesis is temporarily unavailable.'
    });
  }
});

export default router;
