import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, RefreshCcw, Sparkles, AlertTriangle, CheckCircle, Image as ImageIcon, ShieldAlert, SwitchCamera, XCircle } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { apiFetch, safeReadJson } from '../utils/apiClient';
import { formatBilingual, getBilingualName } from '../utils/bilingual';
import { classifyAndValidateSoilImage } from '../utils/soilImageClassifier';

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

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  const startCamera = async (requestedMode = 'environment') => {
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
    };
  }, []);

  const capturePhoto = () => {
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
    stopCamera();
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type || !file.type.startsWith('image/')) {
        setValidationError({
          errorCode: 'INVALID_FILE_TYPE',
          messageEn: 'Please upload a valid image file (JPEG, PNG, or WebP).',
          messageKn: 'ದಯವಿಟ್ಟು ಮಾನ್ಯ ಚಿತ್ರವನ್ನು (JPEG, PNG, WebP) ಅಪ್ಲೋಡ್ ಮಾಡಿ.',
          messageHi: 'कृपया एक मान्य छवि फ़ाइल (JPEG, PNG, या WebP) अपलोड करें।'
        });
        if (e.target) e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const rawDataUrl = event.target.result;
        if (typeof rawDataUrl !== 'string') return;
        const img = new Image();
        img.onload = () => {
          const maxDim = 1280;
          if (img.width <= maxDim && img.height <= maxDim && file.size <= 1.2 * 1024 * 1024) {
            setImagePreview(rawDataUrl);
            setAssessment(null);
            setValidationError(null);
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
        };
        img.onerror = () => {
          setImagePreview(rawDataUrl);
          setAssessment(null);
          setValidationError(null);
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    }
    if (e.target) {
      e.target.value = '';
    }
  };

  const handleAnalyzeImage = async () => {
    if (!imagePreview) return;
    setLoading(true);
    setAssessment(null);
    setValidationError(null);

    try {
      // Step 1: Run genuine image classification model before calling backend analysis
      const validation = await classifyAndValidateSoilImage(imagePreview);

      if (!validation.isValidSoil) {
        // Reject non-soil or unclear image: strictly prevent soil analysis and crop recommendations
        setAssessment(null);
        setValidationError({
          errorCode: validation.errorCode,
          messageEn: validation.messageEn,
          messageKn: validation.messageKn,
          messageHi: validation.messageHi
        });
        setLoading(false);
        return;
      }

      // Step 2: Only after image passes validation does system proceed with soil analysis
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await apiFetch('/api/soil/camera-analyze', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          imageBase64: imagePreview,
          clientValidation: validation,
          clientAssessment: validation.assessment
        })
      });

      const data = await safeReadJson(res);
      if (res.ok && data?.success && data.isSoil) {
        setAssessment(data.assessment);
        setValidationError(null);
      } else {
        const isHtml = !data && String(res.headers?.get('content-type') || '').toLowerCase().includes('text/html');
        setAssessment(null);
        setValidationError({
          errorCode: data?.errorCode || validation.errorCode || `HTTP_${res.status}`,
          messageEn: isHtml
            ? `Backend API returned HTML instead of JSON (HTTP ${res.status}). Check VITE_API_BASE_URL.`
            : (data?.messageEn || data?.message || validation.messageEn || `Image upload/analysis failed (HTTP ${res.status}).`),
          messageKn: data?.messageKn || validation.messageKn || 'ಚಿತ್ರ ವಿಶ್ಲೇಷಣೆ ವಿಫಲವಾಗಿದೆ. ದಯವಿಟ್ಟು ಚಿಕ್ಕ ಮತ್ತು ಸ್ಪಷ್ಟ ಮಣ್ಣಿನ ಚಿತ್ರವನ್ನು ಪ್ರಯತ್ನಿಸಿ.',
          messageHi: data?.messageHi || validation.messageHi || `छवि विश्लेषण विफल रहा (HTTP ${res.status})। कृपया छोटी और स्पष्ट मिट्टी की फोटो का प्रयास करें।`
        });
      }
    } catch (err) {
      console.error('Image analysis error:', err);
      setAssessment(null);
      setValidationError({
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
    setImagePreview(null);
    setAssessment(null);
    setValidationError(null);
    setCameraError('');
  };

  const disclaimerText = language === 'kn'
    ? assessment?.disclaimerKn || t('soilCamera.disclaimer', 'Image assessment is indicative only. Lab testing is required for exact NPK.')
    : language === 'hi'
      ? assessment?.disclaimerHi || t('soilCamera.disclaimer', 'Image assessment is indicative only. Lab testing is required for exact NPK.')
      : assessment?.disclaimerEn || t('soilCamera.disclaimer', 'Image assessment is indicative only. Lab testing is required for exact NPK.');

  return (
    <div className="soil-camera-page">
      {/* Page Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.6rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Camera size={28} className="text-emerald-700" />
          <span>{t('soilCamera.title', 'Soil Camera Assistant')}</span>
        </h1>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          {t('soilCamera.subtitle', 'Instant visual assessment of soil color spectrum, texture & moisture')}
        </p>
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
                    onClick={() => fileInputRef.current?.click()}
                    className="btn btn-secondary"
                  >
                    <Upload size={18} />
                    <span>{t('soilCamera.uploadImage', 'Upload Image')}</span>
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept="image/*"
                    style={{ display: 'none' }}
                  />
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
            <div
              className="card"
              style={{
                border: '2px solid #ef4444',
                background: '#fef2f2',
                borderRadius: 'var(--radius-xl)',
                padding: '1.5rem',
                boxShadow: '0 4px 14px rgba(239, 68, 68, 0.12)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.9rem' }}>
                <div
                  style={{
                    background: '#fee2e2',
                    color: '#dc2626',
                    padding: '0.65rem',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <AlertTriangle size={28} className="text-red-600" />
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: '1.18rem', fontWeight: 800, color: '#991b1b', margin: '0 0 0.45rem 0' }}>
                    {validationError.errorCode?.startsWith('IMAGE_')
                      ? (language === 'kn' ? 'ಅಸ್ಪಷ್ಟ ಚಿತ್ರ' : language === 'hi' ? 'अस्पष्ट चित्र' : 'Unclear Image')
                      : (language === 'kn' ? 'ಅಮಾನ್ಯ ಚಿತ್ರ' : language === 'hi' ? 'अमान्य चित्र' : 'Invalid Image')}
                  </h3>
                  <p style={{ fontSize: '0.92rem', color: '#b91c1c', lineHeight: 1.5, margin: 0, fontWeight: 600 }}>
                    {language === 'kn' ? validationError.messageKn : language === 'hi' ? (validationError.messageHi || validationError.messageEn) : validationError.messageEn}
                  </p>
                  <div
                    style={{
                      marginTop: '0.85rem',
                      padding: '0.75rem 0.9rem',
                      background: '#ffffff',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid #fecaca',
                      fontSize: '0.82rem',
                      color: '#7f1d1d',
                      lineHeight: 1.45
                    }}
                  >
                    <strong>{language === 'kn' ? 'ಸೂಚನೆ: ' : language === 'hi' ? 'आवश्यकता: ' : 'Requirement: '}</strong>
                    {language === 'kn'
                      ? 'ಟೈಲ್ಸ್‌ಗಳು, ನೆಲ, ವ್ಯಕ್ತಿಗಳು, ಪ್ರಾಣಿಗಳು, ಸಸ್ಯಗಳು, ಕಟ್ಟಡಗಳು, ವಾಹನಗಳು, ಸ್ಕ್ರೀನ್‌ಶಾಟ್‌ಗಳು ಅಥವಾ ಅಸ್ಪಷ್ಟ ಫೋಟೋಗಳಿಗೆ ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ರಚಿಸಲಾಗುವುದಿಲ್ಲ.'
                      : language === 'hi'
                      ? 'टाइल्स, फर्श, व्यक्ति, जानवर, पौधे, इमारतें, वाहन, स्क्रीनशॉट या धुंधली फ़ोटो से मृदा विश्लेषण या फसल सिफारिशें नहीं बनाई जा सकतीं।'
                      : 'Tiles, floorings, people, animals, plants, buildings, vehicles, screenshots, or unclear photos cannot produce soil analysis or crop recommendations.'}
                  </div>
                  <div style={{ marginTop: '1rem', display: 'flex', gap: '0.65rem' }}>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="btn btn-secondary"
                      style={{ fontSize: '0.84rem' }}
                    >
                      <RefreshCcw size={14} />
                      <span>{language === 'kn' ? 'ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ' : language === 'hi' ? 'मिट्टी की स्पष्ट तस्वीर अपलोड करें' : 'Upload Genuine Soil Image'}</span>
                    </button>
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
