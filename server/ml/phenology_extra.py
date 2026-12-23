"""
Additional validated crops: Groundnut, Tur Dal, Chilli, Chickpea.
Merged into CROP_PHENOLOGY by phenology_data.py (no circular import).
"""

ADDITIONAL_CROPS = {
    'groundnut': {
        'id': 'groundnut',
        'name': 'Groundnut (Peanut)',
        'name_kn': 'ಕಡಲೆಕಾಯಿ',
        'name_hi': 'मूंगफली',
        't_base': 10.0,
        't_opt': 28.0,
        't_max': 38.0,
        't_ceiling': 36.0,
        'is_transplanted': False,
        'total_gdd': 1950,
        'standard_duration_days': 110,
        'varieties': {
            'tmv_2': {'name': 'TMV-2 (Spanish Bunch)', 'duration_days': 105, 'gdd_factor': 0.96, 'type': 'Bunch'},
            'jl_24': {'name': 'JL-24 (Phule Pragati)', 'duration_days': 100, 'gdd_factor': 0.92, 'type': 'Early'},
            'kadiri_9': {'name': 'Kadiri-9 (K-9)', 'duration_days': 115, 'gdd_factor': 1.04, 'type': 'Semi-Spreading'},
            'gpbd_4': {'name': 'GPBD-4 (Karnataka Foliar Disease Resistant)', 'duration_days': 110, 'gdd_factor': 1.0, 'type': 'Bunch'}
        },
        'stages': [
            {'id': 'germination', 'name': 'Germination & Emergence', 'name_kn': 'ಮೊಳಕೆಯೊಡೆಯುವಿಕೆ', 'name_hi': 'अंकुरण एवं उद्भव', 'gdd_start': 0, 'gdd_end': 110, 'das_min': 0, 'das_max': 8, 'water_need': 'Moist soil, avoid standing water.', 'nutrient_advice': 'Basal Gypsum (200 kg/ha) + SSP.', 'pest_disease': 'Collar rot and seed maggots.'},
            {'id': 'vegetative', 'name': 'Early Vegetative Growth', 'name_kn': 'ಸಸ್ಯ ಬೆಳವಣಿಗೆ ಹಂತ', 'name_hi': 'वानस्पतिक वृद्धि', 'gdd_start': 110, 'gdd_end': 380, 'das_min': 9, 'das_max': 25, 'water_need': 'Light irrigation at 20 DAS.', 'nutrient_advice': 'Intercultivation to loosen soil for future pegs.', 'pest_disease': 'Leaf miner and thrips.'},
            {'id': 'flowering_pegging', 'name': 'Flowering & Peg Penetration', 'name_kn': 'ಹೂವಾಡುವಿಕೆ ಮತ್ತು ಸೂಜಿ (ಪೆಗ್) ಇಳಿಯುವ ಹಂತ', 'name_hi': 'फूल आना एवं पेग (कील) जमीन में जाना', 'gdd_start': 380, 'gdd_end': 850, 'das_min': 26, 'das_max': 55, 'water_need': 'CRITICAL: Soil must be friable and moist so pegs can easily penetrate the soil.', 'nutrient_advice': 'Apply second dose of Gypsum (200 kg/ha) at 40-45 DAS around base.', 'pest_disease': 'Tikka leaf spot (Cercospora) and rust.'},
            {'id': 'pod_formation', 'name': 'Pod Development & Kernel Expansion', 'name_kn': 'ಕಾಯಿ ಕಟ್ಟುವ ಮತ್ತು ಬೀಜ ಬೆಳೆಯುವ ಹಂತ', 'name_hi': 'फली बनना एवं दाना विकास', 'gdd_start': 850, 'gdd_end': 1450, 'das_min': 56, 'das_max': 85, 'water_need': 'Irrigate every 10-12 days. Calcium uptake into pods needs moisture.', 'nutrient_advice': 'Spray Boron (0.1%) to prevent hollow heart.', 'pest_disease': 'Spodoptera caterpillar and stem rot.'},
            {'id': 'pod_filling_maturity', 'name': 'Maturity & Pulling (Harvest)', 'name_kn': 'ಮಾಗುವಿಕೆ ಮತ್ತು ಕಡಲೆಕಾಯಿ ಕೀಳುವ ಹಂತ', 'name_hi': 'परिपक्वता एवं मूंगफली उखाड़ना (कटाई)', 'gdd_start': 1450, 'gdd_end': 2000, 'das_min': 86, 'das_max': 115, 'water_need': 'Give one light pre-harvest irrigation 2 days prior to ease pulling without pod breakage.', 'nutrient_advice': 'Check inner shell dark veining for true maturity.', 'pest_disease': 'Dry pods to <8% moisture to prevent aflatoxin.'}
        ]
    },

    'tur_dal': {
        'id': 'tur_dal',
        'name': 'Pigeon Pea (Tur / Arhar)',
        'name_kn': 'ತೊಗರಿ',
        'name_hi': 'अरहर / तूर',
        't_base': 10.0,
        't_opt': 30.0,
        't_max': 40.0,
        't_ceiling': 38.0,
        'is_transplanted': False,
        'total_gdd': 2600,
        'standard_duration_days': 165,
        'varieties': {
            'grg_811': {'name': 'GRG-811 (Kalaburagi GI Tagged)', 'duration_days': 165, 'gdd_factor': 1.0, 'type': 'Medium Red Gram'},
            'ts_3r': {'name': 'TS-3R (Maruti)', 'duration_days': 155, 'gdd_factor': 0.94, 'type': 'Wilt Resistant'},
            'asha': {'name': 'ICPL-87119 (Asha)', 'duration_days': 175, 'gdd_factor': 1.06, 'type': 'Long Duration'},
            'upas_120': {'name': 'UPAS-120', 'duration_days': 125, 'gdd_factor': 0.76, 'type': 'Extra-Early'}
        },
        'stages': [
            {'id': 'germination', 'name': 'Germination & Emergence', 'name_kn': 'ಮೊಳಕೆಯೊಡೆಯುವಿಕೆ', 'name_hi': 'अंकुरण', 'gdd_start': 0, 'gdd_end': 120, 'das_min': 0, 'das_max': 9, 'water_need': 'Moist seedbed; deep root starts early.', 'nutrient_advice': 'Rhizobium + PSB seed coating.', 'pest_disease': 'Fusarium wilt prevention.'},
            {'id': 'seedling_branching', 'name': 'Seedling & Branching', 'name_kn': 'ಸಸಿ ಮತ್ತು ಕವಲೊಡೆಯುವ ಹಂತ', 'name_hi': 'पौध एवं शाखाएं निकलना', 'gdd_start': 120, 'gdd_end': 650, 'das_min': 10, 'das_max': 50, 'water_need': 'Nipping / topping top 5 cm at 45 DAS to induce 3x more productive secondary branches.', 'nutrient_advice': 'Basal 25 kg DAP + 15 kg Zinc.', 'pest_disease': 'Leaf webber and blister beetle.'},
            {'id': 'vegetative_canopy', 'name': 'Active Vegetative Growth', 'name_kn': 'ಹುಲುಸಾದ ಸಸ್ಯ ಬೆಳವಣಿಗೆ ಹಂತ', 'name_hi': 'सक्रिय वानस्पतिक वृद्धि', 'gdd_start': 650, 'gdd_end': 1250, 'das_min': 51, 'das_max': 90, 'water_need': 'Intercultivation to maintain dust mulch in rainfed fields.', 'nutrient_advice': 'Foliar spray of 19:19:19 at 1%.', 'pest_disease': 'Sterility mosaic virus (eriophyid mite).'},
            {'id': 'flowering_budding', 'name': 'Flower Budding & Profuse Bloom', 'name_kn': 'ಮೊಗ್ಗು ಮತ್ತು ಪೂರ್ಣ ಹೂವಾಡುವ ಹಂತ', 'name_hi': 'फूल आना एवं कलियां बनना', 'gdd_start': 1250, 'gdd_end': 1800, 'das_min': 91, 'das_max': 125, 'water_need': 'CRITICAL: One life-saving irrigation at flower initiation increases yield by 40%.', 'nutrient_advice': 'Pulse magic / 0:52:34 + 0.1% Boron foliar spray.', 'pest_disease': 'Gram pod borer (Helicoverpa) and plume moth.'},
            {'id': 'pod_filling_maturity', 'name': 'Pod Development, Filling & Harvest', 'name_kn': 'ಕಾಯಿ ಕಟ್ಟುವುದು, ಬಲಿಯುವುದು ಮತ್ತು ಕೊಯ್ಲು', 'name_hi': 'फली भरना एवं कटाई', 'gdd_start': 1800, 'gdd_end': 2700, 'das_min': 126, 'das_max': 175, 'water_need': 'Second irrigation at pod filling stage if rain fails.', 'nutrient_advice': 'Harvest when 80% pods turn brown and dry.', 'pest_disease': 'Pod fly (Melanagromyza) maggots inside seed.'}
        ]
    },

    'chilli': {
        'id': 'chilli',
        'name': 'Chilli',
        'name_kn': 'ಮೆಣಸಿನಕಾಯಿ',
        'name_hi': 'मिर्च',
        't_base': 12.0,
        't_opt': 26.0,
        't_max': 38.0,
        't_ceiling': 35.0,
        'is_transplanted': True,
        'nursery_duration_days': 30,
        'total_gdd': 2250,
        'standard_duration_days': 150,
        'varieties': {
            'byadagi_kaddi': {'name': 'Byadagi Kaddi (GI Deep Red Wrinkled)', 'duration_days': 160, 'gdd_factor': 1.05, 'type': 'High Color Low Pungency'},
            'byadagi_dabbi': {'name': 'Byadagi Dabbi (Thick Bold Pod)', 'duration_days': 155, 'gdd_factor': 1.02, 'type': 'Oleoresin Special'},
            'guntur_s4': {'name': 'Guntur Sannam (S4)', 'duration_days': 150, 'gdd_factor': 0.98, 'type': 'Hot Commercial'},
            'sankeshwar_local': {'name': 'Sankeshwar Local (Belagavi)', 'duration_days': 145, 'gdd_factor': 0.95, 'type': 'Wrinkled Red'}
        },
        'stages': [
            {'id': 'nursery_seedling', 'name': 'Nursery & Seedling Stage', 'name_kn': 'ಸಸಿಮಡಿ ಹಂತ', 'name_hi': 'नर्सरी अवस्था', 'gdd_start': 0, 'gdd_end': 180, 'das_min': 0, 'das_max': 30, 'water_need': 'Shaded nursery beds with rose can watering.', 'nutrient_advice': 'Vermicompost + Trichoderma.', 'pest_disease': 'Damping-off and flea beetles.'},
            {'id': 'transplant_vegetative', 'name': 'Transplanting & Vegetative Growth', 'name_kn': 'ನಾಟಿ ಮತ್ತು ಗಿಡ ಬೆಳೆಯುವ ಹಂತ', 'name_hi': 'रोपाई एवं वानस्पतिक वृद्धि', 'gdd_start': 180, 'gdd_end': 600, 'das_min': 31, 'das_max': 60, 'water_need': 'Ridge and furrow or drip. Maintain uniform moisture.', 'nutrient_advice': 'Basal 40:50:40 NPK + Micronutrient zinc/iron.', 'pest_disease': 'Chilli thrips (leaf curling upward) and mites (curling downward - Murda disease).'},
            {'id': 'flowering', 'name': 'Flowering & Bud Initiation', 'name_kn': 'ಹೂ ಮತ್ತು ಮೊಗ್ಗು ಹಂತ', 'name_hi': 'फूल आने की अवस्था', 'gdd_start': 600, 'gdd_end': 1050, 'das_min': 61, 'das_max': 85, 'water_need': 'Avoid excess moisture which causes flower drop.', 'nutrient_advice': 'Spray Planofix (NAA 4.5 SL) @ 0.25 ml/L to check flower drop.', 'pest_disease': 'Powdery mildew on underside of leaves.'},
            {'id': 'fruit_development', 'name': 'Fruit Setting & Green Pod Development', 'name_kn': 'ಕಾಯಿ ಕಚ್ಚುವ ಮತ್ತು ಹಸಿರು ಮೆಣಸಿನಕಾಯಿ ಹಂತ', 'name_hi': 'फल बनना एवं हरी मिर्च विकास', 'gdd_start': 1050, 'gdd_end': 1600, 'das_min': 86, 'das_max': 120, 'water_need': 'Consistent drip fertigation.', 'nutrient_advice': 'Potash 0:0:50 spray for thick fruit walls.', 'pest_disease': 'Fruit rot / Anthracnose (die-back) circular sunken spots.'},
            {'id': 'ripening_harvest', 'name': 'Red Ripening & Multiple Pickings', 'name_kn': 'ಕೆಂಪು ಮಾಗುವಿಕೆ ಮತ್ತು ಕಟಾವು ಹಂತ', 'name_hi': 'लाल पकना एवं तुड़ाई', 'gdd_start': 1600, 'gdd_end': 2400, 'das_min': 121, 'das_max': 170, 'water_need': 'Light picking interval watering.', 'nutrient_advice': 'Harvest fully ripe deep red chillies for maximum color value (ASTA).', 'pest_disease': 'Sun dry on clean tarpaulins to avoid moisture mold.'}
        ]
    },

    'chickpea': {
        'id': 'chickpea',
        'name': 'Chickpea (Bengal Gram)',
        'name_kn': 'ಕಡಲೆ (ಬೆಂಗಾಲ್ ಗ್ರಾಂ)',
        'name_hi': 'चना (बंगाल ग्राम)',
        't_base': 5.0,
        't_opt': 22.0,
        't_max': 32.0,
        't_ceiling': 32.0,
        'is_transplanted': False,
        'total_gdd': 1750,
        'standard_duration_days': 105,
        'varieties': {
            'jg_11': {'name': 'JG-11 (Desi Brown)', 'duration_days': 100, 'gdd_factor': 0.96, 'type': 'Desi'},
            'jaki_9218': {'name': 'JAKI-9218', 'duration_days': 105, 'gdd_factor': 1.0, 'type': 'Bold Desi'},
            'kak_2': {'name': 'KAK-2 (Dollar Kabuli)', 'duration_days': 115, 'gdd_factor': 1.08, 'type': 'Kabuli Bold'}
        },
        'stages': [
            {'id': 'germination', 'name': 'Germination & Emergence', 'name_kn': 'ಮೊಳಕೆಯೊಡೆಯುವಿಕೆ', 'name_hi': 'अंकुरण', 'gdd_start': 0, 'gdd_end': 110, 'das_min': 0, 'das_max': 8, 'water_need': 'Conserved residual soil moisture in rabi black soils.', 'nutrient_advice': 'Seed inoculation with Mesorhizobium ciceri.', 'pest_disease': 'Dry root rot.'},
            {'id': 'branching', 'name': 'Vegetative Branching & Nipping', 'name_kn': 'ಕವಲೊಡೆಯುವಿಕೆ ಮತ್ತು ತುದಿ ಚಿವುಟುವ ಹಂತ', 'name_hi': 'शाखाएं निकलना एवं खोटाई', 'gdd_start': 110, 'gdd_end': 480, 'das_min': 9, 'das_max': 35, 'water_need': 'Nipping shoot tips at 30-35 DAS triggers bushy secondary branching.', 'nutrient_advice': 'Basal DAP 100 kg/ha.', 'pest_disease': 'Cutworms in young seedling zone.'},
            {'id': 'flowering', 'name': 'Flowering & Pod Initiation', 'name_kn': 'ಹೂವಾಡುವ ಮತ್ತು ಕಾಯಿ ಮೂಡುವ ಹಂತ', 'name_hi': 'फूल आने की अवस्था', 'gdd_start': 480, 'gdd_end': 950, 'das_min': 36, 'das_max': 60, 'water_need': 'One irrigation at branching or pre-flowering. Do NOT irrigate during peak bloom.', 'nutrient_advice': '2% Urea foliar spray.', 'pest_disease': 'Helicoverpa armigera (pod borer caterpillar).'},
            {'id': 'pod_filling', 'name': 'Pod Development & Grain Filling', 'name_kn': 'ಕಾಯಿ ಮತ್ತು ಕಾಳು ತುಂಬುವ ಹಂತ', 'name_hi': 'फली एवं दाना भराव', 'gdd_start': 950, 'gdd_end': 1450, 'das_min': 61, 'das_max': 85, 'water_need': 'Light irrigation at pod filling if soil is severely drying.', 'nutrient_advice': '0:52:34 spray for bold grains.', 'pest_disease': 'Pod borer feeding holes.'},
            {'id': 'maturity_harvest', 'name': 'Maturity & Harvest', 'name_kn': 'ಮಾಗುವಿಕೆ ಮತ್ತು ಕಟಾವು', 'name_hi': 'परिपक्वता एवं कटाई', 'gdd_start': 1450, 'gdd_end': 1850, 'das_min': 86, 'das_max': 110, 'water_need': 'Plants turn yellow and leaves dry up.', 'nutrient_advice': 'Harvest early morning to prevent pod shattering.', 'pest_disease': 'Store dry grain with neem leaves.'}
        ]
    }
}

