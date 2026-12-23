import bcrypt from 'bcryptjs';
import { db } from './db.js';
import { getDefaultSiteConfig, getTodayIST, getCurrentYearIST } from './config.js';
import { MSP_RATES } from './services/marketEngine.js';

/**
 * Dynamic Database Bootstrap & Seeding
 * - ZERO hardcoded credentials (passwords, emails, or mobile numbers) are embedded in source code.
 * - Optional initial admin creation occurs ONLY when INITIAL_ADMIN_EMAIL (or INITIAL_ADMIN_MOBILE)
 *   and INITIAL_ADMIN_PASSWORD are explicitly supplied via environment variables.
 * - Otherwise, the first admin is configured securely via the live First-Run Setup UI (/api/auth/setup-admin).
 */
export async function seedDatabase() {
  // 1. Seed dynamic Site Configuration if not yet stored in DB
  const existingConfig = db.findById('siteConfig', 'primary_site_config');
  if (!existingConfig) {
    db.insert('siteConfig', getDefaultSiteConfig());
  }

  // 2. Seed dynamic MSP Rates collection if empty (editable live from Admin Dashboard)
  const storedMsp = db.get('mspRates');
  if (storedMsp.length === 0) {
    const yearIST = getCurrentYearIST();
    const mspRows = Object.entries(MSP_RATES).map(([cropId, msp]) => ({
      id: `msp_${cropId}`,
      cropId,
      msp: Number(msp),
      unit: '₹/Quintal',
      seasonYear: `${yearIST}-${String((yearIST + 1) % 100).padStart(2, '0')}`
    }));
    db.insertMany('mspRates', mspRows);
  }

  // 3. Optional environment-driven Admin bootstrap (ZERO hardcoded passwords or emails)
  const users = db.get('users');
  const hasAdmin = users.some(u => u.role === 'admin');
  const envAdminEmail = (process.env.INITIAL_ADMIN_EMAIL || '').trim().toLowerCase();
  const envAdminMobile = (process.env.INITIAL_ADMIN_MOBILE || '').trim().replace(/[\s-]/g, '');
  const envAdminPassword = (process.env.INITIAL_ADMIN_PASSWORD || '').trim();
  const envAdminName = (process.env.INITIAL_ADMIN_NAME || 'System Administrator').trim();

  if (!hasAdmin && envAdminPassword.length >= 6 && (envAdminEmail || envAdminMobile)) {
    console.log('Bootstrapping initial administrator account from environment variables...');
    const passwordHash = await bcrypt.hash(envAdminPassword, 10);
    const siteCfg = getDefaultSiteConfig();
    db.insert('users', {
      fullName: envAdminName,
      mobile: envAdminMobile,
      email: envAdminEmail,
      passwordHash,
      role: 'admin',
      state: siteCfg.defaultState,
      district: siteCfg.defaultDistrict,
      taluk: '',
      village: '',
      primaryCrop: siteCfg.defaultCrop,
      secondaryCrop: '',
      landSize: siteCfg.defaultLandSize,
      preferredLanguage: 'en',
      lastLoginAt: null
    });
  }

  // 4. Seed Government Schemes if empty (editable live from Admin Dashboard)
  const schemes = db.get('governmentSchemes');
  if (schemes.length === 0) {
    console.log('Seeding Government Agriculture Schemes...');

    const initialSchemes = [
      {
        id: 'sch_pm_kisan',
        code: 'PM-KISAN',
        category: 'financial_support',
        nameEn: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
        nameKn: 'ಪಿಎಂ-ಕಿಸಾನ್ (ಪ್ರಧಾನ ಮಂತ್ರಿ ಕಿಸಾನ್ ಸಮ್ಮಾನ್ ನಿಧಿ)',
        nameHi: 'पीएम-किसान (प्रधानमंत्री किसान सम्मान निधि)',
        descEn: 'Income support scheme providing direct financial benefit to landholding farmer families across India.',
        descKn: 'ಭಾರತದಾದ್ಯಂತ ಭೂಮಿ ಹೊಂದಿರುವ ರೈತ ಕುಟುಂಬಗಳಿಗೆ ನೇರ ಆರ್ಥಿಕ ಬೆಂಬಲ ನೀಡುವ ಆದಾಯ ಬೆಂಬಲ ಯೋಜನೆ.',
        descHi: 'देश भर के भूमिधारक किसान परिवारों को प्रत्यक्ष वित्तीय सहायता प्रदान करने वाली आय सहायता योजना।',
        eligibilityEn: 'All landholding farmer families having cultivable landholding in their names. Institutional landholders and income-tax payers are excluded.',
        eligibilityKn: 'ತಮ್ಮ ಹೆಸರಿನಲ್ಲಿ ಸಾಗುವಳಿ ಮಾಡಬಹುದಾದ ಭೂಮಿಯನ್ನು ಹೊಂದಿರುವ ಎಲ್ಲಾ ರೈತ ಕುಟುಂಬಗಳು. ಆದಾಯ ತೆರಿಗೆ ಪಾವತಿದಾರರಿಗೆ ಅನ್ವಯಿಸುವುದಿಲ್ಲ.',
        eligibilityHi: 'अपने नाम पर कृषि योग्य भूमि रखने वाले सभी किसान परिवार। आयकर दाता और संस्थागत भूमिधारक पात्र नहीं हैं।',
        benefitsEn: '₹6,000 per year transferred directly to bank accounts in 3 equal four-monthly installments of ₹2,000 each.',
        benefitsKn: 'ಪ್ರತಿ ವರ್ಷ ₹6,000 ಮೊತ್ತವನ್ನು ತಲಾ ₹2,000 ರ 3 ಕಂತುಗಳಲ್ಲಿ ನೇರವಾಗಿ ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ ಜಮೆ ಮಾಡಲಾಗುತ್ತದೆ.',
        benefitsHi: 'प्रति वर्ष ₹6,000 की राशि ₹2,000 की 3 समान किश्तों में सीधे बैंक खाते में हस्तांतरित की जाती है।',
        documentsEn: 'Aadhaar Card, Land Ownership Document (RTC/Pahani/7-12), Active Bank Account Passbook.',
        documentsKn: 'ಆಧಾರ್ ಕಾರ್ಡ್, ಪಹಣಿ/ಆರ್‌ಟಿಸಿ (ಭೂ ದಾಖಲೆ), ಚಾಲ್ತಿಯಲ್ಲಿರುವ ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್.',
        documentsHi: 'आधार कार्ड, भूमि स्वामित्व दस्तावेज (खतौनी/भूलेख), सक्रिय बैंक पासबुक।',
        applicationProcessEn: 'Apply online via the official scheme portal or visit the nearest Common Service Centre (CSC) or local Agriculture Department office.',
        applicationProcessKn: 'ಅಧಿಕೃತ ಯೋಜನಾ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಅಥವಾ ಹತ್ತಿರದ ಗ್ರಾಮ ಒನ್ / ಸಿಎಸ್‌ಸಿ ಕೇಂದ್ರದಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.',
        applicationProcessHi: 'आधिकारिक योजना पोर्टल पर ऑनलाइन आवेदन करें या निकटतम जन सेवा केंद्र (CSC) पर जाएं।',
        officialUrl: 'https://pmkisan.gov.in',
        isActive: true
      },
      {
        id: 'sch_pmfby',
        code: 'PMFBY',
        category: 'insurance',
        nameEn: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
        nameKn: 'ಪ್ರಧಾನ ಮಂತ್ರಿ ಫಸಲ್ ಬಿಮಾ ಯೋಜನೆ (ಪಿಎಂಎಫ್‌ಬಿವೈ)',
        nameHi: 'प्रधानमंत्री फसल बीमा योजना (पीएमएफबीवाय)',
        descEn: 'Comprehensive risk insurance coverage for crops against non-preventable natural risks from pre-sowing to post-harvest.',
        descKn: 'ಬಿತ್ತನೆಯಿಂದ ಕಟಾವಿನ ನಂತರದ ನೈಸರ್ಗಿಕ ವಿಕೋಪಗಳು ಮತ್ತು ಅನಿರೀಕ್ಷಿತ ಹಾನಿಗಳಿಂದ ಬೆಳೆಗಳಿಗೆ ಸಮಗ್ರ ವಿಮಾ ರಕ್ಷಣೆ.',
        descHi: 'बुवाई से लेकर कटाई के बाद तक प्राकृतिक आपदाओं से होने वाले नुकसान के खिलाफ व्यापक फसल बीमा कवरेज।',
        eligibilityEn: 'All farmers including sharecroppers and tenant farmers growing notified crops in notified areas.',
        eligibilityKn: 'ಅಧಿಸೂಚಿತ ಪ್ರದೇಶಗಳಲ್ಲಿ ಅಧಿಸೂಚಿತ ಬೆಳೆಗಳನ್ನು ಬೆಳೆಯುವ ಗೇಣಿದಾರರು ಸೇರಿದಂತೆ ಎಲ್ಲಾ ರೈತರು.',
        eligibilityHi: 'अधिसूचित क्षेत्रों में अधिसूचित फसलें उगाने वाले बटाईदार और काश्तकार किसानों सहित सभी किसान।',
        benefitsEn: 'Low premium: 2% for Kharif crops, 1.5% for Rabi crops, and 5% for annual commercial/horticultural crops. Full claim settlement on damage.',
        benefitsKn: 'ಅತ್ಯಂತ ಕಡಿಮೆ ಪ್ರೀಮಿಯಂ: ಮುಂಗಾರು ಬೆಳೆಗೆ 2%, ಹಿಂಗಾರು ಬೆಳೆಗೆ 1.5%, ತೋಟಗಾರಿಕೆ ಬೆಳೆಗೆ 5%. ಹಾನಿಯಾದಲ್ಲಿ ಪೂರ್ಣ ಪರಿಹಾರ.',
        benefitsHi: 'न्यूनतम प्रीमियम: खरीफ के लिए 2%, रबी के लिए 1.5% और वाणिज्यिक/बागवानी फसलों के लिए 5%। नुकसान पर पूरा क्लेम।',
        documentsEn: 'Land Record (RTC/Khatauni), Sowing Certificate, Aadhaar Card, Bank Passbook, Tenant Agreement if applicable.',
        documentsKn: 'ಪಹಣಿ/ಆರ್‌ಟಿಸಿ, ಬಿತ್ತನೆ ದೃಢೀಕರಣ ಪತ್ರ, ಆಧಾರ್ ಕಾರ್ಡ್, ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್.',
        documentsHi: 'भूलेख/खतौनी, बुवाई प्रमाण पत्र, आधार कार्ड, बैंक पासबुक।',
        applicationProcessEn: 'Enroll through designated banks, post offices, CSC centres, or the official PMFBY portal before the cutoff date.',
        applicationProcessKn: 'ನಿಗದಿತ ದಿನಾಂಕದೊಳಗೆ ಬ್ಯಾಂಕ್, ಅಂಚೆ ಕಚೇರಿ, ಸಿಎಸ್‌ಸಿ ಕೇಂದ್ರ ಅಥವಾ ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ಮೂಲಕ ನೋಂದಾಯಿಸಿ.',
        applicationProcessHi: 'अंतिम तिथि से पहले बैंक, डाकघर, सीएससी केंद्र या आधिकारिक पोर्टल के माध्यम से आवेदन करें।',
        officialUrl: 'https://pmfby.gov.in',
        isActive: true
      },
      {
        id: 'sch_soil_health_card',
        code: 'SHC',
        category: 'soil',
        nameEn: 'Soil Health Card Scheme',
        nameKn: 'ಮಣ್ಣು ಆರೋಗ್ಯ ಕಾರ್ಡ್ ಯೋಜನೆ',
        nameHi: 'मृदा स्वास्थ्य कार्ड योजना',
        descEn: 'Provides farmers with soil nutrient status reports and tailored fertilizer dosage recommendations to improve yield and soil fertility.',
        descKn: 'ರೈತರಿಗೆ ತಮ್ಮ ಜಮೀನಿನ ಪೋಷಕಾಂಶಗಳ ಮಟ್ಟವನ್ನು ತಿಳಿಸಿ, ಸೂಕ್ತ ರಸಗೊಬ್ಬರ ಮತ್ತು ಮಣ್ಣು ಸುಧಾರಣಾ ಶಿಫಾರಸು ನೀಡುವ ಯೋಜನೆ.',
        descHi: 'किसानों को उनकी मिट्टी की पोषक स्थिति की रिपोर्ट और उपज बढ़ाने के लिए संतुलित उर्वरक सिफारिशें प्रदान करना।',
        eligibilityEn: 'All farmers owning or cultivating agricultural land in India.',
        eligibilityKn: 'ಭಾರತದ ಕೃಷಿ ಭೂಮಿ ಹೊಂದಿರುವ ಅಥವಾ ಸಾಗುವಳಿ ಮಾಡುವ ಎಲ್ಲಾ ರೈತರು.',
        eligibilityHi: 'भारत में कृषि भूमि के स्वामी या कृषक सभी किसान।',
        benefitsEn: 'Free soil testing report covering 12 parameters (N, P, K, S, Zn, Fe, Cu, Mn, Bo, pH, EC, OC) with crop-specific fertilizer advisory.',
        benefitsKn: '12 ಪ್ರಮುಖ ಪೋಷಕಾಂಶಗಳ ಉಚಿತ ಮಣ್ಣು ಪರೀಕ್ಷಾ ವರದಿ ಮತ್ತು ಬೆಳೆ ಆಧಾರಿತ ಸಮಗ್ರ ಪೋಷಕಾಂಶ ಶಿಫಾರಸು.',
        benefitsHi: '12 मुख्य पोषक तत्वों (एन, पी, के, पीएच, आदि) की मुफ्त मिट्टी जांच रिपोर्ट और फसल आधारित उर्वरक सलाह।',
        documentsEn: 'Aadhaar Card, Land Survey Number Details.',
        documentsKn: 'ಆಧಾರ್ ಕಾರ್ಡ್, ಸರ್ವೇ ನಂಬರ್ ವಿವರಗಳು.',
        documentsHi: 'आधार कार्ड, खसरा/खतौनी विवरण।',
        applicationProcessEn: 'Contact the local village agricultural officer (Raitha Samparka Kendra / Krishi Vigyan Kendra) for free sample collection.',
        applicationProcessKn: 'ಮಣ್ಣಿನ ಮಾದರಿ ಸಂಗ್ರಹಕ್ಕಾಗಿ ಸ್ಥಳೀಯ ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ ಅಥವಾ ಕೃಷಿ ಇಲಾಖೆಯನ್ನು ಸಂಪರ್ಕಿಸಿ.',
        applicationProcessHi: 'मिट्टी के नमूने के लिए स्थानीय कृषि अधिकारी या कृषि विज्ञान केंद्र से संपर्क करें।',
        officialUrl: 'https://soilhealth.dac.gov.in',
        isActive: true
      },
      {
        id: 'sch_pmksy',
        code: 'PMKSY',
        category: 'irrigation',
        nameEn: 'PM Krishi Sinchayee Yojana (Per Drop More Crop)',
        nameKn: 'ಪ್ರಧಾನ ಮಂತ್ರಿ ಕೃಷಿ ಸಿಂಚಾಯಿ ಯೋಜನೆ (ಹನಿ ನೀರಾವರಿ)',
        nameHi: 'प्रधानमंत्री कृषि सिंचाई योजना (प्रति बूंद अधिक फसल)',
        descEn: 'Subsidy support for micro-irrigation systems (Drip and Sprinkler) to achieve water-use efficiency and boost crop productivity.',
        descKn: 'ನೀರಿನ ಸದ್ಬಳಕೆ ಮತ್ತು ಇಳುವರಿ ಹೆಚ್ಚಿಸಲು ಹನಿ ಮತ್ತು ತುಂತುರು ನೀರಾವರಿ ಘಟಕಗಳಿಗೆ ಸರಕಾರಿ ಸಬ್ಸಿಡಿ.',
        descHi: 'जल उपयोग दक्षता बढ़ाने और फसल उत्पादन को बढ़ावा देने के लिए ड्रिप एवं स्प्रिंकलर सिंचाई पर भारी सब्सिडी।',
        eligibilityEn: 'Small, marginal, and other landholding farmers with an assured water source.',
        eligibilityKn: 'ನೀರಿನ ಮೂಲ ಹೊಂದಿರುವ ಸಣ್ಣ, ಅತಿ ಸಣ್ಣ ಮತ್ತು ಎಲ್ಲಾ ವರ್ಗದ ರೈತರು.',
        eligibilityHi: 'सुनिश्चित जल स्रोत वाले लघु, सीमांत और अन्य किसान।',
        benefitsEn: 'Up to 55% subsidy for small and marginal farmers, and 45% for other farmers on drip/sprinkler installation (higher in select states).',
        benefitsKn: 'ಸಣ್ಣ ಮತ್ತು ಅತಿ ಸಣ್ಣ ರೈತರಿಗೆ ಶೇ. 55 ರಿಂದ 90% ರವರೆಗೆ ಹನಿ ನೀರಾವರಿ ಘಟಕಕ್ಕೆ ಸಬ್ಸಿಡಿ.',
        benefitsHi: 'ड्रिप/स्प्रिंकलर संयंत्र पर लघु और सीमांत किसानों को 55% से 90% तक की सब्सिडी।',
        documentsEn: 'Land Ownership RTC, Water Source Certificate, Aadhaar, Bank Details, Quotation from authorized vendor.',
        documentsKn: 'ಪಹಣಿ/ಆರ್‌ಟಿಸಿ, ನೀರಿನ ಮೂಲ ದೃಢೀಕರಣ, ಆಧಾರ್, ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್, ಅಧಿಕೃತ ಸಂಸ್ಥೆಯ ಕೊಟೇಶನ್.',
        documentsHi: 'खतौनी, जल स्रोत प्रमाण पत्र, आधार, बैंक विवरण, अधिकृत विक्रेता कोटेशन।',
        applicationProcessEn: 'Apply through the State Horticulture / Agriculture Department portal or Taluk Horticulture Office.',
        applicationProcessKn: 'ತಾಲೂಕು ತೋಟಗಾರಿಕೆ ಅಥವಾ ಕೃಷಿ ಇಲಾಖೆಯ ಕಚೇರಿಯಲ್ಲಿ ಅಥವಾ ಇ-ತೋಟಗಾರಿಕೆ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.',
        applicationProcessHi: 'राज्य कृषि/उद्यान विभाग के पोर्टल या प्रखंड कार्यालय में आवेदन करें।',
        officialUrl: 'https://pmksy.gov.in',
        isActive: true
      },
      {
        id: 'sch_kcc',
        code: 'KCC',
        category: 'credit',
        nameEn: 'Kisan Credit Card (KCC) Scheme',
        nameKn: 'ಕಿಸಾನ್ ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್ (ಕೆಸಿಸಿ) ಯೋಜನೆ',
        nameHi: 'किसान क्रेडिट कार्ड (केसीसी) योजना',
        descEn: 'Timely and affordable credit facility for farmers to meet cultivation expenses, post-harvest costs, and farm maintenance.',
        descKn: 'ಕೃಷಿ ವೆಚ್ಚ, ಬೀಜ-ಗೊಬ್ಬರ ಖರೀದಿ ಮತ್ತು ಕೃಷಿ ನಿರ್ವಹಣೆಗಾಗಿ ರೈತರಿಗೆ ರಿಯಾಯಿತಿ ಬಡ್ಡಿದರದಲ್ಲಿ ಸಾಲ ಸೌಲಭ್ಯ.',
        descHi: 'खेती की लागत, बीज, खाद और कृषि उपकरणों के रखरखाव के लिए रियायती ब्याज दर पर आसान ऋण सुविधा।',
        eligibilityEn: 'Individual/joint farmers, tenant farmers, sharecroppers, and self-help groups involved in agriculture or allied activities.',
        eligibilityKn: 'ವೈಯಕ್ತಿಕ ರೈತರು, ಗೇಣಿದಾರರು ಮತ್ತು ಕೃಷಿ ಹಾಗೂ ಹೈನುಗಾರಿಕೆಯಲ್ಲಿ ತೊಡಗಿರುವ ರೈತರು.',
        eligibilityHi: 'व्यक्तिगत/संयुक्त कृषक, बटाईदार और कृषि या पशुपालन से जुड़े स्वयं सहायता समूह।',
        benefitsEn: 'Short-term crop loan up to ₹3 Lakh at an effective interest rate of 4% (with 3% prompt repayment incentive). Collateral-free up to ₹1.6 Lakh.',
        benefitsKn: '₹3 ಲಕ್ಷದವರೆಗೆ ಕೇವಲ 4% ರಿಯಾಯಿತಿ ಬಡ್ಡಿದರದಲ್ಲಿ ಬೆಳೆ ಸಾಲ. ₹1.60 ಲಕ್ಷದವರೆಗೆ ಜಾಮೀನು ರಹಿತ.',
        benefitsHi: '₹3 लाख तक का अल्पकालिक ऋण केवल 4% प्रभावी ब्याज दर पर। ₹1.6 लाख तक बिना बंधक।',
        documentsEn: 'Application Form, Land RTC/Ownership Record, Identity & Address Proof (Aadhaar/Voter ID), Passport photo.',
        documentsKn: 'ಅರ್ಜಿ ನಮೂನೆ, ಪಹಣಿ/ಆರ್‌ಟಿಸಿ, ಆಧಾರ್ ಕಾರ್ಡ್, ಭಾವಚಿತ್ರ.',
        documentsHi: 'आवेदन पत्र, भूलेख/खतौनी, आधार कार्ड, पासपोर्ट फोटो।',
        applicationProcessEn: 'Submit application directly at any Nationalized, Gramin, or Cooperative bank branch.',
        applicationProcessKn: 'ನಿಮ್ಮ ಹತ್ತಿರದ ರಾಷ್ಟ್ರೀಕೃತ, ಗ್ರಾಮೀಣ ಅಥವಾ ಸಹಕಾರಿ ಬ್ಯಾಂಕ್ ಶಾಖೆಯಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.',
        applicationProcessHi: 'निकटतम राष्ट्रीयकृत, ग्रामीण या सहकारी बैंक शाखा में आवेदन जमा करें।',
        officialUrl: 'https://www.myscheme.gov.in/schemes/kcc',
        isActive: true
      },
      {
        id: 'sch_pm_kusum',
        code: 'PM-KUSUM',
        category: 'irrigation',
        nameEn: 'PM-KUSUM (Solar Agricultural Pumps Scheme)',
        nameKn: 'ಪಿಎಂ-ಕುಸುಮ್ (ಸೌರ ಕೃಷಿ ಪಂಪ್ ಯೋಜನೆ)',
        nameHi: 'पीएम-कुसुम (सोलर कृषि पंप योजना)',
        descEn: 'Solarizing agriculture by installing standalone solar pumps and solarizing grid-connected agriculture pumps for clean, reliable power.',
        descKn: 'ರೈತರಿಗೆ ಹಗಲು ಹೊತ್ತಿನಲ್ಲಿ ನಿರಂತರ ನೀರಾವರಿ ಒದಗಿಸಲು ಸಬ್ಸಿಡಿ ದರದಲ್ಲಿ ಸೋಲಾರ್ ಪಂಪ್‌ಸೆಟ್ ಅಳವಡಿಕೆ ಯೋಜನೆ.',
        descHi: 'किसानों को दिन में सिंचाई के लिए स्वच्छ ऊर्जा और सोलर पंप सेटों पर 60% से 90% तक की भारी सब्सिडी।',
        eligibilityEn: 'Individual farmers, farmer groups, cooperatives, and water user associations with farmland.',
        eligibilityKn: 'ಕೃಷಿ ಜಮೀನು ಹೊಂದಿರುವ ರೈತರು, ರೈತ ಸಂಘಗಳು ಮತ್ತು ಕೃಷಿ ಸಹಕಾರ ಸಂಘಗಳು.',
        eligibilityHi: 'व्यक्तिगत किसान, कृषक समूह और कृषि सहकारी समितियां।',
        benefitsEn: 'Up to 60% to 90% total subsidy from Central and State governments on solar water pump installation (3HP to 10HP).',
        benefitsKn: '3HP ರಿಂದ 10HP ಸೌರ ಪಂಪ್‌ಸೆಟ್‌ಗಳಿಗೆ ಶೇ. 60 ರಿಂದ 90% ರವರೆಗೆ ಸರಕಾರಿ ಸಬ್ಸಿಡಿ.',
        benefitsHi: '3 एचपी से 10 एचपी तक के सोलर पंप सेटों की स्थापना पर 60% से 90% तक की सरकारी सब्सिडी।',
        documentsEn: 'Land RTC, Borewell/Water source yield certificate, Aadhaar, Bank passbook.',
        documentsKn: 'ಪಹಣಿ/ಆರ್‌ಟಿಸಿ, ಕೊಳವೆಬಾವಿ ನೀರಾವರಿ ಪ್ರಮಾಣಪತ್ರ, ಆಧಾರ್, ಬ್ಯಾಂಕ್ ವಿವರಗಳು.',
        documentsHi: 'जमीन की खतौनी, बोरवेल/जल स्रोत प्रमाण पत्र, आधार, बैंक पासबुक।',
        applicationProcessEn: 'Apply through State Renewable Energy Agency online portals.',
        applicationProcessKn: 'ರಾಜ್ಯ ನವೀಕರಿಸಬಹುದಾದ ಇಂಧನ ಅಭಿವೃದ್ಧಿ ಪೋರ್ಟಲ್ ಮೂಲಕ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.',
        applicationProcessHi: 'राज्य ऊर्जा विकास निगम के पोर्टल पर ऑनलाइन पंजीकरण करें।',
        officialUrl: 'https://pmkusum.mnre.gov.in',
        isActive: true
      },
      {
        id: 'sch_enam',
        code: 'e-NAM',
        category: 'marketing',
        nameEn: 'e-NAM (National Agriculture Market)',
        nameKn: 'ಇ-ನ್ಯಾಮ್ (ರಾಷ್ಟ್ರೀಯ ಕೃಷಿ ಮಾರುಕಟ್ಟೆ)',
        nameHi: 'ई-नाम (राष्ट्रीय कृषि बाजार)',
        descEn: 'Pan-India electronic trading portal networking existing APMC mandis to create a unified national market for agricultural commodities.',
        descKn: 'ರೈತರು ತಮ್ಮ ಉತ್ಪನ್ನಗಳನ್ನು ದೇಶದ ಯಾವುದೇ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಉತ್ತಮ ಬೆಲೆಗೆ ಮಾರಾಟ ಮಾಡಲು ಆನ್‌ಲೈನ್ ವೇದಿಕೆ.',
        descHi: 'किसानों को उनकी उपज का सर्वोत्तम मूल्य दिलाने के लिए देश भर की कृषि मंडियों को जोड़ने वाला ऑनलाइन ट्रेडिंग प्लेटफॉर्म।',
        eligibilityEn: 'All farmers, traders, and Farmer Producer Organizations (FPOs) registered with APMC.',
        eligibilityKn: 'ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ನೋಂದಾಯಿತ ಎಲ್ಲಾ ರೈತರು ಮತ್ತು ರೈತ ಉತ್ಪಾದಕ ಸಂಸ್ಥೆಗಳು.',
        eligibilityHi: 'एपीएमसी से जुड़े सभी किसान, व्यापारी और कृषक उत्पादक संगठन (FPO)।',
        benefitsEn: 'Direct online transparent bidding, higher price discovery, quality assaying, and direct payment into bank account.',
        benefitsKn: 'ಪಾರದರ್ಶಕ ಹರಾಜು ಪ್ರಕ್ರಿಯೆ, ಉತ್ತಮ ಬೆಲೆ, ತಕ್ಷಣದ ಆನ್‌ಲೈನ್ ಬ್ಯಾಂಕ್ ಪಾವತಿ.',
        benefitsHi: 'पारदर्शी ऑनलाइन नीलामी, बेहतर मूल्य, बिचौलियों से मुक्ति और खाते में सीधा भुगतान।',
        documentsEn: 'Aadhaar Card, Bank Account Details, APMC Farmer Registration Slip.',
        documentsKn: 'ಆಧಾರ್ ಕಾರ್ಡ್, ಬ್ಯಾಂಕ್ ವಿವರ, ಎಪಿಎಂಸಿ ನೋಂದಣಿ ವಿವರ.',
        documentsHi: 'आधार कार्ड, बैंक खाता विवरण, मंडी पंजीकरण पर्ची।',
        applicationProcessEn: 'Register free on the e-NAM portal or directly at the e-NAM helpdesk in your local APMC mandi.',
        applicationProcessKn: 'ಅಧಿಕೃತ ಇ-ನ್ಯಾಮ್ ಪೋರ್ಟಲ್ ಅಥವಾ ಸ್ಥಳೀಯ ಎಪಿಎಂಸಿ ಯಾರ್ಡ್‌ನಲ್ಲಿರುವ ಇ-ನ್ಯಾಮ್ ಕೇಂದ್ರದಲ್ಲಿ ನೋಂದಾಯಿಸಿ.',
        applicationProcessHi: 'आधिकारिक ई-नाम पोर्टल या निकटतम एपीएमसी मंडी में ई-नाम हेल्पडेस्क पर निःशुल्क पंजीकरण करें।',
        officialUrl: 'https://enam.gov.in',
        isActive: true
      },
      {
        id: 'sch_raitha_siri',
        code: 'RAITHA-SIRI',
        category: 'state_karnataka',
        nameEn: 'Karnataka Raitha Siri Scheme (Millet Promotion)',
        nameKn: 'ಕರ್ನಾಟಕ ರೈತ ಸಿರಿ ಯೋಜನೆ (ಸಿರಿಧಾನ್ಯ ಪ್ರೋತ್ಸಾಹ)',
        nameHi: 'कर्नाटक रैथा सिरी योजना (मोटा अनाज प्रोत्साहन)',
        descEn: 'Incentive scheme by Government of Karnataka to promote cultivation of nutritious millets (Ragi, Jowar, Foxtail millet, Little millet).',
        descKn: 'ಸಿರಿಧಾನ್ಯಗಳ (ರಾಗಿ, ಜೋಳ, ನವಣೆ, ಸಾಮೆ ಇತ್ಯಾದಿ) ಬೆಳೆಗಾರರಿಗೆ ಕರ್ನಾಟಕ ಸರಕಾರದ ನೇರ ಪ್ರೋತ್ಸಾಹಧನ ಯೋಜನೆ.',
        descHi: 'कर्नाटक सरकार द्वारा पौष्टिक मोटे अनाजों (रागी, ज्वार, बाजरा आदि) की खेती को बढ़ावा देने के लिए प्रत्यक्ष प्रोत्साहन योजना।',
        eligibilityEn: 'Farmers cultivating notified millets in Karnataka on up to 2 hectares of land.',
        eligibilityKn: 'ಕರ್ನಾಟಕದಲ್ಲಿ ಸಿರಿಧಾನ್ಯಗಳನ್ನು ಬೆಳೆಯುವ 2 ಹೆಕ್ಟೇರ್‌ವರೆಗಿನ ಭೂಮಿ ಹೊಂದಿರುವ ರೈತರು.',
        eligibilityHi: 'कर्नाटक में 2 हेक्टेयर तक की भूमि पर अधिसूचित मोटे अनाज की खेती करने वाले किसान।',
        benefitsEn: 'Direct DBT incentive of ₹10,000 per hectare directly credited to the farmer’s bank account.',
        benefitsKn: 'ಪ್ರತಿ ಹೆಕ್ಟೇರ್‌ಗೆ ₹10,000 ನೇರ ಪ್ರೋತ್ಸಾಹಧನ ರೈತರ ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ ಜಮೆ.',
        benefitsHi: 'प्रति हेक्टेयर ₹10,000 की प्रत्यक्ष डीबीटी प्रोत्साहन राशि सीधे किसान के बैंक खाते में।',
        documentsEn: 'Karnataka FID Number (Fruit ID), RTC Pahani, Aadhaar Card, Bank Details.',
        documentsKn: 'ರೈತರ ಎಫ್‌ಐಡಿ (FID) ಸಂಖ್ಯೆ, ಪಹಣಿ, ಆಧಾರ್ ಕಾರ್ಡ್, ಬ್ಯಾಂಕ್ ವಿವರ.',
        documentsHi: 'कर्नाटक एफआईडी संख्या, खतौनी, आधार कार्ड, बैंक विवरण।',
        applicationProcessEn: 'Register on Karnataka FRUITS portal or at Raitha Samparka Kendra.',
        applicationProcessKn: 'ಕರ್ನಾಟಕ ಫ್ರೂಟ್ಸ್ (FRUITS) ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಅಥವಾ ಸ್ಥಳೀಯ ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರದಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.',
        applicationProcessHi: 'कर्नाटक फ्रूट्स (FRUITS) पोर्टल पर या स्थानीय रायथा संपर्क केंद्र में आवेदन करें।',
        officialUrl: 'https://fruits.karnataka.gov.in',
        isActive: true
      }
    ];

    db.insertMany('governmentSchemes', initialSchemes);
  }

  // 5. Seed initial APMC baseline records with dynamic IST date if empty
  const prices = db.get('marketPrices');
  if (prices.length === 0) {
    const today = getTodayIST();
    console.log(`Seeding District Mandi / APMC Market baseline rates for ${today}...`);

    const initialPrices = [
      { state: 'Karnataka', district: 'Tumakuru', market: 'APMC Tumakuru', cropId: 'maize', crop: 'Maize', variety: 'Yellow Hybrid', minPrice: 2180, maxPrice: 2480, modalPrice: 2340, date: today, isLive: true, source: 'State APMC Registry' },
      { state: 'Karnataka', district: 'Tumakuru', market: 'APMC Sira', cropId: 'groundnut', crop: 'Groundnut', variety: 'TMV-2', minPrice: 6500, maxPrice: 7400, modalPrice: 7050, date: today, isLive: true, source: 'State APMC Registry' },
      { state: 'Karnataka', district: 'Mandya', market: 'Mandya APMC', cropId: 'sugarcane', crop: 'Sugarcane', variety: 'Co 86032', minPrice: 3150, maxPrice: 3450, modalPrice: 3300, date: today, isLive: true, source: 'State APMC Registry' },
      { state: 'Karnataka', district: 'Belagavi', market: 'Belagavi APMC', cropId: 'maize', crop: 'Maize', variety: 'Hybrid Yellow', minPrice: 2120, maxPrice: 2420, modalPrice: 2280, date: today, isLive: true, source: 'State APMC Registry' },
      { state: 'Karnataka', district: 'Bengaluru Urban', market: 'Yeshwanthpur APMC', cropId: 'tomato', crop: 'Tomato', variety: 'Hybrid Local', minPrice: 1800, maxPrice: 2600, modalPrice: 2250, date: today, isLive: true, source: 'State APMC Registry' },
      { state: 'Maharashtra', district: 'Nashik', market: 'Lasalgaon Mandi', cropId: 'onion', crop: 'Onion', variety: 'Red Onion', minPrice: 1850, maxPrice: 2550, modalPrice: 2280, date: today, isLive: true, source: 'Maharashtra MSAMB' },
      { state: 'Uttar Pradesh', district: 'Lucknow', market: 'Dubagga Mandi', cropId: 'wheat', crop: 'Wheat', variety: 'Sharbati / PBW-502', minPrice: 2350, maxPrice: 2750, modalPrice: 2540, date: today, isLive: true, source: 'UP Mandi Parishad' },
      { state: 'Punjab', district: 'Ludhiana', market: 'Ludhiana Mandi', cropId: 'wheat', crop: 'Wheat', variety: 'PBW-725', minPrice: 2400, maxPrice: 2800, modalPrice: 2620, date: today, isLive: true, source: 'Punjab Mandi Board' }
    ];

    db.insertMany('marketPrices', initialPrices);
  }

  console.log('Dynamic database initialization complete.');
}
