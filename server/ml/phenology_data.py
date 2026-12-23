"""
Comprehensive Agronomic Phenology and Thermal Time (GDD) Data
Sources: ICAR (Indian Council of Agricultural Research), State Agricultural Universities (UAS Dharwad, UAS Bangalore, PAU Ludhiana, TNAU Coimbatore), and FAO-56 Crop Evapotranspiration & Phenology standards.
"""

CROP_PHENOLOGY = {
    'rice': {
        'id': 'rice',
        'name': 'Rice (Paddy)',
        'name_kn': 'ಭತ್ತ (ನೆಲ್ಲು)',
        'name_hi': 'धान (चावल)',
        't_base': 10.0,
        't_opt': 30.0,
        't_max': 40.0,
        't_ceiling': 40.0,
        'is_transplanted': True,
        'nursery_duration_days': 25,
        'total_gdd': 2400,
        'standard_duration_days': 130,
        'varieties': {
            'sona_masoori': {'name': 'Sona Masoori (BPT 5204)', 'duration_days': 135, 'gdd_factor': 1.04, 'type': 'Medium-Late'},
            'ir_64': {'name': 'IR-64', 'duration_days': 118, 'gdd_factor': 0.91, 'type': 'Early-Medium'},
            'jaya': {'name': 'Jaya', 'duration_days': 130, 'gdd_factor': 1.0, 'type': 'Medium'},
            'pr_126': {'name': 'PR-126 (Punjab)', 'duration_days': 120, 'gdd_factor': 0.92, 'type': 'Early'},
            'basmati_1121': {'name': 'Pusa Basmati 1121', 'duration_days': 142, 'gdd_factor': 1.09, 'type': 'Late'},
            'mtu_1010': {'name': 'MTU-1010 (Cottondora Sannalu)', 'duration_days': 122, 'gdd_factor': 0.94, 'type': 'Early'},
            'local_hybrid': {'name': 'Local / Improved Hybrid', 'duration_days': 125, 'gdd_factor': 0.96, 'type': 'Standard'}
        },
        'stages': [
            {
                'id': 'germination',
                'name': 'Germination & Emergence',
                'name_kn': 'ಬೀಜ ಮೊಳಕೆಯೊಡೆಯುವಿಕೆ',
                'name_hi': 'अंकुरण एवं उद्भव',
                'gdd_start': 0, 'gdd_end': 110,
                'das_min': 0, 'das_max': 7,
                'water_need': 'Saturated soil, maintain thin water film (1-2 cm). Avoid deep flooding.',
                'water_need_kn': 'ಮಣ್ಣಿನಲ್ಲಿ ತೇವಾಂಶವಿರಲಿ, ತೆಳುವಾದ ನೀರಿನ ಪದರ (1-2 ಸೆಂ.ಮೀ) ಸಾಕು. ಅತಿಯಾದ ನೀರು ನಿಲ್ಲಿಸಬೇಡಿ.',
                'water_need_hi': 'खेत में केवल हल्की नमी (1-2 सेमी पानी) रखें। भारी जलभराव से बचें।',
                'nutrient_advice': 'Basal application: 50% DAP/SSP + full dose of Potash (MOP) + Zinc Sulphate (25 kg/ha).',
                'nutrient_advice_kn': 'ಬುಡ ಗೊಬ್ಬರ: ಶೇ. 50 ಡಿಎಪಿ + ಪೂರ್ಣ ಪ್ರಮಾಣದ ಪೊಟ್ಯಾಶ್ ಮತ್ತು ಝಿಂಕ್ ಸಲ್ಫೇಟ್ (25 ಕೆಜಿ/ಹೆಕ್ಟೇರ್).',
                'nutrient_advice_hi': 'बुवाई के समय 50% डीएपी/एनपीके + पोटाश की पूरी मात्रा और 25 किग्रा जिंक सल्फेट दें।',
                'pest_disease': 'Watch for damping-off and crab/rat seed damage in nursery beds.',
                'pest_disease_kn': 'ಸಸಿಮಡಿಯಲ್ಲಿ ಸಸಿ ಕೊಳೆ ರೋಗ ಮತ್ತು ಇಲಿಗಳ ಕಾಟದ ಬಗ್ಗೆ ಎಚ್ಚರವಹಿಸಿ.',
                'pest_disease_hi': 'नर्सरी में आर्द्र-पतन (damping off) और चूहों से बचाव का ध्यान रखें।'
            },
            {
                'id': 'seedling',
                'name': 'Seedling Stage',
                'name_kn': 'ಸಸಿ ಹಂತ',
                'name_hi': 'पौध अवस्था',
                'gdd_start': 110, 'gdd_end': 320,
                'das_min': 8, 'das_max': 22,
                'water_need': 'Transplanting window (21-25 days). Field should have 2-3 cm standing water.',
                'water_need_kn': 'ನಾಟಿ ಮಾಡಲು ಸೂಕ್ತ ಸಮಯ (21-25 ದಿನಗಳು). ಗದ್ದೆಯಲ್ಲಿ 2-3 ಸೆಂ.ಮೀ ನೀರು ನಿಲ್ಲಿಸಿ.',
                'water_need_hi': 'रोपाई की अवस्था (21-25 दिन)। खेत में 2-3 सेमी स्थिर पानी रखें।',
                'nutrient_advice': 'Top dress 25% Nitrogen (Urea) at transplanting or 10-12 days after direct seeding.',
                'nutrient_advice_kn': 'ನಾಟಿ ಮಾಡಿದ 10-12 ದಿನಗಳ ನಂತರ ಶೇ. 25 ಸಾರಜನಕ (ಯೂರಿಯಾ) ಮೇಲುಗೊಬ್ಬರವಾಗಿ ಕೊಡಿ.',
                'nutrient_advice_hi': 'रोपाई के 10-12 दिन बाद 25% यूरिया की पहली टॉप ड्रेसिंग करें।',
                'pest_disease': 'Monitor for green leafhopper, thrips, and root nematodes in young roots.',
                'pest_disease_kn': 'ಎಲೆಜಿಗಿ ಹುಳು, ಥ್ರಿಪ್ಸ್ ಮತ್ತು ಬೇರು ಗಂಟು ಜಂತುಹುಳುಗಳನ್ನು ಗಮನಿಸಿ.',
                'pest_disease_hi': 'हरी पत्ती फुदका (GLH) और थ्रिप्स की रोकथाम हेतु निगरानी करें।'
            },
            {
                'id': 'tillering',
                'name': 'Active Tillering',
                'name_kn': 'ಪಿಳ್ಳೆ ಒಡೆಯುವ ಹಂತ',
                'name_hi': 'कल्ले फूटने की अवस्था',
                'gdd_start': 320, 'gdd_end': 760,
                'das_min': 23, 'das_max': 45,
                'water_need': 'Critical stage: Maintain continuous 3-5 cm shallow water to stimulate productive tillers.',
                'water_need_kn': 'ಅತ್ಯಂತ ಮುಖ್ಯ ಹಂತ: ಹೆಚ್ಚು ಪಿಳ್ಳೆಗಳು ಬರಲು ಗದ್ದೆಯಲ್ಲಿ ಸತತ 3-5 ಸೆಂ.ಮೀ ನೀರಿರಲಿ.',
                'water_need_hi': 'अत्यंत संवेदनशील अवस्था: अधिक कल्ले बनाने हेतु 3-5 सेमी पानी निरंतर बनाए रखें।',
                'nutrient_advice': 'Apply 2nd split of Urea (25-30% N) mixed with neem cake for maximum tillering.',
                'nutrient_advice_kn': 'ಹೆಚ್ಚು ಪಿಳ್ಳೆಗಳಿಗಾಗಿ ಯೂರಿಯಾದ ಎರಡನೇ ಕಂತನ್ನು (25-30% ಸಾರಜನಕ) ಬೇವಿನ ಹಿಂಡಿಯೊಂದಿಗೆ ಬೆರೆಸಿ ಕೊಡಿ.',
                'nutrient_advice_hi': 'दूसरे भाग की यूरिया (25-30% नाइट्रोजन) नीम लेपित खाद के साथ छिड़कें।',
                'pest_disease': 'Stem borer (dead hearts), leaf folder, and early blast lesions on lower leaves.',
                'pest_disease_kn': 'ಕಾಂಡ ಕೊರೆಯುವ ಹುಳು (ಒಣಗಿದ ಸುಳಿ), ಎಲೆ ಸುರುಳಿ ಹುಳು ಮತ್ತು ಬೆಂಕಿ ರೋಗದ ಲಕ್ಷಣ ಗಮನಿಸಿ.',
                'pest_disease_hi': 'तना छेदक (डेड हार्ट), पत्ता लपेटक और ब्लास्ट रोग के धब्बों पर नजर रखें।'
            },
            {
                'id': 'stem_elongation',
                'name': 'Stem Elongation / Jointing',
                'name_kn': 'ಕಾಂಡ ಉದ್ದವಾಗುವ ಹಂತ',
                'name_hi': 'तना बढ़वार अवस्था',
                'gdd_start': 760, 'gdd_end': 1150,
                'das_min': 46, 'das_max': 65,
                'water_need': 'Alternate Wetting and Drying (AWD) can be practiced, but avoid severe soil cracking.',
                'water_need_kn': 'ಪರ್ಯಾಯ ತೇವ ಮತ್ತು ಒಣಗಿಸುವಿಕೆ (AWD) ವಿಧಾನ ಅನುಸರಿಸಿ, ಆದರೆ ಮಣ್ಣು ಬಿರುಕು ಬಿಡದಂತೆ ನೋಡಿಕೊಳ್ಳಿ.',
                'water_need_hi': 'पानी की बचत हेतु एकांतर गीला-सूखा (AWD) करें, लेकिन खेत में दरारें न पड़ने दें।',
                'nutrient_advice': 'Final split of Nitrogen (Urea) + supplementary micronutrients spray if yellowing occurs.',
                'nutrient_advice_kn': 'ಯೂರಿಯಾದ ಕೊನೆಯ ಕಂತು ಕೊಡಿ. ಎಲೆಗಳು ಹಳದಿಯಾಗಿದ್ದರೆ ಲಘು ಪೋಷಕಾಂಶಗಳ ದ್ರಾವಣ ಸಿಂಪಡಿಸಿ.',
                'nutrient_advice_hi': 'यूरिया का अंतिम भाग दें। पीलापन दिखने पर सूक्ष्म पोषक तत्वों का छिड़काव करें।',
                'pest_disease': 'Sheath blight, bacterial leaf blight (BLB), and yellow stem borer.',
                'pest_disease_kn': 'ಕಾಂಡ ಕೊಳೆತ ರೋಗ, ದುಂಡಾಣು ಎಲೆ ಕರಗು ರೋಗ (BLB) ಮತ್ತು ಹಳದಿ ಕಾಂಡ ಕೊರೆಯುವ ಹುಳು ನಿಯಂತ್ರಿಸಿ.',
                'pest_disease_hi': 'शीथ ब्लाइट और बैक्टीरियल लीफ ब्लाइट (बीएलबी) के प्रकोप से सतर्क रहें।'
            },
            {
                'id': 'booting',
                'name': 'Booting / Panicle Initiation',
                'name_kn': 'ತೆನೆ ಕಟ್ಟುವ / ಮೊಗ್ಗು ಹಂತ',
                'name_hi': 'गोभ अवस्था (बाली निकलना)',
                'gdd_start': 1150, 'gdd_end': 1500,
                'das_min': 66, 'das_max': 80,
                'water_need': 'High moisture sensitivity! Water deficit now will lead to empty chaffy grains. Keep 5 cm water.',
                'water_need_kn': 'ಅತ್ಯಂತ ಸೂಕ್ಷ್ಮ ಹಂತ! ನೀರಿನ ಕೊರತೆಯಾದರೆ ಜೊಳ್ಳು ಕಾಳುಗಳಾಗುತ್ತವೆ. ಕಡ್ಡಾಯವಾಗಿ 5 ಸೆಂ.ಮೀ ನೀರು ನಿಲ್ಲಿಸಿ.',
                'water_need_hi': 'पानी की कमी बिल्कुल न होने दें अन्यथा दाने थोथे रह जाएंगे। 5 सेमी पानी बनाए रखें।',
                'nutrient_advice': 'Foliar spray of 1% 13:0:45 (Potassium Nitrate) to improve spikelet fertility.',
                'nutrient_advice_kn': 'ತೆನೆಯಲ್ಲಿ ಕಾಳುಗಳು ಚೆನ್ನಾಗಿ ತುಂಬಲು ಶೇ. 1 ರ ಪೊಟ್ಯಾಶಿಯಂ ನೈಟ್ರೇಟ್ (13:0:45) ಸಿಂಪಡಿಸಿ.',
                'nutrient_advice_hi': 'बालियों में दानों की संख्या बढ़ाने हेतु 13:0:45 (पोटेशियम नाइट्रेट) का 1% छिड़काव करें।',
                'pest_disease': 'Neck blast, brown plant hopper (BPH) at base of stems, and false smut.',
                'pest_disease_kn': 'ಕುತ್ತಿಗೆ ಬೆಂಕಿ ರೋಗ, ಬುಡದಲ್ಲಿ ಕಂದು ಜಿಗಿ ಹುಳು (BPH) ಮತ್ತು ಕಾಡಿಗೆ ರೋಗ ತಡೆಗಟ್ಟಿ.',
                'pest_disease_hi': 'गर्दन तोड़ ब्लास्ट और गन्ने/धान के तनों के निचले हिस्से में भूरा फुदका (BPH) देखें।'
            },
            {
                'id': 'flowering',
                'name': 'Heading & Flowering (Anthesis)',
                'name_kn': 'ಹೂವಾಡುವ / ತೆನೆ ಹೊರಬರುವ ಹಂತ',
                'name_hi': 'फूल आने की अवस्था (पुष्पन)',
                'gdd_start': 1500, 'gdd_end': 1800,
                'das_min': 81, 'das_max': 95,
                'water_need': 'Crucial: Maintain constant shallow water. High temperature (>35°C) stress causes pollen sterility.',
                'water_need_kn': 'ಗದ್ದೆಯಲ್ಲಿ ತೇವಾಂಶ ಕಡ್ಡಾಯ. 35 ಡಿಗ್ರಿಗಿಂತ ಹೆಚ್ಚಿನ ಬಿಸಿಲಿದ್ದರೆ ಪರಾಗಸ್ಪರ್ಶಕ್ಕೆ ತೊಂದರೆಯಾಗುತ್ತದೆ.',
                'water_need_hi': 'खेत में पानी रहना अनिवार्य है। 35°C से अधिक तापमान से परागकण सूखने का खतरा होता है।',
                'nutrient_advice': 'No chemical sprays during morning pollination hours (9 AM - 12 PM).',
                'nutrient_advice_kn': 'ಬೆಳಿಗ್ಗೆ 9 ರಿಂದ 12 ರವರೆಗೆ ಪರಾಗಸ್ಪರ್ಶದ ಸಮಯದಲ್ಲಿ ಯಾವುದೇ ರಾಸಾಯನಿಕ ಸಿಂಪಡಿಸಬೇಡಿ.',
                'nutrient_advice_hi': 'सुबह 9 से 12 बजे तक परागण के समय किसी भी कीटनाशक का छिड़काव न करें।',
                'pest_disease': 'Rice gundhi bug attacking milky sap; apply light trapping or neem spray in late evening.',
                'pest_disease_kn': 'ಕಾಳು ಕಟ್ಟುವಾಗ ಗಂಧಿ ತಿಗಣೆ ಬಾಧೆ ಕಾಡಬಹುದು. ಸಂಜೆಯ ವೇಳೆ ಬೇವಿನ ಎಣ್ಣೆ ಸಿಂಪಡಿಸಿ.',
                'pest_disease_hi': 'गंधी बग कीट दानों का दूध चूसता है। शाम को नीम तेल या अनुशंसित स्प्रे करें।'
            },
            {
                'id': 'grain_filling',
                'name': 'Grain Filling (Milky & Dough)',
                'name_kn': 'ಕಾಳು ಕಟ್ಟುವ / ಹಾಲು ತುಂಬುವ ಹಂತ',
                'name_hi': 'दूधिया एवं दाना भराव अवस्था',
                'gdd_start': 1800, 'gdd_end': 2180,
                'das_min': 96, 'das_max': 118,
                'water_need': 'Keep soil moist until dough stage. Begin gradually draining field 10-12 days before harvest.',
                'water_need_kn': 'ಕಾಳು ಗಟ್ಟಿಯಾಗುವವರೆಗೆ ತೇವಾಂಶವಿರಲಿ. ಕೊಯ್ಲಿಗೆ 10-12 ದಿನ ಮುಂಚಿತವಾಗಿ ಗದ್ದೆಯ ನೀರನ್ನು ಸಂಪೂರ್ಣ ಬಸಿದುಬಿಡಿ.',
                'water_need_hi': 'दाना कड़ा होने तक नमी रखें। कटाई से 10-12 दिन पहले खेत का पानी पूरी तरह निकाल दें।',
                'nutrient_advice': 'Foliar spray of 0:0:50 (SOP) 0.5% helps uniform grain weight and golden shine.',
                'nutrient_advice_kn': 'ಕಾಳುಗಳು ತೂಕ ಬರಲು ಮತ್ತು ಹೊಳಪು ಪಡೆಯಲು 0:0:50 ಪೊಟ್ಯಾಶ್ ಶೇ. 0.5 ರಷ್ಟು ಸಿಂಪಡಿಸಿ.',
                'nutrient_advice_hi': 'दानों का वजन और चमक बढ़ाने के लिए 0:0:50 का 0.5% छिड़काव लाभदायक है।',
                'pest_disease': 'False smut (yellow-green spore balls) and panicle mite.',
                'pest_disease_kn': 'ಕಾಡಿಗೆ ರೋಗ (ಹಳದಿ-ಹಸಿರು ಉಂಡೆಗಳು) ಮತ್ತು ತೆನೆ ನುಸಿ ಹುಳು ನಿಯಂತ್ರಣ.',
                'pest_disease_hi': 'फाल्स स्मट (कंडुआ) रोग की जांच करें।'
            },
            {
                'id': 'maturity',
                'name': 'Maturity & Harvest Ready',
                'name_kn': 'ಮಾಗುವಿಕೆ ಮತ್ತು ಕೊಯ್ಲು ಹಂತ',
                'name_hi': 'परिपक्वता एवं कटाई की अवस्था',
                'gdd_start': 2180, 'gdd_end': 2550,
                'das_min': 119, 'das_max': 140,
                'water_need': 'Completely drained dry field for clean mechanical or manual harvest.',
                'water_need_kn': 'ಕೊಯ್ಲು ಯಂತ್ರ ಅಥವಾ ಆಳುಗಳಿಂದ ಸುಲಭ ಕೊಯ್ಲಿಗಾಗಿ ಗದ್ದೆ ಸಂಪೂರ್ಣ ಒಣಗಿರಬೇಕು.',
                'water_need_hi': 'कटाई हेतु खेत पूरी तरह सूखा होना चाहिए ताकि मशीन या मजदूर सुगमता से कार्य कर सकें।',
                'nutrient_advice': 'No fertilizers needed. Harvest when 85-90% panicles turn golden straw color.',
                'nutrient_advice_kn': 'ಶೇ. 85-90 ರಷ್ಟು ತೆನೆಗಳು ಹೊಂಬಣ್ಣಕ್ಕೆ ತಿರುಗಿದಾಗ ಕೊಯ್ಲು ಮಾಡಿ. ತೇವಾಂಶ 14% ಗೆ ಒಣಗಿಸಿ.',
                'nutrient_advice_hi': 'जब 85-90% बालियां सुनहरी हो जाएं, तब कटाई करें। 14% नमी पर भंडारण करें।',
                'pest_disease': 'Store dry grain (<14% moisture) in treated bags to prevent storage weevil.',
                'pest_disease_kn': 'ದಾಸ್ತಾನು ಕೀಟ ತಡೆಗಟ್ಟಲು 14% ಕ್ಕಿಂತ ಕಡಿಮೆ ತೇವಾಂಶದಲ್ಲಿ ಒಣಗಿಸಿ ಗೋಣಿಚೀಲಗಳಲ್ಲಿ ಸಂಗ್ರಹಿಸಿ.',
                'pest_disease_hi': 'भंडारण कीटों से बचाव हेतु अनाज को सुखाकर उपचारित बोरों में रखें।'
            }
        ]
    },

    'wheat': {
        'id': 'wheat',
        'name': 'Wheat',
        'name_kn': 'ಗೋಧಿ',
        'name_hi': 'गेहूं',
        't_base': 4.5,
        't_opt': 22.0,
        't_max': 32.0,
        't_ceiling': 32.0,
        'is_transplanted': False,
        'total_gdd': 2100,
        'standard_duration_days': 125,
        'varieties': {
            'hd_2967': {'name': 'HD-2967', 'duration_days': 140, 'gdd_factor': 1.08, 'type': 'Medium-Late'},
            'hd_3086': {'name': 'HD-3086 (Pusa Gautami)', 'duration_days': 135, 'gdd_factor': 1.04, 'type': 'Medium'},
            'pbw_343': {'name': 'PBW-343', 'duration_days': 138, 'gdd_factor': 1.06, 'type': 'Medium'},
            'lokwan': {'name': 'Lokwan (Central & South India)', 'duration_days': 112, 'gdd_factor': 0.88, 'type': 'Short-Duration'},
            'gw_322': {'name': 'GW-322', 'duration_days': 118, 'gdd_factor': 0.92, 'type': 'Medium'},
            'sharbati_sonora': {'name': 'Sharbati Sonora', 'duration_days': 120, 'gdd_factor': 0.94, 'type': 'Standard'}
        },
        'stages': [
            {
                'id': 'germination',
                'name': 'Germination & Emergence',
                'name_kn': 'ಮೊಳಕೆ ಮತ್ತು ಹೊರಹೊಮ್ಮುವಿಕೆ',
                'name_hi': 'अंकुरण एवं जमाव',
                'gdd_start': 0, 'gdd_end': 120,
                'das_min': 0, 'das_max': 8,
                'water_need': 'Pre-sowing (Palewa) irrigation ensures uniform seed emergence. Keep moist.',
                'water_need_kn': 'ಬಿತ್ತನೆ ಪೂರ್ವ ನೀರಾವರಿ (ಪಲೇವ) ಬೀಜಗಳು ಸಮನಾಗಿ ಮೊಳಕೆಯೊಡೆಯಲು ಅಗತ್ಯ.',
                'water_need_hi': 'पलेवा (बुवाई पूर्व सिंचाई) से अच्छा जमाव मिलता है। भूमि में पर्याप्त नमी रखें।',
                'nutrient_advice': 'Basal dose: Full P and K + 50% N at time of sowing through seed drill.',
                'nutrient_advice_kn': 'ಬುಡ ಗೊಬ್ಬರ: ಪೂರ್ಣ ಪ್ರಮಾಣದ ರಂಜಕ, ಪೊಟ್ಯಾಶ್ ಮತ್ತು ಶೇ. 50 ಸಾರಜನಕ ಬಿತ್ತನೆಯೊಂದಿಗೆ ನೀಡಿ.',
                'nutrient_advice_hi': 'बुवाई के समय पूरा फास्फोरस व पोटाश और आधी नाइट्रोजन बेसल खुराक के रूप में दें।',
                'pest_disease': 'Treat seed with Trichoderma or Carboxin to avoid loose smut and collar rot.',
                'pest_disease_kn': 'ಕಾಡಿಗೆ ರೋಗ ಮತ್ತು ಕೊಳೆತ ರೋಗ ತಡೆಯಲು ಟ್ರೈಕೋಡರ್ಮಾ ಬೀಜೋಪಚಾರ ಮಾಡಿ.',
                'pest_disease_hi': 'खुला कंडुआ (Loose smut) से बचाव हेतु थीरम या कार्बाेंडाजिम से बीज शोधन करें।'
            },
            {
                'id': 'cri_seedling',
                'name': 'Crown Root Initiation (CRI) / Seedling',
                'name_kn': 'ಕಿರೀಟ ಬೇರು ಬಿಡುವ ಹಂತ (CRI)',
                'name_hi': 'शीर्ष जड़ जमने की अवस्था (CRI)',
                'gdd_start': 120, 'gdd_end': 340,
                'das_min': 9, 'das_max': 23,
                'water_need': 'MOST CRITICAL IRRIGATION: 20-22 DAS! Delaying water now reduces yield by 20-30%.',
                'water_need_kn': 'ಅತ್ಯಂತ ಪ್ರಮುಖ ನೀರಾವರಿ (20-22 ನೇ ದಿನ)! ಈ ಹಂತದಲ್ಲಿ ನೀರು ತಡವಾದರೆ ಇಳುವರಿ ಶೇ. 20-30 ರಷ್ಟು ಕಡಿಮೆಯಾಗುತ್ತದೆ.',
                'water_need_hi': 'गेहूं की सबसे महत्वपूर्ण सिंचाई (20-22 दिन पर)! पानी में देरी से 20-30% उपज घट सकती है।',
                'nutrient_advice': 'First top-dressing: 25% Urea applied immediately after CRI irrigation.',
                'nutrient_advice_kn': 'ಸಿಆರ್‌ಐ ನೀರಾವರಿಯ ನಂತರ ಮೊದಲ ಕಂತಿನ ಯೂರಿಯಾ (ಶೇ. 25 ಸಾರಜನಕ) ಕೊಡಿ.',
                'nutrient_advice_hi': 'सीआरआई सिंचाई के बाद पहली टॉप ड्रेसिंग (25% यूरिया) दें।',
                'pest_disease': 'Early weed control: Spray Clodinafop for Phalaris minor / Metsulfuron for broad leaves.',
                'pest_disease_kn': 'ಮೊದಲ ಕಳೆ ನಿಯಂತ್ರಣ: ಅಗಲ ಎಲೆ ಮತ್ತು ಹುಲ್ಲಿನ ಕಳೆಗಳ ನಿವಾರಣೆ ಮಾಡಿ.',
                'pest_disease_hi': 'मंडूसी (गुल्ली डंडा) व चौड़ी पत्ती वाले खरपतवारों के लिए उपयुक्त शाकनाशी का प्रयोग करें।'
            },
            {
                'id': 'tillering',
                'name': 'Active Tillering',
                'name_kn': 'ಪಿಳ್ಳೆ ಒಡೆಯುವ ಹಂತ',
                'name_hi': 'कल्ले फूटने की अवस्था',
                'gdd_start': 340, 'gdd_end': 700,
                'das_min': 24, 'das_max': 45,
                'water_need': 'Second irrigation at 40-45 DAS to support healthy tiller development.',
                'water_need_kn': '40-45 ನೇ ದಿನ ಎರಡನೇ ನೀರಾವರಿ ನೀಡಿ, ಉತ್ತಮ ಪಿಳ್ಳೆಗಳು ಬೆಳೆಯಲು ಸಹಕಾರಿ.',
                'water_need_hi': '40-45 दिन बाद कल्ले बनने की अवस्था में दूसरी सिंचाई करें।',
                'nutrient_advice': 'Remaining 25% Nitrogen (Urea) top-dressing before canopy closure.',
                'nutrient_advice_kn': 'ಉಳಿದ ಶೇ. 25 ಯೂರಿಯಾವನ್ನು ಮಣ್ಣಿನಲ್ಲಿ ತೇವಾಂಶವಿರುವಾಗ ನೀಡಿ.',
                'nutrient_advice_hi': 'शेष 25% यूरिया का छिड़काव खेत में नमी के समय करें।',
                'pest_disease': 'Watch for yellow rust (stripe rust) pustules on leaves in northern and cooler pockets.',
                'pest_disease_kn': 'ಶೀತ ವಾತಾವರಣವಿದ್ದರೆ ಹಳದಿ ತುಕ್ಕು ರೋಗದ ಲಕ್ಷಣಗಳನ್ನು ಎಲೆಗಳ ಮೇಲೆ ಪರಿಶೀಲಿಸಿ.',
                'pest_disease_hi': 'पत्तियों पर पीला रतुआ (येलो रस्ट) की धारियों की नियमित निगरानी करें।'
            },
            {
                'id': 'stem_elongation',
                'name': 'Jointing & Stem Elongation',
                'name_kn': 'ಗೆಣ್ಣು ಬಿಡುವ ಮತ್ತು ಕಾಂಡ ಬೆಳೆಯುವ ಹಂತ',
                'name_hi': 'गांठ बनने की अवस्था (Jointing)',
                'gdd_start': 700, 'gdd_end': 1050,
                'das_min': 46, 'das_max': 65,
                'water_need': 'Third critical irrigation at 60-65 DAS. Maintain regular soil moisture.',
                'water_need_kn': '60-65 ನೇ ದಿನ ಮೂರನೇ ನೀರಾವರಿ ನೀಡಿ. ಗಿಡಗಳು ಹುಲುಸಾಗಿ ಬೆಳೆಯುತ್ತವೆ.',
                'water_need_hi': '60-65 दिन पर गांठ बनने के समय तीसरी सिंचाई सुनिश्चित करें।',
                'nutrient_advice': 'Foliar spray of 19:19:19 (1%) if plant shows nutrient deficiency or stress.',
                'nutrient_advice_kn': 'ಪೋಷಕಾಂಶಗಳ ಕೊರತೆ ಕಂಡರೆ 19:19:19 (ಶೇ. 1) ದ್ರಾವಣ ಸಿಂಪಡಿಸಿ.',
                'nutrient_advice_hi': 'पोषक तत्वों की कमी दिखने पर 19:19:19 घुलनशील खाद का 1% छिड़काव करें।',
                'pest_disease': 'Aphids (mahuro) and powdery mildew on lower shaded leaves.',
                'pest_disease_kn': 'ಗಿಡಹೇನು (ಏಫಿಡ್ಸ್) ಮತ್ತು ಬೂದಿ ರೋಗದ ಬಗ್ಗೆ ಜಾಗರೂಕರಾಗಿರಿ.',
                'pest_disease_hi': 'माहू (एफिड) का प्रकोप दिखने पर इमिडाक्लोप्रिड का हल्का छिड़काव करें।'
            },
            {
                'id': 'booting_heading',
                'name': 'Booting & Heading (Ear Emergence)',
                'name_kn': 'ತೆನೆ ಮೂಡುವ ಹಂತ',
                'name_hi': 'बालियां निकलने की अवस्था (Heading)',
                'gdd_start': 1050, 'gdd_end': 1450,
                'das_min': 66, 'das_max': 85,
                'water_need': 'Fourth irrigation at heading stage (80-85 DAS). Do not let soil dry out.',
                'water_need_kn': 'ತೆನೆ ಹೊರಬರುವಾಗ ನಾಲ್ಕನೇ ನೀರಾವರಿ (80-85 ನೇ ದಿನ). ಮಣ್ಣು ಒಣಗದಂತೆ ನೋಡಿಕೊಳ್ಳಿ.',
                'water_need_hi': 'बालियां निकलते समय (80-85 दिन) चौथी सिंचाई दें। खेत में पर्याप्त नमी रहे।',
                'nutrient_advice': 'Spray 0:52:34 (MKP) at 1% to boost earhead size and spikelet development.',
                'nutrient_advice_kn': 'ದೊಡ್ಡ ತೆನೆಗಳಿಗಾಗಿ 0:52:34 (ಎಂಕೆಪಿ) ಶೇ. 1 ರಂತೆ ಎಲೆಗಳ ಮೇಲೆ ಸಿಂಪಡಿಸಿ.',
                'nutrient_advice_hi': 'बाली की लंबाई व दानों की संख्या बढ़ाने हेतु 0:52:34 (1%) का पर्णीय छिड़काव करें।',
                'pest_disease': 'Brown rust (leaf rust) and armyworm attacking ear heads.',
                'pest_disease_kn': 'ಕಂದು ತುಕ್ಕು ರೋಗ ಮತ್ತು ಲದ್ದಿ ಹುಳು ತೆನೆ ತಿನ್ನದಂತೆ ಮುನ್ನೆಚ್ಚರಿಕೆ ವಹಿಸಿ.',
                'pest_disease_hi': 'भूरा रतुआ और बालियों पर सैनिक कीट की रोकथाम करें।'
            },
            {
                'id': 'flowering',
                'name': 'Flowering & Anthesis',
                'name_kn': 'ಹೂವಾಡುವ ಹಂತ',
                'name_hi': 'फूल आने की अवस्था (Anthesis)',
                'gdd_start': 1450, 'gdd_end': 1700,
                'das_min': 86, 'das_max': 100,
                'water_need': 'Avoid water logging or high velocity irrigation during windy days to prevent lodging.',
                'water_need_kn': 'ಗಾಳಿ ಬೀಸುವ ದಿನಗಳಲ್ಲಿ ಬೆಳೆ ನೆಲಕ್ಕುರುಳದಂತೆ ನೀರು ನಿಲ್ಲಿಸುವುದನ್ನು ತಪ್ಪಿಸಿ.',
                'water_need_hi': 'हवा चलने पर सिंचाई न करें ताकि फसल गिरे (lodging) नहीं।',
                'nutrient_advice': 'Foliar application of Boron (0.2%) ensures complete fertilization and seed set.',
                'nutrient_advice_kn': 'ಉತ್ತಮ ಕಾಳು ಕಟ್ಟಲು ಬೋರಾನ್ (ಶೇ. 0.2) ಸಿಂಪಡಣೆ ಮಾಡಿ.',
                'nutrient_advice_hi': 'परागण व दाना भरने में सहायता हेतु 0.2% बोरान का छिड़काव करें।',
                'pest_disease': 'Karnal bunt and head blight. Avoid excess humidity during anthesis.',
                'pest_disease_kn': 'ಕರ್ನಾಲ್ ಬಂಟ್ ರೋಗ ಬಾರದಂತೆ ತೇವಾಂಶ ನಿರ್ವಹಿಸಿ.',
                'pest_disease_hi': 'करनाल बंट और हेड ब्लाइट से बचाव हेतु अतिरिक्त नमी न होने दें।'
            },
            {
                'id': 'grain_filling',
                'name': 'Grain Filling (Milking & Dough)',
                'name_kn': 'ಹಾಲು ಮತ್ತು ಗಟ್ಟಿ ಕಾಳು ತುಂಬುವ ಹಂತ',
                'name_hi': 'दूधिया एवं दाना भराव (Dough)',
                'gdd_start': 1700, 'gdd_end': 2000,
                'das_min': 101, 'das_max': 120,
                'water_need': 'Fifth and final light irrigation at milking stage. Stop water once grain enters hard dough.',
                'water_need_kn': 'ಹಾಲು ತುಂಬುವಾಗ ಐದನೇ ಲಘು ನೀರಾವರಿ. ಕಾಳು ಗಟ್ಟಿಯಾದ ನಂತರ ನೀರನ್ನು ನಿಲ್ಲಿಸಿ.',
                'water_need_hi': 'दूधिया अवस्था में अंतिम हल्की सिंचाई दें। दाना सख्त होने पर पानी बंद करें।',
                'nutrient_advice': 'Potassium nitrate (13:0:45) spray helps avoid terminal heat stress damage.',
                'nutrient_advice_kn': 'ಕೊನೆಯ ಹಂತದ ಬಿಸಿಲ ತಾಪದಿಂದ ರಕ್ಷಿಸಲು ಪೊಟ್ಯಾಶಿಯಂ ನೈಟ್ರೇಟ್ (13:0:45) ಸಿಂಪಡಿಸಿ.',
                'nutrient_advice_hi': 'तापमान बढ़ने पर दाना सिकुड़ने से बचाने के लिए 13:0:45 का छिड़काव करें।',
                'pest_disease': 'Late aphids and ear-cutting caterpillars.',
                'pest_disease_kn': 'ತೆನೆ ಕಡಿಯುವ ಕೀಟಗಳ ಮೇಲೆ ನಿಗಾ ಇರಿಸಿ.',
                'pest_disease_hi': 'बालियां काटने वाले कीड़ों से फसल की सुरक्षा करें।'
            },
            {
                'id': 'maturity',
                'name': 'Physiological Maturity & Harvest',
                'name_kn': 'ಮಾಗುವಿಕೆ ಮತ್ತು ಕೊಯ್ಲು ಹಂತ',
                'name_hi': 'परिपक्वता एवं कटाई',
                'gdd_start': 2000, 'gdd_end': 2300,
                'das_min': 121, 'das_max': 140,
                'water_need': 'No irrigation. Straw should be dry and brittle for efficient harvesting.',
                'water_need_kn': 'ನೀರಾವರಿ ಅಗತ್ಯವಿಲ್ಲ. ಕೊಯ್ಲಿಗೆ ಗಿಡಗಳು ಮತ್ತು ತೆನೆಗಳು ಒಣಗಿರಬೇಕು.',
                'water_need_hi': 'सिंचाई पूरी तरह बंद। पौधे सूखने पर कंबाइन या हंसिए से कटाई करें।',
                'nutrient_advice': 'Harvest when grain moisture reaches 12-14%. Clean and grade grain.',
                'nutrient_advice_kn': 'ಕಾಳಿನ ತೇವಾಂಶ 12-14% ಇದ್ದಾಗ ಕೊಯ್ಲು ಮಾಡಿ ಸುರಕ್ಷಿತ ದಾಸ್ತಾನು ಮಾಡಿ.',
                'nutrient_advice_hi': 'दानों में 12-14% नमी होने पर कटाई कर सुरक्षित गोदाम में रखें।',
                'pest_disease': 'Fumigate storage bins before storing to prevent Khapra beetle and grain moth.',
                'pest_disease_kn': 'ದಾಸ್ತಾನು ಕಣಜಗಳನ್ನು ಶುಚಿಗೊಳಿಸಿ ಬೇವಿನ ಎಲೆ ಅಥವಾ ಔಷಧ ಬಳಸಿ ಶೇಖರಿಸಿ.',
                'pest_disease_hi': 'भंडारण कीट (घुन, खपरा) से सुरक्षा हेतु गोदाम को साफ कर उपचारित करें।'
            }
        ]
    },

    'tomato': {
        'id': 'tomato',
        'name': 'Tomato',
        'name_kn': 'ಟೊಮೆಟೊ',
        'name_hi': 'टमाटर',
        't_base': 10.0,
        't_opt': 25.0,
        't_max': 35.0,
        't_ceiling': 35.0,
        'is_transplanted': True,
        'nursery_duration_days': 25,
        'total_gdd': 2100,
        'standard_duration_days': 130,
        'varieties': {
            'abhinav': {
                'name': 'Syngenta Abhinav Hybrid',
                'duration_days': 135,
                'first_harvest_dat_min': 60,
                'first_harvest_dat_max': 65,
                'nursery_duration_days': 25,
                'gdd_factor': 1.0,
                'type': 'Determinate / Semi-Determinate',
                'picking_window_days': 55,
                'description': 'High-yielding semi-determinate hybrid with thick pericarp, square-round fruits, and good keeping quality. First harvest starts at 60-65 days after transplanting (DAT).'
            },
            'arka_rakshak': {
                'name': 'Arka Rakshak (IIHR Triple Resistant)',
                'duration_days': 140,
                'first_harvest_dat_min': 65,
                'first_harvest_dat_max': 70,
                'nursery_duration_days': 25,
                'gdd_factor': 1.05,
                'type': 'Semi-Determinate',
                'picking_window_days': 55
            },
            'arka_vikas': {
                'name': 'Arka Vikas',
                'duration_days': 120,
                'first_harvest_dat_min': 60,
                'first_harvest_dat_max': 65,
                'nursery_duration_days': 25,
                'gdd_factor': 0.95,
                'type': 'Determinate',
                'picking_window_days': 40
            },
            'pusa_ruby': {
                'name': 'Pusa Ruby',
                'duration_days': 115,
                'first_harvest_dat_min': 55,
                'first_harvest_dat_max': 60,
                'nursery_duration_days': 25,
                'gdd_factor': 0.90,
                'type': 'Early Determinate',
                'picking_window_days': 35
            },
            'us_440': {
                'name': 'US-440',
                'duration_days': 130,
                'first_harvest_dat_min': 65,
                'first_harvest_dat_max': 70,
                'nursery_duration_days': 25,
                'gdd_factor': 1.0,
                'type': 'Hybrid',
                'picking_window_days': 50
            }
        },
        'stages': [
            {
                'id': 'germination_nursery',
                'name': 'Nursery & Emergence',
                'name_kn': 'ಸಸಿಮಡಿ ಮತ್ತು ಮೊಳಕೆಯೊಡೆಯುವಿಕೆ',
                'name_hi': 'नर्सरी एवं अंकुरण अवस्था',
                'gdd_start': 0, 'gdd_end': 250,
                'das_min': 0, 'das_max': 25,
                'dat_min': 0, 'dat_max': 0,
                'water_need': 'Light watering twice daily with rose can. Keep coco-peat or pro-tray medium moist (60-70% field capacity).',
                'water_need_kn': 'ಪ್ರೊ-ಟ್ರೇಗಳಲ್ಲಿ ದಿನಕ್ಕೆ ಎರಡು ಬಾರಿ ಹೂವಾಡಳಿಯಿಂದ ಲಘು ನೀರು ಹಾಕಿ. ಸಸಿಮಡಿ ತೇವಾಂಶ 60-70% ಇರಲಿ.',
                'water_need_hi': 'प्रो-ट्रे में हल्की फुहार से दिन में दो बार नमी बनाए रखें। जलभराव न होने दें।',
                'pop_source': 'UAS Bangalore & ICAR-IIHR Package of Practices',
                'nutrient_advice': 'Nursery potting mix: 1:1:1 well decomposed FYM, red soil, and sand + Trichoderma harzianum @ 10 g/kg + 19:19:19 (0.2%) drench at 15 DAS.',
                'nutrient_advice_kn': 'ಸಸಿಮಡಿ ಮಿಶ್ರಣ: 1:1:1 ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ, ಕೆಂಪು ಮಣ್ಣು, ಮರಳು + ಟ್ರೈಕೋಡರ್ಮಾ 10 ಗ್ರಾಂ/ಕೆಜಿ + 15ನೇ ದಿನ 19:19:19 (0.2%) ದ್ರಾವಣ ಕೊಡಿ.',
                'nutrient_advice_hi': 'नर्सरी मिश्रण: वर्मीकम्पोस्ट, बालू एवं ट्राइकोडर्मा (10 ग्राम/किग्रा) मिलाएं। 15वें दिन 19:19:19 का हल्का छिड़काव करें।',
                'pest_disease': 'Watch for nursery damping-off (collar rot). Avoid excess moisture and raise trays on benches.',
                'pest_disease_kn': 'ಸಸಿಮಡಿ ಕೊಳೆ ರೋಗದ ಮೇಲೆ ನಿಗಾ ಇರಿಸಿ. ಅತಿಯಾದ ನೀರು ನಿಲ್ಲಿಸಬೇಡಿ.',
                'pest_disease_hi': 'नर्सरी में आर्द्र-पतन (damping off) से बचाव हेतु जलजमाव न होने दें।',
                'pest_risk_profile': {
                    'preventive_stage_risks': [
                        {'pest': 'Damping-off (Pythium / Rhizoctonia)', 'risk_level': 'HIGH_IN_NURSERY', 'symptom_watch': 'Water-soaked collar rot and seedling toppling'}
                    ],
                    'preventive_cultural_ipm': [
                        'Treat seeds with Trichoderma viride @ 4 g/kg or Captan @ 2 g/kg',
                        'Raise pro-trays 15 cm above ground on benches under 50% shade net'
                    ],
                    'field_confirmation_note': 'Preventive nursery hygiene advisory. Confirm actual symptoms before applying any fungicide.'
                }
            },
            {
                'id': 'seedling_transplant',
                'name': 'Transplant Establishment & Early Growth',
                'name_kn': 'ನಾಟಿ ಬೇರೂರುವಿಕೆ ಮತ್ತು ಆರಂಭಿಕ ಬೆಳವಣಿಗೆ',
                'name_hi': 'रोपाई एवं जड़ स्थापना अवस्था',
                'gdd_start': 250, 'gdd_end': 580,
                'das_min': 26, 'das_max': 45,
                'dat_min': 1, 'dat_max': 20,
                'water_need': 'Immediate post-transplant watering. Drip irrigate 1-2 hours alternate days to encourage deep rooting.',
                'water_need_kn': 'ನಾಟಿ ಮಾಡಿದ ತಕ್ಷಣ ನೀರು ಕೊಡಿ. ಬೇರುಗಳು ಆಳಕ್ಕೆ ಬೆಳೆಯಲು ದಿನಬಿಟ್ಟು ದಿನ 1-2 ಗಂಟೆ ಹನಿ ನೀರಾವರಿ ನೀಡಿ.',
                'water_need_hi': 'रोपाई के तुरंत बाद सिंचाई करें। गहरी जड़ों के विकास हेतु एक दिन छोड़कर ड्रिप चलाएं।',
                'pop_source': 'UAS Bangalore PoP: Hybrid Tomato Total RDF 180:120:180 NPK kg/ha',
                'nutrient_advice': 'Basal application: 25 tonnes FYM + 25% Nitrogen (Urea) + 50% Phosphorus (SSP/DAP) + 50% Potash (MOP). Drench 12:61:0 MAP (3 g/L) at 10 DAT for root vigor.',
                'nutrient_advice_kn': 'ಬುಡ ಗೊಬ್ಬರ: 25 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ + 25% ಸಾರಜನಕ + 50% ರಂಜಕ + 50% ಪೊಟ್ಯಾಶ್. 10ನೇ ದಿನ 12:61:0 (3 ಗ್ರಾಂ/ಲೀ) ಕೊಡಿ.',
                'nutrient_advice_hi': 'बेसल डोज: 25 टन गोबर खाद + 25% नाइट्रोजन + 50% फास्फोरस + 50% पोटाश। 10वें दिन 12:61:0 (3 ग्राम/ली) दें।',
                'pest_disease': 'Monitor for cutworms and leaf miner trails on cotyledons; deploy yellow sticky cards for whitefly vector.',
                'pest_disease_kn': 'ಕತ್ತರಿಸುವ ಹುಳು ಮತ್ತು ಎಲೆ ಕೊರೆಯುವ ಕೀಟ ಗಮನಿಸಿ; ಬಿಳಿ ನೊಣಕ್ಕೆ ಹಳದಿ ಜಿಗುಟು ಬಲೆ ಹಾಕಿ.',
                'pest_disease_hi': 'कटवर्म और सफेद मक्खी की रोकथाम हेतु पीले चिपचिपे कार्ड लगाएं।',
                'pest_risk_profile': {
                    'preventive_stage_risks': [
                        {'pest': 'Cutworms & Early Leaf Miner', 'risk_level': 'MODERATE_MONITORING', 'symptom_watch': 'Small cuts on stem base and serpentine white trails on lower leaves'},
                        {'pest': 'Whitefly (Bemisia tabaci)', 'risk_level': 'HIGH_VIRUS_VECTOR', 'symptom_watch': 'Adult whiteflies under leaves transmitting Tomato Leaf Curl Virus (ToLCV)'}
                    ],
                    'preventive_cultural_ipm': [
                        'Install yellow sticky cards @ 10-12 cards/acre at crop canopy level',
                        'Apply silver reflective plastic mulch (30 micron) to deter whiteflies'
                    ],
                    'field_confirmation_note': 'Preventive vector monitoring. Do not apply broad-spectrum chemical insecticides unless vector ETL exceeds 5 whiteflies/leaf.'
                }
            },
            {
                'id': 'vegetative_branching',
                'name': 'Active Branching & Flower Bud Initiation',
                'name_kn': 'ಕವಲೊಡೆಯುವಿಕೆ ಮತ್ತು ಹೂಮೊಗ್ಗು ಹಂತ',
                'name_hi': 'वानस्पतिक वृद्धि एवं कलियां निकलना',
                'gdd_start': 580, 'gdd_end': 920,
                'das_min': 46, 'das_max': 60,
                'dat_min': 21, 'dat_max': 35,
                'water_need': 'Uniform soil moisture via drip. Complete bamboo staking / trellis tying before branches droop.',
                'water_need_kn': 'ಹನಿ ನೀರಾವರಿ ಮೂಲಕ ಸಮತೋಲನ ತೇವಾಂಶ. ಕೊಂಬೆಗಳು ಬಾಗುವ ಮುನ್ನ ಬಿದಿರು ಮತ್ತು ತಂತಿ ಸ್ಟೇಕಿಂಗ್ ಕಟ್ಟಿ.',
                'water_need_hi': 'ड्रिप द्वारा समान नमी बनाए रखें। पौधों को बांस-तार की सहायता से सहारा (Staking) दें।',
                'pop_source': 'UAS Bangalore PoP: Vegetative Split Schedule',
                'nutrient_advice': 'Top-dress Split 1: 25% Nitrogen (Urea @ 35 kg/acre). If soil test pH is acidic or calcium is low, fertigate Calcium Nitrate (2.5 kg/acre) to build stem structure. Fertigate 19:19:19 @ 3 kg/acre weekly.',
                'nutrient_advice_kn': 'ಮೊದಲ ಮೇಲುಗೊಬ್ಬರ: 25% ಸಾರಜನಕ (ಯೂರಿಯಾ 35 ಕೆಜಿ/ಎಕರೆ). ಕ್ಯಾಲ್ಸಿಯಂ ನೈಟ್ರೇಟ್ (2.5 ಕೆಜಿ/ಎಕರೆ) ಮತ್ತು 19:19:19 ವಾರಕ್ಕೊಮ್ಮೆ ನೀಡಿ.',
                'nutrient_advice_hi': 'पहली टॉप ड्रेसिंग: 25% नाइट्रोजन (यूरिया 35 किग्रा/एकड़)। कैल्शियम नाइट्रेट 2.5 किग्रा और 19:19:19 ड्रिप से दें।',
                'pest_disease': 'Watch for early blight (Alternaria) target rings on lower leaves under humid mornings.',
                'pest_disease_kn': 'ಮುಂಜಾನೆ ತೇವಾಂಶವಿದ್ದರೆ ಕೆಳಗಿನ ಎಲೆಗಳಲ್ಲಿ ಮುಂಚಿತ ಅಂಗಮಾರಿ ರೋಗದ ಕಲೆಗಳ ಮೇಲೆ ನಿಗಾ ಇರಿಸಿ.',
                'pest_disease_hi': 'निचली पत्तियों पर अगेती झुलसा (अल्टरनेरिया) के धब्बों की निगरानी करें।',
                'pest_risk_profile': {
                    'preventive_stage_risks': [
                        {'pest': 'Early Blight (Alternaria solani)', 'risk_level': 'WEATHER_DRIVEN', 'symptom_watch': 'Concentric target-board brown rings on lower shaded foliage under humid mornings'}
                    ],
                    'preventive_cultural_ipm': [
                        'Prune lower leaves touching soil (bottom 15 cm) to improve airflow',
                        'Foliar spray with biological Trichoderma or Mancozeb 75% WP @ 2 g/L only if spot lesions appear'
                    ],
                    'field_confirmation_note': 'Preventive disease watch. No chemical spray is required if lower canopy is dry and clean.'
                }
            },
            {
                'id': 'flowering_fruit_setting',
                'name': 'Peak Flowering & Fruit Setting',
                'name_kn': 'ಪೂರ್ಣ ಹೂವಾಡುವಿಕೆ ಮತ್ತು ಕಾಯಿ ಕಚ್ಚುವ ಹಂತ',
                'name_hi': 'पुष्पन एवं फल गठन (Fruit Setting)',
                'gdd_start': 920, 'gdd_end': 1250,
                'das_min': 61, 'das_max': 75,
                'dat_min': 36, 'dat_max': 50,
                'water_need': 'Critical water sensitive stage: Moisture stress causes flower drop. Maintain steady 2-3 hours daily drip.',
                'water_need_kn': 'ಅತ್ಯಂತ ಸೂಕ್ಷ್ಮ ಹಂತ: ನೀರಿನ ಕೊರತೆಯಾದರೆ ಹೂವು ಉದುರುತ್ತದೆ. ನಿತ್ಯ 2-3 ಗಂಟೆ ನಿಯಮಿತ ಹನಿ ನೀರಾವರಿ ನೀಡಿ.',
                'water_need_hi': 'फूल खिलने का संवेदनशील चरण: पानी की कमी से फूल झड़ते हैं। प्रतिदिन 2-3 घंटे ड्रिप चलाएं।',
                'pop_source': 'UAS Bangalore PoP: Flowering & Fruit Set Split',
                'nutrient_advice': 'Fertigate 0:52:34 (MKP) @ 3 kg/acre to stimulate profuse flower clusters and fruit set. Foliar spray of Boron (Solubor 0.1% / 1 g/L) to enhance pollen viability. Withhold excess Urea.',
                'nutrient_advice_kn': 'ಹೂವು ಕಾಯಿ ಕಟ್ಟಲು 0:52:34 (3 ಕೆಜಿ/ಎಕರೆ) ಹನಿ ಮೂಲಕ ಕೊಡಿ. ಪರಾಗಸ್ಪರ್ಶಕ್ಕಾಗಿ ಬೋರಾನ್ (0.1% - 1 ಗ್ರಾಂ/ಲೀ) ಸಿಂಪಡಿಸಿ.',
                'nutrient_advice_hi': 'फल गठन हेतु 0:52:34 (3 किग्रा/एकड़) ड्रिप से दें। परागकण विकास हेतु 0.1% बोरान का पर्णीय छिड़काव करें।',
                'pest_disease': 'Fruit borer (Helicoverpa) egg laying risk on flower buds. Install Helilure pheromone traps.',
                'pest_disease_kn': 'ಹೂಗಳ ಮೇಲೆ ಕಾಯಿ ಕೊರೆಯುವ ಹುಳು ಮೊಟ್ಟೆ ಇಡುವ ಅಪಾಯ. ಹೆಲಿಲ್ಯೂರ್ ಫೆರಮೋನ್ ಬಲೆ ಹಾಕಿ.',
                'pest_disease_hi': 'फूलों पर फल छेदक (हेलिकोवर्पा) के अंडों की निगरानी करें। फिरोमोन ट्रैप लगाएं।',
                'pest_risk_profile': {
                    'preventive_stage_risks': [
                        {'pest': 'Tomato Fruit Borer (Helicoverpa armigera)', 'risk_level': 'HIGH_STAGE_RISK', 'symptom_watch': 'Spherical yellowish eggs laid single on tender flower calyx and young buds'},
                        {'pest': 'Tomato Pinworm (Tuta absoluta)', 'risk_level': 'MODERATE_MONITORING', 'symptom_watch': 'Blotch mines in leaves and pinholes near sepals'}
                    ],
                    'preventive_cultural_ipm': [
                        'Install Helilure pheromone traps @ 5 traps/acre for fruit borer moth surveillance',
                        'Install Tuta absoluta pheromone traps @ 6-8 traps/acre',
                        'Spray botanical Azadirachtin 10,000 ppm (Neem oil) @ 2 ml/L during evening hours to repel egg-laying moths'
                    ],
                    'field_confirmation_note': 'Stage risk monitoring. Chemical insecticide should ONLY be used if fruit damage exceeds Economic Threshold Level (ETL: 1 larva/meter row).'
                }
            },
            {
                'id': 'fruit_development_sizing',
                'name': 'Fruit Development & Sizing',
                'name_kn': 'ಕಾಯಿ ಬೆಳವಣಿಗೆ ಮತ್ತು ಗಾತ್ರ ಹೆಚ್ಚುವ ಹಂತ',
                'name_hi': 'फल बढ़वार एवं विकास अवस्था',
                'gdd_start': 1250, 'gdd_end': 1450,
                'das_min': 76, 'das_max': 85,
                'dat_min': 51, 'dat_max': 60,
                'water_need': 'High transpiration demand. Steady water supply prevents sudden skin cracking and Blossom End Rot (BER).',
                'water_need_kn': 'ಕಾಯಿ ಬೆಳೆಯುವಾಗ ಹೆಚ್ಚಿನ ನೀರಿನ ಬೇಡಿಕೆ. ಸಮತೋಲಿತ ನೀರು ಕಾಯಿ ಬಿರುಕು ಬಿಡುವುದನ್ನು ಮತ್ತು ಕಪ್ಪು ಕಲೆಯಾಗುವುದನ್ನು (BER) ತಪ್ಪಿಸುತ್ತದೆ.',
                'water_need_hi': 'फलों की बढ़वार हेतु जल की मांग अधिक। समान सिंचाई से फल फटने और ब्लॉसम एंड रॉट की रोकथाम होती है।',
                'pop_source': 'UAS Bangalore PoP: Fruit Development Split',
                'nutrient_advice': 'Top-dress Split 2: Remaining 25% Nitrogen + 25% Potash (MOP/SOP). Chelated Calcium (EDTA-Ca 1 g/L or Calcium Nitrate 2 g/L) spray if soil test shows calcium deficiency or if fruit bottom turns dark.',
                'nutrient_advice_kn': 'ಎರಡನೇ ಮೇಲುಗೊಬ್ಬರ: ಉಳಿದ 25% ಸಾರಜನಕ ಮತ್ತು 25% ಪೊಟ್ಯಾಶ್. ಕಾಯಿ ಬುಡ ಕಪ್ಪಾಗುವುದನ್ನು ತಡೆಯಲು ಕ್ಯಾಲ್ಸಿಯಂ ನೈಟ್ರೇಟ್ (2 ಗ್ರಾಂ/ಲೀ) ಸಿಂಪಡಿಸಿ.',
                'nutrient_advice_hi': 'दूसरा भाग: शेष 25% नाइट्रोजन और 25% पोटाश दें। कैल्शियम की कमी दिखने पर कैल्शियम नाइट्रेट (2 ग्राम/ली) स्प्रे करें।',
                'pest_disease': 'Borer larvae boring into green fruits; late blight greasy patches under cool wet nights.',
                'pest_disease_kn': 'ಹಸಿರು ಕಾಯಿ ಕೊರೆಯುವ ಹುಳು ಮತ್ತು ತಂಪಾದ ರಾತ್ರಿಗಳಿದ್ದರೆ ಲೇಟ್ ಬ್ಲೈಟ್ ರೋಗದ ಮೇಲೆ ಎಚ್ಚರವಿರಲಿ.',
                'pest_disease_hi': 'फलों में छेदक कीट एवं रात में ठंडक-नमी रहने पर पिछेता झुलसा से सतर्क रहें।',
                'pest_risk_profile': {
                    'preventive_stage_risks': [
                        {'pest': 'Fruit Borer Larvae Boring into Green Fruits', 'risk_level': 'HIGH_ACTIVE_RISK', 'symptom_watch': 'Circular holes with frass in medium-sized green tomatoes'},
                        {'pest': 'Late Blight (Phytophthora infestans)', 'risk_level': 'WEATHER_DEPENDENT', 'symptom_watch': 'Water-soaked greasy brown lesions on fruit shoulders during cool wet nights'}
                    ],
                    'preventive_cultural_ipm': [
                        'Hand-pick and destroy bore-damaged green fruits to prevent caterpillar movement',
                        'Check pheromone trap catch daily (economic threshold: >5 moths/trap/day triggers targeted spray)'
                    ],
                    'field_confirmation_note': 'Inspect 20 plants across the field. If caterpillar entry holes are confirmed, spray Emamectin Benzoate 5% SG @ 4 g/10L as per university recommendation.'
                }
            },
            {
                'id': 'first_harvest_breaker',
                'name': 'Breaker / First Harvest (Picking 1)',
                'name_kn': 'ಬಣ್ಣ ತಿರುಗುವಿಕೆ ಮತ್ತು ಮೊದಲ ಕೊಯ್ಲು (First Picking)',
                'name_hi': 'रंग परिवर्तन (Breaker) एवं प्रथम तुड़ाई',
                'gdd_start': 1450, 'gdd_end': 1650,
                'das_min': 86, 'das_max': 95,
                'dat_min': 60, 'dat_max': 65,
                'water_need': 'Light irrigation after each picking. Avoid heavy flooding before picking to keep fruit pulp firm.',
                'water_need_kn': 'ಪ್ರತಿ ಕೊಯ್ಲಿನ ನಂತರ ಲಘು ನೀರಾವರಿ. ಕಾಯಿ ಗಟ್ಟಿಯಾಗಿರಲು ಕಟಾವಿಗೆ ಮುನ್ನ ಭಾರಿ ನೀರು ಹಾಯಿಸಬೇಡಿ.',
                'water_need_hi': 'प्रत्येक तुड़ाई के बाद हल्की सिंचाई दें। तुड़ाई से तुरंत पहले भारी पानी न लगाएं।',
                'pop_source': 'Official Syngenta Variety Specification & UAS Bangalore Horticultural Standards',
                'variety_benchmark': 'Syngenta Abhinav first harvest benchmark: 60-65 days after transplanting (DAT).',
                'nutrient_advice': 'Fertigate 0:0:50 (Potassium Sulphate - SOP) @ 2.5 kg/acre to enhance bright red lycopene color, fruit firmness, and market shelf life. Strictly maintain 5-day Pre-Harvest Interval (PHI).',
                'nutrient_advice_kn': 'ಹಣ್ಣುಗಳಿಗೆ ಹೊಂಬಣ್ಣ, ಹೊಳಪು ಮತ್ತು ಗಟ್ಟಿತನ ಬರಲು 0:0:50 ಪೊಟ್ಯಾಶ್ (2.5 ಕೆಜಿ/ಎಕರೆ) ಹನಿ ಮೂಲಕ ಕೊಡಿ. ಕಟಾವಿಗೆ 5 ದಿನ ಮುನ್ನ ಔಷಧ ಸಿಂಪಡಿಸಬೇಡಿ.',
                'nutrient_advice_hi': 'चमकदार लाल रंग, मिठास व कड़ेपन के लिए 0:0:50 पोटाश (2.5 किग्रा/एकड़) ड्रिप से दें। तुड़ाई से 5 दिन पूर्व किसी रसायन का छिड़काव न करें।',
                'pest_disease': 'Fruit flies (Bactrocera) and post-harvest rot. Pick fruits at breaker pink stage for distant markets.',
                'pest_disease_kn': 'ಹಣ್ಣಿನ ನೊಣ ಬಾಧೆ; ದೂರದ ಮಾರುಕಟ್ಟೆಗೆ ಕಳುಹಿಸಲು ಗುಲಾಬಿ ಬಣ್ಣಕ್ಕೆ ತಿರುಗುವಾಗ ಕೊಯ್ಲು ಮಾಡಿ.',
                'pest_disease_hi': 'फल मक्खी का खतरा; दूर की मंडियों हेतु ब्रेकर/गुलाबी अवस्था में फल तोड़ें।',
                'pest_risk_profile': {
                    'preventive_stage_risks': [
                        {'pest': 'Post-harvest Fruit Rots & Fruit Flies (Bactrocera)', 'risk_level': 'MODERATE_MONITORING', 'symptom_watch': 'Soft watery spots on ripening fruits and fruit fly oviposition punctures'}
                    ],
                    'preventive_cultural_ipm': [
                        'Harvest early in morning at breaker/pink stage for distant transport',
                        'Clean plastic crates with sanitized water and store under well-ventilated shade'
                    ],
                    'field_confirmation_note': 'Pre-Harvest Interval (PHI) compliance mandatory. Do not apply synthetic chemical insecticides during harvesting window.'
                }
            },
            {
                'id': 'peak_harvest_pickings',
                'name': 'Peak Multiple Harvests & Continuous Pickings',
                'name_kn': 'ಮುಖ್ಯ ಕೊಯ್ಲುಗಳು ಮತ್ತು ನಿರಂತರ ಕಟಾವು',
                'name_hi': 'शिखर तुड़ाई एवं एकाधिक तुड़ाई अवस्था',
                'gdd_start': 1650, 'gdd_end': 2250,
                'das_min': 96, 'das_max': 140,
                'dat_min': 66, 'dat_max': 115,
                'water_need': 'Regular drip every 2-3 days immediately after each picking round.',
                'water_need_kn': 'ಪ್ರತಿ ಕಟಾವಿನ ಸುತ್ತಿನ ನಂತರ 2-3 ದಿನಗಳಿಗೊಮ್ಮೆ ನಿಯಮಿತ ಹನಿ ನೀರಾವರಿ.',
                'water_need_hi': 'हर तुड़ाई के बाद 2-3 दिन के अंतराल पर नियमित ड्रिप सिंचाई करें।',
                'pop_source': 'UAS Bangalore Extended Picking Protocol',
                'nutrient_advice': 'Supplementary fertigation: Alternate 13:0:45 (2 kg/acre) and 0:0:50 (2 kg/acre) after every 2 pickings to sustain continued fruit development on upper trusses.',
                'nutrient_advice_kn': 'ಪ್ರತಿ 2 ಕಟಾವಿನ ನಂತರ 13:0:45 ಮತ್ತು 0:0:50 (2 ಕೆಜಿ/ಎಕರೆ) ಪರ್ಯಾಯವಾಗಿ ನೀಡಿ.',
                'nutrient_advice_hi': 'प्रत्येक 2 तुड़ाई के बाद 13:0:45 एवं 0:0:50 (2 किग्रा/एकड़) का क्रमवार प्रयोग करें।',
                'pest_disease': 'Secondary rot and mite webbing. Sanitize collection crates and remove withered stems.',
                'pest_disease_kn': 'ಕೊಯ್ಲು ಮುಗಿದ ಗಿಡಗಳ ಒಣಗಿದ ಎಲೆಗಳನ್ನು ತೆಗೆದು ಶುಚಿತ್ವ ಕಾಪಾಡಿ.',
                'pest_disease_hi': 'पौधों की सूखी पत्तियां हटाकर खेत में स्वच्छता बनाए रखें।',
                'pest_risk_profile': {
                    'preventive_stage_risks': [
                        {'pest': 'Secondary Fungal Rots & Red Spider Mites', 'risk_level': 'MONITORING', 'symptom_watch': 'Fine stippling on upper leaves and webbings'}
                    ],
                    'preventive_cultural_ipm': [
                        'Remove old withered lower leaves after each flush',
                        'Maintain strict hygiene in collection crates'
                    ],
                    'field_confirmation_note': 'Observe waiting periods. Consult nearest RSK/KVK horticulturist for terminal disease management.'
                }
            }
        ]
    },

    'sugarcane': {
        'id': 'sugarcane',
        'name': 'Sugarcane',
        'name_kn': 'ಕಬ್ಬು',
        'name_hi': 'गन्ना',
        't_base': 16.0,
        't_opt': 33.0,
        't_max': 42.0,
        't_ceiling': 42.0,
        'is_transplanted': False,
        'total_gdd': 4900,
        'standard_duration_days': 360,
        'pop_source': 'TNAU Phenology Schedule & UAS Dharwad (AICRP Sankeshwar) Package of Practices',
        'supported_planting_methods': [
            {'id': 'sett_two_bud', 'name': 'Two-bud Sett Planting (Standard Furrow)', 'name_kn': 'ದ್ವಿ-ಕಣ್ಣಿನ ಕಬ್ಬಿನ ತುಂಡು ನಾಟಿ (ಸಾಲು ಪದ್ಧತಿ)', 'name_hi': 'दो आंख वाले सेट्स की बुवाई (मानक नाली विधि)'},
            {'id': 'sett_three_bud', 'name': 'Three-bud Sett Planting', 'name_kn': 'ಮೂರು ಕಣ್ಣಿನ ಕಬ್ಬಿನ ತುಂಡು ನಾಟಿ', 'name_hi': 'तीन आंख वाले सेट्स की बुवाई'},
            {'id': 'bud_chip_stp', 'name': 'Single Bud Chip / STP (Settling Transplant)', 'name_kn': 'ಸಿಂಗಲ್ ಬಡ್ ಚಿಪ್ / ಎಸ್.ಟಿ.ಪಿ ಪದ್ಧತಿ (ಸಸಿ ನಾಟಿ)', 'name_hi': 'सिंगल बड चिप / एसटीपी तकनीक (पौध रोपाई)'},
            {'id': 'ratoon_shaving', 'name': 'Ratoon Crop (Stubble Shaved)', 'name_kn': 'ಕೂಳೆ ಕಬ್ಬು (ಬುಡ ಕಟಾವು ನಿರ್ವಹಣೆ)', 'name_hi': 'पेड़ी गन्ना (ठूंठ छंटाई प्रबंधन)'}
        ],
        'varieties': {
            'co_0238': {
                'name': 'Co 0238 (Karan-4)',
                'duration_days': 330,
                'gdd_factor': 0.94,
                'type': 'Early Sugar Belt (Subtropical Origin)',
                'origin_zone': 'North-West & North-Central Subtropical Zone (ICAR-SBI Karnal)',
                'karnataka_suitability': 'Bred for Subtropical North India. Under Karnataka tropical conditions (Vijayapura/Belagavi), sucrose maturation takes 11-12 months (330-360 days). Highly susceptible to Red Rot in humid tropical conditions; UAS Dharwad recommends Co 86032 or CoM 0265 as proven local alternatives.',
                'karnataka_suitability_kn': 'ಐಸಿಎಆರ್-ಎಸ್‌ಬಿಐ ಕರ್ನಾಲ್ ತಳಿ. ಕರ್ನಾಟಕದ ಉಷ್ಣವಲಯ ಪರಿಸ್ಥಿತಿಯಲ್ಲಿ (ವಿಜಯಪುರ/ಬೆಳಗಾವಿ) ಪೂರ್ಣ ಮಾಗಲು 11-12 ತಿಂಗಳು (330-360 ದಿನ) ಬೇಕಾಗುತ್ತದೆ. ಕೆಂಪು ಕೊಳೆ ರೋಗದ ತೀವ್ರ ನಿಗಾ ಅಗತ್ಯ. ಯುಎಎಸ್ ಧಾರವಾಡವು ಕೊ 86032 ಅಥವಾ ಕೊಎಂ 0265 ತಳಿಗಳನ್ನು ಆದ್ಯತೆಯಾಗಿ ಶಿಫಾರಸು ಮಾಡುತ್ತದೆ.',
                'karnataka_suitability_hi': 'आईसीएआर-एसबीआई करनाल द्वारा उत्तर भारत हेतु विकसित। कर्नाटक (विजयपुरा/बेलगावी) में यह 11-12 महीने (330-360 दिन) में पकती है। लाल सड़न रोग की कड़ी निगरानी जरूरी है; UAS धारवाड़ को 86032 या कोएम 0265 को प्राथमिकता देता है।'
            },
            'co_86032': {
                'name': 'Co 86032 (Nayana)',
                'duration_days': 360,
                'gdd_factor': 1.0,
                'type': 'Mid-Late High Recovery (Tropical Benchmark)',
                'origin_zone': 'Peninsular Tropical Zone (ICAR-SBI Coimbatore)',
                'karnataka_suitability': 'Prime variety recommended by UAS Dharwad & UAS Bangalore across all sugarcane zones of Karnataka. Excellent drought tolerance, high sucrose recovery, and ratoonability.',
                'karnataka_suitability_kn': 'ಕರ್ನಾಟಕದ ಎಲ್ಲಾ ಕಬ್ಬು ವಲಯಗಳಿಗೆ ಯುಎಎಸ್ ಧಾರವಾಡ ಮತ್ತು ಬೆಂಗಳೂರು ಶಿಫಾರಸು ಮಾಡಿದ ಅಗ್ರಗಣ್ಯ ತಳಿ. ಬರ ಸಹಿಷ್ಣುತೆ ಮತ್ತು ಗರಿಷ್ಠ ಸಕ್ಕರೆ ಇಳುವರಿ ಹೊಂದಿದೆ.',
                'karnataka_suitability_hi': 'कर्नाटक के सभी क्षेत्रों हेतु यूएएस धारवाड़ द्वारा अनुशंसित सर्वोत्तम किस्म। सूखा सहिष्णु एवं उच्च शुगर रिकवरी।'
            },
            'com_0265': {
                'name': 'CoM 0265 (Phule 265)',
                'duration_days': 365,
                'gdd_factor': 1.02,
                'type': 'Heavy Tonnage (Saline / Sodic Tolerant)',
                'origin_zone': 'Peninsular Zone (MPKV Rahuri / ICAR-SBI)',
                'karnataka_suitability': 'Heavy cane tonnage variety widely cultivated in Krishna & Malaprabha command areas (Belagavi, Bagalkot, Vijayapura). Tolerant to salinity and waterlogging.',
                'karnataka_suitability_kn': 'ಕೃಷ್ಣಾ ಮತ್ತು ಮಲಪ್ರಭಾ ಅಚ್ಚುಕಟ್ಟು ಪ್ರದೇಶಗಳಲ್ಲಿ (ಬೆಳಗಾವಿ, ಬಾಗಲಕೋಟೆ, ವಿಜಯಪುರ) ಭಾರಿ ತೂಕದ ಇಳುವರಿ ನೀಡುವ ಜನಪ್ರಿಯ ತಳಿ.',
                'karnataka_suitability_hi': 'भारी पैदावार वाली किस्म, कृष्णा कमान क्षेत्र (बेलगावी, बागलकोट, विजयपुरा) में खारी मिट्टी हेतु उपयुक्त।'
            },
            'cosnk_05103': {
                'name': 'CoSnk 05103 (Sankeshwar)',
                'duration_days': 345,
                'gdd_factor': 0.98,
                'type': 'Early High Sucrose (UAS Dharwad Release)',
                'origin_zone': 'Northern Karnataka (UAS Dharwad ARS Sankeshwar)',
                'karnataka_suitability': 'Directly bred and released by UAS Dharwad Sankeshwar Station for Northern Karnataka. Matures in 11-12 months with high juice brix.',
                'karnataka_suitability_kn': 'ಯುಎಎಸ್ ಧಾರವಾಡ ಸಂಕೇಶ್ವರ ಸಂಶೋಧನಾ ಕೇಂದ್ರದಿಂದ ಉತ್ತರ ಕರ್ನಾಟಕಕ್ಕಾಗಿ ಬಿಡುಗಡೆ ಮಾಡಲಾದ ಅಧಿಕ ಸಕ್ಕರೆ ತಳಿ.',
                'karnataka_suitability_hi': 'यूएएस धारवाड़ संकेश्वर केंद्र द्वारा उत्तर कर्नाटक हेतु विशेष रूप से विकसित शीघ्र पकने वाली किस्म।'
            },
            'co_92005': {
                'name': 'Co 92005',
                'duration_days': 345,
                'gdd_factor': 0.97,
                'type': 'Standard Mid-Late',
                'origin_zone': 'Peninsular Zone',
                'karnataka_suitability': 'Good performance under drip irrigation and furrow planting.',
                'karnataka_suitability_kn': 'ಹನಿ ನೀರಾವರಿ ಪದ್ಧತಿಯಲ್ಲಿ ಉತ್ತಮ ಸಾಧನೆ.',
                'karnataka_suitability_hi': 'ड्रिप सिंचाई में अच्छा प्रदर्शन।'
            }
        },
        'stages': [
            {
                'id': 'germination',
                'name': 'Germination & Sprouting',
                'name_kn': 'ಮೊಳಕೆಯೊಡೆಯುವಿಕೆ ಮತ್ತು ಕಣ್ಣು ಬಿಡುವ ಹಂತ',
                'name_hi': 'अंकुरण एवं फुटाव अवस्था',
                'gdd_start': 0, 'gdd_end': 420,
                'das_min': 0, 'das_max': 35,
                'water_need': 'Light irrigations at 6-8 day intervals in light soils and 8-10 days in black soils (Vijayapura). Avoid prolonged water stagnation in planting furrows.',
                'water_need_kn': 'ಹಗುರ ಮಣ್ಣಿನಲ್ಲಿ ಪ್ರತಿ 6-8 ದಿನಗಳಿಗೆ ಹಾಗೂ ವಿಜಯಪುರದ ಕಪ್ಪು ಮಣ್ಣಿನಲ್ಲಿ 8-10 ದಿನಗಳಿಗೊಮ್ಮೆ ಲಘು ನೀರಾವರಿ ನೀಡಿ. ಸಾಲುಗಳಲ್ಲಿ ನೀರು ನಿಲ್ಲದಂತೆ ಎಚ್ಚರವಹಿಸಿ.',
                'water_need_hi': 'हल्की मिट्टी में 6-8 दिन तथा काली मिट्टी (विजयपुरा) में 8-10 दिन पर हल्की सिंचाई करें। नाली में जलजमाव न होने दें।',
                'pop_source': 'TNAU Phenology Schedule (0-35 DAS) & UAS Dharwad Package of Practices',
                'nutrient_advice': 'Basal Application in Furrows: 10 tonnes FYM/Pressmud + 10% Nitrogen (25 kg N/ha) + 100% Phosphorus (75 kg P2O5/ha) + 25% Potash (37.5 kg K2O/ha). Place setts horizontally with buds facing sideways.',
                'nutrient_advice_kn': 'ಸಾಲುಗಳಲ್ಲಿ ಬುಡ ಗೊಬ್ಬರ: 10 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ/ಪ್ರೆಸ್‌ಮಡ್ + ಶೇ. 10 ಸಾರಜನಕ (25 ಕೆಜಿ N) + ಪೂರ್ಣ ರಂಜಕ (75 ಕೆಜಿ P2O5) + ಶೇ. 25 ಪೊಟ್ಯಾಶ್ (37.5 ಕೆಜಿ K2O). ಕಬ್ಬಿನ ಕಣ್ಣುಗಳು ಪಕ್ಕಕ್ಕೆ ಮುಖ ಮಾಡುವಂತೆ ನೆಡಿ.',
                'nutrient_advice_hi': 'नाली में बेसल खाद: 10 टन गोबर खाद/प्रेसमड + 10% नाइट्रोजन + पूरा फास्फोरस (75 किग्रा/हे) + 25% पोटाश (37.5 किग्रा/हे)। गन्ने की आंखें अगल-बगल रखकर मिट्टी से ढकें।',
                'pest_disease': 'Sett rot (Ceratocystis paradoxa) and Termites. Sett treatment with Carbendazim 0.1% + Chlorpyrifos 20 EC (2 ml/L) for 15 mins before planting.',
                'pest_disease_kn': 'ಕಬ್ಬಿನ ತುಂಡು ಕೊಳೆತ ರೋಗ ಮತ್ತು ಗೆದ್ದಲು ನಿಯಂತ್ರಣಕ್ಕೆ ಕಾರ್ಬೆಂಡಾಜಿಮ್ 1 ಗ್ರಾಂ + ಕ್ಲೋರೋಪೈರಿಫಾಸ್ 2 ಮಿ.ಲೀ/ಲೀ ನೀರಿಗೆ ಬೆರೆಸಿ ತುಂಡುಗಳನ್ನು 15 ನಿಮಿಷ ನೆನೆಸಿ ನೆಡಿ.',
                'pest_disease_hi': 'टुकड़ा सड़न एवं दीमक से बचाव हेतु बाविस्टिन (1 ग्राम) + क्लोरपायरीफॉस (2 मिली/ली) के घोल में 15 मिनट सेट्स डुबोकर लगाएं।',
                'pest_risk_profile': {
                    'preventive_stage_risks': [
                        {'pest': 'Termites (Odontotermes obesus)', 'risk_level': 'SETT_ESTABLISHMENT_RISK', 'symptom_watch': 'Hollowed out cane setts and failed bud emergence in dry soil'},
                        {'pest': 'Sett Rot / Pineapple Disease (Ceratocystis paradoxa)', 'risk_level': 'SOIL_BORNE_FUNGAL', 'symptom_watch': 'Blackening of internal sett tissues with pineapple odor'}
                    ],
                    'preventive_cultural_ipm': [
                        'Strict sett treatment with Carbendazim 50 WP @ 1 g/L + Chlorpyrifos 20 EC @ 2 ml/L',
                        'Maintain optimum soil moisture; avoid deep planting (>7 cm) to encourage prompt sprouting'
                    ],
                    'field_confirmation_note': 'Germination stage lasts 0-35 days under TNAU schedule. Scout furrows for uniform bud sprout before deciding on gap filling.'
                }
            },
            {
                'id': 'tillering',
                'name': 'Tillering & Formative Phase',
                'name_kn': 'ಪಿಳ್ಳೆ ಒಡೆಯುವ ಹಂತ',
                'name_hi': 'कल्ले फूटने की अवस्था (Tillering)',
                'gdd_start': 420, 'gdd_end': 1300,
                'das_min': 36, 'das_max': 100,
                'water_need': 'Irrigate every 8-10 days. Partial earthing up at 45 DAS; final earthing up (Kande Kattuvudu) at 90-100 DAS.',
                'water_need_kn': '8-10 ದಿನಕ್ಕೊಮ್ಮೆ ನೀರಾವರಿ. 45ನೇ ದಿನಕ್ಕೆ ಸಣ್ಣ ಸಾಲು ಏರಿಸಿ; 90-100ನೇ ದಿನಕ್ಕೆ ಪೂರ್ಣ ಸಾಲು ಏರಿಸಿ (ಕಂದೆ ಕಟ್ಟುವುದು).',
                'water_need_hi': '8-10 दिन के अंतराल पर सिंचाई। 45 दिन पर हल्की मिट्टी चढ़ाएं तथा 90-100 दिन पर मुख्य मिट्टी चढ़ाना (Earthing-up) पूरा करें।',
                'pop_source': 'TNAU Phenology Schedule (36-100 DAS) & UAS Dharwad PoP',
                'nutrient_advice': 'Top dress 20% Nitrogen (50 kg N/ha) at 35-40 DAS. Apply remaining 40% N + 50% Potash (75 kg K2O/ha) at 90-100 DAS before final earthing up.',
                'nutrient_advice_kn': '35-40 ನೇ ದಿನಕ್ಕೆ ಶೇ. 20 ಸಾರಜನಕ (50 ಕೆಜಿ N) ಕೊಡಿ. 90-100 ನೇ ದಿನಕ್ಕೆ ಉಳಿದ ಶೇ. 40 ಸಾರಜನಕ ಹಾಗೂ ಶೇ. 50 ಪೊಟ್ಯಾಶ್ ಹಾಕಿ ಪೂರ್ಣ ಸಾಲು ಏರಿಸಿ.',
                'nutrient_advice_hi': '35-40 दिन पर 20% नाइट्रोजन (यूरिया) दें। 90-100 दिन पर शेष 40% नाइट्रोजन एवं 50% पोटाश देकर मिट्टी चढ़ाएं।',
                'pest_disease': 'Early Shoot Borer (Chilo infuscatellus) causing dead hearts with offensive smell. Install pheromone traps @ 4-5/acre; release Trichogramma chilonis.',
                'pest_disease_kn': 'ಮುಂಗಾರು ಸುಳಿ ಕೊರೆಯುವ ಹುಳು (ಸುಳಿ ಒಣಗುವಿಕೆ). ಎಕರೆಗೆ 4-5 ಫೆರಮೋನ್ ಬಲೆ ಹಾಕಿ ಹಾಗೂ ಟ್ರೈಕೋಡರ್ಮಾ/ಟ್ರೈಕೋಗ್ರಾಮಾ ಪರಾವಲಂಬಿ ಕಾರ್ಡ್ ಬಳಸಿ.',
                'pest_disease_hi': 'कंसुआ (अर्ली शूट बोरर) से मृत गोभ (डेड हार्ट)। 4-5 फेरोमोन ट्रैप/एकड़ लगाएं व ट्राइकोग्रामा चिलोनिस छोड़ें।',
                'pest_risk_profile': {
                    'preventive_stage_risks': [
                        {'pest': 'Early Shoot Borer (Chilo infuscatellus)', 'risk_level': 'HIGH_FORMATIVE_RISK', 'symptom_watch': 'Drying of central whorl (dead heart) that pulls out easily emitting foul odor'},
                        {'pest': 'Grasshopper & Armyworm on Young Leaves', 'risk_level': 'MODERATE', 'symptom_watch': 'Irregular notch feeding on margin of young spindle leaves'}
                    ],
                    'preventive_cultural_ipm': [
                        'Trash mulching @ 3 tonnes/acre at 60 DAS to conserve moisture and suppress borer emergence',
                        'Release Trichogramma chilonis egg parasitoids @ 2.5 cc/acre (50,000/acre) at 15-day intervals',
                        'Carry out prompt earthing up at 90-100 DAS to suffocate borer caterpillars at cane base'
                    ],
                    'field_confirmation_note': 'Tillering occurs strictly between 36 and 100 days under TNAU validation. Scout dead hearts before any pesticide drench.'
                }
            },
            {
                'id': 'grand_growth',
                'name': 'Grand Growth & Cane Elongation',
                'name_kn': 'ಕಬ್ಬು ಬೆಳೆಯುವ ಮತ್ತು ಗಿಣ್ಣು ಕಟ್ಟುವ ಹಂತ',
                'name_hi': 'तीव्र बढ़वार एवं पोरियां बनना',
                'gdd_start': 1300, 'gdd_end': 3650,
                'das_min': 101, 'das_max': 270,
                'water_need': 'Peak water consumption stage! Irrigate every 7-10 days. Cane elongation requires consistent soil moisture; avoid moisture stress.',
                'water_need_kn': 'ಗರಿಷ್ಠ ನೀರಿನ ಅಗತ್ಯವಿರುವ ಹಂತ! ಪ್ರತಿ 7-10 ದಿನಗಳಿಗೊಮ್ಮೆ ನಿಯಮಿತ ನೀರಾವರಿ ನೀಡಿ. ಗಿಣ್ಣು ಬೆಳೆಯಲು ತೇವಾಂಶ ಅತ್ಯಗತ್ಯ.',
                'water_need_hi': 'पानी की सर्वाधिक खपत वाला चरण! 7-10 दिन पर नियमित पानी दें। पोरियों की तीव्र लंबाई हेतु नमी बनाए रखें।',
                'pop_source': 'TNAU Phenology Schedule (101-270 DAS) & UAS Dharwad PoP',
                'nutrient_advice': 'CRITICAL UNIVERSITY RULE: Withhold all chemical Nitrogen (Urea) application after 120-150 DAS! Late Nitrogen induces vegetative water suckers and drastically degrades mill sugar recovery.',
                'nutrient_advice_kn': 'ಅತ್ಯಂತ ಮುಖ್ಯ ನಿಯಮ: 120-150 ದಿನಗಳ ನಂತರ ಯಾವುದೇ ಕಾರಣಕ್ಕೂ ಯೂರಿಯಾ ಗೊಬ್ಬರ ಕೊಡಬೇಡಿ! ತಡವಾಗಿ ಯೂರಿಯಾ ಕೊಟ್ಟರೆ ಸಕ್ಕರೆ ಇಳುವರಿ ಗಣನೀಯವಾಗಿ ಕಡಿಮೆಯಾಗುತ್ತದೆ.',
                'nutrient_advice_hi': 'विश्वविद्यालय का सख्त नियम: 120-150 दिन बाद यूरिया का प्रयोग बिल्कुल न करें! देर से नाइट्रोजन देने पर गन्ने में शर्करा की मात्रा घट जाती है।',
                'pest_disease': 'Internode Borer (Chilo sacchariphagus indicus), Scale insects, Woolly Aphid (Ceratovacuna lanigera), and Red Rot monitoring.',
                'pest_disease_kn': 'ಗಿಣ್ಣು ಕೊರೆಯುವ ಹುಳು, ಕಬ್ಬಿನ ಬಿಳಿ ತಿಗಣೆ (ಹತ್ತಿ ತಿಗಣೆ) ಮತ್ತು ಕೆಂಪು ಕೊಳೆ ರೋಗದ ತೀವ್ರ ನಿಗಾ.',
                'pest_disease_hi': 'पोरी छेदक, सफेद रोयेंदार चेपा (ऊली एफिड) एवं लाल सड़न (रेड रॉट) की सतर्क निगरानी रखें।',
                'pest_risk_profile': {
                    'preventive_stage_risks': [
                        {'pest': 'Internode Borer (Chilo sacchariphagus indicus)', 'risk_level': 'CANE_QUALITY_RISK', 'symptom_watch': 'Bore holes on cane internodes with frass and constricted internodes'},
                        {'pest': 'Sugarcane Woolly Aphid (Ceratovacuna lanigera)', 'risk_level': 'LEAF_SAP_RISK', 'symptom_watch': 'White waxy woolly colonies under leaves with sooty mold on upper surface'},
                        {'pest': 'Red Rot (Colletotrichum falcatum) - High Risk in Co 0238', 'risk_level': 'SEVERE_EPIDEMIC_RISK', 'symptom_watch': 'Third or fourth leaf yellowing, longitudinal red discoloration in split cane with white cross bands'}
                    ],
                    'preventive_cultural_ipm': [
                        'Wrap and tie canes (propping / Kavalu kattu) in August-September to prevent cane lodging during heavy winds',
                        'Detrash dry lower leaves at 150 and 210 DAS to improve aeration and dislodge scale insects and borers',
                        'For woolly aphid, conserve Dipha aphidivora and Micromus predator insects; avoid indiscriminate chemical sprays'
                    ],
                    'field_confirmation_note': 'If Co 0238 shows red rot symptoms (spindle wilting with alcohol smell on split cane), immediately rogue and burn infected clumps to prevent soil contamination.'
                }
            },
            {
                'id': 'maturity_ripening',
                'name': 'Maturity, Sugar Accumulation & Harvest',
                'name_kn': 'ಮಾಗುವಿಕೆ, ಸಕ್ಕರೆ ತುಂಬುವಿಕೆ ಮತ್ತು ಕೊಯ್ಲು ಹಂತ',
                'name_hi': 'परिपक्वता, शर्करा निर्माण एवं कटाई',
                'gdd_start': 3650, 'gdd_end': 4900,
                'das_min': 271, 'das_max': 365,
                'water_need': 'Gradually stretch irrigation intervals. Completely withhold water 15-20 days before factory cutting to concentrate stalk sucrose.',
                'water_need_kn': 'ನೀರಾವರಿ ಅಂತರವನ್ನು ಹೆಚ್ಚಿಸಿ. ಸಕ್ಕರೆ ಅಂಶ ಹೆಚ್ಚಲು ಕಾರ್ಖಾನೆಗೆ ಕಟಾವು ಮಾಡಲು 15-20 ದಿನ ಮುಂಚಿತವಾಗಿ ನೀರನ್ನು ಸಂಪೂರ್ಣವಾಗಿ ನಿಲ್ಲಿಸಿ.',
                'water_need_hi': 'सिंचाई का अंतराल बढ़ाएं। गन्ने में सुक्रोज सांद्रता बढ़ाने हेतु कटाई से 15-20 दिन पूर्व पानी पूरी तरह बंद कर दें।',
                'pop_source': 'TNAU Phenology Schedule (271 DAS to Harvest) & ICAR Sugar Standards',
                'nutrient_advice': 'No fertilizers needed. Check maturity index: Hand refractometer Brix should be >18-20% and top-to-bottom Brix ratio should exceed 0.85.',
                'nutrient_advice_kn': 'ಯಾವುದೇ ಗೊಬ್ಬರ ಅಗತ್ಯವಿಲ್ಲ. ಹ್ಯಾಂಡ್ ರಿಫ್ರ್ಯಾಕ್ಟೋಮೀಟರ್‌ನಿಂದ ಬ್ರಿಕ್ಸ್ ಪರೀಕ್ಷಿಸಿ (ಶೇ. 18-20 ಬ್ರಿಕ್ಸ್ ತಲುಪಿದಾಗ ಕಟಾವು ಮಾಡಿ).',
                'nutrient_advice_hi': 'खाद की आवश्यकता नहीं। हैंड रिफ्रैक्टोमीटर से ब्रिक्स 18-20% तथा शीर्ष व निचले भाग का अनुपात 0.85 से अधिक होने पर कटाई करें।',
                'pest_disease': 'Harvest close to ground level with sharp cane cutting knives to maximize bottom stalk sucrose recovery.',
                'pest_disease_kn': 'ನೆಲಮಟ್ಟದಲ್ಲೇ ಕಬ್ಬನ್ನು ಕಡಿಯಿರಿ, ಬುಡದ ಮೊದಲ 2-3 ಗಿಣ್ಣುಗಳಲ್ಲಿ ಗರಿಷ್ಠ ಸಕ್ಕರೆ ಇರುತ್ತದೆ.',
                'pest_disease_hi': 'जमीन की सतह से सटाकर कटाई करें क्योंकि निचले 2-3 पोरियों में सर्वाधिक शर्करा होती है।',
                'pest_risk_profile': {
                    'preventive_stage_risks': [
                        {'pest': 'Rodents & Wild Boars', 'risk_level': 'PHYSICAL_LOSS', 'symptom_watch': 'Chewed and snapped mature canes in field interiors'},
                        {'pest': 'Post-Harvest Juice Inversion', 'risk_level': 'BIOCHEMICAL_SUCROSE_LOSS', 'symptom_watch': 'Loss of sucrose recovery if cane transport to factory exceeds 24-48 hours after cutting'}
                    ],
                    'preventive_cultural_ipm': [
                        'Coordinate directly with sugar factory cutting schedule; supply cane to mill within 24 hours of cutting',
                        'Cut canes flush with ground level; avoid leaving high stubbles to prevent sucrose loss and facilitate clean ratoon sprouting'
                    ],
                    'field_confirmation_note': 'Harvesting window represents an agro-thermal estimate. Confirm factory gate indent and field refractometer brix before cutting.'
                }
            }
        ]
    },

    'maize': {
        'id': 'maize',
        'name': 'Maize (Corn)',
        'name_kn': 'ಮೆಕ್ಕೆಜೋಳ',
        'name_hi': 'मक्का',
        't_base': 10.0,
        't_opt': 30.0,
        't_max': 38.0,
        't_ceiling': 35.0,
        'is_transplanted': False,
        'total_gdd': 2150,
        'standard_duration_days': 110,
        'varieties': {
            'dekalb_9108': {'name': 'DeKalb 9108 (Bayer)', 'duration_days': 110, 'gdd_factor': 1.0, 'type': 'Yellow Hybrid'},
            'pioneer_30v92': {'name': 'Pioneer 30V92', 'duration_days': 115, 'gdd_factor': 1.05, 'type': 'High Yielding'},
            'nk_6240': {'name': 'Syngenta NK-6240', 'duration_days': 108, 'gdd_factor': 0.98, 'type': 'Medium'},
            'ganga_11': {'name': 'Ganga-11', 'duration_days': 98, 'gdd_factor': 0.90, 'type': 'Early'},
            'african_tall': {'name': 'African Tall', 'duration_days': 115, 'gdd_factor': 1.04, 'type': 'Dual Purpose'}
        },
        'stages': [
            {
                'id': 'germination',
                'name': 'Germination & Emergence (VE)',
                'name_kn': 'ಮೊಳಕೆಯೊಡೆಯುವಿಕೆ (VE)',
                'name_hi': 'अंकुरण एवं उद्भव (VE)',
                'gdd_start': 0, 'gdd_end': 120,
                'das_min': 0, 'das_max': 7,
                'water_need': 'Optimum soil moisture at sowing. Avoid stagnant water puddling.',
                'water_need_kn': 'ಬಿತ್ತನೆಯ ಸಮಯದಲ್ಲಿ ಮಣ್ಣಿನಲ್ಲಿ ಹದವಾದ ತೇವಾಂಶವಿರಲಿ. ನೀರು ನಿಲ್ಲದಂತೆ ಬಸಿದುಹೋಗುವಂತಿರಲಿ.',
                'nutrient_advice': 'Basal: 33% Nitrogen + 100% Phosphorus + 100% Potash + Zinc Sulphate (10 kg/acre).',
                'pest_disease': 'Fall Armyworm (FAW) egg masses on undersides of newly emerged leaves.'
            },
            {
                'id': 'vegetative',
                'name': 'Vegetative Stage (V4 - V8 Knee High)',
                'name_kn': 'ಸಸ್ಯ ಬೆಳವಣಿಗೆ ಹಂತ (ಮೊಣಕಾಲು ಎತ್ತರ)',
                'name_hi': 'वानस्पतिक अवस्था (घुटने तक ऊंचाई)',
                'gdd_start': 120, 'gdd_end': 680,
                'das_min': 8, 'das_max': 40,
                'water_need': 'Second irrigation at 25-30 DAS (Knee-high stage).',
                'nutrient_advice': 'Top dress second split of Urea (33% N) along with earthing up to prevent lodging.',
                'pest_disease': 'Fall Armyworm (Spodoptera frugiperda) feeding whorl; apply neem seed extract or chlorantraniliprole.'
            },
            {
                'id': 'tasseling_silking',
                'name': 'Tasseling & Silking (VT - R1)',
                'name_kn': 'ತೆನೆ ಚಂಡು ಮತ್ತು ರೇಷ್ಮೆ ಹೊರಬರುವ ಹಂತ',
                'name_hi': 'मंजरी एवं सिल्क निकलना (VT-R1)',
                'gdd_start': 680, 'gdd_end': 1150,
                'das_min': 41, 'das_max': 60,
                'water_need': 'MOST CRITICAL: Water stress now causes poor pollination and barren cobs. Irrigate without fail.',
                'nutrient_advice': 'Apply final split of Urea (33% N) just before tassel emergence.',
                'pest_disease': 'Stem borer and corn earworm entering silks.'
            },
            {
                'id': 'grain_filling',
                'name': 'Grain Filling (Milk & Dough Stage)',
                'name_kn': 'ಹಾಲು ಮತ್ತು ಗಟ್ಟಿ ಕಾಳು ತುಂಬುವ ಹಂತ',
                'name_hi': 'दाना भराव एवं कड़ा होना (दूधिया अवस्था)',
                'gdd_start': 1150, 'gdd_end': 1800,
                'das_min': 61, 'das_max': 92,
                'water_need': 'Maintain soil moisture until dough stage (around 80-85 DAS).',
                'nutrient_advice': 'Foliar spray of 13:0:45 (1%) improves cob weight and test grain weight.',
                'pest_disease': 'Turcicum leaf blight and banded leaf and sheath blight.'
            },
            {
                'id': 'maturity',
                'name': 'Black Layer Maturity & Harvest',
                'name_kn': 'ಮಾಗುವಿಕೆ ಮತ್ತು ಕಟಾವು ಹಂತ',
                'name_hi': 'परिपक्वता एवं कटाई (ब्लैक लेयर)',
                'gdd_start': 1800, 'gdd_end': 2250,
                'das_min': 93, 'das_max': 115,
                'water_need': 'Stop irrigation. Sheath turns pale dry brown.',
                'nutrient_advice': 'Harvest when black layer forms at the grain attachment point and moisture is below 20%.',
                'pest_disease': 'Dry cobs to 12% moisture to prevent aflatoxin contamination by Aspergillus.'
            }
        ]
    },

    'cotton': {
        'id': 'cotton',
        'name': 'Cotton',
        'name_kn': 'ಹತ್ತಿ',
        'name_hi': 'कपास',
        't_base': 15.0,
        't_opt': 30.0,
        't_max': 40.0,
        't_ceiling': 38.0,
        'total_gdd': 2400,
        'standard_duration_days': 160,
        'varieties': {
            'bt_dch32': {'name': 'Bt-Cotton DCH-32', 'duration_days': 165, 'gdd_factor': 1.05, 'type': 'Long Staple'},
            'rch_2_bt': {'name': 'RCH-2 Bt', 'duration_days': 155, 'gdd_factor': 0.98, 'type': 'Hybrid'},
            'bunny_bt': {'name': 'Bunny Bt Hybrid', 'duration_days': 160, 'gdd_factor': 1.0, 'type': 'Medium'},
            'suraj': {'name': 'Suraj (CICR)', 'duration_days': 145, 'gdd_factor': 0.92, 'type': 'Early'}
        },
        'stages': [
            {
                'id': 'germination',
                'name': 'Germination & Emergence',
                'name_kn': 'ಮೊಳಕೆಯೊಡೆಯುವಿಕೆ ಹಂತ',
                'name_hi': 'अंकुरण एवं जमाव',
                'gdd_start': 0, 'gdd_end': 90,
                'das_min': 0, 'das_max': 8,
                'water_need': 'Optimum moisture. Avoid crust formation on heavy black clay soil.',
                'nutrient_advice': 'Basal: 25% Nitrogen + 100% Phosphorus + 50% Potash in bands.',
                'pest_disease': 'Treat seeds to prevent rhizoctonia root rot and sucking pests.'
            },
            {
                'id': 'vegetative',
                'name': 'Seedling & Canopy Development',
                'name_kn': 'ಸಸಿ ಮತ್ತು ಗಿಡ ಬೆಳೆಯುವ ಹಂತ',
                'name_hi': 'पौध बढ़वार एवं शाखाएं निकलना',
                'gdd_start': 90, 'gdd_end': 450,
                'das_min': 9, 'das_max': 35,
                'water_need': 'First irrigation at 30-35 DAS. Intercultural cultivation for weed aerating.',
                'nutrient_advice': 'First top-dressing of Urea (25% N) at 30 DAS.',
                'pest_disease': 'Jassids, thrips, and aphids on tender leaves; use yellow sticky traps.'
            },
            {
                'id': 'squaring',
                'name': 'Squaring (Floral Bud Formation)',
                'name_kn': 'ಮೊಗ್ಗು ಬಿಡುವ ಹಂತ',
                'name_hi': 'फूल कलियां बनना (Squaring)',
                'gdd_start': 450, 'gdd_end': 850,
                'das_min': 36, 'das_max': 60,
                'water_need': 'Irrigation every 12-14 days. Moisture stress leads to heavy square shedding.',
                'nutrient_advice': 'Top dress second split of Urea (25% N) + 25% Potash.',
                'pest_disease': 'Spotted bollworm and Mirid bugs causing square puncture and drop.'
            },
            {
                'id': 'flowering_boll_setting',
                'name': 'Peak Flowering & Boll Setting',
                'name_kn': 'ಹೂ ಮತ್ತು ಕಾಯಿ ಕಚ್ಚುವ ಹಂತ',
                'name_hi': 'फूल खिलना एवं टिंडे बनना',
                'gdd_start': 850, 'gdd_end': 1450,
                'das_min': 61, 'das_max': 100,
                'water_need': 'Critical stage: Continuous moisture needed. Water stress drastically cuts boll size.',
                'nutrient_advice': 'Foliar spray of 2% DAP or Potassium Nitrate (1%) + Boron (0.15%) to prevent flower/boll shed.',
                'pest_disease': 'Pink bollworm (Pectinophora gossypiella) entry into young bolls (rosette flowers).'
            },
            {
                'id': 'boll_development',
                'name': 'Boll Maturation & Sizing',
                'name_kn': 'ಕಾಯಿ ಬಲಿತು ಹಿರಿದಾಗುವ ಹಂತ',
                'name_hi': 'टिंडे का विकास एवं परिपक्वता',
                'gdd_start': 1450, 'gdd_end': 2000,
                'das_min': 101, 'das_max': 135,
                'water_need': 'Moderate irrigation. Discontinue irrigation once first bolls start cracking.',
                'nutrient_advice': 'Magnesium Sulphate (1%) foliar spray to prevent leaf reddening (neerkettu).',
                'pest_disease': 'Internal boll rot and bacterial blight.'
            },
            {
                'id': 'boll_bursting_harvest',
                'name': 'Boll Bursting & Picking (Harvest)',
                'name_kn': 'ಹತ್ತಿ ಅರಳುವುದು ಮತ್ತು ಬಿಡಿಸುವ ಹಂತ',
                'name_hi': 'टिंडे खिलना एवं कपास चुगाई',
                'gdd_start': 2000, 'gdd_end': 2550,
                'das_min': 136, 'das_max': 175,
                'water_need': 'Completely dry weather required. Dew/rain stains lint.',
                'nutrient_advice': 'Pick clean cotton in dry afternoon hours in cloth bags. Grade A clean lint.',
                'pest_disease': 'Keep stored kapas away from moisture to avoid yellow discoloration.'
            }
        ]
    },

    'soybean': {
        'id': 'soybean',
        'name': 'Soybean',
        'name_kn': 'ಸೋಯಾಬೀನ್',
        'name_hi': 'सोयाबीन',
        't_base': 10.0,
        't_opt': 28.0,
        't_max': 38.0,
        't_ceiling': 36.0,
        'total_gdd': 1800,
        'standard_duration_days': 95,
        'varieties': {
            'js_335': {'name': 'JS-335 (Yellow Bold)', 'duration_days': 98, 'gdd_factor': 1.0, 'type': 'Medium'},
            'js_9560': {'name': 'JS-9560', 'duration_days': 88, 'gdd_factor': 0.90, 'type': 'Early'},
            'nrc_37': {'name': 'NRC-37 (Ahilya 4)', 'duration_days': 95, 'gdd_factor': 0.97, 'type': 'Medium'},
            'dsb_21': {'name': 'DSb-21 (Karnataka)', 'duration_days': 96, 'gdd_factor': 0.98, 'type': 'Medium'}
        },
        'stages': [
            {
                'id': 'germination',
                'name': 'Germination & Emergence (VE)',
                'name_kn': 'ಮೊಳಕೆಯೊಡೆಯುವಿಕೆ (VE)',
                'name_hi': 'अंकुरण एवं उद्भव',
                'gdd_start': 0, 'gdd_end': 100,
                'das_min': 0, 'das_max': 7,
                'water_need': 'Seed sensitive to water logging. Needs well-drained fertile soil.',
                'nutrient_advice': 'Treat seed with Bradyrhizobium japonicum + PSB culture. Basal 20:60:40 NPK.',
                'pest_disease': 'Collar rot and bird damage on cotyledons.'
            },
            {
                'id': 'vegetative',
                'name': 'Vegetative Stage (V1 - V4)',
                'name_kn': 'ಸಸ್ಯ ಬೆಳವಣಿಗೆ ಹಂತ',
                'name_hi': 'वानस्पतिक वृद्धि अवस्था',
                'gdd_start': 100, 'gdd_end': 420,
                'das_min': 8, 'das_max': 30,
                'water_need': 'Provide drainage in case of heavy monsoon showers. Hand weeding at 20 DAS.',
                'nutrient_advice': 'Rhizobium nodules fix nitrogen. No excess urea needed.',
                'pest_disease': 'Stem fly (Girdle beetle) and blue beetle damaging stems.'
            },
            {
                'id': 'flowering',
                'name': 'Flowering Stage (R1 - R2)',
                'name_kn': 'ಹೂವಾಡುವ ಹಂತ (R1-R2)',
                'name_hi': 'फूल आने की अवस्था (R1-R2)',
                'gdd_start': 420, 'gdd_end': 800,
                'das_min': 31, 'das_max': 50,
                'water_need': 'Critical moisture stage! If dry spell occurs, give life-saving protective irrigation.',
                'nutrient_advice': 'Foliar spray of 0:52:34 (MKP) at 1% for profuse flowering.',
                'pest_disease': 'Semilooper caterpillar and Spodoptera litura defoliating leaves.'
            },
            {
                'id': 'pod_formation',
                'name': 'Pod Formation & Seed Filling (R3 - R6)',
                'name_kn': 'ಕಾಯಿ ಕಟ್ಟುವ ಮತ್ತು ಕಾಳು ತುಂಬುವ ಹಂತ',
                'name_hi': 'फली बनना एवं दाना भराव (R3-R6)',
                'gdd_start': 800, 'gdd_end': 1450,
                'das_min': 51, 'das_max': 80,
                'water_need': 'Second critical irrigation stage. Water stress causes flat unfilled pods.',
                'nutrient_advice': 'Spray 13:0:45 (1%) for uniform seed sizing and oil percentage.',
                'pest_disease': 'Pod borer, rust, and yellow mosaic virus.'
            },
            {
                'id': 'maturity_harvest',
                'name': 'Maturity, Leaf Drop & Harvest (R7 - R8)',
                'name_kn': 'ಮಾಗುವಿಕೆ ಮತ್ತು ಕೊಯ್ಲು ಹಂತ',
                'name_hi': 'परिपक्वता एवं कटाई',
                'gdd_start': 1450, 'gdd_end': 1850,
                'das_min': 81, 'das_max': 100,
                'water_need': 'Leaves turn yellow and drop off naturally. Pods turn golden brown.',
                'nutrient_advice': 'Harvest promptly when pods rattle to prevent pod shattering losses.',
                'pest_disease': 'Store at 10% moisture to preserve seed germination viability.'
            }
        ]
    }
}

# Import additional validated crops
try:
    from server.ml.phenology_extra import ADDITIONAL_CROPS
    CROP_PHENOLOGY.update(ADDITIONAL_CROPS)
except Exception:
    pass

def get_crop_data(crop_id):
    """Retrieve normalized crop phenological definition."""
    if not crop_id:
        return None
    c_lower = str(crop_id).lower().replace(' ', '_').replace('-', '_')
    # Direct match or alias
    aliases = {
        'paddy': 'rice',
        'corn': 'maize',
        'arhar': 'tur_dal',
        'tur': 'tur_dal',
        'red_gram': 'tur_dal',
        'pigeon_pea': 'tur_dal',
        'peanut': 'groundnut',
        'gram': 'chickpea',
        'bengal_gram': 'chickpea',
        'chana': 'chickpea'
    }
    canonical = aliases.get(c_lower, c_lower)
    return CROP_PHENOLOGY.get(canonical)
