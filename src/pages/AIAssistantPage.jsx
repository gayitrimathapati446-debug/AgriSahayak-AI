import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Bot,
  Send,
  User,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Sparkles,
  RefreshCcw,
  MapPin,
  AlertCircle,
  ImagePlus,
  X
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import { apiFetch } from '../utils/apiClient';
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

// Rich Formatting Component for farmer-facing responses (Bullet points, bold text, numbered lists)
function FormattedMessage({ text }) {
  if (!text) return null;

  const lines = text.split('\n');

  return (
    <div className="chat-formatted-content" style={{ fontSize: '0.92rem', lineHeight: 1.6, wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
      {lines.map((line, lineIdx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={lineIdx} style={{ height: '0.45rem' }} />;
        }

        const isBullet = trimmed.startsWith('•') || trimmed.startsWith('- ') || trimmed.startsWith('* ');
        const isNumbered = /^\d+\.\s/.test(trimmed);
        const isHeading = /^#{1,4}\s+/.test(trimmed);

        const cleanLine = isBullet
          ? trimmed.replace(/^[•\-*]\s*/, '')
          : isNumbered
            ? trimmed.replace(/^\d+\.\s*/, '')
            : isHeading
              ? trimmed.replace(/^#{1,4}\s+/, '')
              : trimmed;

        // Parse **bold** markdown tokens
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
                gap: '0.5rem',
                margin: '0.25rem 0',
                paddingLeft: '0.25rem'
              }}
            >
              <span style={{ color: 'var(--primary-600)', fontWeight: 'bold', lineHeight: 1.4 }}>•</span>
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
                gap: '0.45rem',
                margin: '0.3rem 0',
                paddingLeft: '0.25rem'
              }}
            >
              <span style={{ color: 'var(--primary-700)', fontWeight: 700, minWidth: '1.25rem' }}>{num}.</span>
              <div style={{ flex: 1 }}>{renderedLine}</div>
            </div>
          );
        }

        if (isHeading) {
          return (
            <p key={lineIdx} style={{ margin: '0.45rem 0 0.2rem', fontWeight: 700, color: 'var(--primary-900)' }}>
              {renderedLine}
            </p>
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

export default function AIAssistantPage() {
  const { t, language } = useI18n();
  const { user, token } = useAuth();
  const { config, detectedLocation } = useAppConfig();

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);

  // Microphone & Speech Recognition States
  const [micState, setMicState] = useState('IDLE'); // 'IDLE', 'LISTENING', 'PROCESSING', 'ERROR'
  const [micError, setMicError] = useState('');
  const [voiceLang, setVoiceLang] = useState(language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN');
  const [aiStatus, setAiStatus] = useState(null);
  const [dynamicSuggestions, setDynamicSuggestions] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);

  // Text to Speech
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeSpeechIndex, setActiveSpeechIndex] = useState(null);

  const messagesEndRef = useRef(null);
  const chatScrollContainerRef = useRef(null);
  const imageInputRef = useRef(null);
  const recognitionRef = useRef(null);
  const serverRecorderRef = useRef(null);
  const stoppingRecorderRef = useRef(false);
  const synthRef = useRef(typeof window !== 'undefined' ? window.speechSynthesis : null);
  const cancelSpeechRef = useRef(null);
  const lastChatVoiceRef = useRef('');
  const isSubmittingRef = useRef(false);
  const handleSendMessageRef = useRef(null);

  const activeDistrict = user?.district || detectedLocation?.district || config.defaultDistrict;
  const activeState = user?.state || detectedLocation?.state || config.defaultState;
  const activeCrop = user?.primaryCrop || config.defaultCrop;

  // Fetch AI engine status on mount
  useEffect(() => {
    const controller = new AbortController();
    apiFetch('/api/ai/status', { signal: controller.signal })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data?.success) {
          setAiStatus(data);
        }
      })
      .catch(() => { });
    return () => controller.abort();
  }, []);

  // Fetch dynamic context-aware prompt chips
  useEffect(() => {
    const controller = new AbortController();
    const qs = new URLSearchParams({
      language,
      crop: activeCrop || '',
      district: activeDistrict || '',
      season: config.currentSeason || ''
    });
    apiFetch(`/api/ai/suggestions?${qs.toString()}`, { signal: controller.signal })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data?.success && Array.isArray(data.suggestions)) {
          setDynamicSuggestions(
            data.suggestions.map(q => ({
              label: q.length > 34 ? `${q.slice(0, 32)}…` : q,
              query: q
            }))
          );
        }
      })
      .catch(() => { });
    return () => controller.abort();
  }, [language, activeCrop, activeDistrict, config.currentSeason]);

  // Hydrate persisted DB conversation history when authenticated (clear private threads on logout)
  useEffect(() => {
    if (!token) {
      setMessages(prev => prev.filter(m => m.id === 'msg_welcome'));
      return;
    }
    const controller = new AbortController();
    apiFetch('/api/ai/history', {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal
    })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data?.success && Array.isArray(data.messages) && data.messages.length > 0) {
          const hydrated = data.messages.map(m => ({
            ...m,
            timestamp: m.timestamp
              ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : ''
          }));
          setMessages(prev => {
            const welcome = prev.find(p => p.id === 'msg_welcome');
            return welcome ? [welcome, ...hydrated] : hydrated;
          });
        }
      })
      .catch(() => { });
    return () => controller.abort();
  }, [token]);

  // Sync voice recognition language with global language selection
  useEffect(() => {
    setVoiceLang(language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN');
  }, [language]);

  // Initial Welcome Greeting (preserves active conversation on language switch)
  useEffect(() => {
    const greetingText = language === 'kn'
      ? `ನಮಸ್ಕಾರ ${user ? user.fullName : 'ರೈತರೇ'}! 🌾 ನಾನು ನಿಮ್ಮ ಕೃಷಿಸಹಾಯಕ AI ಕೃಷಿ ವಿಜ್ಞಾನಿ.\n\nನಿಮ್ಮ ಬೆಳೆಗಳು (ಉದಾ: ಭತ್ತ, ಮೆಕ್ಕೆಜೋಳ, ಕಬ್ಬು), ಗೊಬ್ಬರ ನಿರ್ವಹಣೆ, ಮಣ್ಣು ಪರೀಕ್ಷೆ (pH), ಇಂದಿನ ಹವಾಮಾನ, ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ ದರಗಳು ಅಥವಾ ಸರಕಾರಿ ಯೋಜನೆಗಳ ಬಗ್ಗೆ ಯಾವುದೇ ಪ್ರಶ್ನೆ ಕೇಳಿ!`
      : language === 'hi'
        ? `नमस्ते ${user ? user.fullName : 'किसान भाई'}! 🌾 मैं आपका कृषि सहायक AI कृषि वैज्ञानिक हूँ।\n\nअपनी फसलों (जैसे धान, गेहूं, गन्ना, टमाटर), खाद की मात्रा, मिट्टी स्वास्थ्य (pH व NPK), मौसम पूर्वानुमान, मंडी भाव या सरकारी योजनाओं के बारे में कोई भी प्रश्न पूछें!`
        : `Hello ${user ? user.fullName : 'Farmer'}! 🌾 I am your AgriSahayak AI Agricultural Scientist.\n\nAsk me anything about crop suitability, stage-wise fertilizer management, soil testing (pH & NPK), live weather forecasts, APMC mandi rates, or government subsidies!`;

    setMessages(prev => {
      if (prev.length === 0) {
        return [
          {
            id: 'msg_welcome',
            role: 'assistant',
            content: greetingText,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ];
      }
      // Update only the welcome greeting in place so active chat history is never wiped
      if (prev[0]?.id === 'msg_welcome') {
        const updated = [...prev];
        updated[0] = { ...updated[0], content: greetingText };
        return updated;
      }
      return prev;
    });
  }, [language, user]);

  // Smooth scroll within chat container (prevents window scrolling)
  const scrollToBottom = useCallback(() => {
    if (chatScrollContainerRef.current) {
      chatScrollContainerRef.current.scrollTo({
        top: chatScrollContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading, scrollToBottom]);

  // Cleanup speech recognition on unmount
  useEffect(() => {
    return () => {
      if (serverRecorderRef.current) {
        try { serverRecorderRef.current.cancel(); } catch { }
        serverRecorderRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) { }
      }
      if (cancelSpeechRef.current) {
        try { cancelSpeechRef.current(); } catch { }
      }
      if (synthRef.current) {
        try {
          synthRef.current.cancel();
        } catch (e) { }
      }
    };
  }, []);

  const finishServerVoiceRecording = async () => {
    const rec = serverRecorderRef.current;
    if (!rec || stoppingRecorderRef.current) return;
    stoppingRecorderRef.current = true;
    serverRecorderRef.current = null;
    setMicState('PROCESSING');
    setMicError('');

    const voiceCode = voiceLang.startsWith('kn') ? 'kn' : voiceLang.startsWith('hi') ? 'hi' : 'en';
    try {
      const outcome = await finalizeAndTranscribeCapture({
        recorder: rec,
        language: voiceCode,
        uiLanguage: language,
        token
      });
      if (!outcome.ok) {
        setMicState('ERROR');
        setMicError(outcome.errorMessage);
        return;
      }
      setInputText(outcome.transcript);
      setMicState('IDLE');
      if (!isSubmittingRef.current && handleSendMessageRef.current) {
        await handleSendMessageRef.current(outcome.transcript, voiceCode);
      }
    } finally {
      stoppingRecorderRef.current = false;
    }
  };

  const finishRecorderRef = useRef(null);
  finishRecorderRef.current = finishServerVoiceRecording;

  const startCloudVoiceCapture = async () => {
    try {
      stopSpeaking();
      setMicError('');
      lastChatVoiceRef.current = '';
      stoppingRecorderRef.current = false;

      if (serverRecorderRef.current) {
        try { serverRecorderRef.current.cancel(); } catch { }
        serverRecorderRef.current = null;
      }

      const capture = await startServerVoiceCapture({
        onAutoStop: () => finishRecorderRef.current?.(),
        maxDurationMs: 18000
      });
      serverRecorderRef.current = capture;
      setMicState('LISTENING');
    } catch (err) {
      console.warn('Chat mic capture error:', err);
      setMicState('ERROR');
      setMicError(getMicCaptureErrorMessage(err, language));
    }
  };

  // Initialize and start Speech Recognition (with automatic MediaRecorder + Gemini audio failover)
  const startSpeechRecognition = () => {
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
      setMicState('ERROR');
      setMicError(
        language === 'kn'
          ? 'ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಬೆಂಬಲಿತವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಪ್ರಶ್ನೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ.'
          : language === 'hi'
            ? 'इस ब्राउज़र में वॉइस इनपुट समर्थित नहीं है। कृपया नीचे प्रश्न टाइप करें।'
            : 'Voice input is not supported in this browser. Please type your question.'
      );
      return;
    }

    // Stop ongoing speech
    stopSpeaking();

    // Clean previous instance if any
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (e) { }
    }

    setMicError('');
    lastChatVoiceRef.current = '';
    setMicState('LISTENING');
    let switchedToCloud = false;

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = voiceLang;

      recognition.onstart = () => {
        setMicState('LISTENING');
        setMicError('');
      };

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        if (transcript) {
          setInputText(transcript);
          lastChatVoiceRef.current = transcript;
        }
      };

      recognition.onerror = (event) => {
        console.warn('Speech recognition error event:', event.error);
        if ((event.error === 'network' || event.error === 'language-not-supported') && canRecordAudio()) {
          switchedToCloud = true;
          markPreferServerVoice();
          try { recognition.abort(); } catch { }
          startCloudVoiceCapture();
          return;
        }

        if (event.error === 'aborted') {
          setMicState('IDLE');
        } else {
          setMicState('ERROR');
          setMicError(getSpeechRecognitionErrorMessage(event.error, voiceLang, language));
        }
      };

      recognition.onend = () => {
        if (switchedToCloud) return;
        setMicState(prev => (prev === 'LISTENING' ? 'IDLE' : prev));
        const spoken = (lastChatVoiceRef.current || '').trim();
        lastChatVoiceRef.current = '';
        if (spoken && spoken.length >= 2 && !isSubmittingRef.current && handleSendMessageRef.current) {
          const voiceCode = voiceLang.startsWith('kn') ? 'kn' : voiceLang.startsWith('hi') ? 'hi' : 'en';
          handleSendMessageRef.current(spoken, voiceCode);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.warn('Failed to start speech recognition:', err);
      if (canRecordAudio()) {
        startCloudVoiceCapture();
        return;
      }
      setMicState('ERROR');
      setMicError(
        language === 'kn'
          ? 'ಮೈಕ್ರೊಫೋನ್ ಪ್ರಾರಂಭಿಸಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ.'
          : language === 'hi'
            ? 'माइक्रोफ़ोन शुरू करने में असमर्थ। कृपया सीधे अपना प्रश्न टाइप करें।'
            : 'Unable to initialize microphone. Please type your query directly.'
      );
    }
  };

  const stopSpeechRecognition = (cancelOnly = false) => {
    lastChatVoiceRef.current = '';
    if (serverRecorderRef.current) {
      if (cancelOnly === true) {
        try { serverRecorderRef.current.cancel(); } catch { }
        serverRecorderRef.current = null;
        setMicState('IDLE');
      } else {
        finishServerVoiceRecording();
      }
      return;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) { }
    }
    setMicState('IDLE');
  };

  const toggleListening = () => {
    if (micState === 'LISTENING') {
      stopSpeechRecognition(false);
    } else {
      startSpeechRecognition();
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setMicError(
        language === 'kn'
          ? 'ದಯವಿಟ್ಟು JPEG, PNG ಅಥವಾ WebP ಚಿತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ.'
          : language === 'hi'
            ? 'कृपया JPEG, PNG या WebP फ़ोटो चुनें।'
            : 'Please attach a JPEG, PNG, or WebP crop/soil photo.'
      );
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setMicError(
        language === 'kn'
          ? 'ಚಿತ್ರದ ಗಾತ್ರ 4 MB ಗಿಂತ ಕಡಿಮೆ ಇರಬೇಕು.'
          : language === 'hi'
            ? 'फ़ोटो का आकार 4 MB से कम होना चाहिए।'
            : 'Attached image must be smaller than 4 MB.'
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setMicError('');
      setSelectedImage({
        base64: dataUrl,
        type: file.type,
        name: file.name
      });
    };
    reader.readAsDataURL(file);
  };

  // Send Chat Message
  const handleSendMessage = async (customMessage, explicitLang = null) => {
    const textToSend = (customMessage ?? inputText).trim();
    const attachedImage = customMessage ? null : selectedImage;
    if ((!textToSend && !attachedImage) || loading || isSubmittingRef.current) return;

    isSubmittingRef.current = true;
    // Clear voice buffer before stopping mic to prevent onend double-submit
    lastChatVoiceRef.current = '';
    stopSpeechRecognition(true);
    stopSpeaking();

    const priorHistory = messages
      .filter(m => m.id !== 'msg_welcome' && !String(m.id || '').startsWith('err_') && m.content)
      .slice(-12)
      .map(m => ({ role: m.role, content: m.content }));

    const userDisplayText = textToSend || (
      language === 'kn'
        ? `[ಚಿತ್ರ ವಿಶ್ಲೇಷಣೆ: ${attachedImage?.name || 'crop_photo.jpg'}]`
        : language === 'hi'
          ? `[फ़ोटो विश्लेषण: ${attachedImage?.name || 'crop_photo.jpg'}]`
          : `[Crop / Soil Photo: ${attachedImage?.name || 'crop_photo.jpg'}]`
    );

    const userMessage = {
      id: 'usr_' + Date.now(),
      role: 'user',
      content: userDisplayText,
      imagePreview: attachedImage?.base64 || null,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    if (attachedImage) setSelectedImage(null);
    setLoading(true);
    setMicError('');

    const effectiveLang = explicitLang || language;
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
          message: textToSend,
          language: effectiveLang,
          conversationHistory: priorHistory,
          userContext: user || null,
          location: {
            district: activeDistrict,
            taluk: user?.taluk || '',
            state: activeState
          },
          ...(attachedImage ? {
            imageBase64: attachedImage.base64,
            imageType: attachedImage.type,
            imageName: attachedImage.name
          } : {})
        })
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `AI request failed (HTTP ${res.status})`);
      }

      const aiReplyText = data.reply?.text || (
        effectiveLang === 'kn'
          ? 'ಕ್ಷಮಿಸಿ, ಈ ಸಮಯದಲ್ಲಿ ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಪ್ರಕ್ರಿಯೆಗೊಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಪುನಃ ಕೇಳಿ.'
          : effectiveLang === 'hi'
            ? 'क्षमा करें, इस समय आपके प्रश्न का उत्तर देने में असमर्थ हूँ। कृपया पुनः प्रयास करें।'
            : "Sorry, I couldn't process your question right now. Please try again."
      );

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

      const aiMessage = {
        id: 'ai_' + Date.now(),
        role: 'assistant',
        content: aiReplyText,
        source: data.reply?.source || 'ai',
        model: data.reply?.model || '',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (err) {
      console.error('AI chat request error:', err);
      const detail = err?.name === 'AbortError'
        ? (effectiveLang === 'kn'
          ? 'ಸರ್ವರ್ ಪ್ರತಿಕ್ರಿಯೆ ತಡವಾಗಿದೆ. ದಯವಿಟ್ಟು ಪುನಃ ಪ್ರಯತ್ನಿಸಿ.'
          : effectiveLang === 'hi'
            ? 'सर्वर से उत्तर आने में समय लगा। कृपया पुनः प्रयास करें।'
            : 'The AI request timed out. Please retry your question.')
        : (err?.message && !err.message.startsWith('Failed to fetch')
          ? err.message
          : (effectiveLang === 'kn'
            ? 'ಕ್ಷಮಿಸಿ, ಸರ್ವರ್ ಸಂಪರ್ಕದಲ್ಲಿ ತಾತ್ಕಾಲಿಕ ದೋಷ ಕಂಡುಬಂದಿದೆ. ದಯವಿಟ್ಟು ಪುನಃ ಪ್ರಶ್ನೆಯನ್ನು ಕೇಳಿ.'
            : effectiveLang === 'hi'
              ? 'क्षमा करें, सर्वर कनेक्शन में अस्थायी समस्या आई है। कृपया पुनः प्रश्न पूछें।'
              : "Sorry, I couldn't connect to the AI server right now. Please check that the server is running and try again."));

      const errorMessage = {
        id: 'err_' + Date.now(),
        role: 'assistant',
        content: detail,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      clearTimeout(reqTimeout);
      setLoading(false);
      isSubmittingRef.current = false;
    }
  };

  handleSendMessageRef.current = handleSendMessage;

  // Text to Speech with voice matching, chunking, and automatic server MP3 failover
  const speakText = (text, index) => {
    if (!text) return;
    if (cancelSpeechRef.current) {
      try { cancelSpeechRef.current(); } catch { }
      cancelSpeechRef.current = null;
    }

    speakMultilingualText({
      synth: synthRef.current,
      text,
      preferredLang: language,
      onStart: () => {
        setIsSpeaking(true);
        setActiveSpeechIndex(index);
      },
      onEnd: () => {
        setIsSpeaking(false);
        setActiveSpeechIndex(null);
      },
      onError: () => {
        setIsSpeaking(false);
        setActiveSpeechIndex(null);
      },
      onNoVoice: (langTag) => {
        if (langTag === 'kn-IN') {
          setMicError(
            language === 'kn'
              ? 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ (TTS) ಪ್ಯಾಕ್ ಲಭ್ಯವಿಲ್ಲ. ಸ್ಪಷ್ಟ ಕನ್ನಡ ಧ್ವನಿಗಾಗಿ Microsoft Edge ಅಥವಾ Android Chrome ಬಳಸಿ.'
              : 'Kannada text-to-speech voice is not installed in this browser. Open in Microsoft Edge or Chrome on Android for Kannada audio.'
          );
        }
      }
    }).then((cancelFn) => {
      cancelSpeechRef.current = cancelFn;
    });
  };

  const stopSpeaking = () => {
    if (cancelSpeechRef.current) {
      try { cancelSpeechRef.current(); } catch { }
      cancelSpeechRef.current = null;
    }
    if (synthRef.current) {
      try {
        synthRef.current.cancel();
      } catch (e) { }
      setIsSpeaking(false);
      setActiveSpeechIndex(null);
    }
  };

  // Clear / Reset Chat (also clears persisted DB chat history if signed in)
  const clearChat = () => {
    stopSpeaking();
    stopSpeechRecognition(true);
    setInputText('');
    setMicError('');
    if (token) {
      apiFetch('/api/ai/history', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => { });
    }

    const greetingText = language === 'kn'
      ? `ಸಂಭಾಷಣೆಯನ್ನು ಮರುಹೊಂದಿಸಲಾಗಿದೆ. ನಿಮ್ಮ ಕೃಷಿ ಪ್ರಶ್ನೆಯನ್ನು ಕೇಳಿ!`
      : language === 'hi'
        ? `चैट रीसेट हो गई है। कृपया अपना कृषि प्रश्न पूछें!`
        : `Chat reset. Feel free to ask your farming questions!`;

    setMessages([
      {
        id: 'msg_welcome',
        role: 'assistant',
        content: greetingText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  // Dynamic Quick Suggestion Chips (from /api/ai/suggestions with offline fallback)
  const promptSuggestions = dynamicSuggestions.length > 0 ? dynamicSuggestions : (language === 'kn' ? [
    { label: "ಭತ್ತಕ್ಕೆ ಗೊಬ್ಬರ", query: "ಭತ್ತಕ್ಕೆ ಯಾವ ಗೊಬ್ಬರ ಹಾಕಬೇಕು?" },
    { label: "ಕಪ್ಪು ಮಣ್ಣಿಗೆ ಬೆಳೆ", query: "ಕಪ್ಪು ಮಣ್ಣಿಗೆ ಯಾವ ಬೆಳೆ ಸೂಕ್ತ?" },
    { label: "ಇಂದಿನ ಹವಾಮಾನ", query: "ಇಂದು ಮಳೆ ಬರುತ್ತಾ?" },
    { label: "ಮೆಕ್ಕೆಜೋಳ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ", query: "ಮೆಕ್ಕೆಜೋಳದ ಇಂದಿನ ಬೆಲೆ ಎಷ್ಟು?" },
    { label: "ಮಣ್ಣಿನ pH 8.2 ಬೆಳೆ", query: "ನನ್ನ ಮಣ್ಣಿನ pH 8.2 ಇದೆ, ಯಾವ ಬೆಳೆ ಸೂಕ್ತ?" },
    { label: "ಪಿಎಂ-ಕಿಸಾನ್ ಸಬ್ಸಿಡಿ", query: "ಪಿಎಂ-ಕಿಸಾನ್ ಯೋಜನೆಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸುವುದು ಹೇಗೆ?" }
  ] : language === 'hi' ? [
    { label: "धान में खाद", query: "धान की फसल में कौन सा खाद डालना चाहिए?" },
    { label: "काली मिट्टी की फसलें", query: "काली मिट्टी के लिए कौन सी फसलें उपयुक्त हैं?" },
    { label: "आज का मौसम", query: "क्या आज बारिश होगी?" },
    { label: "मक्का मंडी भाव", query: "आज मक्के का मंडी भाव क्या है?" },
    { label: "मिट्टी pH 8.2 की फसलें", query: "मेरी मिट्टी का pH 8.2 है, कौन सी फसल सही रहेगी?" },
    { label: "पीएम-किसान योजना", query: "पीएम-किसान योजना में आवेदन कैसे करें?" }
  ] : language === 'en' ? [
    { label: "Fertilizer for Rice", query: "What fertilizer should I use for rice?" },
    { label: "Black Soil Crops", query: "What crop should I grow in black soil?" },
    { label: "Today's Weather", query: "Will it rain today?" },
    { label: "Maize Market Price", query: "Today maize price in my district?" },
    { label: "Soil pH 8.2 Crops", query: "My soil pH is 8.2. Which crops are suitable?" },
    { label: "PM-KISAN Subsidy", query: "How to apply for PM-KISAN subsidy?" }
  ] : [
    { label: "Fertilizer for Rice", query: "What fertilizer should I use for rice?" },
    { label: "Black Soil Crops", query: "What crop should I grow in black soil?" }
  ]);

  return (
    <div
      className="ai-assistant-page"
      style={{
        maxWidth: '920px',
        margin: '0 auto',
        width: '100%',
        overflowX: 'hidden'
      }}
    >
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1rem',
          flexWrap: 'wrap',
          gap: '0.75rem'
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.45rem', display: 'flex', alignItems: 'center', gap: '0.6rem', margin: 0 }}>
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
              <Bot size={22} />
            </div>
            <span>{t('ai.title', 'AI Agricultural Assistant')}</span>
          </h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.2rem', marginBottom: 0 }}>
            {t('ai.subtitle', 'Your 24/7 intelligent farming scientist for crop, weather & pest guidance')}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          {/* AI Status Badge */}
          {aiStatus?.engine === 'gemini' || (aiStatus?.gemini?.configured && aiStatus?.gemini?.authenticated) ? (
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
              title="Google Gemini AI Primary Engine Active"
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
                backgroundColor: aiStatus?.gemini?.error ? 'rgba(217, 119, 6, 0.12)' : 'rgba(22, 163, 74, 0.12)',
                color: aiStatus?.gemini?.error ? '#b45309' : '#15803d',
                border: aiStatus?.gemini?.error ? '1px solid rgba(217, 119, 6, 0.35)' : '1px solid rgba(22, 163, 74, 0.3)',
                padding: '0.25rem 0.55rem',
                borderRadius: '999px',
                fontWeight: 600
              }}
              title={aiStatus?.gemini?.diagnosticHint || 'Verified ICAR Agronomy Engine Fallback Active'}
            >
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: aiStatus?.gemini?.error ? '#d97706' : '#16a34a', display: 'inline-block' }} />
              {aiStatus?.gemini?.error === 'INVALID_API_KEY'
                ? 'Gemini Key Invalid — ICAR Engine Active'
                : aiStatus?.gemini?.error === 'NO_KEY'
                  ? 'Gemini Key Missing — ICAR Engine Active'
                  : 'Agronomic Expert AI Active'}
            </span>
          )}

          <span className="badge badge-green" style={{ fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <MapPin size={12} /> {activeDistrict ? `${getBilingualName(activeDistrict, language)}, ${getBilingualName(activeState, language)}` : t('common.allIndia', 'All India')}
          </span>

          <button
            type="button"
            onClick={clearChat}
            className="btn btn-secondary btn-sm"
            title={language === 'kn' ? 'ಚಾಟ್ ಮರುಹೊಂದಿಸಿ' : language === 'hi' ? 'चैट रीसेट करें' : 'Reset Chat'}
            style={{ borderRadius: 'var(--radius-full)' }}
          >
            <RefreshCcw size={14} />
            <span>{language === 'kn' ? 'ಮರುಹೊಂದಿಸಿ' : language === 'hi' ? 'रीसेट करें' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {/* Main Chat Box Container */}
      <div
        className="card"
        style={{
          padding: 0,
          overflow: 'hidden',
          height: '68vh',
          minHeight: '480px',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-md)',
          border: '1px solid var(--border-glass)',
          background: 'var(--bg-surface)'
        }}
      >
        {/* Messages Feed */}
        <div
          ref={chatScrollContainerRef}
          style={{
            flex: 1,
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: '1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            background: 'linear-gradient(180deg, #fdfdfd 0%, #f8faf9 100%)'
          }}
        >
          {messages.map((msg, index) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id || index}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.65rem',
                  alignSelf: isUser ? 'flex-end' : 'flex-start',
                  maxWidth: '88%',
                  width: 'fit-content'
                }}
              >
                {!isUser && (
                  <div
                    style={{
                      background: 'linear-gradient(135deg, #16a34a, #15803d)',
                      color: 'white',
                      width: '34px',
                      height: '34px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)',
                      marginTop: '2px'
                    }}
                  >
                    <Bot size={18} />
                  </div>
                )}

                <div
                  style={{
                    background: isUser
                      ? 'linear-gradient(135deg, var(--primary-700), var(--primary-800))'
                      : '#ffffff',
                    color: isUser ? '#ffffff' : 'var(--text-main)',
                    border: isUser ? 'none' : '1px solid rgba(22, 101, 52, 0.14)',
                    borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                    padding: '0.9rem 1.15rem',
                    boxShadow: isUser ? '0 3px 8px rgba(22, 101, 52, 0.2)' : '0 2px 8px rgba(0,0,0,0.04)',
                    position: 'relative',
                    wordBreak: 'break-word',
                    overflowWrap: 'anywhere',
                    maxWidth: '100%'
                  }}
                >
                  {isUser ? (
                    <div>
                      {msg.imagePreview && (
                        <img
                          src={msg.imagePreview}
                          alt="Attached crop or soil"
                          style={{
                            maxWidth: '220px',
                            maxHeight: '160px',
                            borderRadius: '10px',
                            marginBottom: '0.45rem',
                            display: 'block',
                            objectFit: 'cover'
                          }}
                        />
                      )}
                      <p style={{ fontSize: '0.92rem', lineHeight: 1.5, margin: 0, whiteSpace: 'pre-wrap' }}>
                        {msg.content}
                      </p>
                    </div>
                  ) : (
                    <FormattedMessage text={msg.content} />
                  )}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      marginTop: '0.5rem',
                      fontSize: '0.73rem',
                      opacity: isUser ? 0.85 : 0.72,
                      borderTop: isUser ? 'none' : '1px solid rgba(0,0,0,0.05)',
                      paddingTop: '0.3rem'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <span>{msg.timestamp}</span>
                      {!isUser && msg.source === 'gemini' && (
                        <span style={{ color: '#0284c7', fontWeight: 700 }}>
                          • Gemini AI
                        </span>
                      )}
                      {!isUser && msg.source && msg.source.includes('agronomy') && (
                        <span style={{ color: 'var(--primary-700)', fontWeight: 700 }}>
                          • ICAR Engine
                        </span>
                      )}
                    </div>

                    {!isUser && (
                      <button
                        type="button"
                        onClick={() => activeSpeechIndex === index ? stopSpeaking() : speakText(msg.content, index)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: activeSpeechIndex === index ? 'var(--danger)' : 'var(--primary-700)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          cursor: 'pointer',
                          fontWeight: 600
                        }}
                        title={activeSpeechIndex === index ? t('ai.stopSpeaking', 'Stop Audio') : t('ai.readAloud', 'Listen to Answer')}
                      >
                        {activeSpeechIndex === index ? <VolumeX size={14} /> : <Volume2 size={14} />}
                        <span>{activeSpeechIndex === index ? 'Stop' : 'Listen'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {isUser && (
                  <div
                    style={{
                      background: 'var(--primary-100)',
                      color: 'var(--primary-800)',
                      width: '34px',
                      height: '34px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '2px'
                    }}
                  >
                    <User size={18} />
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                color: 'var(--primary-800)',
                fontSize: '0.88rem',
                padding: '0.5rem 1rem',
                background: 'rgba(240, 253, 244, 0.9)',
                borderRadius: 'var(--radius-lg)',
                width: 'fit-content',
                border: '1px solid var(--primary-200)'
              }}
            >
              <div style={{ animation: 'spin 1.2s linear infinite', display: 'inline-block' }}>🌱</div>
              <span>
                {language === 'kn'
                  ? 'ಕೃಷಿಸಹಾಯಕ AI ಉತ್ತರಿಸುತ್ತಿದೆ...'
                  : language === 'hi'
                    ? 'कृषि सहायक AI आपके प्रश्न का विश्लेषण कर रहा है...'
                    : 'AgriSahayak AI is analyzing your farming query...'}
              </span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {(micState === 'LISTENING' || micState === 'PROCESSING') && (
          <div
            style={{
              padding: '0.6rem 1rem',
              background: micState === 'PROCESSING'
                ? 'linear-gradient(135deg, #dcfce7, #bbf7d0)'
                : 'linear-gradient(135deg, #fee2e2, #fecaca)',
              borderTop: micState === 'PROCESSING' ? '1px solid #4ade80' : '1px solid #f87171',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              color: micState === 'PROCESSING' ? '#14532d' : '#991b1b',
              fontSize: '0.84rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  background: micState === 'PROCESSING' ? '#16a34a' : '#dc2626',
                  display: 'inline-block',
                  animation: 'pulse 1s infinite'
                }}
              />
              <strong>
                {micState === 'PROCESSING'
                  ? (language === 'kn'
                    ? 'ಧ್ವನಿಯನ್ನು ಪಠ್ಯಕ್ಕೆ ಪರಿವರ್ತಿಸಲಾಗುತ್ತಿದೆ...'
                    : language === 'hi'
                      ? 'आवाज़ को टेक्स्ट में बदला जा रहा है...'
                      : 'Transcribing your voice query...')
                  : (language === 'kn'
                    ? 'ಆಲಿಸಲಾಗುತ್ತಿದೆ... ನಿಮ್ಮ ಕೃಷಿ ಪ್ರಶ್ನೆಯನ್ನು ಮಾತನಾಡಿ'
                    : language === 'hi'
                      ? 'सुन रहा है... अभी अपना कृषि प्रश्न बोलें'
                      : 'Listening... Speak your farm question now')}
              </strong>
              <span style={{ fontSize: '0.75rem', opacity: 0.85 }}>({voiceLang})</span>
            </div>
            {micState === 'LISTENING' && (
              <button
                type="button"
                onClick={() => stopSpeechRecognition(false)}
                className="btn btn-danger btn-sm"
                style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
              >
                {language === 'kn' ? 'ನಿಲ್ಲಿಸಿ' : language === 'hi' ? 'रोकें' : 'Stop'}
              </button>
            )}
          </div>
        )}

        {/* Microphone Error Banner */}
        {micError && (
          <div
            style={{
              padding: '0.6rem 1rem',
              background: '#fff7ed',
              borderTop: '1px solid #fdba74',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              color: '#9a3412',
              fontSize: '0.82rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{micError}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setMicError('');
                startSpeechRecognition();
              }}
              className="btn btn-secondary btn-sm"
              style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem' }}
            >
              <span>{language === 'kn' ? 'ಮರುಪ್ರಯತ್ನಿಸಿ' : language === 'hi' ? 'पुनः प्रयास' : 'Retry'}</span>
            </button>
          </div>
        )}

        {/* Suggested Quick Question Chips */}
        <div
          style={{
            padding: '0.5rem 0.85rem',
            background: '#ffffff',
            borderTop: '1px solid var(--border-glass)',
            display: 'flex',
            gap: '0.45rem',
            overflowX: 'auto',
            scrollbarWidth: 'none',
            WebkitOverflowScrolling: 'touch'
          }}
        >
          {promptSuggestions.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(item.query)}
              className="btn btn-secondary btn-sm"
              style={{
                fontSize: '0.78rem',
                whiteSpace: 'nowrap',
                borderRadius: 'var(--radius-full)',
                padding: '0.35rem 0.75rem',
                background: '#f8faf9',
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

        {/* Chat Input & Voice Toolbar */}
        <div
          style={{
            padding: '0.75rem 1rem',
            background: '#ffffff',
            borderTop: '1px solid var(--border-glass)'
          }}
        >
          {selectedImage && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem', padding: '0.4rem 0.65rem', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 'var(--radius-md)', width: 'fit-content' }}>
              <img
                src={selectedImage.base64}
                alt="Selected upload"
                style={{ width: '36px', height: '36px', borderRadius: '6px', objectFit: 'cover' }}
              />
              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--primary-900)', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {selectedImage.name}
              </span>
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                aria-label="Remove attached photo"
                style={{ background: 'none', border: 'none', color: '#b91c1c', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
              >
                <X size={15} />
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%' }}
          >
            <input
              ref={imageInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageSelect}
              style={{ display: 'none' }}
            />

            {/* Attach Crop / Leaf / Soil Image */}
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              disabled={loading}
              className="btn btn-secondary btn-sm"
              style={{
                borderRadius: 'var(--radius-full)',
                padding: '0.65rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#f3f4f6',
                color: 'var(--primary-800)',
                border: '1px solid var(--border-subtle)'
              }}
              title={language === 'kn' ? 'ಬೆಳೆ/ಮಣ್ಣಿನ ಫೋಟೋ ಲಗತ್ತಿಸಿ' : language === 'hi' ? 'फसल या मिट्टी की फ़ोटो जोड़ें' : 'Attach crop or soil photo'}
              aria-label="Attach photo"
            >
              <ImagePlus size={18} />
            </button>

            {/* Voice Input Button */}
            <button
              type="button"
              onClick={toggleListening}
              disabled={micState === 'PROCESSING' || loading}
              className={`btn btn-sm ${micState === 'LISTENING' ? 'btn-danger' : 'btn-secondary'}`}
              style={{
                borderRadius: 'var(--radius-full)',
                padding: '0.65rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: micState === 'LISTENING' ? 'var(--danger)' : '#f3f4f6',
                color: micState === 'LISTENING' ? 'white' : 'var(--primary-800)',
                border: micState === 'LISTENING' ? 'none' : '1px solid var(--border-subtle)',
                boxShadow: micState === 'LISTENING' ? '0 0 0 4px rgba(239, 68, 68, 0.25)' : 'none',
                transition: 'all 0.2s ease'
              }}
              title={
                micState === 'LISTENING'
                  ? (language === 'kn' ? 'ಧ್ವನಿ ನಿಲ್ಲಿಸಿ' : language === 'hi' ? 'माइक्रोफ़ोन बंद करें' : 'Stop Microphone')
                  : (language === 'kn' ? 'ಧ್ವನಿ ಮೂಲಕ ಪ್ರಶ್ನೆ ಕೇಳಿ (ಮೈಕ್ರೊಫೋನ್)' : language === 'hi' ? 'आवाज़ से प्रश्न पूछें (माइक्रोफ़ोन)' : 'Voice Input (Microphone)')
              }
              aria-label="Voice input button"
            >
              {micState === 'LISTENING' ? <MicOff size={18} /> : <Mic size={18} />}
            </button>

            {/* Voice Language Switcher */}
            <select
              value={voiceLang}
              onChange={(e) => setVoiceLang(e.target.value)}
              style={{
                fontSize: '0.74rem',
                padding: '0.4rem 0.5rem',
                borderRadius: 'var(--radius-md)',
                background: '#f9fafb',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
                cursor: 'pointer'
              }}
              title="Speech recognition language"
            >
              <option value="kn-IN">ಕನ್ನಡ (kn-IN)</option>
              <option value="hi-IN">हिन्दी (hi-IN)</option>
              <option value="en-IN">English (en-IN)</option>
            </select>

            {/* Question Text Input */}
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={t('ai.placeholder', "Ask in English or ಕನ್ನಡ (e.g. 'What fertilizer should I use for rice?')...")}
              style={{
                flex: 1,
                padding: '0.65rem 0.95rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.92rem'
              }}
              disabled={loading}
            />

            {/* Send Button */}
            <button
              type="submit"
              disabled={loading || (!inputText.trim() && !selectedImage)}
              className="btn btn-primary"
              style={{
                padding: '0.65rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontWeight: 600
              }}
            >
              <Send size={16} />
              <span>{t('ai.send', 'Send')}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
