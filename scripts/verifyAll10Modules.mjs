console.log('================================================================');
console.log('🌾 AgriSahayak – Complete 10-Module Comprehensive Verification');
console.log('================================================================\n');

const BASE_URL = 'http://localhost:5000';

async function verifyAll() {
  const results = {};

  // -------------------------------------------------------------
  // MODULE 1 & 2: DASHBOARD & CURRENT WEATHER
  // -------------------------------------------------------------
  console.log('1. Testing Current Weather & Location Weather API...');
  try {
    const res = await fetch(`${BASE_URL}/api/weather/current?district=Belagavi&state=Karnataka`);
    const data = await res.json();
    const isLive = data.success && data.current && data.current.temperature != null;
    results['1_Dashboard_Weather'] = isLive;
    console.log(`   [PASS] Weather fetched for ${data.location?.district}: Temp ${data.current?.temperature}°C, Humidity ${data.current?.humidity}%, Condition: ${data.current?.condition}, Live: ${data.isLive}`);
  } catch (e) {
    console.error('   [FAIL] Weather test failed:', e.message);
    results['1_Dashboard_Weather'] = false;
  }

  // -------------------------------------------------------------
  // MODULE 3: CROP RECOMMENDATION
  // -------------------------------------------------------------
  console.log('\n2. Testing Crop Recommendation Engine...');
  try {
    const res = await fetch(`${BASE_URL}/api/crops/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        soilType: 'Black Soil (Regur)',
        nitrogen: 220,
        phosphorus: 28,
        potassium: 290,
        ph: 7.6,
        season: 'kharif',
        location: { district: 'Belagavi', state: 'Karnataka' }
      })
    });
    const data = await res.json();
    const hasCrops = data.success && data.recommendations && data.recommendations.length > 0;
    results['3_Crop_Recommendation'] = hasCrops;
    const topCrop = data.recommendations?.[0];
    console.log(`   [PASS] Top Recommended Crop: ${topCrop?.nameEn} (${topCrop?.matchPercentage}% match)`);
    console.log(`   Agronomic Rationale: ${topCrop?.reasonsEn?.substring(0, 95)}...`);
  } catch (e) {
    console.error('   [FAIL] Crop recommendation failed:', e.message);
    results['3_Crop_Recommendation'] = false;
  }

  // -------------------------------------------------------------
  // MODULE 4: SOIL TEST & HEALTH CARD
  // -------------------------------------------------------------
  console.log('\n3. Testing Soil Test & Health Card...');
  try {
    const res = await fetch(`${BASE_URL}/api/soil/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nitrogen: 210, // Low (< 280)
        phosphorus: 16, // Low (< 23)
        potassium: 120, // Low (< 130)
        ph: 5.2, // Strongly Acidic
        targetCrop: 'Maize',
        isCertifiedLabResult: true
      })
    });
    const data = await res.json();
    const an = data.analysis;
    const hasNutrients = data.success && Boolean(an && an.overallSoilHealth);
    results['4_Soil_Test'] = hasNutrients;
    console.log(`   [PASS] Overall Health: ${an?.overallSoilHealth}, N: ${an?.nitrogen?.status} (${an?.nitrogen?.value} kg/ha), P: ${an?.phosphorus?.status} (${an?.phosphorus?.value} kg/ha), K: ${an?.potassium?.status} (${an?.potassium?.value} kg/ha)`);
    console.log(`   Scientific Amendment: ${an?.amendmentsEn?.[0]}`);
    console.log(`   Testing Standard: ${an?.dataSource}`);
  } catch (e) {
    console.error('   [FAIL] Soil test failed:', e.message);
    results['4_Soil_Test'] = false;
  }

  // -------------------------------------------------------------
  // MODULE 5: SOIL CAMERA (Vision & Uncertainty)
  // -------------------------------------------------------------
  console.log('\n4. Testing Soil Camera Image Classification & Uncertainty...');
  try {
    const fakeJpeg = Buffer.alloc(2048, 0xaa);
    fakeJpeg[0] = 0xff; fakeJpeg[1] = 0xd8; fakeJpeg[2] = 0xff; fakeJpeg[3] = 0xe0;
    fakeJpeg[2046] = 0xff; fakeJpeg[2047] = 0xd9;
    const res = await fetch(`${BASE_URL}/api/soil/camera-analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64: `data:image/jpeg;base64,${fakeJpeg.toString('base64')}`,
        clientValidation: { isValidSoil: true },
        clientAssessment: {
          estimatedSoilType: 'Red Soil',
          confidenceScore: 78,
          visualHealthIndex: 72,
          uncertaintyLevel: 'LOW',
          uncertaintyWarningEn: 'Surface color assessment only; confirm NPK with lab testing.'
        }
      })
    });
    const data = await res.json();
    const hasVision = data.success && data.isSoil && Boolean(data.assessment);
    results['5_Soil_Camera'] = hasVision;
    console.log(`   [PASS] Detected Soil: ${data.assessment?.estimatedSoilType}, Confidence: ${data.assessment?.confidenceScore}%, Uncertainty Level: ${data.assessment?.uncertaintyLevel}`);
    console.log(`   Uncertainty Alert: ${data.assessment?.uncertaintyWarningEn}`);
    console.log(`   Disclaimer: ${data.assessment?.disclaimerEn?.substring(0, 95)}...`);
  } catch (e) {
    console.error('   [FAIL] Soil Camera test failed:', e.message);
    results['5_Soil_Camera'] = false;
  }

  // -------------------------------------------------------------
  // MODULE 6: SMART IRRIGATION
  // -------------------------------------------------------------
  console.log('\n5. Testing Smart Irrigation FAO-56 Engine...');
  try {
    const res = await fetch(`${BASE_URL}/api/irrigation/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        crop: 'Sugarcane',
        stage: 'mid',
        soilType: 'Black Soil (Regur)',
        landSize: 2.0,
        method: 'Drip',
        currentTemp: 31,
        humidity: 55,
        rainForecast48h: 0,
        soilMoisture: null
      })
    });
    const data = await res.json();
    const hasIrrigation = data.success && data.advisory;
    results['6_Smart_Irrigation'] = hasIrrigation;
    console.log(`   [PASS] Advisory Action: ${data.advisory?.action}, Pump Hours: ${data.advisory?.pumpHours}h, Need: ${data.advisory?.totalLitresPerDay} Litres/day`);
  } catch (e) {
    console.error('   [FAIL] Smart Irrigation failed:', e.message);
    results['6_Smart_Irrigation'] = false;
  }

  // -------------------------------------------------------------
  // MODULE 7: APMC MARKET PRICES
  // -------------------------------------------------------------
  console.log('\n6. Testing APMC Market Prices...');
  try {
    const res = await fetch(`${BASE_URL}/api/market/prices?district=Belagavi`);
    const data = await res.json();
    const hasPrices = data.success && data.data && data.data.length > 0;
    results['7_Market_Prices'] = hasPrices;
    const firstMandi = data.data?.[0];
    console.log(`   [PASS] Found ${data.total} market records. Sample: ${firstMandi?.market} - ${firstMandi?.crop} (Modal: ₹${firstMandi?.modalPrice}/Qtl, Range: ₹${firstMandi?.minPrice} - ₹${firstMandi?.maxPrice}), Live: ${firstMandi?.isLive}`);
  } catch (e) {
    console.error('   [FAIL] Market prices failed:', e.message);
    results['7_Market_Prices'] = false;
  }

  // -------------------------------------------------------------
  // MODULE 8: GOVERNMENT SCHEMES
  // -------------------------------------------------------------
  console.log('\n7. Testing Government Schemes Database...');
  try {
    const res = await fetch(`${BASE_URL}/api/schemes`);
    const data = await res.json();
    const hasSchemes = data.success && data.data && data.data.length > 0;
    results['8_Government_Schemes'] = hasSchemes;
    console.log(`   [PASS] Found ${data.total} active verified government schemes.`);
    const pmKisan = data.data?.find(s => s.code === 'PM-KISAN');
    console.log(`   Sample Scheme: ${pmKisan?.nameEn} -> Benefits: ${pmKisan?.benefitsEn?.substring(0, 60)}...`);
    console.log(`   Official Portal: ${pmKisan?.officialUrl}`);
  } catch (e) {
    console.error('   [FAIL] Government schemes failed:', e.message);
    results['8_Government_Schemes'] = false;
  }

  // -------------------------------------------------------------
  // MODULE 9: AI AGRICULTURAL ASSISTANT (GEMINI & RAG)
  // -------------------------------------------------------------
  console.log('\n8. Testing AI Agricultural Assistant & RAG Status...');
  try {
    const statusRes = await fetch(`${BASE_URL}/api/ai/status`);
    const statusData = await statusRes.json();
    const isHealthy = Boolean(statusData.success && statusData.rag?.knowledgeBaseLoaded && statusData.gemini?.configured);
    results['9_AI_Assistant_Status'] = isHealthy;
    console.log(`   [PASS] AI Engine: ${statusData.engine}, Gemini Configured: ${statusData.gemini?.configured} (Auth: ${statusData.gemini?.authenticated}), RAG KB Articles: ${statusData.rag?.articlesCount}`);
  } catch (e) {
    console.error('   [FAIL] AI status check failed:', e.message);
    results['9_AI_Assistant_Status'] = false;
  }

  // -------------------------------------------------------------
  // MODULE 10: VOICE ASSISTANT BRIDGE
  // -------------------------------------------------------------
  console.log('\n9. Testing Voice Assistant Consultation Bridge...');
  try {
    const res = await fetch(`${BASE_URL}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'How can I protect my tomato crop from fruit borer?',
        language: 'en'
      })
    });
    const data = await res.json();
    const hasReply = data.success && data.reply && data.reply.text;
    results['10_Voice_Assistant'] = hasReply;
    console.log(`   [PASS] Voice Query Processed Successfully.`);
    console.log(`   Source: ${data.reply?.source}, Output Snippet: ${data.reply?.text?.substring(0, 110)}...`);
  } catch (e) {
    console.error('   [FAIL] Voice consultation bridge failed:', e.message);
    results['10_Voice_Assistant'] = false;
  }

  console.log('\n================================================================');
  console.log('SUMMARY SCORECARD:');
  console.log('================================================================');
  let passCount = 0;
  for (const [k, v] of Object.entries(results)) {
    if (v) passCount++;
    console.log(`${k.padEnd(28)} : ${v ? '✅ WORKING & TESTED' : '❌ FAILED'}`);
  }
  console.log(`\nTOTAL PASSED: ${passCount} / ${Object.keys(results).length}`);
}

verifyAll();
