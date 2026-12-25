import express from 'express';
import { db } from '../db.js';
import { optionalAuthenticateToken } from './auth.js';
import { calculateSoilHealth } from '../services/soilEngine.js';
import { validateSoilImageBuffer } from '../services/soilImageValidator.js';
import { classifySoilImageWithGemini } from '../services/geminiService.js';

const router = express.Router();

// Scientific Soil Parameter Interpretation (delegates to comprehensive engine)
export function analyzeSoilData(params = {}) {
  return calculateSoilHealth(params);
}

// GET /api/soil/latest - Retrieve the authenticated farmer's latest saved soil test from DB
router.get('/latest', optionalAuthenticateToken, (req, res) => {
  try {
    if (req.authError) {
      return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
    }
    if (!req.user?.id) {
      return res.json({ success: true, latest: null });
    }
    const tests = db.filter('soilTests', t => t.userId === req.user.id || t.farmerId === req.user.id);
    if (tests.length === 0) {
      return res.json({ success: true, latest: null });
    }
    tests.sort((a, b) => new Date(b.createdAt || b.testDate || 0) - new Date(a.createdAt || a.testDate || 0));
    res.json({ success: true, latest: tests[0] });
  } catch (err) {
    console.error('Soil latest fetch error:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve latest soil test.' });
  }
});

// GET /api/soil/history - Retrieve authenticated farmer's recent soil tests
router.get('/history', optionalAuthenticateToken, (req, res) => {
  try {
    if (req.authError) {
      return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
    }
    if (!req.user?.id) {
      return res.json({ success: true, count: 0, history: [] });
    }
    const tests = db.filter('soilTests', t => t.userId === req.user.id || t.farmerId === req.user.id)
      .sort((a, b) => new Date(b.createdAt || b.testDate || 0) - new Date(a.createdAt || a.testDate || 0))
      .slice(0, 15);
    res.json({ success: true, count: tests.length, history: tests });
  } catch (err) {
    console.error('Soil history fetch error:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve soil test history.' });
  }
});

// Soil Analysis Endpoint — persists record ONLY for authenticated JWT users (prevents cross-user IDOR injection)
router.post('/analyze', optionalAuthenticateToken, (req, res) => {
  try {
    if (req.authError) {
      return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
    }
    const payload = req.body || {};
    const analysis = calculateSoilHealth(payload);

    // Save soil test record ONLY when caller is authenticated from JWT (never trust payload.userId)
    const userId = req.user?.id || null;
    let savedRecordId = null;
    if (userId) {
      const saved = db.insert('soilTests', {
        userId,
        n: analysis.nitrogen?.value ?? null,
        p: analysis.phosphorus?.value ?? null,
        k: analysis.potassium?.value ?? null,
        ph: typeof analysis.ph === 'number' ? analysis.ph : (analysis.ph?.value ?? null),
        ec: analysis.electricalConductivity?.value ?? null,
        organicCarbon: analysis.organicCarbon?.value ?? null,
        soilMoisture: analysis.soilMoisture?.value ?? null,
        soilType: analysis.soilTypeId || payload.soilType || analysis.soilType || '',
        healthIndex: analysis.healthIndex,
        healthCategory: analysis.overallSoilHealth || analysis.healthCategory || null,
        location: analysis.location || null
      });
      savedRecordId = saved.id;
    }

    res.json({
      success: true,
      recordId: savedRecordId,
      analysis
    });
  } catch (err) {
    console.error('Soil analysis error:', err);
    res.status(500).json({ success: false, message: 'Failed to process soil analysis' });
  }
});

const SOIL_PROFILE_PRESETS = {
  black: {
    estimatedSoilType: 'Black Soil (Regur)',
    colorSpectrum: 'Deep Dark Black / Charcoal Brown',
    colorKn: 'ದಟ್ಟ ಕಪ್ಪು / ಎರೆ ಮಣ್ಣು',
    colorHi: 'गहरी काली / रेगुर मिट्टी',
    organicMatterVisual: 'High (0.75% - 1.1%)',
    moistureEstimate: 'High moisture retention capability',
    texture: 'Clayey, fine-textured, deep cracking potential',
    suitableCrops: ['Cotton', 'Sugarcane', 'Soybean', 'Wheat', 'Gram / Chickpea'],
    visualHealthIndex: 86
  },
  red: {
    estimatedSoilType: 'Red Loam / Red Soil',
    colorSpectrum: 'Reddish Brown (Iron Oxide Rich)',
    colorKn: 'ಕೆಂಪು-ಕಂದು (ಕಬ್ಬಿಣದ ಅಂಶ)',
    colorHi: 'लाल-भूरी (लौह ऑक्साइड युक्त)',
    organicMatterVisual: 'Medium (0.5% - 0.7%)',
    moistureEstimate: 'Moderate (Dry to Slightly Moist)',
    texture: 'Crumbly, fine to medium granular',
    suitableCrops: ['Ragi (Finger Millet)', 'Groundnut', 'Tomato', 'Maize', 'Chilli'],
    visualHealthIndex: 78
  },
  sandy: {
    estimatedSoilType: 'Sandy Soil',
    colorSpectrum: 'Light Tan / Golden Sandy',
    colorKn: 'ಮರಳು ಮಿಶ್ರಿತ ಮಣ್ಣು (ತಿಳಿ ಹಳದಿ-ಕಂದು)',
    colorHi: 'बलुई मिट्टी (हल्का पीला-भूरा)',
    organicMatterVisual: 'Low (0.3% - 0.45%)',
    moistureEstimate: 'Rapid drainage, low surface moisture',
    texture: 'Coarse gritty sand with visible loose grains or ridges',
    suitableCrops: ['Groundnut', 'Potato', 'Watermelon', 'Onion', 'Millets'],
    visualHealthIndex: 64
  },
  clay: {
    estimatedSoilType: 'Clay Soil',
    colorSpectrum: 'Dense Brown / Reddish Clay',
    colorKn: 'ಜೇಡಿ ಮಣ್ಣು',
    colorHi: 'चिकनी मिट्टी',
    organicMatterVisual: 'Medium (0.55% - 0.8%)',
    moistureEstimate: 'High water retention, slow drainage',
    texture: 'Fine-grained, cohesive, sticky when wet',
    suitableCrops: ['Rice (Paddy)', 'Wheat', 'Sugarcane', 'Cotton', 'Gram / Chickpea'],
    visualHealthIndex: 76
  },
  alluvial: {
    estimatedSoilType: 'Alluvial Loam',
    colorSpectrum: 'Greyish Brown / Olive Brown',
    colorKn: 'ಮೆಕ್ಕಲು ಮಣ್ಣು (ಬೂದು-ಕಂದು)',
    colorHi: 'जलोढ़ दोमट मिट्टी (धूसर-भूरी)',
    organicMatterVisual: 'Medium-High (0.65% - 0.85%)',
    moistureEstimate: 'Optimum field capacity moisture',
    texture: 'Smooth, silty loam, highly friable',
    suitableCrops: ['Rice (Paddy)', 'Wheat', 'Sugarcane', 'Maize', 'Mustard', 'Potato'],
    visualHealthIndex: 90
  },
  laterite: {
    estimatedSoilType: 'Laterite Soil',
    colorSpectrum: 'Brick Red / Rusty Ochre',
    colorKn: 'ಲ್ಯಾಟರೈಟ್ / ಜಂಬಿಟ್ಟಿಗೆ ಮಣ್ಣು (ಇಟ್ಟಿಗೆ ಕೆಂಪು)',
    colorHi: 'लैटेराइट मिट्टी (ईंट जैसी लाल)',
    organicMatterVisual: 'Low-Medium (0.4% - 0.6%)',
    moistureEstimate: 'Porous with high permeability',
    texture: 'Vesicular, gravelly structure with leached bases',
    suitableCrops: ['Cashew', 'Coffee', 'Coconut', 'Arecanut', 'Ragi (Finger Millet)'],
    visualHealthIndex: 70
  },
  loamy: {
    estimatedSoilType: 'Loamy Soil',
    colorSpectrum: 'Warm Earthy Brown',
    colorKn: 'ಲೋಮ್ ಮಣ್ಣು (ಕಂದು ಮಿಶ್ರಿತ)',
    colorHi: 'दोमट मिट्टी (भूरी)',
    organicMatterVisual: 'Medium-High (0.6% - 0.85%)',
    moistureEstimate: 'Balanced moisture retention and drainage',
    texture: 'Crumbly, well-aerated agricultural loam',
    suitableCrops: ['Maize', 'Groundnut', 'Pulses', 'Tomato', 'Wheat', 'Millets'],
    visualHealthIndex: 82
  }
};

function selectSoilPreset(soilTypeLabel = '') {
  const s = String(soilTypeLabel || '').toLowerCase();
  if (s.includes('black') || s.includes('regur')) return SOIL_PROFILE_PRESETS.black;
  if (s.includes('laterite')) return SOIL_PROFILE_PRESETS.laterite;
  if (s.includes('alluvial')) return SOIL_PROFILE_PRESETS.alluvial;
  if (s.includes('sand') || s.includes('desert')) return SOIL_PROFILE_PRESETS.sandy;
  if (s.includes('clay')) return SOIL_PROFILE_PRESETS.clay;
  if (s.includes('red')) return SOIL_PROFILE_PRESETS.red;
  return SOIL_PROFILE_PRESETS.loamy;
}

// Soil Camera / Image Assessment Endpoint
router.post('/camera-analyze', optionalAuthenticateToken, async (req, res) => {
  try {
    const body = req.body || {};
    const { imageBase64, clientValidation, clientAssessment } = body;

    // Strict defense-in-depth gate: never allow client-rejected images (tiles, marble,
    // concrete floors, walls, foliage, unrelated objects, blurry, etc.) through to Gemini.
    const validation = validateSoilImageBuffer(imageBase64, clientValidation);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        isSoil: false,
        classification: {
          isSoil: false,
          soilType: 'Unknown',
          confidence: 0.0,
          reason: clientValidation?.reason || validation.messageEn
        },
        errorCode: validation.errorCode,
        messageEn: validation.messageEn,
        messageKn: validation.messageKn,
        messageHi: validation.messageHi
      });
    }

    // Secondary Gemini Vision verification with strict structured JSON contract
    const geminiResult = await classifySoilImageWithGemini({
      imageBase64,
      imageMimeType: validation.metadata?.format ? `image/${validation.metadata.format}` : 'image/jpeg'
    });

    if (geminiResult.success && geminiResult.classification) {
      const cls = geminiResult.classification;
      if (!cls.isSoil || cls.confidence < 0.45) {
        const isUncertain = (cls.soilType === 'Unknown' && cls.confidence === 0) || cls.confidence < 0.45;
        const rejectJson = {
          isSoil: false,
          soilType: 'Unknown',
          confidence: isUncertain ? 0.0 : cls.confidence,
          reason: cls.reason || 'Image is unclear. Please upload a clearer ground image.'
        };
        return res.status(400).json({
          success: false,
          isSoil: false,
          verificationSource: 'gemini-vision',
          classification: rejectJson,
          errorCode: isUncertain ? 'IMAGE_UNCLEAR' : 'NO_SOIL_DETECTED',
          messageEn: rejectJson.reason,
          messageKn: isUncertain
            ? 'ಚಿತ್ರವು ಅಸ್ಪಷ್ಟವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಅಥವಾ ನೆಲದ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ.'
            : 'ಅಮಾನ್ಯ ಚಿತ್ರ. ನೈಸರ್ಗಿಕ ಮಣ್ಣು ಅಥವಾ ನೆಲ ಪತ್ತೆಯಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ.',
          messageHi: isUncertain
            ? 'छवि अस्पष्ट है। कृपया मिट्टी या ज़मीन की स्पष्ट तस्वीर अपलोड करें।'
            : 'अमान्य चित्र। प्राकृतिक मिट्टी या ज़मीन नहीं मिली। कृपया स्पष्ट मिट्टी की तस्वीर अपलोड करें।'
        });
      }

      // Gemini confirmed genuine natural soil / ground material (including sandy ground, desert sand, ploughed furrows)
      const preset = selectSoilPreset(cls.soilType);
      const confidenceScore = Math.max(45, Math.min(99, Math.round(cls.confidence * 100)));
      const baseAssessment = clientAssessment && typeof clientAssessment === 'object' ? clientAssessment : preset;
      const sanitizedAssessment = {
        estimatedSoilType: String(cls.soilType || preset.estimatedSoilType).slice(0, 80),
        colorSpectrum: String(preset.colorSpectrum || baseAssessment.colorSpectrum || '').slice(0, 120),
        colorKn: preset.colorKn || baseAssessment.colorKn,
        colorHi: preset.colorHi || baseAssessment.colorHi,
        organicMatterVisual: String(preset.organicMatterVisual || baseAssessment.organicMatterVisual || '').slice(0, 80),
        moistureEstimate: String(preset.moistureEstimate || baseAssessment.moistureEstimate || '').slice(0, 80),
        texture: String(preset.texture || baseAssessment.texture || '').slice(0, 120),
        suitableCrops: Array.isArray(preset.suitableCrops) ? preset.suitableCrops : [],
        visualHealthIndex: Number.isFinite(Number(preset.visualHealthIndex)) ? preset.visualHealthIndex : 74,
        confidenceScore,
        isUncertain: confidenceScore < 65,
        uncertaintyLevel: confidenceScore >= 80 ? 'LOW' : confidenceScore >= 65 ? 'MODERATE' : 'HIGH',
        uncertaintyWarningEn: cls.reason,
        uncertaintyWarningKn: '',
        uncertaintyWarningHi: '',
        reason: cls.reason,
        imageMetadata: validation.metadata || null,
        disclaimerEn: 'IMPORTANT SCIENTIFIC NOTICE: Image-based visual assessment is indicative only based on superficial color spectrum and surface texture. Laboratory testing using chemical titration and spectrometry is essential for exact NPK and pH quantitative values.',
        disclaimerKn: 'ಪ್ರಮುಖ ವೈಜ್ಞಾನಿಕ ಸೂಚನೆ: ಮೊಬೈಲ್ ಕ್ಯಾಮೆರಾ ಚಿತ್ರದ ವಿಶ್ಲೇಷಣೆಯು ಮಣ್ಣಿನ ಬಣ್ಣ ಮತ್ತು ಬಾಹ್ಯ ಲಕ್ಷಣಗಳ ಆಧಾರದ ಮೇಲಿನ ಅಂದಾಜು ಮಾತ್ರವಾಗಿದೆ. ನಿಖರವಾದ NPK ಮತ್ತು pH ಪೋಷಕಾಂಶಗಳ ಮೌಲ್ಯಕ್ಕಾಗಿ ಅಧಿಕೃತ ಮಣ್ಣು ಪರೀಕ್ಷಾ ಪ್ರಯೋಗಾಲಯದಲ್ಲಿ ಪರೀಕ್ಷಿಸುವುದು ಅತ್ಯಗತ್ಯ.',
        disclaimerHi: 'महत्वपूर्ण वैज्ञानिक सूचना: छवि आधारित दृश्य मूल्यांकन केवल सतही रंग स्पेक्ट्रम और बनावट पर आधारित अनुमान है। सटीक एनपीके और पीएच मात्रात्मक मानों के लिए आधिकारिक मृदा परीक्षण प्रयोगशाला में परीक्षण अनिवार्य है।'
      };

      if (req.user?.id) {
        db.insert('soilImageAssessments', {
          userId: req.user.id,
          estimatedSoilType: sanitizedAssessment.estimatedSoilType,
          confidenceScore: sanitizedAssessment.confidenceScore,
          visualHealthIndex: sanitizedAssessment.visualHealthIndex,
          format: validation.metadata?.format || 'unknown',
          verificationSource: 'gemini-vision'
        });
      }

      return res.json({
        success: true,
        isSoil: true,
        verificationSource: 'gemini-vision',
        classification: cls,
        assessment: sanitizedAssessment
      });
    }

    // Fallback: if Gemini is offline/unavailable, never silently accept a rejected borderline image
    if (!clientValidation || clientValidation.isValidSoil !== true || !clientAssessment || typeof clientAssessment !== 'object') {
      return res.status(400).json({
        success: false,
        isSoil: false,
        verificationSource: 'client-cv',
        classification: {
          isSoil: false,
          soilType: 'Unknown',
          confidence: 0.0,
          reason: clientValidation?.reason || 'Image is unclear. Please upload a clearer ground image.'
        },
        errorCode: clientValidation?.errorCode || 'UNVERIFIED_IMAGE',
        messageEn: clientValidation?.messageEn || 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
        messageKn: clientValidation?.messageKn || 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
        messageHi: clientValidation?.messageHi || 'अमान्य छवि। मिट्टी का पता नहीं चला। कृपया मृदा विश्लेषण और फसल सुझाव के लिए मिट्टी की स्पष्ट तस्वीर अपलोड या कैप्चर करें।'
      });
    }

    const confidenceScore = Number(clientAssessment.confidenceScore);
    const visualHealthIndex = Number(clientAssessment.visualHealthIndex);
    if (!Number.isFinite(confidenceScore) || confidenceScore < 35 || confidenceScore > 100) {
      return res.status(400).json({
        success: false,
        isSoil: false,
        verificationSource: 'client-cv',
        classification: {
          isSoil: false,
          soilType: 'Unknown',
          confidence: 0.0,
          reason: 'Image is unclear. Please upload a clearer ground image.'
        },
        errorCode: 'LOW_CONFIDENCE_SOIL',
        messageEn: 'Soil confidence is too low to confirm a valid soil sample. Please take a closer, well-lit photo of bare soil.',
        messageKn: 'ಮಣ್ಣಿನ ದೃಢೀಕರಣ ವಿಶ್ವಾಸಾರ್ಹತೆ ಕಡಿಮೆಯಿದೆ. ದಯವಿಟ್ಟು ಉತ್ತಮ ಬೆಳಕಿನಲ್ಲಿ ಬರಿ ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ತೆಗೆಯಿರಿ.',
        messageHi: 'मिट्टी की पुष्टि का विश्वास स्तर बहुत कम है। कृपया अच्छी रोशनी में खुली मिट्टी की स्पष्ट तस्वीर लें।'
      });
    }

    const fallbackClassification = {
      isSoil: true,
      soilType: String(clientValidation.soilType || clientAssessment.estimatedSoilType || 'Loamy Soil').slice(0, 60),
      confidence: Number((Math.round(confidenceScore) / 100).toFixed(2)),
      reason: String(clientValidation.reason || clientAssessment.reason || 'Natural soil surface with characteristic color and granular texture.').slice(0, 240)
    };

    const sanitizedAssessment = {
      estimatedSoilType: String(clientAssessment.estimatedSoilType || 'Unknown Soil').slice(0, 80),
      estimatedSoilTypeKn: clientAssessment.estimatedSoilTypeKn ? String(clientAssessment.estimatedSoilTypeKn).slice(0, 80) : undefined,
      estimatedSoilTypeHi: clientAssessment.estimatedSoilTypeHi ? String(clientAssessment.estimatedSoilTypeHi).slice(0, 80) : undefined,
      colorSpectrum: String(clientAssessment.colorSpectrum || '').slice(0, 120),
      colorKn: clientAssessment.colorKn ? String(clientAssessment.colorKn).slice(0, 120) : undefined,
      colorHi: clientAssessment.colorHi ? String(clientAssessment.colorHi).slice(0, 120) : undefined,
      organicMatterVisual: String(clientAssessment.organicMatterVisual || '').slice(0, 80),
      moistureEstimate: String(clientAssessment.moistureEstimate || '').slice(0, 80),
      texture: String(clientAssessment.texture || '').slice(0, 120),
      suitableCrops: Array.isArray(clientAssessment.suitableCrops)
        ? clientAssessment.suitableCrops.slice(0, 10).map(c => String(c).slice(0, 60))
        : [],
      visualHealthIndex: Number.isFinite(visualHealthIndex) ? Math.min(100, Math.max(0, Math.round(visualHealthIndex))) : 70,
      confidenceScore: Math.round(confidenceScore),
      isUncertain: Boolean(clientAssessment.isUncertain),
      uncertaintyLevel: ['LOW', 'MEDIUM', 'MODERATE', 'HIGH'].includes(clientAssessment.uncertaintyLevel) ? clientAssessment.uncertaintyLevel : 'MEDIUM',
      uncertaintyWarningEn: clientAssessment.uncertaintyWarningEn ? String(clientAssessment.uncertaintyWarningEn).slice(0, 300) : '',
      uncertaintyWarningKn: clientAssessment.uncertaintyWarningKn ? String(clientAssessment.uncertaintyWarningKn).slice(0, 300) : '',
      uncertaintyWarningHi: clientAssessment.uncertaintyWarningHi ? String(clientAssessment.uncertaintyWarningHi).slice(0, 300) : '',
      reason: fallbackClassification.reason,
      imageMetadata: validation.metadata || null,
      disclaimerEn: 'IMPORTANT SCIENTIFIC NOTICE: Image-based visual assessment is indicative only based on superficial color spectrum and surface texture. Laboratory testing using chemical titration and spectrometry is essential for exact NPK and pH quantitative values.',
      disclaimerKn: 'ಪ್ರಮುಖ ವೈಜ್ಞಾನಿಕ ಸೂಚನೆ: ಮೊಬೈಲ್ ಕ್ಯಾಮೆರಾ ಚಿತ್ರದ ವಿಶ್ಲೇಷಣೆಯು ಮಣ್ಣಿನ ಬಣ್ಣ ಮತ್ತು ಬಾಹ್ಯ ಲಕ್ಷಣಗಳ ಆಧಾರದ ಮೇಲಿನ ಅಂದಾಜು ಮಾತ್ರವಾಗಿದೆ. ನಿಖರವಾದ NPK ಮತ್ತು pH ಪೋಷಕಾಂಶಗಳ ಮೌಲ್ಯಕ್ಕಾಗಿ ಅಧಿಕೃತ ಮಣ್ಣು ಪರೀಕ್ಷಾ ಪ್ರಯೋಗಾಲಯದಲ್ಲಿ ಪರೀಕ್ಷಿಸುವುದು ಅತ್ಯಗತ್ಯ.',
      disclaimerHi: 'महत्वपूर्ण वैज्ञानिक सूचना: छवि आधारित दृश्य मूल्यांकन केवल सतही रंग स्पेक्ट्रम और बनावट पर आधारित अनुमान है। सटीक एनपीके और पीएच मात्रात्मक मानों के लिए आधिकारिक मृदा परीक्षण प्रयोगशाला में परीक्षण अनिवार्य है।'
    };

    if (req.user?.id) {
      db.insert('soilImageAssessments', {
        userId: req.user.id,
        estimatedSoilType: sanitizedAssessment.estimatedSoilType,
        confidenceScore: sanitizedAssessment.confidenceScore,
        visualHealthIndex: sanitizedAssessment.visualHealthIndex,
        format: validation.metadata?.format || 'unknown',
        verificationSource: 'client-cv'
      });
    }

    res.json({
      success: true,
      isSoil: true,
      verificationSource: 'client-cv',
      classification: fallbackClassification,
      assessment: sanitizedAssessment
    });
  } catch (err) {
    console.error('Soil camera analysis error:', err);
    res.status(500).json({
      success: false,
      isSoil: false,
      classification: {
        isSoil: false,
        soilType: 'Unknown',
        confidence: 0.0,
        reason: 'Image is unclear. Please upload a clearer ground image.'
      },
      messageEn: 'Failed to process soil image assessment.',
      messageKn: 'ಮಣ್ಣಿನ ಚಿತ್ರದ ವಿಶ್ಲೇಷಣೆಯನ್ನು ಪ್ರಕ್ರಿಯೆಗೊಳಿಸಲು ವಿಫಲವಾಗಿದೆ.',
      messageHi: 'मृदा छवि मूल्यांकन संसाधित करने में विफल।'
    });
  }
});

export default router;
