import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, VolumeX, Sparkles, RotateCcw, Send, AlertCircle, MapPin, RefreshCcw, MessageSquare } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import { apiFetch, safeReadJson, readApiPayload } from '../utils/apiClient';
import LanguageSelector from '../components/LanguageSelector';
import { getBilingualName } from '../utils/bilingual';
import { speakMultilingualText } from '../utils/speechUtils';
import {
  canRecordAudio,
  shouldPreferServerVoice,
  markPreferServerVoice,
  startServerVoiceCapture,
  finalizeAndTranscribeCapture,
  getMicCaptureErrorMessage,
  getSpeechRecognitionErrorMessage
} from '../utils/voiceRecorder';

// Rich Formatted Message Renderer for Voice Responses
function FormattedVoiceMessage({ text }) {
  if (!text) return null;

  const lines = text.split('\n');

  return (
    <div className="voice-formatted-content" style={{ fontSize: '0.94rem', lineHeight: 1.65, wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
      {lines.map((line, lineIdx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={lineIdx} style={{ height: '0.4rem' }} />;
        }

        const isBullet = trimmed.startsWith('•') || trimmed.startsWith('- ') || trimmed.startsWith('* ');
        const isNumbered = /^\d+\.\s/.test(trimmed);

        const cleanLine = isBullet
          ? trimmed.replace(/^[•\-*]\s*/, '')
          : isNumbered
          ? trimmed.replace(/^\d+\.\s*/, '')
          : trimmed;

        const parts = cleanLine.split(/(\*\*[^*]+\*\*)/g);

        const renderedLine = parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={pIdx} style={{ fontWeight: 700, color: 'inherit' }}>
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <span key={pIdx}>{part}</span>;
        });

        if (isBullet) {
          return (
            <div
              key={lineIdx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.45rem',
                margin: '0.25rem 0',
                paddingLeft: '0.25rem'
              }}
            >
              <span style={{ color: 'var(--primary-600)', fontWeight: 'bold' }}>•</span>
              <div style={{ flex: 1 }}>{renderedLine}</div>
            </div>
          );
        }

        if (isNumbered) {
          const numberMatch = trimmed.match(/^(\d+)\./);
          const num = numberMatch ? numberMatch[1] : '';
          return (
            <div
              key={lineIdx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.4rem',
                margin: '0.25rem 0',
                paddingLeft: '0.25rem'
              }}
            >
              <span style={{ color: 'var(--primary-700)', fontWeight: 700, minWidth: '1.2rem' }}>{num}.</span>
              <div style={{ flex: 1 }}>{renderedLine}</div>
            </div>
          );
        }

        return (
          <p key={lineIdx} style={{ margin: '0.25rem 0' }}>
            {renderedLine}
          </p>
        );
      })}
    </div>
  );
}

export default function VoiceAssistantPage() {
  const { t, language, changeLanguage } = useI18n();
  const { user, token } = useAuth();
  const { config, detectedLocation } = useAppConfig();

  const activeDistrict = user?.district || detectedLocation?.district || config.defaultDistrict;
  const activeState = user?.state || detectedLocation?.state || config.defaultState;
  const activeCrop = user?.primaryCrop || config.defaultCrop;

  // Voice & State Machine: 'IDLE' | 'LISTENING' | 'PROCESSING' | 'ERROR'
  const [micStatus, setMicStatus] = useState('IDLE');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [voiceLang, setVoiceLang] = useState(language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN');
  const [aiStatus, setAiStatus] = useState(null);
  const [dynamicSuggestions, setDynamicSuggestions] = useState([]);

  // Conversation history for natural follow-up reasoning
  const [chatHistory, setChatHistory] = useState([]);

  const recognitionRef = useRef(null);
  const serverRecorderRef = useRef(null);
  const stoppingRecorderRef = useRef(false);
  const synthRef = useRef(typeof window !== 'undefined' ? window.speechSynthesis : null);
  const cancelSpeechRef = useRef(null);
  const lastTranscriptRef = useRef('');
  const isSubmittingRef = useRef(false);
  const textInputRef = useRef(null);
  const chatHistoryRef = useRef([]);

  useEffect(() => {
    chatHistoryRef.current = chatHistory;
  }, [chatHistory]);

  // Fetch AI status & context-aware voice suggestions
  useEffect(() => {
    const controller = new AbortController();
    apiFetch('/api/ai/status', { signal: controller.signal })
      .then(r => (r.ok ? safeReadJson(r) : null))
      .then(d => {
        if (d?.success) setAiStatus(d);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const qs = new URLSearchParams({
      language,
      crop: activeCrop || '',
      district: activeDistrict || '',
      season: config.currentSeason || ''
    });
    apiFetch(`/api/ai/suggestions?${qs.toString()}`, { signal: controller.signal })
      .then(r => (r.ok ? safeReadJson(r) : null))
      .then(d => {
        if (d?.success && Array.isArray(d.suggestions)) {
          setDynamicSuggestions(
            d.suggestions.map(q => ({
              label: q.length > 34 ? `${q.slice(0, 32)}…` : q,
              query: q
            }))
          );
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [language, activeCrop, activeDistrict, config.currentSeason]);

  // Sync voice recognition language with global language selection
  useEffect(() => {
    setVoiceLang(language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN');
  }, [language]);

  // Initial welcome greeting ONLY before a conversation starts (preserves active response on language switch)
  useEffect(() => {
    if (chatHistoryRef.current.length > 0) return;
    const welcome = language === 'kn'
      ? `ನಮಸ್ಕಾರ ${user?.fullName ? user.fullName : 'ರೈತರೇ'}! 🌾 ನಾನು ನಿಮ್ಮ ಕೃಷಿಸಹಾಯಕ ಧ್ವನಿ ಸಹಾಯಕ.\n\nಮೈಕ್ರೊಫೋನ್ ಒತ್ತಿ ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ:\n• ಬೆಳೆ ಸೂಕ್ತತೆ (ಉದಾ: ಕಪ್ಪು ಮಣ್ಣಿಗೆ ಯಾವ ಬೆಳೆ?)\n• ರಸಗೊಬ್ಬರ ಮತ್ತು ಮಣ್ಣಿನ pH ನಿರ್ವಹಣೆ\n• ಸ್ಮಾರ್ಟ್ ನೀರಾವರಿ ವೇಳಾಪಟ್ಟಿ\n• ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ ದರಗಳು ಮತ್ತು ಸರಕಾರಿ ಯೋಜನೆಗಳು`
      : language === 'hi'
      ? `नमस्ते ${user?.fullName ? user.fullName : 'किसान भाई'}! 🌾 मैं आपका कृषि सहायक वॉइस असिस्टेंट हूँ।\n\nमाइक दबाकर हिंदी, अंग्रेजी या कन्नड़ में पूछें:\n• फसल की उपयुक्तता (जैसे: काली मिट्टी के लिए कौन सी फसलें उपयुक्त हैं?)\n• खाद एवं कीटनाशक प्रबंधन\n• स्मार्ट सिंचाई का सही समय\n• मंडी भाव एवं सरकारी योजनाएं`
      : `Hello ${user?.fullName ? user.fullName : 'Farmer'}! 🌾 I am your AgriSahayak Voice Assistant.\n\nTap the microphone and ask in English, Kannada or Hindi:\n• Crop suitability (e.g. Which crops are suitable for black soil?)\n• Fertilizer & Pest management\n• Smart irrigation timing\n• APMC mandi rates and government schemes`;

    setResponse(welcome);
  }, [language, user]);

  // Cleanup speech recognition and synthesis on unmount
  useEffect(() => {
    return () => {
      if (serverRecorderRef.current) {
        try { serverRecorderRef.current.cancel(); } catch {}
        serverRecorderRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {}
      }
      if (cancelSpeechRef.current) {
        try { cancelSpeechRef.current(); } catch {}
      }
      if (synthRef.current) {
        try {
          synthRef.current.cancel();
        } catch (e) {}
      }
    };
  }, []);

  // Helper to complete server-backed microphone capture -> Gemini transcription -> AI answer
  const finishServerVoiceRecording = async () => {
    const rec = serverRecorderRef.current;
    if (!rec || stoppingRecorderRef.current) return;
    stoppingRecorderRef.current = true;
    serverRecorderRef.current = null;
    setMicStatus('PROCESSING');
    setErrorMessage('');

    const effectiveLang = voiceLang.startsWith('kn') ? 'kn' : voiceLang.startsWith('hi') ? 'hi' : 'en';
    try {
      const outcome = await finalizeAndTranscribeCapture({
        recorder: rec,
        language: effectiveLang,
        uiLanguage: language,
        token
      });
      if (!outcome.ok) {
        setMicStatus('ERROR');
        setErrorMessage(outcome.errorMessage);
        setTimeout(() => { textInputRef.current?.focus(); }, 150);
        return;
      }
      setTranscript(outcome.transcript);
      if (!isSubmittingRef.current) {
        await handleProcessQuery(outcome.transcript);
      }
    } finally {
      stoppingRecorderRef.current = false;
    }
  };

  const finishRecorderRef = useRef(null);
  finishRecorderRef.current = finishServerVoiceRecording;

  const startCloudVoiceCapture = async () => {
    try {
      if (isSpeaking) stopSpeaking();
      setErrorMessage('');
      setTranscript('');
      lastTranscriptRef.current = '';
      stoppingRecorderRef.current = false;

      if (serverRecorderRef.current) {
        try { serverRecorderRef.current.cancel(); } catch {}
        serverRecorderRef.current = null;
      }

      const capture = await startServerVoiceCapture({
        onAutoStop: () => finishRecorderRef.current?.(),
        maxDurationMs: 18000
      });
      serverRecorderRef.current = capture;
      setMicStatus('LISTENING');
    } catch (err) {
      console.warn('Microphone capture error:', err);
      setMicStatus('ERROR');
      setErrorMessage(getMicCaptureErrorMessage(err, language));
      setTimeout(() => { textInputRef.current?.focus(); }, 150);
    }
  };

  // Start Voice Recognition (Web Speech API -> Automatic MediaRecorder + Gemini Audio Failover)
  const startListening = () => {
    if (shouldPreferServerVoice()) {
      startCloudVoiceCapture();
      return;
    }

    const SpeechRecognition = typeof window !== 'undefined'
      ? (window.SpeechRecognition || window.webkitSpeechRecognition)
      : null;

    if (!SpeechRecognition) {
      if (canRecordAudio()) {
        startCloudVoiceCapture();
        return;
      }
      setMicStatus('ERROR');
      setErrorMessage(
        language === 'kn'
          ? 'ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಬೆಂಬಲಿತವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.'
          : language === 'hi'
          ? 'इस ब्राउज़र में वॉइस पहचान समर्थित नहीं है। कृपया अपना प्रश्न टाइप करें।'
          : 'Speech recognition is not supported in this browser. Please type your question.'
      );
      return;
    }

    if (isSpeaking) stopSpeaking();
    setErrorMessage('');
    setTranscript('');
    lastTranscriptRef.current = '';
    setMicStatus('LISTENING');

    let switchedToCloud = false;

    try {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = voiceLang;

      recognition.onstart = () => {
        setMicStatus('LISTENING');
        setErrorMessage('');
      };

      recognition.onresult = (event) => {
        let currentTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        if (currentTranscript) {
          setTranscript(currentTranscript);
          lastTranscriptRef.current = currentTranscript;
        }
      };

      recognition.onerror = (event) => {
        console.warn('Voice assistant recognition error:', event.error);
        if ((event.error === 'network' || event.error === 'language-not-supported') && canRecordAudio()) {
          switchedToCloud = true;
          markPreferServerVoice();
          try { recognition.abort(); } catch {}
          startCloudVoiceCapture();
          return;
        }

        if (event.error === 'aborted') {
          setMicStatus('IDLE');
        } else {
          setMicStatus('ERROR');
          setErrorMessage(getSpeechRecognitionErrorMessage(event.error, voiceLang, language));
          if (event.error === 'network') {
            setTimeout(() => { textInputRef.current?.focus(); }, 150);
          }
        }
      };

      recognition.onend = () => {
        if (switchedToCloud) return;
        setMicStatus(prev => (prev === 'LISTENING' ? 'IDLE' : prev));
        const capturedSpeech = (lastTranscriptRef.current || '').trim();
        lastTranscriptRef.current = '';
        if (capturedSpeech && capturedSpeech.length >= 2 && !isSubmittingRef.current) {
          handleProcessQuery(capturedSpeech);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.warn('Recognition start exception:', err);
      if (canRecordAudio()) {
        startCloudVoiceCapture();
        return;
      }
      setMicStatus('ERROR');
      setErrorMessage(
        language === 'kn'
          ? 'ಮೈಕ್ರೊಫೋನ್ ಪ್ರಾರಂಭಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ.'
          : language === 'hi'
          ? 'माइक्रोफ़ोन शुरू करने में विफल। कृपया अपना प्रश्न टाइप करें।'
          : 'Failed to start microphone. Please type your question.'
      );
    }
  };

  const stopListening = (cancelOnly = false) => {
    if (serverRecorderRef.current) {
      if (cancelOnly === true) {
        try { serverRecorderRef.current.cancel(); } catch {}
        serverRecorderRef.current = null;
        setMicStatus('IDLE');
      } else {
        finishServerVoiceRecording();
      }
      return;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
    setMicStatus('IDLE');
  };

  // Process Question (Voice or Typed)
  const handleProcessQuery = async (queryText) => {
    const query = (queryText || transcript || '').trim();
    if (!query || isSubmittingRef.current) return;

    // Clear ref BEFORE stopListening() so recognition.onend never double-submits
    isSubmittingRef.current = true;
    lastTranscriptRef.current = '';
    stopListening(true);
    stopSpeaking();
    setTranscript(query);
    setActiveQuery(query);
    setMicStatus('PROCESSING');
    setLoading(true);
    setErrorMessage('');
    setResponse('');

    const effectiveLang = voiceLang.startsWith('kn') ? 'kn' : voiceLang.startsWith('hi') ? 'hi' : 'en';

    const priorHistory = chatHistoryRef.current
      .filter(m => m && !String(m.id || '').startsWith('err_') && m.content)
      .slice(-8)
      .map(m => ({ role: m.role, content: m.content }));

    const userMessage = {
      id: 'usr_' + Date.now(),
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updatedHistory = [...chatHistoryRef.current, userMessage];
    setChatHistory(updatedHistory);

    const reqController = new AbortController();
    const reqTimeout = setTimeout(() => reqController.abort(new Error('Request timed out after 30s')), 30000);

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await apiFetch('/api/ai/chat', {
        method: 'POST',
        headers,
        signal: reqController.signal,
        body: JSON.stringify({
          message: query,
          language: effectiveLang,
          conversationHistory: priorHistory,
          userContext: user || null,
          location: {
            district: activeDistrict,
            taluk: user?.taluk || '',
            state: activeState
          }
        })
      });

      const parsed = await readApiPayload(res, 'Failed to get voice response');
      if (!parsed.ok) {
        throw new Error(parsed.error);
      }
      const data = parsed.data;

      if (data.reply?.source === 'gemini') {
        setAiStatus(prev => ({
          ...(prev || {}),
          engine: 'gemini',
          gemini: {
            ...(prev?.gemini || {}),
            configured: true,
            authenticated: true,
            model: data.reply?.model || prev?.gemini?.model || 'gemini-4-hydrogen'
          }
        }));
      }

      const replyText = data.reply?.text || (
        effectiveLang === 'kn'
          ? 'ಕ್ಷಮಿಸಿ, ಉತ್ತರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಪುನಃ ಪ್ರಯತ್ನಿಸಿ.'
          : effectiveLang === 'hi'
            ? 'क्षमा करें, उत्तर प्राप्त नहीं हो सका। कृपया पुनः प्रयास करें।'
            : 'Sorry, could not generate a response. Please try again.'
      );

      const aiMessage = {
        id: 'ai_' + Date.now(),
        role: 'assistant',
        content: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setChatHistory(prev => [...prev, aiMessage]);
      setResponse(replyText);
      speakText(replyText);
      setMicStatus('IDLE');
    } catch (err) {
      console.error('Speech AI query error:', err);
      setMicStatus('ERROR');
      const errDetail = err?.name === 'AbortError'
        ? (effectiveLang === 'kn'
          ? 'ಸರ್ವರ್ ಪ್ರತಿಕ್ರಿಯೆ ತಡವಾಗಿದೆ. ದಯವಿಟ್ಟು ಪುನಃ ಪ್ರಯತ್ನಿಸಿ.'
          : effectiveLang === 'hi'
            ? 'सर्वर से उत्तर आने में समय लगा। कृपया पुनः प्रयास करें।'
            : 'AI server response timed out. Please retry.')
        : (err?.message && !err.message.startsWith('Failed to fetch')
          ? err.message
          : (effectiveLang === 'kn'
            ? 'ಸರ್ವರ್ ಸಂಪರ್ಕದಲ್ಲಿ ತಾತ್ಕಾಲಿಕ ದೋಷ ಕಂಡುಬಂದಿದೆ. ದಯವಿಟ್ಟು ಪುನಃ ಪ್ರಯತ್ನಿಸಿ.'
            : effectiveLang === 'hi'
              ? 'एआई सर्वर से कनेक्ट करने में अस्थायी समस्या हुई। कृपया पुनः प्रयास करें।'
              : 'Unable to connect to AI engine. Please check your network and retry.'));
      setErrorMessage(errDetail);
    } finally {
      clearTimeout(reqTimeout);
      isSubmittingRef.current = false;
      setLoading(false);
    }
  };

  // Speech Synthesis (TTS) with voice matching, chunking, and automatic server MP3 failover
  const speakText = (text) => {
    if (!text) return;
    if (cancelSpeechRef.current) {
      try { cancelSpeechRef.current(); } catch {}
      cancelSpeechRef.current = null;
    }

    speakMultilingualText({
      synth: synthRef.current,
      text,
      preferredLang: language,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: (e) => {
        console.warn('Speech synthesis exception:', e);
        setIsSpeaking(false);
      },
      onNoVoice: (langTag) => {
        if (langTag === 'kn-IN') {
          setErrorMessage(
            language === 'kn'
              ? 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ (TTS) ಪ್ಯಾಕ್ ಲಭ್ಯವಿಲ್ಲ. ಕನ್ನಡ ಪಠ್ಯ ಉತ್ತರವನ್ನು ಓದಬಹುದು ಅಥವಾ ಸ್ಪಷ್ಟ ಕನ್ನಡ ಧ್ವನಿಗಾಗಿ Microsoft Edge / Android Chrome ಬಳಸಿ.'
              : 'Kannada text-to-speech voice is not installed in this browser. Read the Kannada advice below or open in Microsoft Edge / Chrome on Android for Kannada audio.'
          );
        }
      }
    }).then((cancelFn) => {
      cancelSpeechRef.current = cancelFn;
    });
  };

  const stopSpeaking = () => {
    if (cancelSpeechRef.current) {
      try { cancelSpeechRef.current(); } catch {}
      cancelSpeechRef.current = null;
    }
    if (synthRef.current) {
      try {
        synthRef.current.cancel();
      } catch (e) {}
      setIsSpeaking(false);
    }
  };

  // Reset Conversation
  const handleResetConversation = () => {
    stopSpeaking();
    stopListening(true);
    setTranscript('');
    setErrorMessage('');
    setChatHistory([]);

    const welcome = language === 'kn'
      ? `ಸಂಭಾಷಣೆಯನ್ನು ಮರುಹೊಂದಿಸಲಾಗಿದೆ. ನಿಮ್ಮ ಕೃಷಿ ಪ್ರಶ್ನೆಯನ್ನು ಕೇಳಿ!`
      : language === 'hi'
      ? `वॉइस असिस्टेंट रीसेट हो गया है। कृपया अपना कृषि प्रश्न पूछें!`
      : `Voice assistant reset. Feel free to ask any farming question!`;

    setResponse(welcome);
    setMicStatus('IDLE');
  };

  // Dynamic Quick Suggestion Chips (with offline fallback)
  const promptSuggestions = dynamicSuggestions.length > 0 ? dynamicSuggestions : (language === 'kn' ? [
    { label: "ಕಪ್ಪು ಮಣ್ಣಿಗೆ ಬೆಳೆ", query: "ಕಪ್ಪು ಮಣ್ಣಿಗೆ ಯಾವ ಬೆಳೆಗಳು ಸೂಕ್ತ?" },
    { label: "ಭತ್ತಕ್ಕೆ ಗೊಬ್ಬರ", query: "ಭತ್ತದ ಕೃಷಿಗೆ ಯಾವ ರಸಗೊಬ್ಬರ ಸೂಕ್ತ?" },
    { label: "ಟೊಮೆಟೊ ಕೀಟ ನಿಯಂತ್ರಣ", query: "ಟೊಮೆಟೊ ಗಿಡಗಳಲ್ಲಿ ಕೀಟಗಳನ್ನು ನಿಯಂತ್ರಿಸುವುದು ಹೇಗೆ?" },
    { label: "ಕಬ್ಬಿನ ಬಿತ್ತನೆ ಋತು", query: "ಕರ್ನಾಟಕದಲ್ಲಿ ಕಬ್ಬು ಬೆಳೆಯಲು ಉತ್ತಮ ಋತು ಯಾವುದು?" },
    { label: "ಮಣ್ಣಿನ ಫಲವತ್ತತೆ", query: "ಮಣ್ಣಿನ ಫಲವತ್ತತೆಯನ್ನು ಸುಧಾರಿಸುವುದು ಹೇಗೆ?" },
    { label: "ಭಾರಿ ಮಳೆ ಮುನ್ನೆಚ್ಚರಿಕೆ", query: "ಭಾರಿ ಮಳೆಯ ಸಮಯದಲ್ಲಿ ರೈತರು ಯಾವ ಮುನ್ನೆಚ್ಚರಿಕೆಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳಬೇಕು?" },
    { label: "ಸಾರಜನಕ ಕೊರತೆ", query: "ಗಿಡಗಳಲ್ಲಿ ಸಾರಜನಕದ ಕೊರತೆಯನ್ನು ಗುರುತಿಸುವುದು ಹೇಗೆ?" },
    { label: "ಸರಕಾರಿ ಯೋಜನೆಗಳು", query: "ಕರ್ನಾಟಕದ ರೈತರಿಗೆ ಯಾವ ಸರಕಾರಿ ಯೋಜನೆಗಳು ಲಭ್ಯವಿವೆ?" }
  ] : language === 'hi' ? [
    { label: "काली मिट्टी की फसलें", query: "काली मिट्टी के लिए कौन सी फसलें उपयुक्त हैं?" },
    { label: "धान के लिए खाद", query: "चावल की खेती के लिए कौन सा उर्वरक उपयुक्त है?" },
    { label: "टमाटर में कीट नियंत्रण", query: "टमाटर के पौधों में कीटों को कैसे नियंत्रित करें?" },
    { label: "गन्ने की बुआई का मौसम", query: "कर्नाटक में गन्ना उगाने का सबसे अच्छा मौसम कौन सा है?" },
    { label: "मिट्टी की उर्वरता", query: "मिट्टी की उर्वरता कैसे सुधारें?" },
    { label: "भारी बारिश में सावधानियां", query: "भारी बारिश के दौरान किसानों को क्या सावधानियां बरतनी चाहिए?" },
    { label: "नाइट्रोजन की कमी", query: "पौधों में नाइट्रोजन की कमी की पहचान कैसे करें?" },
    { label: "सरकारी योजनाएं", query: "कर्नाटक के किसानों के लिए कौन सी सरकारी योजनाएं उपलब्ध हैं?" }
  ] : [
    { label: "Black Soil Crops", query: "Which crops are suitable for black soil?" },
    { label: "Rice Fertilizer", query: "Which fertilizer is suitable for rice cultivation?" },
    { label: "Tomato Pest Control", query: "How can I control pests in tomato plants?" },
    { label: "Sugarcane Season", query: "What is the best season to grow sugarcane in my state?" },
    { label: "Soil Fertility", query: "How can I improve soil fertility?" },
    { label: "Heavy Rain Precautions", query: "What precautions should farmers take during heavy rainfall?" },
    { label: "Nitrogen Deficiency", query: "How can I identify nitrogen deficiency in plants?" },
    { label: "Government Schemes", query: "What government schemes are available for farmers?" }
  ]);

  return (
    <div className="voice-assistant-page" style={{ maxWidth: '820px', margin: '0 auto', overflowX: 'hidden' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.85rem' }}>
        <div>
          <h1 style={{ fontSize: '1.55rem', display: 'flex', alignItems: 'center', gap: '0.6rem', margin: 0 }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #16a34a, #15803d)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                boxShadow: '0 4px 10px rgba(22, 163, 74, 0.25)'
              }}
            >
              <Mic size={22} />
            </div>
            <span>{t('voice.title', 'Multilingual Voice Assistant')}</span>
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '0.2rem', marginBottom: 0 }}>
            {language === 'kn' ? 'ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ ಕೃಷಿ ಮಾರ್ಗದರ್ಶನ ಪಡೆಯಿರಿ' : language === 'hi' ? 'हिंदी, अंग्रेजी या कन्नड़ में बोलकर कृषि सलाह पाएं' : 'Speak in English, Kannada, or Hindi for instant verified agricultural guidance'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          {aiStatus?.gemini?.configured && aiStatus?.gemini?.authenticated ? (
            <span
              className="badge"
              style={{
                fontSize: '0.74rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                backgroundColor: 'rgba(14, 165, 233, 0.12)',
                color: '#0284c7',
                border: '1px solid rgba(14, 165, 233, 0.3)',
                padding: '0.25rem 0.55rem',
                borderRadius: '999px',
                fontWeight: 600
              }}
              title="Google Gemini AI Engine Active (Token-Optimized)"
            >
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#0284c7', display: 'inline-block' }} />
              Gemini AI ({aiStatus?.gemini?.model || config?.ai?.primaryModel || 'gemini-4-hydrogen'}) Active
            </span>
          ) : (
            <span
              className="badge"
              style={{
                fontSize: '0.74rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                backgroundColor: 'rgba(245, 158, 11, 0.12)',
                color: '#b45309',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                padding: '0.25rem 0.55rem',
                borderRadius: '999px',
                fontWeight: 600
              }}
            >
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#f59e0b', display: 'inline-block' }} />
              RAG Knowledge Base Connected
            </span>
          )}

          <span className="badge badge-green" style={{ fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <MapPin size={13} /> {getBilingualName(activeDistrict, language)}, {getBilingualName(activeState, language)}
          </span>

          <button
            type="button"
            onClick={handleResetConversation}
            className="btn btn-secondary btn-sm"
            title="Reset Conversation"
            style={{ borderRadius: 'var(--radius-full)' }}
          >
            <RotateCcw size={14} />
            <span>{language === 'kn' ? 'ಮರುಹೊಂದಿಸಿ' : language === 'hi' ? 'रीसेट करें' : 'Reset'}</span>
          </button>
          <LanguageSelector />
        </div>
      </div>

      {/* Main Interactive Mic Card */}
      <div className="card" style={{ textAlign: 'center', padding: '2.25rem 1.5rem', marginBottom: '1.5rem', borderRadius: 'var(--radius-xl)', boxShadow: 'var(--shadow-md)' }}>
        {/* Big Central Mic Button */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.25rem' }}>
          <button
            type="button"
            onClick={() => (micStatus === 'LISTENING' ? stopListening(false) : startListening())}
            style={{
              width: '105px',
              height: '105px',
              borderRadius: '50%',
              background: micStatus === 'LISTENING'
                ? 'linear-gradient(135deg, #ef4444, #dc2626)'
                : 'linear-gradient(135deg, #16a34a, #15803d)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: micStatus === 'LISTENING'
                ? '0 0 0 16px rgba(239, 68, 68, 0.22)'
                : '0 8px 26px rgba(22, 163, 74, 0.35)',
              transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
              cursor: 'pointer',
              border: 'none'
            }}
            title={micStatus === 'LISTENING' ? 'Stop Listening' : 'Start Speaking'}
            aria-label="Toggle Microphone"
          >
            {micStatus === 'LISTENING' ? <MicOff size={46} /> : <Mic size={46} />}
          </button>
        </div>

        {/* Status Text Indicator */}
        <h3 style={{ fontSize: '1.2rem', color: micStatus === 'LISTENING' ? 'var(--danger)' : 'var(--primary-900)', marginBottom: '0.4rem', fontWeight: 700 }}>
          {micStatus === 'LISTENING'
            ? t('voice.listening', 'Listening... Speak your farm question now')
            : micStatus === 'PROCESSING'
            ? (language === 'kn' ? 'ಪ್ರಶ್ನೆಯನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...' : language === 'hi' ? 'आपके प्रश्न पर विचार किया जा रहा है...' : 'Processing your voice query...')
            : t('voice.tapToSpeak', 'Tap Microphone to Speak')}
        </h3>

        {/* Voice Language Selector Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{language === 'kn' ? 'ಧ್ವನಿ ಭಾಷೆ:' : language === 'hi' ? 'आवाज़ की भाषा:' : 'Voice Language:'}</span>
          <select
            value={voiceLang}
            onChange={(e) => {
              const val = e.target.value;
              setVoiceLang(val);
              changeLanguage(val.startsWith('kn') ? 'kn' : val.startsWith('hi') ? 'hi' : 'en');
            }}
            style={{
              fontSize: '0.82rem',
              padding: '0.3rem 0.65rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              background: '#ffffff'
            }}
          >
            <option value="en-IN">English</option>
            <option value="kn-IN">ಕನ್ನಡ</option>
            <option value="hi-IN">हिन्दी</option>
          </select>
        </div>

        {/* Error Alert Bar */}
        {errorMessage && (
          <div className="alert-bar alert-bar-orange" style={{ textAlign: 'left', fontSize: '0.85rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <div>{errorMessage}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                setErrorMessage('');
                startListening();
              }}
              className="btn btn-secondary btn-sm"
              style={{ padding: '0.2rem 0.5rem', fontSize: '0.74rem' }}
            >
              {language === 'kn' ? 'ಮರುಪ್ರಯತ್ನಿಸಿ' : language === 'hi' ? 'पुनः प्रयास' : 'Retry'}
            </button>
          </div>
        )}

        {/* Spoken Query Input / Transcript Display */}
        <div style={{ textAlign: 'left', background: '#f8faf9', border: '1px solid var(--border-glass)', borderRadius: 'var(--radius-lg)', padding: '1rem', marginBottom: '1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
            {t('voice.recentQuery', 'Your Spoken Query')}:
          </label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              ref={textInputRef}
              type="text"
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={language === 'kn' ? 'ಉದಾ: ಭತ್ತಕ್ಕೆ ಯಾವ ಗೊಬ್ಬರ ಹಾಕಬೇಕು? / ಕಪ್ಪು ಮಣ್ಣಿಗೆ ಯಾವ ಬೆಳೆ?' : language === 'hi' ? 'उदा: धान के लिए कौन सी खाद डालें? / काली मिट्टी के लिए फसल?' : 'e.g. What crop is suitable for black soil?'}
              style={{ flex: 1, padding: '0.65rem 0.95rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleProcessQuery(transcript);
                }
              }}
            />
            <button
              type="button"
              onClick={() => handleProcessQuery(transcript)}
              disabled={loading || !transcript.trim()}
              className="btn btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.65rem 1.25rem' }}
            >
              <Send size={16} />
              <span>{language === 'kn' ? 'ಕೇಳಿ' : language === 'hi' ? 'पूछें' : 'Ask'}</span>
            </button>
          </div>
        </div>

        {/* Quick Question Suggestion Chips */}
        <div style={{ marginBottom: '1.25rem', textAlign: 'left' }}>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
            {language === 'kn' ? 'ತ್ವರಿತ ಕೃಷಿ ಪ್ರಶ್ನೆಗಳು:' : language === 'hi' ? 'त्वरित कृषि प्रश्न:' : 'Quick Questions:'}
          </label>
          <div
            style={{
              display: 'flex',
              gap: '0.45rem',
              overflowX: 'auto',
              scrollbarWidth: 'none',
              paddingBottom: '0.25rem'
            }}
          >
            {promptSuggestions.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setTranscript(item.query);
                  handleProcessQuery(item.query);
                }}
                className="btn btn-secondary btn-sm"
                style={{
                  fontSize: '0.78rem',
                  whiteSpace: 'nowrap',
                  borderRadius: 'var(--radius-full)',
                  padding: '0.35rem 0.75rem',
                  background: '#ffffff',
                  border: '1px solid var(--border-subtle)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem'
                }}
                title={item.query}
              >
                <Sparkles size={12} className="text-amber-500" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Loading Spinner */}
        {loading && (
          <div style={{ padding: '1.75rem', color: 'var(--primary-700)', background: 'rgba(240, 253, 244, 0.7)', borderRadius: 'var(--radius-lg)', textAlign: 'center' }}>
            <div style={{ display: 'inline-block', animation: 'spin 1.2s linear infinite', fontSize: '1.4rem', marginBottom: '0.5rem' }}>🌱</div>
            <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--primary-900)' }}>{language === 'kn' ? 'ಕೃಷಿಸಹಾಯಕ AI ಉತ್ತರಿಸುತ್ತಿದೆ...' : language === 'hi' ? 'एग्रीसहायक AI आपके कृषि प्रश्न का विश्लेषण कर रहा है...' : 'AgriSahayak AI is analyzing your farming query...'}</div>
            {activeQuery && (
              <div style={{ fontSize: '0.85rem', color: 'var(--primary-800)', marginTop: '0.35rem', fontStyle: 'italic' }}>
                "{activeQuery}"
              </div>
            )}
          </div>
        )}

        {/* Spoken AI Response Card */}
        {response && !loading && (
          <div style={{ textAlign: 'left', background: '#f0fdf4', border: '1.5px solid #bbf7d0', borderRadius: 'var(--radius-lg)', padding: '1.35rem', overflowX: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem', borderBottom: '1px solid #dcfce7', paddingBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--primary-900)', fontWeight: 700 }}>
                <Sparkles size={18} className="text-amber-500" />
                <span>{t('voice.aiAnswer', 'Spoken Advice')}</span>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                {isSpeaking ? (
                  <button type="button" onClick={stopSpeaking} className="btn btn-secondary btn-sm" title={t('ai.stopSpeaking', 'Stop Audio')}>
                    <VolumeX size={15} className="text-red-600" />
                    <span>{language === 'kn' ? 'ನಿಲ್ಲಿಸಿ' : language === 'hi' ? 'रोकें' : 'Stop'}</span>
                  </button>
                ) : (
                  <button type="button" onClick={() => speakText(response)} className="btn btn-secondary btn-sm" title={t('voice.replayAudio', 'Replay Audio')}>
                    <RotateCcw size={14} />
                    <span>{t('voice.replayAudio', 'Listen Again')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleResetConversation}
                  className="btn btn-secondary btn-sm"
                  title={language === 'kn' ? 'ಹೊಸ ಪ್ರಶ್ನೆ' : language === 'hi' ? 'नया प्रश्न' : 'New Question'}
                  style={{ fontSize: '0.78rem' }}
                >
                  <RotateCcw size={13} />
                  <span>{language === 'kn' ? 'ಹೊಸ ಪ್ರಶ್ನೆ' : language === 'hi' ? 'नया' : 'New'}</span>
                </button>
              </div>
            </div>

            <FormattedVoiceMessage text={response} />
          </div>
        )}
      </div>

      {/* Recent Conversation Context History View (Collapsible / Visible if entries exist) */}
      {chatHistory.length > 2 && (
        <div className="card" style={{ padding: '1.25rem', borderRadius: 'var(--radius-xl)' }}>
          <h4 style={{ fontSize: '0.98rem', display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.75rem', color: 'var(--primary-900)' }}>
            <MessageSquare size={16} />
            <span>{language === 'kn' ? 'ಇತ್ತೀಚಿನ ಸಂಭಾಷಣೆ ಇತಿಹಾಸ' : language === 'hi' ? 'हाल की बातचीत का इतिहास' : 'Recent Conversation History'}</span>
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', maxHeight: '240px', overflowY: 'auto' }}>
            {chatHistory.slice(-4).map((msg, i) => (
              <div
                key={msg.id || i}
                style={{
                  padding: '0.65rem 0.85rem',
                  borderRadius: 'var(--radius-md)',
                  background: msg.role === 'user' ? '#f3f4f6' : '#f0fdf4',
                  border: msg.role === 'user' ? '1px solid #e5e7eb' : '1px solid #bbf7d0',
                  fontSize: '0.85rem'
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.75rem', color: msg.role === 'user' ? '#374151' : 'var(--primary-800)', marginBottom: '0.2rem' }}>
                  {msg.role === 'user' ? (language === 'kn' ? 'ನೀವು ಕೇಳಿದ್ದು:' : language === 'hi' ? 'आपने पूछा:' : 'You Asked:') : (language === 'kn' ? 'ಕೃಷಿಸಹಾಯಕ ಸಲಹೆ:' : language === 'hi' ? 'एग्रीसहायक AI सलाह:' : 'AgriSahayak AI Advice:')}
                </div>
                <div style={{ whiteSpace: 'pre-wrap' }}>
                  {msg.content.length > 140 ? msg.content.substring(0, 140) + '...' : msg.content}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
