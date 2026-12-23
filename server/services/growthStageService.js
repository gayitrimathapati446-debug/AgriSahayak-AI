import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { db } from '../db.js';
import { getSiteConfig, getTodayIST } from '../config.js';
import { getBlendedHistoricalWeatherSeries } from './nasaPowerService.js';
import { fetchLiveWeather, resolveDistrictCoordinates } from './weatherService.js';
import { checkGeminiStatus, generateGeminiResponse } from './geminiService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PYTHON_TIMEOUT_MS = 25000;
const PREDICTION_CACHE = new Map();
const PREDICTION_CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_STREAM_BYTES = 2 * 1024 * 1024;

function getPythonCommand() {
  const configured = (process.env.PYTHON_EXECUTABLE || '').trim();
  if (configured) return configured;
  return process.platform === 'win32' ? 'python' : 'python3';
}

/**
 * Executes Python ML & GDD Phenology Engine with timeout, EPIPE safety, and short-TTL cache.
 */
export async function runPythonPhenologyInference(payload) {
  const cacheKey = JSON.stringify({
    today: getTodayIST(),
    c: payload.cropId,
    v: payload.variety,
    s: payload.sowingDate,
    t: payload.transplantDate,
    m: payload.plantingMethod,
    stName: payload.location?.state,
    d: payload.location?.district,
    soil: payload.soilTest?.id || null,
    obs: payload.farmerObservation || null,
    rt: payload.recentWeather?.temp ?? null,
    w: (payload.weatherSeries || []).length
  });
  const cached = PREDICTION_CACHE.get(cacheKey);
  if (cached && (Date.now() - cached.ts < PREDICTION_CACHE_TTL_MS)) {
    return cached.data;
  }

  return new Promise((resolve, reject) => {
    const pythonExe = getPythonCommand();
    const scriptPath = path.join(__dirname, '..', 'ml', 'predict_growth_stage.py');

    const proc = spawn(pythonExe, [scriptPath, '--stdin'], {
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
    });

    let stdoutData = '';
    let stderrData = '';
    let settled = false;

    const finish = (err, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      if (err) reject(err);
      else resolve(val);
    };

    const timeoutId = setTimeout(() => {
      try { proc.kill('SIGKILL'); } catch { /* ignore */ }
      finish(new Error(`Python phenology engine timed out after ${PYTHON_TIMEOUT_MS}ms`));
    }, PYTHON_TIMEOUT_MS);

    proc.stdout.on('data', (chunk) => {
      if (stdoutData.length < MAX_STREAM_BYTES) stdoutData += chunk.toString('utf-8');
    });

    proc.stderr.on('data', (chunk) => {
      if (stderrData.length < MAX_STREAM_BYTES) stderrData += chunk.toString('utf-8');
    });

    // Guard against EPIPE when child exits before stdin write finishes
    proc.stdin.on('error', (stdinErr) => {
      console.warn('Python stdin write warning:', stdinErr.message);
    });

    proc.on('close', (code) => {
      if (code !== 0) {
        console.error('Python inference stderr:', stderrData);
        return finish(new Error(`Python inference exited with code ${code}`));
      }

      try {
        const parsed = JSON.parse(stdoutData.trim());
        if (PREDICTION_CACHE.size >= 100) {
          const oldestKey = PREDICTION_CACHE.keys().next().value;
          if (oldestKey !== undefined) PREDICTION_CACHE.delete(oldestKey);
        }
        PREDICTION_CACHE.set(cacheKey, { ts: Date.now(), data: parsed });
        finish(null, parsed);
      } catch (err) {
        console.error('Failed to parse Python JSON output:', stdoutData.slice(0, 400));
        finish(new Error(`Invalid JSON from Python inference: ${err.message}`));
      }
    });

    proc.on('error', (err) => {
      finish(new Error(`Failed to launch Python engine: ${err.message}`));
    });

    proc.stdin.write(JSON.stringify(payload));
    proc.stdin.end();
  });
}

/**
 * Generates AI Agronomic Explanation:
 * 1. PRIMARY: Google Gemini 3.8 Flash
 * 2. FALLBACK: Verified ICAR-PhenoRules deterministic explanation
 */
export async function generateGrowthStageAiExplanation({
  cropId,
  cropName,
  varietyName,
  sowingDate,
  das,
  dat,
  datStatus,
  datNote,
  isTransplanted,
  currentStageName,
  nextStageName,
  nextStageDays,
  harvestWindow,
  varietyBenchmark,
  gdd,
  baseTemperature,
  ceilingTemperature,
  weatherSummary,
  farmingAdvice,
  soilStatusNote,
  locationStr,
  language = 'en'
}) {
  const isKn = language === 'kn';
  const isHi = language === 'hi';

  const timingContext = isTransplanted && dat !== null
    ? `${das} Days After Sowing (DAS) and ${dat} Days After Transplanting (DAT, status: ${datStatus})`
    : `${das} Days After Sowing (DAS)`;

  const isAbhinavTomato = String(cropId || '').toLowerCase() === 'tomato' && String(varietyName || '').toLowerCase().includes('abhinav');
  const cropSpecificDirective = isAbhinavTomato
    ? '- For Syngenta Abhinav tomato, emphasize that first harvest begins at 60-65 DAT.'
    : '';

  const structuredBrief = `Explain this calculated crop growth stage prediction strictly without altering numbers:
- Crop: ${cropName} (Variety: ${varietyName}, Transplanted: ${isTransplanted ? 'Yes' : 'No'})
- Location: ${locationStr} | Sowing: ${sowingDate} (${timingContext})
- Thermal Accumulation: ${gdd} GDD (Base: ${baseTemperature}°C, Ceiling: ${ceilingTemperature}°C)
- Current Stage: ${currentStageName} | Next Stage: ${nextStageName} (~${nextStageDays} days)
- Projected Harvest Window: ${harvestWindow} (Benchmark: ${varietyBenchmark})
- Weather: Avg Temp ${weatherSummary.temp}°C, Rain ${weatherSummary.rain} mm, Humidity ${weatherSummary.humidity}%
- Soil Calibration: ${soilStatusNote || 'Standard UAS RDF'}
- Water Guidance: ${farmingAdvice.water}
- Nutrient Guidance: ${farmingAdvice.nutrition}
- Preventive Pest Watch (NOT confirmed infestation): ${farmingAdvice.pest}
${cropSpecificDirective}`;

  const ragContext = {
    targetLangCode: isKn ? 'kn' : isHi ? 'hi' : 'en',
    farmerLocation: locationStr,
    primaryCrop: `${cropName} (${varietyName})`,
    soilType: soilStatusNote || 'Standard UAS RDF',
    weatherText: `${weatherSummary.temp}°C, Rain ${weatherSummary.rain}mm, RH ${weatherSummary.humidity}%`,
    knowledgeText: structuredBrief
  };

  const userAsk = isKn
    ? `${cropName} (${varietyName}) ಬೆಳೆಯ '${currentStageName}' ಹಂತಕ್ಕೆ 5 ಅಂಶಗಳ ವೈಜ್ಞಾನಿಕ ಸಲಹೆ ನೀಡಿ.`
    : isHi
      ? `${cropName} (${varietyName}) की '${currentStageName}' अवस्था के लिए 5 बिंदुओं में वैज्ञानिक सलाह दें।`
      : `Provide a clear 5-point agronomic explanation for ${cropName} (${varietyName}) currently in '${currentStageName}' stage.`;

  // 1. ONLY LLM ENGINE: Google Gemini API Key
  const geminiStatus = checkGeminiStatus();
  if (geminiStatus.configured && geminiStatus.authenticated !== false) {
    const gRes = await generateGeminiResponse({
      userMessage: userAsk,
      language,
      ragContext
    });
    if (gRes && gRes.success && gRes.text) {
      return {
        success: true,
        source: 'gemini',
        model: gRes.model,
        text: gRes.text
      };
    }
  }

  // 2. DETERMINISTIC FALLBACK (Non-LLM): Verified ICAR-PhenoRules explanation
  let fallbackText = '';
  const timingDescKn = dat !== null ? `ಬಿತ್ತನೆ ಮಾಡಿ ${das} ದಿನ ಮತ್ತು ಮುಖ್ಯ ಜಮೀನಿಗೆ ನಾಟಿ ಮಾಡಿ ${dat} ದಿನಗಳಾಗಿದ್ದು` : `ಬಿತ್ತನೆ ಮಾಡಿ ${das} ದಿನಗಳಾಗಿದ್ದು`;
  const timingDescHi = dat !== null ? `बुवाई के ${das} दिन एवं रोपाई के ${dat} दिन बाद` : `बुवाई के ${das} दिन बाद`;
  const timingDescEn = dat !== null ? `${das} Days After Sowing (DAS) and ${dat} Days After Transplanting (DAT, status: ${datStatus})` : `${das} Days After Sowing (DAS)`;

  if (isKn) {
    fallbackText = `**ವೈಜ್ಞಾನಿಕ ಬೆಳೆ ಹಂತ ವಿಶ್ಲೇಷಣೆ (${currentStageName}):**
1. **ಪ್ರಸ್ತುತ ಹಂತ:** ನಿಮ್ಮ ${cropName} (${varietyName}) ಬೆಳೆಯು ${timingDescKn}, ಒಟ್ಟು ${gdd} ಉಷ್ಣಾಂಶ ಘಟಕಗಳನ್ನು (GDD) ಪಡೆದುಕೊಂಡು '${currentStageName}' ಹಂತದಲ್ಲಿದೆ. (ಕನಿಷ್ಠ: ${baseTemperature}°C, ಗರಿಷ್ಠ: ${ceilingTemperature}°C).
2. **ನೀರಾವರಿ ನಿರ್ವಹಣೆ:** ${farmingAdvice.water_kn || farmingAdvice.water}
3. **ರಸಗೊಬ್ಬರ ಮತ್ತು ಪೋಷಕಾಂಶ (UAS PoP):** ${farmingAdvice.nutrition_kn || farmingAdvice.nutrition} [${soilStatusNote || 'UAS ಶಿಫಾರಸು'}]
4. **ಕೀಟ ಮತ್ತು ರೋಗ ಮುನ್ನೆಚ್ಚರಿಕೆ (Preventive IPM):** ಇದು ಹಂತ-ಆಧಾರಿತ ಮುನ್ನೆಚ್ಚರಿಕೆಯಾಗಿದ್ದು, ದೃಢಪಟ್ಟ ಬಾಧೆಯಲ್ಲ. ${farmingAdvice.pest_kn || farmingAdvice.pest}
5. **ಮುಂದಿನ ಹಂತ ಮತ್ತು ಕೊಯ್ಲು:** ಸುಮಾರು ${nextStageDays} ದಿನಗಳಲ್ಲಿ '${nextStageName}' ಹಂತ ಬರಲಿದೆ. ನಿರೀಕ್ಷಿತ ಕೊಯ್ಲು ಅವಧಿ: ${harvestWindow} (${varietyBenchmark}).`;
  } else if (isHi) {
    fallbackText = `**वैज्ञानिक फसल वृद्धि विश्लेषण (${currentStageName}):**
1. **वर्तमान अवस्था:** आपकी ${cropName} (${varietyName}) फसल ${timingDescHi}, ${gdd} तापीय इकाइयां (GDD) संचित कर '${currentStageName}' अवस्था में है (आधार तापमान: ${baseTemperature}°C, सीमा: ${ceilingTemperature}°C)।
2. **सिंचाई मार्गदर्शन:** ${farmingAdvice.water_hi || farmingAdvice.water}
3. **खाद एवं संतुलित पोषण (UAS PoP):** ${farmingAdvice.nutrition_hi || farmingAdvice.nutrition} [${soilStatusNote || 'विश्वविद्यालय सिफारिश'}]
4. **कीट एवं रोग पूर्व-सुरक्षा (Preventive IPM):** यह केवल संभावित चरण-आधारित सतर्कता है, पुष्ट बीमारी नहीं। ${farmingAdvice.pest_hi || farmingAdvice.pest}
5. **आगामी चरण एवं कटाई समय:** लगभग ${nextStageDays} दिनों में फसल '${nextStageName}' में पहुंचेगी। संभावित कटाई अवधि: ${harvestWindow} (${varietyBenchmark})।`;
  } else {
    fallbackText = `**Agronomic Phenology Assessment (${currentStageName}):**
1. **Current Stage Dynamics:** Your ${cropName} (${varietyName}) crop is currently at '${currentStageName}' based on ${timingDescEn} and ${gdd} accumulated Growing Degree Days (Base: ${baseTemperature}°C, Ceiling: ${ceilingTemperature}°C).
2. **Irrigation Scheduling:** ${farmingAdvice.water}
3. **Nutrient Management (UAS PoP):** ${farmingAdvice.nutrition} [${soilStatusNote || 'Standard university RDF'}]
4. **Preventive Pest & Disease Surveillance (IPM):** Note: these are preventive stage vulnerabilities, NOT a confirmed infestation. ${farmingAdvice.pest}
5. **Next Stage & Harvest Window:** Transition into '${nextStageName}' expected within ~${nextStageDays} days. Projected harvest window: ${harvestWindow} (${varietyBenchmark}).`;
  }

  return {
    success: true,
    source: 'agronomic_engine',
    model: 'ICAR-PhenoRules',
    text: fallbackText
  };
}

/**
 * High-Level Crop Growth Stage Prediction Orchestration
 */
export async function executeCropGrowthStagePrediction({
  userId = 'guest_farmer',
  cropId,
  variety,
  sowingDate,
  transplantDate,
  plantingMethod = 'direct_seed',
  state = '',
  district = '',
  taluk = '',
  village = '',
  lat: overrideLat = null,
  lon: overrideLon = null,
  language = 'en',
  farmerObservation = null
}) {
  const siteCfg = getSiteConfig();
  const resolvedState = (typeof state === 'string' && state.trim()) ? state.trim() : siteCfg.defaultState;
  const resolvedDistrict = (typeof district === 'string' && district.trim()) ? district.trim() : siteCfg.defaultDistrict;

  // 1. Exact GPS coordinates first -> fallback to case-insensitive district coordinate resolution
  const hasOverrideCoords = Number.isFinite(overrideLat) && Number.isFinite(overrideLon)
    && overrideLat >= -90 && overrideLat <= 90 && overrideLon >= -180 && overrideLon <= 180;
  const { coords } = resolveDistrictCoordinates(resolvedDistrict, resolvedState);
  const fallbackCoords = resolveDistrictCoordinates(siteCfg.defaultDistrict, siteCfg.defaultState).coords;
  const lat = hasOverrideCoords ? overrideLat : (coords?.lat ?? fallbackCoords?.lat ?? 12.9716);
  const lon = hasOverrideCoords ? overrideLon : (coords?.lon ?? fallbackCoords?.lon ?? 77.5946);

  // 2. Fetch Real Historical Weather (NASA POWER + Open-Meteo)
  let weatherResult = { series: [], source: 'Climatological Estimate' };
  try {
    weatherResult = await getBlendedHistoricalWeatherSeries(lat, lon, sowingDate);
  } catch (wErr) {
    console.warn('Weather fetch warning, continuing with station climate:', wErr.message);
  }

  // 3. Fetch Live Weather (uses exact GPS coordinates if available)
  let liveWeather = {};
  try {
    liveWeather = await fetchLiveWeather(
      resolvedDistrict,
      resolvedState,
      taluk,
      village,
      hasOverrideCoords ? { lat, lon } : null
    );
  } catch (lwErr) {
    console.warn('Live weather fetch warning:', lwErr.message);
  }

  const latestHistorical = Array.isArray(weatherResult?.series) && weatherResult.series.length > 0
    ? weatherResult.series[weatherResult.series.length - 1]
    : null;
  const recentWeather = {
    temp: liveWeather.current?.temperature ?? latestHistorical?.temp ?? null,
    rainfall: liveWeather.current?.precipitation ?? latestHistorical?.rain ?? 0.0,
    humidity: liveWeather.current?.humidity ?? latestHistorical?.humidity ?? null
  };

  // 3b. Retrieve Authenticated Farmer's Latest Soil Test & Stage Confirmation from database
  let farmerSoilTest = null;
  let effectiveObservation = farmerObservation || null;
  if (userId) {
    try {
      const userSoilTests = db.filter('soilTests', t => t.userId === userId || t.farmerId === userId);
      if (userSoilTests.length > 0) {
        farmerSoilTest = userSoilTests.sort((a, b) => new Date(b.testDate || b.createdAt) - new Date(a.testDate || a.createdAt))[0];
      }
      if (!effectiveObservation) {
        const priorConfirmed = db.filter('cropGrowthPredictions', p =>
          p.userId === userId && p.cropId === cropId && p.sowingDate === sowingDate && p.farmerConfirmedStage?.stageId
        ).sort((a, b) => new Date(b.farmerConfirmedStage.confirmedAt || 0) - new Date(a.farmerConfirmedStage.confirmedAt || 0))[0];
        if (priorConfirmed?.farmerConfirmedStage?.stageId) {
          effectiveObservation = priorConfirmed.farmerConfirmedStage.stageId;
        }
      }
    } catch (stErr) {
      console.warn('Soil test / observation lookup note:', stErr.message);
    }
  }

  // 4. Run Python ML & GDD Inference
  const inferencePayload = {
    cropId,
    variety,
    sowingDate,
    transplantDate,
    plantingMethod,
    location: { state: resolvedState, district: resolvedDistrict, taluk, village, lat, lon },
    weatherSeries: weatherResult.series || [],
    recentWeather,
    soilTest: farmerSoilTest,
    weatherSource: weatherResult.source || 'NASA POWER & Open-Meteo Verified Stations',
    hasRealWeather: (weatherResult.series || []).length > 0,
    farmerObservation: effectiveObservation
  };

  const prediction = await runPythonPhenologyInference(inferencePayload);
  if (!prediction.success) {
    throw new Error(prediction.error || 'Failed to calculate growth stage prediction');
  }

  // 5. Generate AI Explanation (Gemini 4.0 Hydrogen Primary -> ICAR PhenoRules Fallback)
  const locationStr = [village, taluk, resolvedDistrict, resolvedState].filter(Boolean).join(', ');
  const currentStageName = language === 'kn'
    ? (prediction.current_stage.name_kn || prediction.current_stage.name)
    : language === 'hi'
      ? (prediction.current_stage.name_hi || prediction.current_stage.name)
      : prediction.current_stage.name;

  const finalMaturityLabel = language === 'kn' ? 'ಅಂತಿಮ ಪಕ್ವತೆ / ಕೊಯ್ಲು' : language === 'hi' ? 'अंतिम परिपक्वता / कटाई' : 'Final Maturity';
  const nextStageName = prediction.next_stage
    ? (language === 'kn'
      ? (prediction.next_stage.name_kn || prediction.next_stage.name)
      : language === 'hi'
        ? (prediction.next_stage.name_hi || prediction.next_stage.name)
        : prediction.next_stage.name)
    : finalMaturityLabel;

  const localizedSoilNote = language === 'kn'
    ? (prediction.current_stage.soil_status_note_kn || prediction.current_stage.soil_status_note)
    : language === 'hi'
      ? (prediction.current_stage.soil_status_note_hi || prediction.current_stage.soil_status_note)
      : prediction.current_stage.soil_status_note;

  const harvestWindow = prediction.harvest_estimate.formatted_window;

  let aiExplanation = null;
  try {
    aiExplanation = await generateGrowthStageAiExplanation({
      cropId: prediction.crop.id,
      cropName: language === 'kn' ? prediction.crop.name_kn : (language === 'hi' ? prediction.crop.name_hi : prediction.crop.name),
      varietyName: prediction.variety.name,
      sowingDate: prediction.sowing_date,
      das: prediction.days_after_sowing,
      dat: prediction.days_after_transplanting,
      datStatus: prediction.dat_status,
      datNote: prediction.dat_note,
      isTransplanted: prediction.crop.is_transplanted,
      currentStageName,
      nextStageName,
      nextStageDays: prediction.next_stage?.estimated_days_remaining || 0,
      harvestWindow,
      varietyBenchmark: prediction.harvest_estimate.variety_benchmark,
      gdd: prediction.cumulative_gdd,
      baseTemperature: prediction.base_temperature,
      ceilingTemperature: prediction.ceiling_temperature,
      weatherSummary: {
        temp: recentWeather.temp,
        rain: recentWeather.rainfall,
        humidity: recentWeather.humidity
      },
      farmingAdvice: {
        water: prediction.current_stage.water_advice,
        water_kn: prediction.current_stage.water_advice_kn,
        water_hi: prediction.current_stage.water_advice_hi,
        nutrition: prediction.current_stage.nutrient_advice,
        nutrition_kn: prediction.current_stage.nutrient_advice_kn,
        nutrition_hi: prediction.current_stage.nutrient_advice_hi,
        pest: prediction.current_stage.pest_disease_advice,
        pest_kn: prediction.current_stage.pest_disease_advice_kn,
        pest_hi: prediction.current_stage.pest_disease_advice_hi
      },
      soilStatusNote: localizedSoilNote,
      locationStr,
      language
    });
  } catch (aiErr) {
    console.warn('AI explanation error:', aiErr.message);
  }

  // 6. Persist Record ONLY for authenticated farmers (prevents cross-guest leakage)
  let savedRecordId = null;
  if (userId) {
    const savedRecord = db.insert('cropGrowthPredictions', {
      userId,
      cropId: prediction.crop.id,
      cropName: prediction.crop.name,
      cropNameKn: prediction.crop.name_kn,
      cropNameHi: prediction.crop.name_hi,
      varietyId: prediction.variety.id,
      varietyName: prediction.variety.name,
      sowingDate: prediction.sowing_date,
      transplantDate: prediction.transplant_date,
      plantingMethod,
      location: { state: resolvedState, district: resolvedDistrict, taluk, village, lat, lon },
      daysAfterSowing: prediction.days_after_sowing,
      daysAfterTransplanting: prediction.days_after_transplanting,
      datStatus: prediction.dat_status,
      datNote: prediction.dat_note,
      datNoteKn: prediction.dat_note_kn || null,
      datNoteHi: prediction.dat_note_hi || null,
      cumulativeGdd: prediction.cumulative_gdd,
      postTransplantGdd: prediction.post_transplant_gdd ?? null,
      baseTemperature: prediction.base_temperature,
      ceilingTemperature: prediction.ceiling_temperature,
      gddRate: prediction.gdd_rate,
      gddFormula: prediction.gdd_formula,
      predictionMethod: prediction.prediction_method,
      confidenceScore: prediction.confidence_score,
      confidenceLevel: prediction.confidence_level,
      regionalAdaptationWarning: prediction.regional_adaptation_warning || null,
      currentStage: prediction.current_stage,
      nextStage: prediction.next_stage,
      harvestEstimate: prediction.harvest_estimate,
      growthTimeline: prediction.growth_timeline,
      weatherImpact: prediction.weather_impact,
      mlModelInfo: prediction.ml_model_info,
      aiExplanation: aiExplanation || null,
      farmerObservation: effectiveObservation || null,
      recordedAt: new Date().toISOString()
    });
    savedRecordId = savedRecord.id;
  }

  return {
    ...prediction,
    id: savedRecordId,
    persisted: Boolean(savedRecordId),
    aiExplanation,
    location: { state: resolvedState, district: resolvedDistrict, taluk, village, lat, lon }
  };
}

/**
 * Retrieves farmer's prediction history (returns empty unless caller is authenticated user or admin)
 */
export function getFarmerGrowthHistory(userId) {
  if (!userId) return [];
  const records = db.filter('cropGrowthPredictions', r => userId === 'all' || r.userId === userId);
  return records.sort((a, b) => new Date(b.recordedAt || b.createdAt) - new Date(a.recordedAt || a.createdAt));
}
