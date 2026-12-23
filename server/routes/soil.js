import express from 'express';
import { db } from '../db.js';
import { optionalAuthenticateToken } from './auth.js';
import { calculateSoilHealth } from '../services/soilEngine.js';
import { validateSoilImageBuffer } from '../services/soilImageValidator.js';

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

// Soil Camera / Image Assessment Endpoint
router.post('/camera-analyze', optionalAuthenticateToken, (req, res) => {
  try {
    const body = req.body || {};
    const { imageBase64, clientValidation, clientAssessment } = body;

    const validation = validateSoilImageBuffer(imageBase64, clientValidation);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        isSoil: false,
        errorCode: validation.errorCode,
        messageEn: validation.messageEn,
        messageKn: validation.messageKn,
        messageHi: validation.messageHi
      });
    }

    // Require genuine verified soil classification and bounded numeric scores
    if (!clientValidation || clientValidation.isValidSoil !== true || !clientAssessment || typeof clientAssessment !== 'object') {
      return res.status(400).json({
        success: false,
        isSoil: false,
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
        errorCode: 'LOW_CONFIDENCE_SOIL',
        messageEn: 'Soil confidence is too low to confirm a valid soil sample. Please take a closer, well-lit photo of bare soil.',
        messageKn: 'ಮಣ್ಣಿನ ದೃಢೀಕರಣ ವಿಶ್ವಾಸಾರ್ಹತೆ ಕಡಿಮೆಯಿದೆ. ದಯವಿಟ್ಟು ಉತ್ತಮ ಬೆಳಕಿನಲ್ಲಿ ಬರಿ ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ತೆಗೆಯಿರಿ.',
        messageHi: 'मिट्टी की पुष्टि का विश्वास स्तर बहुत कम है। कृपया अच्छी रोशनी में खुली मिट्टी की स्पष्ट तस्वीर लें।'
      });
    }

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
        format: validation.metadata?.format || 'unknown'
      });
    }

    res.json({
      success: true,
      isSoil: true,
      assessment: sanitizedAssessment
    });
  } catch (err) {
    console.error('Soil camera analysis error:', err);
    res.status(500).json({
      success: false,
      isSoil: false,
      messageEn: 'Failed to process soil image assessment.',
      messageKn: 'ಮಣ್ಣಿನ ಚಿತ್ರದ ವಿಶ್ಲೇಷಣೆಯನ್ನು ಪ್ರಕ್ರಿಯೆಗೊಳಿಸಲು ವಿಫಲವಾಗಿದೆ.',
      messageHi: 'मृदा छवि मूल्यांकन संसाधित करने में विफल।'
    });
  }
});

export default router;
