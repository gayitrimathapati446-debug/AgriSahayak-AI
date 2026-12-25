import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, Upload, RefreshCcw, Sparkles, AlertTriangle, Image as ImageIcon, ShieldAlert, SwitchCamera, Volume2, VolumeX } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/apiClient';
import { formatBilingual, getBilingualName } from '../utils/bilingual';
import { classifyAndValidateSoilImage } from '../utils/soilImageClassifier';
import {
  isEmergencyAlertMuted,
  setEmergencyAlertMuted,
  unlockEmergencyAudio,
  playEmergencyAlert,
  stopEmergencyAlert
} from '../utils/emergencyAlertSound';

export default function SoilCameraPage() {
  const { t, language } = useI18n();
  const { token } = useAuth();

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState('environment'); // Default to REAR camera for soil photography
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [assessment, setAssessment] = useState(null);
  const [validationError, setValidationError] = useState(null);
  const [cameraError, setCameraError] = useState('');
  const [alertMuted, setAlertMuted] = useState(() => isEmergencyAlertMuted());
  const [soundStatus, setSoundStatus] = useState('idle'); // 'idle' | 'playing' | 'played' | 'muted' | 'blocked'

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  const triggerEmergencyFeedback = useCallback(async (force = false) => {
    if (!force && isEmergencyAlertMuted()) {
      setSoundStatus('muted');
      return;
    }
    setSoundStatus('playing');
    const result = await playEmergencyAlert({
      force,
      onEnded: () => setSoundStatus('played')
    });
    if (result.muted) {
      setSoundStatus('muted');
    } else if (result.blocked) {
      setSoundStatus('blocked');
    } else if (!result.played && !result.skipped) {
      setSoundStatus('idle');
    }
  }, []);

  const toggleMute = async () => {
    const nextMuted = !alertMuted;
    setEmergencyAlertMuted(nextMuted);
    setAlertMuted(nextMuted);
    if (nextMuted) {
      setSoundStatus('muted');
    } else {
      await unlockEmergencyAudio();
      setSoundStatus('idle');
    }
  };

  const handleReplayAlertSound = async () => {
    await unlockEmergencyAudio();
    if (alertMuted) {
      setEmergencyAlertMuted(false);
      setAlertMuted(false);
    }
    await triggerEmergencyFeedback(true);
  };

  const startCamera = async (requestedMode = 'environment') => {
    unlockEmergencyAudio();
    stopEmergencyAlert();
    const mode = requestedMode === 'user' || requestedMode === 'environment' ? requestedMode : 'environment';
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Live camera requires HTTPS or localhost. Please upload a soil photo from your device.');
      setCameraActive(false);
      return;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { exact: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false
        });
      } catch {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false
          });
        }
      }

      streamRef.current = stream;
      setFacingMode(mode);
      setCameraActive(true);
    } catch (err) {
      console.warn('Camera access error:', err);
      setCameraError('Camera access denied or unavailable. Please upload a photo from your device.');
      setCameraActive(false);
    }
  };

  // Bind MediaStream AFTER <video ref={videoRef}> mounts in the DOM
  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play?.().catch(() => {});
    }
  }, [cameraActive, facingMode]);

  const toggleCamera = () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    startCamera(nextMode);
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
      stopEmergencyAlert();
    };
  }, []);

  const capturePhoto = () => {
    unlockEmergencyAudio();
    stopEmergencyAlert();
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setImagePreview(dataUrl);
    setAssessment(null);
    setValidationError(null);
    setSoundStatus(alertMuted ? 'muted' : 'idle');
    stopCamera();
  };

  const rejectWithEmergency = async (errorPayload) => {
    setAssessment(null);
    setValidationError(errorPayload);
    await triggerEmergencyFeedback(false);
  };

  const handleFileUpload = (e) => {
    unlockEmergencyAudio();
    stopEmergencyAlert();
    const file = e.target.files?.[0];
    if (!file) {
      if (e.target) e.target.value = '';
      return;
    }

    if (file.size === 0) {
      rejectWithEmergency({
        errorCode: 'EMPTY_IMAGE',
        messageEn: 'Empty image file detected (0 bytes). Please capture or upload a genuine agricultural soil photograph.',
        messageKn: 'ಖಾಲಿ ಚಿತ್ರ ಫೈಲ್ ಪತ್ತೆಯಾಗಿದೆ (0 ಬೈಟ್ಸ್). ದಯವಿಟ್ಟು ನಿಜವಾದ ಕೃಷಿ ಮಣ್ಣಿನ ಛಾಯಾಚಿತ್ರವನ್ನು ಸೆರೆಹಿಡಿಯಿರಿ ಅಥವಾ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.',
        messageHi: 'खाली छवि फ़ाइल मिली (0 बाइट्स)। कृपया वास्तविक कृषि मिट्टी की तस्वीर कैप्चर करें या अपलोड करें।'
      });
      if (e.target) e.target.value = '';
      return;
    }

    if (!file.type || !file.type.startsWith('image/')) {
      rejectWithEmergency({
        errorCode: 'INVALID_FILE_TYPE',
        messageEn: 'Invalid file type. Please upload a valid agricultural soil image (JPEG, PNG, or WebP).',
        messageKn: 'ಅಮಾನ್ಯ ಫೈಲ್ ಪ್ರಕಾರ. ದಯವಿಟ್ಟು ಮಾನ್ಯ ಕೃಷಿ ಮಣ್ಣಿನ ಚಿತ್ರವನ್ನು (JPEG, PNG, WebP) ಅಪ್ಲೋಡ್ ಮಾಡಿ.',
        messageHi: 'अमान्य फ़ाइल प्रकार। कृपया एक मान्य कृषि मिट्टी छवि फ़ाइल (JPEG, PNG, या WebP) अपलोड करें।'
      });
      if (e.target) e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      rejectWithEmergency({
        errorCode: 'EMPTY_IMAGE',
        messageEn: 'Unable to read the uploaded file. Please upload a clear agricultural soil photograph.',
        messageKn: 'ಅಪ್‌ಲೋಡ್ ಮಾಡಿದ ಫೈಲ್ ಓದಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.',
        messageHi: 'अपलोड की गई फ़ाइल पढ़ी नहीं जा सकी। कृपया मिट्टी की स्पष्ट तस्वीर अपलोड करें।'
      });
    };
    reader.onload = (event) => {
      const rawDataUrl = event.target.result;
      if (typeof rawDataUrl !== 'string' || rawDataUrl.length < 32) {
        rejectWithEmergency({
          errorCode: 'EMPTY_IMAGE',
          messageEn: 'Empty or corrupted image upload. Please upload a genuine agricultural soil photograph.',
          messageKn: 'ಖಾಲಿ ಅಥವಾ ಹಾನಿಗೊಳಗಾದ ಚಿತ್ರ. ದಯವಿಟ್ಟು ನಿಜವಾದ ಕೃಷಿ ಮಣ್ಣಿನ ಚಿತ್ರವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.',
          messageHi: 'खाली या खराब छवि अपलोड। कृपया वास्तविक कृषि मिट्टी की तस्वीर अपलोड करें।'
        });
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxDim = 1280;
        if (img.width <= maxDim && img.height <= maxDim && file.size <= 1.2 * 1024 * 1024) {
          setImagePreview(rawDataUrl);
          setAssessment(null);
          setValidationError(null);
          setSoundStatus(alertMuted ? 'muted' : 'idle');
          return;
        }
        const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setImagePreview(canvas.toDataURL('image/jpeg', 0.85));
        setAssessment(null);
        setValidationError(null);
        setSoundStatus(alertMuted ? 'muted' : 'idle');
      };
      img.onerror = () => {
        setImagePreview(null);
        rejectWithEmergency({
          errorCode: 'INVALID_IMAGE_DATA',
          messageEn: 'Corrupted or unreadable image file. Please capture or upload a genuine agricultural soil photograph.',
          messageKn: 'ಹಾನಿಗೊಳಗಾದ ಅಥವಾ ಓದಲಾಗದ ಚಿತ್ರ. ದಯವಿಟ್ಟು ನಿಜವಾದ ಕೃಷಿ ಮಣ್ಣಿನ ಛಾಯಾಚಿತ್ರವನ್ನು ಸೆರೆಹಿಡಿಯಿರಿ ಅಥವಾ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.',
          messageHi: 'खराब या अपठनीय छवि फ़ाइल। कृपया वास्तविक कृषि मिट्टी की तस्वीर कैप्चर करें या अपलोड करें।'
        });
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);

    if (e.target) {
      e.target.value = '';
    }
  };

  const handleAnalyzeImage = async () => {
    await unlockEmergencyAudio();
    if (!imagePreview) {
      await rejectWithEmergency({
        errorCode: 'EMPTY_IMAGE',
        messageEn: 'No soil image selected. Please capture or upload a genuine agricultural soil photograph.',
        messageKn: 'ಯಾವುದೇ ಮಣ್ಣಿನ ಚಿತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಜವಾದ ಕೃಷಿ ಮಣ್ಣಿನ ಚಿತ್ರವನ್ನು ಸೆರೆಹಿಡಿಯಿರಿ ಅಥವಾ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.',
        messageHi: 'कोई मिट्टी की छवि नहीं चुनी गई है। कृपया वास्तविक कृषि मिट्टी की तस्वीर कैप्चर करें या अपलोड करें।'
      });
      return;
    }

    setLoading(true);
    setAssessment(null);
    setValidationError(null);
    setSoundStatus(alertMuted ? 'muted' : 'idle');

    try {
      // Step 1: Run repaired client-side MobileNet + Munsell CV classifier
      const validation = await classifyAndValidateSoilImage(imagePreview);

      if (!validation.isValidSoil) {
        // Strict gate: NEVER send rejected images (tiles, marble, concrete floors, walls,
        // foliage, random objects, blurry, dark, empty, etc.) to backend soil analysis or Gemini.
        await rejectWithEmergency({
          errorCode: validation.errorCode,
          reason: validation.reason,
          messageEn: validation.messageEn,
          messageKn: validation.messageKn,
          messageHi: validation.messageHi
        });
        setLoading(false);
        return;
      }

      // Step 2: Only verified genuine soil images continue to backend validation & Gemini analysis
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await apiFetch('/api/soil/camera-analyze', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          imageBase64: imagePreview,
          clientValidation: validation,
          clientAssessment: validation.assessment || null
        })
      });

      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && data.isSoil) {
        // Valid soil image: NO emergency sound, NO emergency warning
        stopEmergencyAlert();
        setAssessment(data.assessment);
        setValidationError(null);
        setSoundStatus(alertMuted ? 'muted' : 'idle');
      } else {
        await rejectWithEmergency({
          errorCode: data?.errorCode || validation.errorCode || `HTTP_${res.status}`,
          reason: data?.classification?.reason || validation.reason,
          messageEn: data?.messageEn || data?.message || validation.messageEn || `Image upload/analysis failed (HTTP ${res.status}).`,
          messageKn: data?.messageKn || validation.messageKn || 'ಚಿತ್ರ ವಿಶ್ಲೇಷಣೆ ವಿಫಲವಾಗಿದೆ. ದಯವಿಟ್ಟು ಚಿಕ್ಕ ಮತ್ತು ಸ್ಪಷ್ಟ ಮಣ್ಣಿನ ಚಿತ್ರವನ್ನು ಪ್ರಯತ್ನಿಸಿ.',
          messageHi: data?.messageHi || validation.messageHi || `छवि विश्लेषण विफल रहा (HTTP ${res.status})। कृपया छोटी और स्पष्ट मिट्टी की फोटो का प्रयास करें।`
        });
      }
    } catch (err) {
      console.error('Image analysis error:', err);
      await rejectWithEmergency({
        errorCode: 'PROCESSING_ERROR',
        messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
        messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
        messageHi: 'अमान्य चित्र। मिट्टी नहीं मिली। मृदा विश्लेषण व फसल सुझाव के लिए कृपया स्पष्ट मिट्टी की फोटो अपलोड करें।'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    stopCamera();
    stopEmergencyAlert();
    setImagePreview(null);
    setAssessment(null);
    setValidationError(null);
    setCameraError('');
    setSoundStatus(alertMuted ? 'muted' : 'idle');
  };

  const handleRetryCamera = () => {
    setImagePreview(null);
    setAssessment(null);
    setValidationError(null);
    setSoundStatus(alertMuted ? 'muted' : 'idle');
    startCamera('environment');
  };

  const handleUploadAnother = () => {
    unlockEmergencyAudio();
    stopCamera();
    stopEmergencyAlert();
    setValidationError(null);
    setAssessment(null);
    setSoundStatus(alertMuted ? 'muted' : 'idle');
    fileInputRef.current?.click();
  };

  const disclaimerText = language === 'kn'
    ? assessment?.disclaimerKn || t('soilCamera.disclaimer', 'Image assessment is indicative only. Lab testing is required for exact NPK.')
    : language === 'hi'
      ? assessment?.disclaimerHi || t('soilCamera.disclaimer', 'Image assessment is indicative only. Lab testing is required for exact NPK.')
      : assessment?.disclaimerEn || t('soilCamera.disclaimer', 'Image assessment is indicative only. Lab testing is required for exact NPK.');

  const soundIndicatorText = soundStatus === 'playing'
    ? (language === 'kn' ? 'ತುರ್ತು ಎಚ್ಚರಿಕೆ ಶಬ್ದ ಚಾಲನೆಯಲ್ಲಿದೆ (3 ಬೀಪ್ಸ್)...' : language === 'hi' ? 'आपातकालीन चेतावनी ध्वनि बज रही है (3 बीप)...' : 'Playing 3 emergency warning beeps...')
    : soundStatus === 'muted' || alertMuted
      ? (language === 'kn' ? 'ಎಚ್ಚರಿಕೆ ಶಬ್ದ ಮ್ಯೂಟ್ ಆಗಿದೆ' : language === 'hi' ? 'चेतावनी ध्वनि म्यूट है' : 'Alert sound muted')
      : soundStatus === 'blocked'
        ? (language === 'kn' ? 'ಬ್ರೌಸರ್ ಶಬ್ದವನ್ನು ನಿರ್ಬಂಧಿಸಿದೆ — ಮರುಪ್ಲೇ ಟ್ಯಾಪ್ ಮಾಡಿ' : language === 'hi' ? 'ब्राउज़र ने ध्वनि रोकी — रीप्ले दबाएं' : 'Browser blocked audio — tap Replay Sound')
        : soundStatus === 'played'
          ? (language === 'kn' ? 'ತುರ್ತು ಎಚ್ಚರಿಕೆ ಶಬ್ದ ಪ್ಲೇ ಆಗಿದೆ (3 ಬೀಪ್ಸ್)' : language === 'hi' ? 'आपातकालीन चेतावनी ध्वनि बजी (3 बीप)' : 'Emergency warning sound played (3 beeps)')
          : (language === 'kn' ? 'ಎಚ್ಚರಿಕೆ ಶಬ್ದ ಸಿದ್ಧವಾಗಿದೆ' : language === 'hi' ? 'चेतावनी ध्वनि सक्रिय है' : 'Emergency alert sound active');

  return (
    <div className="soil-camera-page">
      {/* Always-mounted file input so Upload Another Image works from any state */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept="image/*"
        style={{ display: 'none' }}
      />

      {/* Page Header */}
      <div style={{ marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Camera size={28} className="text-emerald-700" />
            <span>{t('soilCamera.title', 'Soil Camera Assistant')}</span>
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            {t('soilCamera.subtitle', 'Instant visual assessment of soil color spectrum, texture & moisture')}
          </p>
        </div>
        <button
          type="button"
          onClick={toggleMute}
          className="btn btn-secondary btn-sm"
          aria-pressed={alertMuted}
          title={alertMuted ? 'Unmute emergency alert sound' : 'Mute emergency alert sound'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            borderColor: alertMuted ? '#d1d5db' : '#fca5a5',
            color: alertMuted ? '#4b5563' : '#991b1b',
            background: alertMuted ? '#f9fafb' : '#fef2f2'
          }}
        >
          {alertMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          <span>
            {alertMuted
              ? (language === 'kn' ? 'ಶಬ್ದ ಅನ್‌ಮ್ಯೂಟ್ ಮಾಡಿ' : language === 'hi' ? 'अलर्ट ध्वनि चालू करें' : 'Unmute Alert Sound')
              : (language === 'kn' ? 'ಶಬ್ದ ಮ್ಯೂಟ್ ಮಾಡಿ' : language === 'hi' ? 'अलर्ट ध्वनि म्यूट करें' : 'Mute Alert Sound')}
          </span>
        </button>
      </div>

      {/* Prominent Scientific Notice */}
      <div className="alert-bar alert-bar-yellow" style={{ fontSize: '0.88rem', marginBottom: '1.5rem' }}>
        <ShieldAlert size={20} style={{ flexShrink: 0 }} />
        <div>
          <strong>{t('soilCamera.disclaimerTitle', 'Scientific Laboratory Notice')}: </strong>
          {t('soilCamera.disclaimer', 'Image-based visual assessment is indicative only based on superficial color spectrum and surface texture. Laboratory testing is required for exact quantitative parameters.')}
        </div>
      </div>

      <div className="grid-2" style={{ gap: '1.5rem', alignItems: 'flex-start' }}>
        {/* Camera / Upload Section */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '1.1rem', margin: 0 }}>
              {t('soilCamera.preview', 'Soil Capture & Upload')}
            </h3>
            {imagePreview && (
              <button onClick={handleReset} className="btn btn-secondary btn-sm">
                <RefreshCcw size={14} />
                <span>{t('soilCamera.retake', 'Reset')}</span>
              </button>
            )}
          </div>

          {cameraError && (
            <div className="alert-bar alert-bar-orange" style={{ fontSize: '0.85rem', padding: '0.75rem', marginBottom: '1rem' }}>
              {cameraError}
            </div>
          )}

          {/* Live Video Stream */}
          {cameraActive && (
            <div style={{ position: 'relative', borderRadius: 'var(--radius-lg)', overflow: 'hidden', background: '#000', marginBottom: '1rem' }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{
                  width: '100%',
                  height: '280px',
                  objectFit: 'cover',
                  transform: facingMode === 'user' ? 'scaleX(-1)' : 'none'
                }}
              />
              <div style={{ position: 'absolute', top: '0.75rem', right: '0.75rem' }}>
                <span className="badge badge-green" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: 'rgba(0,0,0,0.6)', color: '#fff', border: '1px solid rgba(255,255,255,0.2)' }}>
                  {facingMode === 'user' ? t('soilCamera.frontCamera', 'Front Camera') : t('soilCamera.backCamera', 'Rear Camera')}
                </span>
              </div>
              <div style={{ position: 'absolute', bottom: '1rem', left: 0, right: 0, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '0.75rem', padding: '0 0.5rem' }}>
                <button
                  type="button"
                  onClick={toggleCamera}
                  className="btn btn-secondary"
                  title={t('soilCamera.switchCamera', 'Switch Camera')}
                  style={{ borderRadius: 'var(--radius-full)', background: 'rgba(255, 255, 255, 0.9)', backdropFilter: 'blur(4px)' }}
                >
                  <SwitchCamera size={18} />
                  <span>{t('soilCamera.switchCamera', 'Switch Camera')}</span>
                </button>
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="btn btn-accent"
                  style={{ borderRadius: 'var(--radius-full)', padding: '0.6rem 1.4rem', fontWeight: 700 }}
                >
                  <Camera size={18} />
                  <span>{t('soilCamera.capture', 'Capture Photo')}</span>
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="btn btn-secondary"
                  style={{ borderRadius: 'var(--radius-full)', background: 'rgba(255, 255, 255, 0.9)' }}
                >
                  {t('common.cancel', 'Cancel')}
                </button>
              </div>
            </div>
          )}

          {/* Image Preview */}
          {imagePreview && !cameraActive && (
            <div style={{ marginBottom: '1.25rem', textAlign: 'center' }}>
              <img
                src={imagePreview}
                alt="Soil Sample Preview"
                style={{ width: '100%', maxHeight: '280px', objectFit: 'cover', borderRadius: 'var(--radius-lg)', border: '2px solid var(--primary-300)' }}
              />
            </div>
          )}

          {/* Action Buttons if no image or camera */}
          {!cameraActive && !imagePreview && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '2rem 1rem', textAlign: 'center', background: '#f8faf9', border: '2px dashed var(--border-subtle)', borderRadius: 'var(--radius-lg)' }}>
              <ImageIcon size={44} style={{ margin: '0 auto', color: 'var(--primary-600)' }} />
              <div>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                  {t('soilCamera.dragDrop', 'Capture directly with device camera or upload a clear soil image')}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={() => startCamera('environment')}
                    className="btn btn-primary"
                  >
                    <Camera size={18} />
                    <span>{t('soilCamera.openCamera', 'Open Camera')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      unlockEmergencyAudio();
                      fileInputRef.current?.click();
                    }}
                    className="btn btn-secondary"
                  >
                    <Upload size={18} />
                    <span>{t('soilCamera.uploadImage', 'Upload Image')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {imagePreview && (
            <button
              type="button"
              onClick={handleAnalyzeImage}
              disabled={loading}
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: '0.5rem' }}
            >
              <Sparkles size={18} />
              <span>{loading ? t('common.analyzing', 'Analyzing Image...') : t('soilCamera.analyzeImageBtn', 'Analyze Soil Image')}</span>
            </button>
          )}
        </div>

        {/* Visual Assessment Result or Validation Error */}
        <div>
          {validationError ? (
            <div className="emergency-alert-panel" role="alert" aria-live="assertive">
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.95rem' }}>
                <div className="emergency-alert-icon">
                  <ShieldAlert size={28} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.35rem' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 900, letterSpacing: '0.08em', color: '#dc2626', textTransform: 'uppercase' }}>
                      {language === 'kn' ? 'ತುರ್ತು ಎಚ್ಚರಿಕೆ!' : language === 'hi' ? 'आपातकालीन चेतावनी!' : 'EMERGENCY ALERT!'}
                    </span>
                    <span className={`emergency-sound-pill ${soundStatus === 'playing' ? 'playing' : (soundStatus === 'muted' || alertMuted ? 'muted' : '')}`}>
                      {soundStatus === 'muted' || alertMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                      <span>{soundIndicatorText}</span>
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1.22rem', fontWeight: 900, color: '#991b1b', margin: '0 0 0.35rem 0' }}>
                    {language === 'kn' ? 'ಅಮಾನ್ಯ ಮಣ್ಣಿನ ಚಿತ್ರ ಪತ್ತೆಯಾಗಿದೆ!' : language === 'hi' ? 'अमान्य मिट्टी की छवि पाई गई!' : 'Invalid Soil Image Detected!'}
                  </h3>

                  <p style={{ fontSize: '0.94rem', color: '#7f1d1d', lineHeight: 1.5, margin: '0 0 0.65rem 0', fontWeight: 700 }}>
                    {language === 'kn'
                      ? 'ದಯವಿಟ್ಟು ನಿಜವಾದ ಕೃಷಿ ಮಣ್ಣಿನ ಛಾಯಾಚಿತ್ರವನ್ನು ಸೆರೆಹಿಡಿಯಿರಿ ಅಥವಾ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.'
                      : language === 'hi'
                        ? 'कृपया वास्तविक कृषि मिट्टी की तस्वीर कैप्चर करें या अपलोड करें।'
                        : 'Please capture or upload a genuine agricultural soil photograph.'}
                  </p>

                  <div
                    style={{
                      padding: '0.75rem 0.9rem',
                      background: '#ffffff',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid #fecaca',
                      fontSize: '0.84rem',
                      color: '#7f1d1d',
                      lineHeight: 1.48
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 700, marginBottom: '0.2rem', color: '#991b1b' }}>
                      <AlertTriangle size={15} />
                      <span>{language === 'kn' ? 'ವಿವರಣೆ:' : language === 'hi' ? 'कारण:' : 'Reason:'}</span>
                    </div>
                    <div>
                      {language === 'kn'
                        ? validationError.messageKn
                        : language === 'hi'
                          ? (validationError.messageHi || validationError.messageEn)
                          : (validationError.reason || validationError.messageEn)}
                    </div>
                    <div style={{ marginTop: '0.45rem', fontSize: '0.8rem', color: '#991b1b' }}>
                      {language === 'kn'
                        ? 'ಹುಲ್ಲು, ಎಲೆಗಳು, ಸಸ್ಯಗಳು, ಕಟ್ಟಡಗಳು, ರಸ್ತೆಗಳು, ನೆಲ, ಟೈಲ್ಸ್, ಗೋಡೆಗಳು, ಕಾಂಕ್ರೀಟ್, ಮಸುಕಾದ ಅಥವಾ ಖಾಲಿ ಚಿತ್ರಗಳನ್ನು ವಿಶ್ಲೇಷಿಸಲಾಗುವುದಿಲ್ಲ.'
                        : language === 'hi'
                          ? 'घास, पत्तियां, पौधे, इमारतें, सड़कें, फर्श, टाइल्स, दीवारें, कंक्रीट, धुंधली या खाली छवियों का विश्लेषण नहीं किया जाता।'
                          : 'Grass, leaves, plants, buildings, roads, floors, tiles, walls, concrete, random objects, blurry, or empty images cannot be analyzed.'}
                    </div>
                  </div>

                  <div style={{ marginTop: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={handleRetryCamera}
                      className="btn btn-primary"
                      style={{ fontSize: '0.85rem', background: '#dc2626', borderColor: '#b91c1c' }}
                    >
                      <Camera size={16} />
                      <span>{language === 'kn' ? 'ಕ್ಯಾಮೆರಾ ಮರುಪ್ರಯತ್ನಿಸಿ' : language === 'hi' ? 'कैमरा पुनः प्रयास करें' : 'Retry Camera'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleUploadAnother}
                      className="btn btn-secondary"
                      style={{ fontSize: '0.85rem' }}
                    >
                      <Upload size={16} />
                      <span>{language === 'kn' ? 'ಬೇರೆ ಚಿತ್ರ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ' : language === 'hi' ? 'दूसरी छवि अपलोड करें' : 'Upload Another Image'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={toggleMute}
                      className="btn btn-secondary btn-sm"
                      aria-pressed={alertMuted}
                      style={{ fontSize: '0.8rem' }}
                    >
                      {alertMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                      <span>{alertMuted ? (language === 'kn' ? 'ಅನ್‌ಮ್ಯೂಟ್' : language === 'hi' ? 'अनम्यूट' : 'Unmute') : (language === 'kn' ? 'ಮ್ಯೂಟ್' : language === 'hi' ? 'म्यूट' : 'Mute')}</span>
                    </button>
                    {soundStatus === 'blocked' && (
                      <button
                        type="button"
                        onClick={handleReplayAlertSound}
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '0.8rem', borderColor: '#dc2626', color: '#991b1b' }}
                      >
                        <Volume2 size={14} />
                        <span>{language === 'kn' ? 'ಶಬ್ದ ಮರುಪ್ಲೇ' : language === 'hi' ? 'ध्वनि पुनः चलाएं' : 'Replay Sound'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : assessment ? (
            <div className="card" style={{ border: '2px solid var(--primary-300)' }}>
              <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 style={{ fontSize: '1.2rem', color: 'var(--primary-900)', margin: 0 }}>
                  {t('soilCamera.assessmentResults', 'Visual Soil Assessment')}
                </h3>
                <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                  <span className={`badge ${assessment.isUncertain ? 'badge-yellow' : 'badge-green'}`} style={{ fontSize: '0.75rem', fontWeight: 800 }}>
                    {assessment.isUncertain ? `⚠️ Uncertainty: ${100 - (assessment.confidenceScore || 70)}%` : `✓ Confidence: ${assessment.confidenceScore || 85}%`}
                  </span>
                  <span className="badge badge-green" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                    {language === 'kn' ? '✅ ದೃಢೀಕರಿಸಲ್ಪಟ್ಟ ಮಣ್ಣಿನ ಮಾದರಿ' : language === 'hi' ? '✅ सत्यापित वास्तविक मिट्टी' : '✅ Verified Genuine Soil'}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {/* Uncertainty Warning Callout */}
                {assessment.isUncertain && (
                  <div style={{ background: '#fefce8', border: '1.5px solid #fef08a', borderRadius: 'var(--radius-md)', padding: '0.75rem 0.9rem', fontSize: '0.82rem', color: '#854d0e', lineHeight: 1.45 }}>
                    <div style={{ fontWeight: 800, marginBottom: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <AlertTriangle size={15} className="text-amber-600" />
                      <span>{language === 'kn' ? 'ದೃಶ್ಯ ವರ್ಗೀಕರಣ ಅನಿಶ್ಚಿತತೆ ಎಚ್ಚರಿಕೆ' : language === 'hi' ? 'दृश्य वर्गीकरण अनिश्चितता सूचना' : 'Visual Classification Uncertainty Notice'}</span>
                    </div>
                    <div>{language === 'kn' ? assessment.uncertaintyWarningKn : language === 'hi' ? (assessment.uncertaintyWarningHi || assessment.uncertaintyWarningEn) : assessment.uncertaintyWarningEn}</div>
                  </div>
                )}

                <div style={{ background: '#f0fdf4', padding: '0.85rem', borderRadius: 'var(--radius-md)', border: '1px solid #bbf7d0' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t('soilCamera.estimatedType', 'Estimated Soil Class')}</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-900)' }}>
                    {getBilingualName(assessment.estimatedSoilType, language)}
                  </div>
                </div>

                <div className="grid-2" style={{ gap: '0.75rem' }}>
                  <div style={{ background: '#f8faf9', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-glass)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('soilCamera.colorSpectrum', 'Color Spectrum')}</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.2rem' }}>
                      {language === 'kn' ? (assessment.colorKn || assessment.colorSpectrum) : language === 'hi' ? (assessment.colorHi || assessment.colorSpectrum) : assessment.colorSpectrum}
                    </div>
                  </div>

                  <div style={{ background: '#f8faf9', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-glass)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('soilCamera.organicMatter', 'Visual Organic Matter')}</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.2rem' }}>
                      {assessment.organicMatterVisual}
                    </div>
                  </div>
                </div>

                <div className="grid-2" style={{ gap: '0.75rem' }}>
                  <div style={{ background: '#f8faf9', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-glass)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('soilCamera.moisture', 'Moisture State')}</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.2rem' }}>
                      {assessment.moistureEstimate}
                    </div>
                  </div>

                  <div style={{ background: '#f8faf9', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-glass)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('soilCamera.texture', 'Texture')}</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.2rem' }}>
                      {assessment.texture}
                    </div>
                  </div>
                </div>

                {/* Suitable Crops Bilingual */}
                <div style={{ background: '#ffffff', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '0.85rem' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary-800)', marginBottom: '0.35rem' }}>
                    {formatBilingual('Visually Compatible Crops', 'ಹೊಂದಾಣಿಕೆಯಾಗುವ ಬೆಳೆಗಳು', language)}:
                  </div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--primary-900)' }}>
                    {assessment.suitableCrops.map(c => getBilingualName(c, language)).join(' • ')}
                  </div>
                </div>

                {/* Laboratory Warning */}
                <div style={{ fontSize: '0.82rem', color: '#9a3412', background: '#fff7ed', border: '1px solid #fdba74', borderRadius: 'var(--radius-md)', padding: '0.75rem', lineHeight: 1.45 }}>
                  {disclaimerText}
                </div>
              </div>
            </div>
          ) : (
            <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem', background: '#fdf8f6', border: '1.5px dashed var(--border-subtle)' }}>
              <Camera size={44} style={{ margin: '0 auto 1rem', color: 'var(--text-muted)' }} />
              <h3 style={{ fontSize: '1.15rem', color: 'var(--text-main)', marginBottom: '0.4rem' }}>
                {language === 'kn' ? 'ಮಣ್ಣಿನ ಫೋಟೋಗಾಗಿ ನಿರೀಕ್ಷಿಸಲಾಗುತ್ತಿದೆ' : language === 'hi' ? 'मिट्टी की तस्वीर की प्रतीक्षा' : 'Awaiting Soil Photo'}
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', maxWidth: '300px', margin: '0 auto' }}>
                {language === 'kn'
                  ? 'ಮಣ್ಣಿನ ಬಣ್ಣ, ವಿನ್ಯಾಸ ಮತ್ತು ತೇವಾಂಶವನ್ನು ವಿಶ್ಲೇಷಿಸಲು ಮೇಲ್ಮೈ ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಸೆರೆಹಿಡಿಯಿರಿ ಅಥವಾ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.'
                  : language === 'hi'
                  ? 'सतह के रंग, बनावट और नमी का विश्लेषण करने के लिए ऊपरी मिट्टी की स्पष्ट तस्वीर लें या अपलोड करें।'
                  : 'Capture or upload a picture of the topsoil layer to analyze surface color, texture, and visual moisture.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
