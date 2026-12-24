/**
 * Authoritative Agricultural Knowledge Base (RAG)
 * Sourced from:
 * - ICAR (Indian Council of Agricultural Research)
 * - State Agricultural Universities (UAS Dharwad, UAS Bengaluru)
 * - KVK (Krishi Vigyan Kendra, Belagavi / Karnataka)
 * - Department of Agriculture, Government of Karnataka (KSDA)
 * - Ministry of Agriculture & Farmers Welfare, Government of India
 */

export const AGRICULTURAL_KNOWLEDGE_BASE = [
  // -------------------------------------------------------------------------
  // 1. RICE / PADDY FERTILIZER MANAGEMENT
  // -------------------------------------------------------------------------
  {
    id: 'kb_rice_fertilizer',
    title: 'Fertilizer Management for Rice (Paddy) Cultivation',
    topics: ['fertilizer', 'rice', 'paddy', 'npk', 'urea', 'dap', 'zinc', 'potash', 'fym'],
    crops: ['rice'],
    soils: ['clay', 'clay loam', 'alluvial'],
    regions: ['Karnataka', 'All India', 'Cauvery basin', 'Tunga-Bhadra'],
    source: 'ICAR - Indian Institute of Rice Research (IIRR) & UAS Dharwad Package of Practices',
    summary: 'Scientific NPK fertilization schedule, basal application, split urea top-dressing, and zinc management for rice.',
    content: `
Direct Recommendations:
1. Basal Application (At Final Puddling/Leveling before transplanting):
   - Apply 4 to 5 tonnes/acre of well-rotted Farmyard Manure (FYM) or 2 tonnes vermicompost.
   - Apply 20 to 25 kg DAP (Diammonium Phosphate) or 50 kg SSP (Single Super Phosphate), 15 kg MOP (Muriate of Potash), and 15 kg Urea per acre.
   - Zinc Sulphate (21%): Apply 10 kg/acre if the field has zinc deficiency or a history of Khaira disease. Never mix Zinc Sulphate directly with DAP in the same bucket.
2. First Top-Dressing (Active Tillering Stage: 20-25 Days After Transplanting):
   - Drain water lightly to expose soil surface.
   - Top-dress 20 to 25 kg Urea per acre after manual or cono-weeder intercultural weeding.
3. Second Top-Dressing (Panicle Initiation Stage: 40-45 Days After Transplanting):
   - Top-dress 15 to 20 kg Urea + 10 kg MOP (Potash) per acre. Potash at this stage strengthens stems, prevents lodging, and improves grain filling and luster.
4. Precautions:
   - Do NOT apply excess nitrogenous fertilizer (Urea); excessive urea causes succulent foliage that invites Rice Blast (Pyricularia oryzae) fungus and Brown Planthopper (BPH).
   - Follow Alternate Wetting and Drying (AWD) water management to save 25-30% water and improve root aeration.
   - Avoid applying fertilizer during heavy rains or standing deep water to prevent nutrient runoff.
`
  },

  // -------------------------------------------------------------------------
  // 1B. RICE BLAST & PEST MANAGEMENT (ICAR/UAS)
  // -------------------------------------------------------------------------
  {
    id: 'kb_rice_blast_pest',
    title: 'Rice Blast (Pyricularia oryzae) & Major Pest Management in Paddy',
    topics: ['blast', 'rice blast', 'benki roga', 'ಬೆಂಕಿ ರೋಗ', 'paddy blast', 'sheath blight', 'bph', 'tricyclazole', 'fungus', 'rice', 'paddy', 'pest', 'disease'],
    crops: ['rice'],
    soils: ['clay', 'clay loam', 'alluvial'],
    regions: ['Karnataka', 'All India', 'Cauvery basin', 'Tunga-Bhadra', 'Coastal Karnataka'],
    source: 'ICAR - Indian Institute of Rice Research (IIRR) & UAS Bengaluru Package of Practices',
    summary: 'Identification and chemical/biological control of Rice Blast (Pyricularia oryzae), Sheath Blight, and Brown Planthopper with verified dosages.',
    summaryKn: 'ಭತ್ತದ ಬೆಂಕಿ ರೋಗ (Rice Blast), ತೆನೆ ರೋಗ ಮತ್ತು ಕೀಟಗಳ ವೈಜ್ಞಾನಿಕ ಔಷಧೋಪಚಾರ (Tricyclazole 75% WP @ 0.6g/L).',
    summaryHi: 'धान का झुलसा रोग (राइस ब्लास्ट) और कीटों की वैज्ञानिक रोकथाम व दवा (ट्राइसाइक्लाजोल 75% WP @ 0.6g/L)।',
    content: `
Direct Recommendations:
1. Rice Blast (Pyricularia oryzae) Symptoms & Identification:
   - Spindle-shaped/diamond-shaped spots with grey/ash center and dark brown reddish margin on leaves (Leaf Blast).
   - Blackening of collar at flag leaf or blackened rachis causing empty whiteheads (Neck Blast / Panicle Blast).
2. Chemical Treatment (Verified ICAR Dosages):
   - Spray Tricyclazole 75% WP @ 0.6 g/liter of water (120 g/acre in 200 L water) OR
   - Spray Isoprothiolane 40% EC @ 1.5 ml/liter of water OR
   - Spray Azoxystrobin 18.2% + Difenoconazole 11.4% SC @ 1 ml/liter of water.
3. Cultural & Fertilizer Adjustments:
   - Immediately STOP or postpone top-dressing Urea / Nitrogen fertilizer, as excess nitrogen makes leaves tender and multiplies fungal blast spores.
   - Maintain 2-3 cm shallow water in field; avoid soil moisture stress which aggravates blast.
4. Sheath Blight & Brown Planthopper (BPH):
   - For Sheath Blight: Spray Hexaconazole 5% EC @ 2 ml/L or Validamycin 3% L @ 2 ml/L.
   - For BPH (Brown Planthopper): Spray Pymetrozine 50% WDG @ 0.6 g/L directed at the base of the paddy plants.
`
  },

  // -------------------------------------------------------------------------
  // 2. TOMATO PEST & DISEASE MANAGEMENT (IPM)
  // -------------------------------------------------------------------------
  {
    id: 'kb_tomato_pest_disease',
    title: 'Integrated Pest & Disease Management in Tomato Cultivation',
    topics: ['pest', 'disease', 'tomato', 'fruit borer', 'whitefly', 'leaf curl', 'blight', 'neem oil', 'ipm'],
    crops: ['tomato'],
    soils: ['red loam', 'alluvial', 'sandy loam'],
    regions: ['Karnataka', 'All India', 'Kolar', 'Belagavi'],
    source: 'ICAR - Indian Institute of Horticultural Research (IIHR, Bengaluru)',
    summary: 'Management of tomato fruit borer, whitefly, leaf curl virus, early/late blight using integrated biological and chemical methods.',
    content: `
Direct Recommendations:
1. Tomato Fruit Borer (Helicoverpa armigera):
   - Install 4 to 5 Pheromone traps per acre with Helilure septa for monitoring and male moth disruption.
   - Plant 1 row of African Marigold for every 16 rows of tomato as a trap crop (moths prefer laying eggs on marigold flowers).
   - Bio-control: Spray Bacillus thuringiensis (Bt) @ 2 g/L or HaNPV @ 250 LE/acre in evening hours.
   - Botanical: Spray 5% Neem Seed Kernel Extract (NSKE) or Neem oil (1500 ppm @ 3-5 ml/L water) to kill young instar caterpillars.
   - Chemical threshold: If fruit damage exceeds 5%, spray Chlorantraniliprole 18.5% SC @ 0.3 ml/L or Emamectin Benzoate 5% SG @ 0.4 g/L. Observe a 3-day waiting period before harvesting ripe tomatoes.
2. Whiteflies & Tomato Leaf Curl Virus (ToLCV):
   - Whitefly (Bemisia tabaci) is the insect vector transmitting Leaf Curl Virus.
   - Install yellow sticky traps (15-20 traps/acre) at canopy height.
   - Spray Neem oil (3 ml/L) or Diafenthiuron 50% WP @ 1 g/L or Thiamethoxam 25% WG @ 0.3 g/L early in infestation.
   - Uproot and bury severely infected viral stunted plants to stop vector spread.
3. Early & Late Blight (Fungal):
   - Preventative: Spray Copper Oxychloride 50% WP @ 3 g/L or Mancozeb 75% WP @ 2.5 g/L.
   - Systemic cure: Spray Cymoxanil 8% + Mancozeb 64% WP @ 2 g/L or Azoxystrobin 23% SC @ 1 ml/L.
4. Precautions:
   - Avoid spraying chemicals during mid-day when honeybees and pollinators are active.
   - Rotate insecticide groups with different modes of action to prevent insect resistance.
`
  },

  // -------------------------------------------------------------------------
  // 3. BLACK SOIL (REGUR) SUITABILITY & CROPS
  // -------------------------------------------------------------------------
  {
    id: 'kb_black_soil_crops',
    title: 'Crop Suitability and Management for Black Soil (Regur Soil)',
    topics: ['soil', 'black soil', 'regur', 'cotton', 'soybean', 'sugarcane', 'chickpea', 'rabi', 'moisture'],
    crops: ['cotton', 'soybean', 'sugarcane', 'tur_dal', 'chickpea', 'wheat', 'maize'],
    soils: ['black soil', 'regur', 'clay loam'],
    regions: ['Karnataka', 'Northern Karnataka', 'Belagavi', 'Vijayapura', 'Dharwad', 'Bagalkote', 'Maharashtra'],
    source: 'ICAR - Indian Institute of Soil Science (IISS) & UAS Dharwad',
    summary: 'Characteristics, suitable crops, and management practices for moisture-retentive black cotton soil.',
    content: `
Direct Recommendations:
1. Characteristics of Black Soil:
   - High montmorillonite clay content (40-60%), high water-holding capacity.
   - Swells and becomes sticky when wet; shrinks and forms deep vertical cracks upon drying (self-plowing nature).
   - Soil pH is usually neutral to alkaline (pH 7.2 to 8.5).
   - Rich in Calcium, Magnesium, Potassium, and Carbonates; deficient in Nitrogen, Phosphorus, and Zinc.
2. Most Suitable Crops:
   - Cotton (Kharif): Black soil is traditionally known as "Black Cotton Soil". Its high water retention provides uninterrupted boll development.
   - Soybean (Kharif): 90-100 day oilseed crop; fixes biological nitrogen in nodules, thrives in northern Karnataka black soils.
   - Sugarcane (Annual/Adsali): High yield potential (50-70 tonnes/acre) in deep black soils with assured irrigation (e.g. Belagavi/Bagalkote).
   - Pigeon Pea / Tur / Arhar (Kharif/Long duration): Deep taproot penetrates heavy clay and utilizes deep subsoil moisture.
   - Chickpea / Bengal Gram (Chana - Rabi): Excellent post-monsoon winter crop grown on residual moisture after Kharif harvest.
   - Rabi Sorghum / Jowar (Maldandi M 35-1): Staple grain and dry fodder crop adapted to cold rabi seasons on black soils.
   - Wheat (Rabi): Thrives on irrigated medium-to-deep black soils with balanced fertilizer.
3. Precautions & Soil Management:
   - Poor internal drainage: Highly prone to waterlogging during heavy downpours. Construct broad bed and furrows (BBF) or field drainage trenches.
   - Workability window: Tillage must be done at optimal moisture; plowing when too wet damages soil structure, while plowing when bone-dry creates large hard clods.
`
  },

  // -------------------------------------------------------------------------
  // 4. SUGARCANE PLANTING SEASON IN KARNATAKA
  // -------------------------------------------------------------------------
  {
    id: 'kb_sugarcane_season_karnataka',
    title: 'Optimal Sugarcane Planting Seasons and Practices in Karnataka',
    topics: ['sugarcane', 'planting season', 'karnataka', 'adsali', 'eksali', 'belagavi', 'sett', 'irrigation'],
    crops: ['sugarcane'],
    soils: ['black soil', 'clay loam', 'alluvial'],
    regions: ['Karnataka', 'Belagavi', 'Bagalkote', 'Mandya', 'Krishna basin', 'Cauvery basin'],
    source: 'ICAR - Sugarcane Breeding Institute (SBI) & S. Nijalingappa Sugar Institute, Belagavi',
    summary: 'Seasonal planting windows (Adsali, Eksali, Pre-seasonal) for sugarcane in Karnataka and cultivation practices.',
    content: `
Direct Recommendations:
1. Primary Planting Seasons in Karnataka:
   - 1. Adsali Season (June to July):
        Duration: 15 to 18 months.
        Region: Northern Karnataka (Belagavi, Bagalkote, Vijayapura - Krishna & Ghataprabha river belts).
        Advantages: Gives 25% to 30% higher cane tonnage (65 to 80+ tonnes/acre) and high sugar recovery because the crop enjoys two active monsoon growth spurts.
   - 2. Pre-seasonal Season (October to November):
        Duration: 13 to 14 months.
        Ideal for winter root establishment with high initial tillering.
   - 3. Eksali (Spring / Suru Season: January to February):
        Duration: 12 months.
        Widely practiced in both southern Karnataka (Mandya, Mysuru) and northern Karnataka with assured canal or tube-well irrigation.
   - 4. Ratoon Crop (Khavane):
        Immediate stubble shaving, inter-cultivation, and trash shredding post-harvest.
2. Recommended Varieties for Karnataka:
   - Co 86032 (Nayana) - High sugar recovery, drought tolerant, premier variety in Belagavi and Mandya.
   - Co 0238 (Early maturing, high tonnage).
   - CoM 0265 (Phule 0265) - Extremely high tonnage in saline/alkali soils of northern Karnataka.
   - Co 92005 and CoSnk 09293 (Belagavi region specific).
3. Recommended Sett Treatment:
   - Treat two-bud or single-bud setts with Carbendazim 50% WP (1 g/L) + Chlorpyrifos 20% EC (2 ml/L) or Trichoderma viride (10 g/L) for 15 minutes to prevent Sett Rot (Pineapple disease) and early shoot borer.
4. Precautions:
   - Avoid planting in peak summer (April-May) without drip irrigation as germination drops below 50%.
   - Adopt wide-row trench planting (5 feet spacing) with drip fertigation to save 45% water and improve millable cane diameter.
`
  },

  // -------------------------------------------------------------------------
  // 5. IMPROVING SOIL FERTILITY & ORGANIC HEALTH
  // -------------------------------------------------------------------------
  {
    id: 'kb_soil_fertility_improvement',
    title: 'Integrated Scientific Practices to Improve Soil Fertility and Organic Carbon',
    topics: ['soil fertility', 'organic carbon', 'fym', 'vermicompost', 'green manure', 'dhaincha', 'biofertilizer', 'lime', 'gypsum'],
    crops: ['all crops', 'legumes'],
    soils: ['all soils', 'degraded soil', 'acidic soil', 'saline soil'],
    regions: ['All India', 'Karnataka'],
    source: 'ICAR - Indian Institute of Soil Science (IISS) & Soil Health Division, Ministry of Agriculture',
    summary: 'Restoring organic matter, green manuring, biofertilizers, pH neutralization, and sustainable soil health.',
    content: `
Direct Recommendations:
1. Increase Soil Organic Carbon (SOC):
   - Apply 4 to 5 tonnes/acre of well-decomposed Farmyard Manure (FYM) or 2 tonnes/acre vermicompost during summer tillage. Soil organic carbon is the reservoir of plant-available nutrients and water holding capacity.
   - Practice Green Manuring: Sow Dhaincha (Sesbania aculeata) or Sunhemp (Crotalaria juncea) @ 20-25 kg seed/acre with pre-monsoon showers. Incorporate the green biomass into the soil at 45 days (flowering stage). This adds 8-10 tonnes of organic humus and 80-100 kg of biological nitrogen per acre.
2. Inoculate with Biofertilizers:
   - Nitrogen fixers: Rhizobium (for pulses and soybean), Azotobacter/Azospirillum (for cereals, sugarcane, cotton) @ 2 kg/acre.
   - Phosphate Solubilizing Bacteria (PSB) & Potassium Mobilizing Bacteria (KMB) @ 2 kg/acre mixed with 200 kg FYM. PSB converts locked insoluble phosphates into plant-absorbable orthophosphate.
   - Mycorrhiza (VAM): Improves phosphorus uptake and drought resilience by extending fungal hyphae in root zones.
3. Crop Rotation & Residue Management:
   - Rotate heavy-feeding crops (maize, sugarcane, cotton) with nitrogen-fixing pulse crops (chickpea, pigeon pea, cowpea, green gram).
   - Zero-Stubble Burning: Do not burn crop residues (wheat straw, paddy stubble, sugarcane trash). Shred and incorporate into soil using rotavator with waste decomposer or bio-consortium.
4. Correct Soil pH:
   - For Acidic Soils (pH < 6.0): Apply agricultural lime (Calcium Carbonate) or dolomite based on buffer pH test every 3 years.
   - For Saline/Alkaline Sodic Soils (pH > 8.5): Apply Agricultural Gypsum (Calcium Sulphate) followed by fresh water ponding and leaching through drainage channels.
`
  },

  // -------------------------------------------------------------------------
  // 6. PRECAUTIONS DURING HEAVY RAINFALL & WATERLOGGING
  // -------------------------------------------------------------------------
  {
    id: 'kb_heavy_rainfall_precautions',
    title: 'Farmer Precautions and Crop Protection during Heavy Rainfall and Flooding',
    topics: ['heavy rainfall', 'rain', 'waterlogging', 'flood', 'drainage', 'disease', 'fungicide', 'weather', 'precautions'],
    crops: ['all crops', 'vegetables', 'maize', 'cotton', 'sugarcane'],
    soils: ['all soils', 'clay', 'black soil'],
    regions: ['All India', 'Karnataka', 'Coastal Karnataka', 'Belagavi'],
    source: 'IMD - Agromet Advisory Service & ICAR Disaster Management Guidelines',
    summary: 'Drainage protocols, halting fertilizer/pesticide sprays, crop propping, and post-rain root rot disease management.',
    content: `
Direct Recommendations:
1. Immediate Field Drainage:
   - Evacuate standing floodwater within 24 to 48 hours by clearing field bunds and opening primary and secondary drainage trenches.
   - Crops like tomato, chilli, papaya, onion, and maize cannot tolerate waterlogged roots for more than 24 hours; prolonged root anoxia (oxygen starvation) triggers root rot and irreversible wilting.
2. Halt Chemical Operations:
   - Immediately POSTPONE all fertilizer top-dressing (especially Urea) and pesticide spraying during rain or cloudy skies.
   - Rain washes chemicals into waterways (run-off wastage) and leaches urea deep below the root zone, causing huge economic loss and soil acidification.
3. Lodging Protection:
   - Prop tall crops like banana (using bamboo poles or polypropylene twines), sugarcane, and tall maize varieties to prevent wind lodging.
   - Earthing up along ridges provides mechanical root anchorage against gusty winds.
4. Post-Rain Disease Control (Crucial Step):
   - Heavy rain and wet soil create ideal breeding conditions for fungal damping off, collar rot (Phytophthora, Pythium, Rhizoctonia), and bacterial wilt.
   - Once field drains, drench root zones with Copper Oxychloride 50% WP @ 3 g/L or Trichoderma viride @ 5-10 g/L.
   - For vegetable crops, spray systemic fungicides like Metalaxyl 8% + Mancozeb 64% @ 2 g/L to protect foliage from downy mildew and blight.
5. Post-Rain Foliar Vigor Restoration:
   - Root nutrient absorption is temporarily halted due to waterlogged anaerobic soil conditions.
   - Once sunlight emerges, provide a restorative foliar spray of water-soluble 19-19-19 (10 g/L) + micronutrient mixture (2 g/L) to replenish plant energy through the leaves.
`
  },

  // -------------------------------------------------------------------------
  // 7. NITROGEN DEFICIENCY IDENTIFICATION & CORRECTION
  // -------------------------------------------------------------------------
  {
    id: 'kb_nitrogen_deficiency_id',
    title: 'Visual Symptoms and Correction of Nitrogen Deficiency in Crops',
    topics: ['deficiency', 'nitrogen', 'yellowing', 'chlorosis', 'urea', 'leaf symptom', 'fertilizer', 'nutrient'],
    crops: ['all crops', 'rice', 'maize', 'wheat', 'sugarcane'],
    soils: ['all soils', 'sandy soil', 'leached soil'],
    regions: ['All India'],
    source: 'ICAR - Indian Institute of Soil Science (IISS) Plant Nutrient Diagnostic Manual',
    summary: 'Identifying characteristic symptoms of nitrogen deficiency (older leaves, V-shaped chlorosis) and remedies.',
    content: `
Direct Recommendations:
1. Key Identification Symptoms of Nitrogen (N) Deficiency:
   - Mobility: Nitrogen is highly mobile within the plant. When soil nitrogen is scarce, the plant cannibalizes nitrogen from old tissue to nourish young emerging leaves.
   - Position on Plant: Symptoms ALWAYS appear FIRST on the OLDER, BOTTOM leaves, while top young leaves remain pale green.
   - Visual Pattern:
     * Uniform pale yellowish-green discoloration (chlorosis) across the entire older leaf blade.
     * In cereals like maize, sorghum, and sugarcane: Yellowing begins at the leaf tip and progresses along the central midrib towards the stem in a distinct "V-shaped" pattern, while leaf margins remain green.
     * Stems: Stems become thin, spindly, stiff, and fibrous.
     * Tillering & Stature: Extreme stunting, reduced tillering in paddy/wheat, and early premature flowering with small, poorly filled heads.
2. Distinguishing Nitrogen from Other Deficiencies:
   - Sulfur (S) Deficiency: Also causes uniform yellowing, but appears FIRST on the YOUNGEST TOP leaves because sulfur is immobile in plants.
   - Potassium (K) Deficiency: Causes yellowing and necrosis/scorching strictly along the LEAF EDGES (margins) and tips of older leaves.
   - Iron (Fe) Deficiency: Causes interveinal chlorosis (veins stay green while leaf tissue turns white/yellow) on youngest leaves.
3. Recommended Correction Measures:
   - Soil Application: Top-dress 20 to 25 kg Urea per acre followed by light irrigation or soil incorporation.
   - Emergency Foliar Spray: Spray 1% to 2% Urea solution (10 to 20 grams Urea dissolved per 1 liter clean water) or water-soluble 19-19-19 (10 g/L). Foliar absorption begins within 4 to 8 hours and greens the crop within 3-4 days.
   - Long-Term Soil Health: Apply FYM (4-5 t/acre) and seed inoculation with Azotobacter or Rhizobium.
`
  },

  // -------------------------------------------------------------------------
  // 8. GOVERNMENT SCHEMES FOR KARNATAKA FARMERS
  // -------------------------------------------------------------------------
  {
    id: 'kb_government_schemes_karnataka',
    title: 'Major Central and Karnataka State Government Agricultural Schemes',
    topics: ['scheme', 'government schemes', 'karnataka', 'pm kisan', 'pmfby', 'pmksy', 'kcc', 'krishi yantra', 'raitha siri', 'subsidy', 'fruits'],
    crops: ['all crops'],
    soils: ['all soils'],
    regions: ['Karnataka', 'All India', 'Belagavi'],
    source: 'Department of Agriculture, Government of Karnataka (KSDA) & Ministry of Agriculture, GoI',
    summary: 'Comprehensive guide to PM-KISAN, PMFBY/Samrakshane, PMKSY Drip subsidy, KCC loan, Krishi Yantra Dhare, and Raitha Siri.',
    content: `
Direct Recommendations:
1. PM-KISAN (Pradhan Mantri Kisan Samman Nidhi):
   - Direct income support of ₹6,000 per year provided to eligible land-holding farmer families.
   - Disbursed in 3 equal installments of ₹2,000 every 4 months directly into Aadhaar-linked bank accounts via DBT.
2. PMFBY (Pradhan Mantri Fasal Bima Yojana - Karnataka Samrakshane Portal):
   - Comprehensive crop insurance scheme protecting farmers against crop loss from non-preventable natural risks (drought, flood, unseasonal hail, pests).
   - Minimal farmer premium: 2.0% for Kharif food/oilseed crops, 1.5% for Rabi crops, and 5% for commercial/horticultural crops.
   - Administered online via Karnataka Samrakshane portal (samrakshane.karnataka.gov.in).
3. PMKSY (Per Drop More Crop - Micro Irrigation Subsidy):
   - Government of Karnataka provides substantial subsidy on Drip and Sprinkler irrigation units:
     * 90% subsidy for SC/ST small & marginal farmers.
     * Up to 55% to 75% subsidy for general category small and marginal farmers.
   - Implemented through the Taluk Assistant Director of Agriculture (ADA) and Raitha Samparka Kendras (RSK).
4. Kisan Credit Card (KCC) Crop Loan:
   - Institutional short-term crop credit up to ₹3,00,000 at a benchmark 7% interest rate.
   - Prompt repayment incentive of 3% subvention brings the effective interest rate down to only 4% per annum.
   - Covers crop production, post-harvest expenses, and farm asset maintenance without collateral up to ₹1.60 lakh.
5. Krishi Yantra Dhare (K-Y-D):
   - Karnataka Government established Custom Hire Service Centers (CHSCs) at hobli levels.
   - Small and marginal farmers can hire modern high-cost farm machinery (tractors, power tillers, rotavators, paddy transplanters, laser levelers, harvesters) at nominal subsidized rental charges.
6. Raitha Siri Scheme (Karnataka Specific):
   - Financial incentive of ₹10,000 per hectare (up to maximum 2 hectares) deposited directly into farmers' accounts for growing minor millets (Ragi, Jowar, Bajra, Foxtail millet, Little millet).
7. Surya Raitha & PM-KUSUM Scheme:
   - Up to 60-80% financial subsidy for installing 3 HP, 5 HP, and 7.5 HP standalone solar water pumps for farm irrigation.
8. How to Apply in Karnataka (FRUITS Portal):
   - Every Karnataka farmer must obtain a FRUITS ID (Farmer Registration and Unified Beneficiary Information System - fruits.karnataka.gov.in).
   - Documents needed: Aadhaar Card, Land Record RTC (Pahani), and NPCI/Aadhaar-seeded active Bank Passbook.
   - Visit the nearest Grama One or Raitha Samparka Kendra (RSK) for registration and service requests.
`
  },

  // -------------------------------------------------------------------------
  // 9. LOCALIZED REGIONAL CONTEXT: NIPANI, BELAGAVI & NORTH KARNATAKA
  // -------------------------------------------------------------------------
  {
    id: 'kb_nipani_belagavi_regional',
    title: 'Agronomic Profile and Recommendations for Nipani & Belagavi District (Karnataka)',
    topics: ['nipani', 'belagavi', 'karnataka', 'dudhganga', 'krishna', 'sugarcane', 'soybean', 'tobacco', 'black soil'],
    crops: ['sugarcane', 'soybean', 'maize', 'tobacco', 'cotton', 'groundnut', 'jowar'],
    soils: ['black soil', 'clay loam', 'medium black'],
    regions: ['Nipani', 'Belagavi', 'Northern Karnataka'],
    source: 'KVK Belagavi (Mattikopp/Arabhavi) & UAS Dharwad Regional Research Station',
    summary: 'Regional climate, soil types, river basins, and optimal cropping patterns for Nipani taluk and Belagavi district.',
    content: `
Direct Recommendations:
1. Geographical & Agro-Climatic Profile:
   - Nipani is an important commercial agricultural hub in Belagavi District, Northern Transitional / Dry Agro-Climatic Zone of Karnataka, situated near the Karnataka-Maharashtra border.
   - River Basins: Krishna, Dudhganga, and Vedganga river systems provide rich alluvial and clay loam deposits with dependable lift irrigation.
   - Soil: Predominantly medium-to-deep black clay soils (Regur) with high water retention, interspersed with well-drained loams.
2. Dominant Crops in Nipani & Belagavi:
   - Sugarcane: Leading commercial cash crop. Nipani, Chikkodi, and Sankeshwar have high concentrations of sugar factories. Adsali (June-July) planting yields up to 70-80 tonnes/acre. Co 86032 and CoM 0265 are prime varieties.
   - Soybean: Major Kharif oilseed crop (JS 335, DSb 21, DSb 23) well-suited to Nipani black soils.
   - Bidi & Virginia Tobacco: Nipani is historically famous as a national trading center for quality bidi tobacco grown on well-drained loams.
   - Maize & Kharif Jowar: Staple feed and food crops.
   - Horticultural Crops: Tomato, Chilli (Byadgi types), Onion, Turmeric, and Ginger thrive along the river banks.
3. Regional Agricultural Resources:
   - Agricultural Research Station & KVK: KVK Belagavi-I (ICAR-BIRDS, Mattikopp), KVK Belagavi-II (Arabhavi), and UAS Dharwad.
   - Mandi / APMC: Nipani APMC and Belagavi APMC are major trading markets for jaggery, tobacco, soybean, and maize.
   - Farmer Help Center: Raitha Samparka Kendra (RSK) Nipani.
`
  },

  // -------------------------------------------------------------------------
  // 10. MAIZE / CORN FERTILIZER & FALL ARMYWORM (FAW) IPM
  // -------------------------------------------------------------------------
  {
    id: 'kb_maize_agronomy',
    title: 'Fertilizer Management and Fall Armyworm (FAW) IPM in Maize Cultivation',
    topics: ['maize', 'corn', 'fertilizer', 'faw', 'fall armyworm', 'spodoptera', 'zinc', 'urea', 'dap', 'tasseling', 'silking'],
    crops: ['maize', 'corn'],
    soils: ['red soil', 'black soil', 'alluvial', 'sandy loam'],
    regions: ['All India', 'Karnataka', 'Davanagere', 'Belagavi', 'Haveri'],
    source: 'ICAR - Indian Institute of Maize Research (IIMR) & UAS Dharwad',
    summary: 'Split NPK fertilization, zinc sulphate application, and integrated management of Fall Armyworm in maize.',
    content: `
Direct Recommendations:
1. Fertilizer Management Schedule:
   - Basal Application (At Sowing/Furrow placement):
     * Apply 4 to 5 tonnes/acre well-decomposed FYM during field preparation.
     * Apply 40 kg DAP, 15 kg MOP (Potash), 15 kg Urea, and 10 kg Zinc Sulphate (21%) per acre.
     * Zinc is essential for chlorophyll synthesis; zinc-deficient maize exhibits bleached white bands along leaf midribs.
   - First Top-Dressing (Knee-High Stage: 25-30 Days After Sowing):
     * Top-dress 30 kg Urea per acre followed by inter-cultivation, earthing up along ridges, and irrigation.
   - Second Top-Dressing (Tasseling & Silking Stage: 45-55 Days After Sowing):
     * Top-dress 20 kg Urea + 5 kg MOP per acre to maximize cob weight, kernel number, and grain filling.
2. Fall Armyworm (Spodoptera frugiperda - FAW) Integrated Pest Management:
   - Identification: Deep "shot holes" and ragged window panes on whorl leaves with moist sawdust-like fecal frass in the central whorl.
   - Cultural & Monitoring:
     * Deep summer plowing to expose pupae to predatory birds.
     * Install 5 Fall Armyworm Pheromone traps per acre.
   - Bio-control (Early Whorl Stage: 10-20 DAS):
     * Spray 5% NSKE (Neem Seed Kernel Extract) or Azadirachtin 1500 ppm @ 5 ml/L water directed straight into leaf whorls.
     * Release egg parasitoids Trichogramma pretiosum @ 50,000/acre.
   - Chemical Control (If whorl infestation exceeds 10%):
     * Spray Emamectin Benzoate 5% SG @ 0.4 g/L OR Spinetoram 11.7% SC @ 0.5 ml/L OR Chlorantraniliprole 18.5% SC @ 0.4 ml/L.
     * Crucial Application Technique: Use a knapsack sprayer with a hollow cone nozzle; direct the jet straight down into the central whorl funnel where caterpillars hide during daylight.
3. Precautions:
   - Maize cannot tolerate waterlogging; maintain furrow drainage trenches.
   - Never apply insecticide during mid-day flowering when honeybee pollinators visit maize tassels.
`
  },

  // -------------------------------------------------------------------------
  // 11. FINGER MILLET (RAGI) SCIENTIFIC CULTIVATION
  // -------------------------------------------------------------------------
  {
    id: 'kb_ragi_cultivation',
    title: 'Scientific Cultivation, Nutrient and Blast Management in Ragi (Finger Millet)',
    topics: ['ragi', 'finger millet', 'fertilizer', 'blast', 'gpu 28', 'ml 365', 'drought', 'red soil', 'npk'],
    crops: ['ragi', 'finger millet', 'millets'],
    soils: ['red soil', 'laterite', 'sandy loam', 'shallow soil'],
    regions: ['Karnataka', 'Southern Karnataka', 'Tumakuru', 'Mandya', 'Hassan', 'Kolar'],
    source: 'ICAR - AICRP on Small Millets & UAS Bengaluru Package of Practices',
    summary: 'Nutrient recommendations, drought resilience, and finger blast/neck blast control in Ragi.',
    content: `
Direct Recommendations:
1. High-Yielding Recommended Varieties for Karnataka:
   - GPU-28 (Drought tolerant, 110-115 days, high tillering, premier grain & fodder variety).
   - ML-365 (Blast resistant, high yield, 115-120 days).
   - MR-1, MR-6, and KMR-301 (Medium duration, bold grains).
2. Fertilizer Management:
   - Basal Application (Line sowing or Transplanting):
     * Apply 3 to 4 tonnes/acre FYM.
     * Apply 25 kg DAP + 15 kg MOP (Potash) + 10 kg Urea per acre.
     * Seed treatment with Azospirillum and PSB (Phosphate Solubilizing Bacteria) @ 25 g/kg seed saves 20% nitrogen.
   - Top-Dressing (Active Tillering: 25-30 Days After Sowing/Transplanting):
     * Top-dress 15 to 20 kg Urea per acre after manual weeding or blade harrowing.
   - Flowering Stage (45-50 DAS):
     * Foliar spray of 1% water-soluble 19-19-19 (10 g/L) enhances earhead size and grain luster.
3. Ragi Blast Disease (Pyricularia grisea) Management:
   - Symptoms: Spindle-shaped lesions on leaves (Leaf Blast), blackened choking of finger nodes (Finger Blast), or broken neck below earhead (Neck Blast).
   - Control:
     * Seed treatment with Tricyclazole 75% WP @ 2 g/kg seed.
     * If leaf blast appears, spray Tricyclazole 75% WP @ 0.6 g/L OR Carbendazim 50% WP @ 1 g/L.
4. Precautions:
   - Ragi is drought-resilient, but dry spells during tillering and flowering drastically reduce yield. Provide 1-2 life-saving irrigations during dry spells.
`
  },

  // -------------------------------------------------------------------------
  // 12. COTTON NUTRIENT & PINK BOLLWORM IPM
  // -------------------------------------------------------------------------
  {
    id: 'kb_cotton_agronomy_ipm',
    title: 'Integrated Nutrient & Pink Bollworm Management in Cotton Cultivation',
    topics: ['cotton', 'fertilizer', 'pink bollworm', 'bollworm', 'npk', 'black soil', 'magnesium', 'gossyplure'],
    crops: ['cotton'],
    soils: ['black soil', 'deep clay', 'alluvial'],
    regions: ['All India', 'Karnataka', 'Raichur', 'Belagavi', 'Dharwad', 'Ballari', 'Maharashtra'],
    source: 'ICAR - Central Institute for Cotton Research (CICR, Nagpur) & UAS Dharwad',
    summary: 'Balanced fertilization, magnesium red leaf reddening prevention, and Pink Bollworm IPM for cotton.',
    content: `
Direct Recommendations:
1. Fertilizer Management Schedule:
   - Recommended Dose of Fertilizer: 120:60:60 kg N:P:K per hectare (~50:25:25 kg per acre).
   - Basal (At Sowing): Apply 4-5 tonnes FYM + 30 kg DAP + 15 kg MOP + 15 kg Urea per acre.
   - Split Top-Dressing:
     * Square formation stage (30-35 DAS): Top-dress 25 kg Urea per acre.
     * Peak flowering stage (55-65 DAS): Top-dress 25 kg Urea + 10 kg MOP per acre.
     * Early boll development (80-90 DAS): Top-dress 15 kg Urea per acre.
   - Red Leaf Disease / Magnesium Deficiency Prevention:
     * Spray 1% Magnesium Sulphate (MgSO4 @ 10 g/L) + 1% Urea (10 g/L) at 60 and 80 DAS to prevent purple-red leaf discoloration.
2. Pink Bollworm (Pectinophora gossypiella - PBW) Integrated Management:
   - Symptoms: Rosetted flowers that fail to open; entry hole in developing green bolls heals over, caterpillar feeds inside destroying seeds and lint.
   - IPM Protocol:
     * Install 5 Pheromone Traps (Gossyplure septa) per acre at 45 DAS for monitoring moth flight. Change lure every 21 days.
     * Bio-control: Release Trichogramma bactrae egg parasitoid @ 60,000/acre at weekly intervals starting at flowering.
     * Spray 5% NSKE (Neem Seed Kernel Extract) or Azadirachtin 1500 ppm @ 5 ml/L during early square stage.
     * Chemical Threshold: If moth trap catches exceed 8 moths/trap/night for 3 consecutive days, spray Chlorantraniliprole 18.5% SC @ 0.3 ml/L OR Flubendiamide 39.35% SC @ 0.5 ml/L OR Emamectin Benzoate 5% SG @ 0.4 g/L.
3. Precautions:
   - Avoid synthetic pyrethroids (Cypermethrin) during early growth as they flare up whitefly and mite populations.
   - Ensure clean picking and destroy cotton stalks after final harvest to eliminate overwintering diapause larvae.
`
  },

  // -------------------------------------------------------------------------
  // 13. CHILLI PEST, DISEASE & NUTRIENT MANAGEMENT
  // -------------------------------------------------------------------------
  {
    id: 'kb_chilli_pest_nutrient',
    title: 'Integrated Management of Chilli Murda Leaf Curl, Thrips, Mites, and Fruit Rot',
    topics: ['chilli', 'leaf curl', 'murda', 'thrips', 'mites', 'anthracnose', 'fertilizer', 'byadagi'],
    crops: ['chilli'],
    soils: ['black soil', 'red loam', 'well-drained loam'],
    regions: ['All India', 'Karnataka', 'Haveri', 'Byadagi', 'Dharwad', 'Ballari'],
    source: 'ICAR - Indian Institute of Horticultural Research (IIHR) & UAS Dharwad',
    summary: 'Distinguishing thrips vs mite upward/downward leaf curling, chemical remedies, and anthracnose fruit rot cure.',
    content: `
Direct Recommendations:
1. Fertilizer Management:
   - Basal: 5 tonnes FYM + 40 kg DAP + 20 kg MOP + 15 kg Urea per acre.
   - Top-Dressing: 20 kg Urea + 10 kg Potash at 30, 60, and 90 days after transplanting.
2. Chilli Murda Complex (Leaf Curl Syndrome):
   - Thrips (Scirtothrips dorsalis): Causes UPWARD curling of leaves (boat-shaped cups) with brown rasped streaks under the leaf surface.
     * Remedy: Install Blue sticky traps (15-20/acre). Spray Fipronil 5% SC @ 1.5 ml/L OR Spinetoram 11.7% SC @ 0.8 ml/L.
   - Yellow Mites (Polyphagotarsonemus latus): Causes DOWNWARD curling of leaves (inverted boat/umbrella shape) with elongated thickened petioles (rat-tail symptom).
     * Remedy: Spray Wettable Sulphur 80% WDG @ 3 g/L OR Spiromesifen 22.9% SC @ 1 ml/L OR Diafenthiuron 50% WP @ 1.25 g/L.
3. Anthracnose / Die-Back & Fruit Rot (Colletotrichum capsici):
   - Symptoms: Circular sunken dark spots on ripening red chillies; drying of twigs from top downwards.
   - Remedy: Spray Azoxystrobin 23% SC @ 1 ml/L OR Difenoconazole 25% EC @ 1 ml/L OR Copper Oxychloride 50% WP @ 3 g/L.
4. Precautions:
   - Do NOT spray the same insecticide repeatedly; rotate modes of action to prevent rapid thrips resistance.
`
  },

  // -------------------------------------------------------------------------
  // 14. GROUNDNUT CULTIVATION & GYPSUM PEGGING MANAGEMENT
  // -------------------------------------------------------------------------
  {
    id: 'kb_groundnut_agronomy',
    title: 'Groundnut Cultivation, Critical Gypsum Application at Pegging, and Tikka Disease Control',
    topics: ['groundnut', 'peanut', 'gypsum', 'pegging', 'fertilizer', 'tikka', 'calcium', 'sulphur', 'pod'],
    crops: ['groundnut', 'peanut'],
    soils: ['sandy loam', 'red sandy loam', 'well-drained soil'],
    regions: ['All India', 'Karnataka', 'Tumakuru', 'Chitradurga', 'Kolar'],
    source: 'ICAR - Directorate of Groundnut Research (DGR, Junagadh) & UAS Bengaluru',
    summary: 'Essential calcium/gypsum application during peg penetration, basal NPK, and Tikka leaf spot management.',
    content: `
Direct Recommendations:
1. Fertilizer Management & CRITICAL Gypsum Application:
   - Basal Application:
     * Apply 3-4 tonnes FYM per acre.
     * Apply 15 kg Urea + 40 kg DAP + 15 kg MOP per acre. Groundnut is a legume that fixes nitrogen.
   - Gypsum Application (The Most Critical Step in Groundnut):
     * Timing: Apply at 30 to 40 Days After Sowing (at peak flowering and peg penetration stage).
     * Dosage: 200 kg Agricultural Gypsum (Calcium Sulphate) per acre.
     * Method: Apply gypsum directly along plant rows near root zones and earth up the soil lightly.
     * Scientific Reason: Developing groundnut pods absorb Calcium directly from the surrounding soil through their shell wall, NOT from the plant roots. Gypsum supplies soluble Calcium to prevent "pops" (hollow empty pods without kernels) and Sulphur to boost oil percentage by 2-3%.
2. Tikka Disease (Early & Late Leaf Spot) Management:
   - Symptoms: Dark circular/oval spots surrounded by yellow halos on older leaves; defoliation.
   - Remedy: Spray Mancozeb 75% WP @ 2 g/L + Carbendazim 50% WP @ 1 g/L OR Tebuconazole 25.9% EC @ 1.25 ml/L.
3. Precautions:
   - Do not disturb or weed the field after 45 days, as inter-cultivation breaks tender penetrating pegs entering the soil.
`
  },

  // -------------------------------------------------------------------------
  // 15. WHEAT NUTRIENT & CRITICAL IRRIGATION MANAGEMENT
  // -------------------------------------------------------------------------
  {
    id: 'kb_wheat_cultivation',
    title: 'Scientific Nutrient Management and Critical Irrigation Stages for Wheat',
    topics: ['wheat', 'cri stage', 'fertilizer', 'irrigation', 'urea', 'dap', 'rust', 'tillering'],
    crops: ['wheat'],
    soils: ['alluvial', 'black soil', 'loamy soil'],
    regions: ['All India', 'Northern Karnataka', 'Belagavi', 'Vijayapura', 'Bagalkote', 'Punjab', 'UP'],
    source: 'ICAR - Indian Institute of Wheat and Barley Research (IIWBR, Karnal)',
    summary: 'CRI 21-day critical watering window, split urea fertilization, and rust prevention in wheat.',
    content: `
Direct Recommendations:
1. Fertilizer Schedule:
   - Recommended NPK: 100:50:40 kg/ha (~40:20:15 kg/acre).
   - Basal: Apply 4 tonnes FYM + 45-50 kg DAP + 20 kg MOP + 15 kg Urea per acre at sowing time.
   - First Top-Dressing (CRI Stage: 20-25 DAS): Top-dress 25 kg Urea with the first crucial irrigation.
   - Second Top-Dressing (Late Jointing Stage: 45-50 DAS): Top-dress remaining 20-25 kg Urea per acre.
2. 5 Critical Irrigation Stages (Water Scheduling):
   - 1. Crown Root Initiation (CRI) at 20-25 DAS: The single MOST CRITICAL stage. Missing irrigation at CRI drops wheat yield by 30-35%.
   - 2. Tillering Stage (40-45 DAS).
   - 3. Late Jointing Stage (60-65 DAS).
   - 4. Flowering Stage (80-85 DAS).
   - 5. Milk / Soft Dough Stage (95-100 DAS).
3. Yellow & Brown Rust Management:
   - Preventive: Treat seed with Tebuconazole 2% DS @ 1.5 g/kg seed.
   - At first symptom of yellow rust stripes: Spray Propiconazole 25% EC @ 1 ml/L water.
`
  },

  // -------------------------------------------------------------------------
  // 16. SCIENTIFIC CORRECTION OF SOIL pH (ACIDIC & ALKALINE / SODIC SOILS)
  // -------------------------------------------------------------------------
  {
    id: 'kb_soil_ph_amendments',
    title: 'Scientific Correction and Reclamation of Acidic, Saline, and Alkaline/Sodic Soils',
    topics: ['soil ph', 'acidic soil', 'alkaline soil', 'sodic soil', 'lime', 'gypsum', 'ph correction', 'amendments'],
    crops: ['all crops', 'rice', 'maize', 'sugarcane', 'cotton'],
    soils: ['acidic soil', 'alkaline soil', 'saline soil', 'sodic soil', 'laterite'],
    regions: ['All India', 'Karnataka', 'Coastal Karnataka', 'Northern Karnataka'],
    source: 'ICAR - Indian Institute of Soil Science (IISS, Bhopal) & Central Soil Salinity Research Institute (CSSRI)',
    summary: 'Calibrated Agricultural Lime dosage for acid soils and Agricultural Gypsum leaching for alkali/sodic soils.',
    content: `
Direct Recommendations:
1. Reclamation of Acidic Soils (Soil pH < 6.0):
   - Causes: High rainfall leaching basic cations (Ca, Mg, K), leaving acidic Hydrogen and Aluminum ions; heavy continuous urea application.
   - Negative Impact: Toxic levels of active Aluminum and Manganese; Phosphorus gets locked up into insoluble aluminum/iron phosphate; beneficial bacteria die.
   - Amendment: Apply Agricultural Lime (Calcium Carbonate - CaCO3) or Agricultural Dolomite (CaCO3 + MgCO3).
   - Dosage Guidelines:
     * Strongly Acidic (pH < 5.5): Broadcast 400 to 500 kg/acre finely ground agricultural lime.
     * Moderately Acidic (pH 5.5 - 6.0): Broadcast 200 to 300 kg/acre agricultural lime.
   - Application Technique: Broadcast lime evenly 2 to 3 weeks before sowing and incorporate thoroughly into the top 15 cm of soil with plowing. Never apply lime simultaneously with DAP or Urea.
2. Reclamation of Sodic / Alkaline Soils (Soil pH > 8.5):
   - Causes: Accumulation of exchangeable sodium (Na+) on clay particles causing dispersion, poor aeration, and impermeable black surface crusting.
   - Amendment: Apply Agricultural Gypsum (Calcium Sulphate - CaSO4.2H2O).
   - Dosage Guidelines:
     * Moderately Alkaline (pH 8.5 - 9.0): Apply 500 to 750 kg/acre Gypsum.
     * Strongly Alkaline (pH > 9.0): Apply 1000 to 1500 kg/acre Gypsum based on gypsum requirement (GR) soil test.
   - Application Technique: Incorporate gypsum into topsoil, pond fresh water for 7-10 days, and drain off leached sodium-rich drainage water through field trenches.
   - Green Manuring: Sow Dhaincha (Sesbania) and incorporate at 45 days; organic acids from decomposing Dhaincha neutralize free carbonates.
`
  },

  // -------------------------------------------------------------------------
  // 17. PULSES (CHICKPEA / BENGAL GRAM & RED GRAM / TUR) AGRONOMY
  // -------------------------------------------------------------------------
  {
    id: 'kb_pulses_chickpea_tur',
    title: 'Scientific Cultivation of Chickpea (Bengal Gram / Chana) and Pigeon Pea (Red Gram / Tur)',
    topics: ['pulses', 'chickpea', 'chana', 'bengal gram', 'tur', 'pigeon pea', 'arhar', 'rhizobium', 'wilt', 'helicoverpa'],
    crops: ['chickpea', 'chana', 'bengal gram', 'tur_dal', 'tur', 'arhar', 'pigeon pea', 'pulses'],
    soils: ['black soil', 'clay loam', 'well-drained loam'],
    regions: ['All India', 'Karnataka', 'Kalaburagi', 'Vijayapura', 'Dharwad', 'Bidar'],
    source: 'ICAR - Indian Institute of Pulses Research (IIPR, Kanpur) & UAS Dharwad / UAS Raichur',
    summary: 'Rhizobium seed inoculation, basal fertilization, and management of Fusarium wilt and pod borer in pulses.',
    content: `
Direct Recommendations:
1. Bengal Gram / Chickpea (Rabi Season):
   - Recommended Varieties: JG-11, BGD-103, JAKI-9218, Annigeri-1 (Dharwad).
   - Seed Treatment: Inoculate seed with Rhizobium leguminosarum + PSB culture @ 25 g/kg seed + Trichoderma viride @ 5 g/kg seed.
   - Fertilizer: 10 kg Urea + 40 kg DAP + 15 kg MOP per acre basal. Pulses fix biological atmospheric nitrogen.
   - Fusarium Wilt Management: Treat seed with Trichoderma viride; grow wilt-resistant varieties (JG-11, BGD-103).
2. Red Gram / Pigeon Pea / Tur (Kharif Season):
   - Kalaburagi is the "Pulse Bowl of Karnataka" (GI tag for Kalaburagi Red Gram).
   - Varieties: GRG-811, TS-3R, BSMR-736 (Wilt resistant).
   - Spacing: 3 to 4 feet between rows, 1.5 to 2 feet between plants.
   - Fertilizer: Basal 15 kg Urea + 50 kg DAP + 15 kg MOP + 10 kg Zinc Sulphate per acre.
   - Pod Borer (Helicoverpa armigera) IPM: Install 5 pheromone traps/acre; spray HaNPV @ 250 LE/acre at flowering; if pod damage exceeds 5%, spray Chlorantraniliprole 18.5% SC @ 0.3 ml/L.
3. Precautions:
   - Chickpea cannot tolerate waterlogging; never over-irrigate. One light irrigation at branching (30-35 DAS) and one at pod development (60-65 DAS) are sufficient.
`
  },

  // -------------------------------------------------------------------------
  // 18. SANDY SOIL, LIMITED IRRIGATION & DROUGHT-HARDY CROPS
  // -------------------------------------------------------------------------
  {
    id: 'kb_sandy_soil_drought_crops',
    title: 'Crop Suitability for Sandy Soil, Limited Irrigation & Drought-Hardy Dryland Farming',
    topics: [
      'sandy soil', 'sandy loam', 'less water', 'low water', 'drought', 'limited irrigation',
      'water scarcity', 'dryland', 'rainfed', 'millets', 'ragi', 'bajra', 'pearl millet',
      'horsegram', 'kulthi', 'cowpea', 'castor', 'groundnut', 'sesame', 'cluster bean',
      'guar', 'maralu mannu', 'usuku mannu', 'kudure kaalu', 'huruli', 'balui mitti', 'kam pani'
    ],
    crops: ['bajra', 'ragi', 'horsegram', 'cowpea', 'greengram', 'groundnut', 'castor', 'sesame', 'cluster bean'],
    soils: ['sandy soil', 'sandy loam', 'light soil', 'red sandy loam'],
    regions: ['All India', 'Karnataka', 'Belagavi', 'Vijayapura', 'Bagalkote', 'Tumakuru', 'Chitradurga'],
    source: 'ICAR - Central Research Institute for Dryland Agriculture (CRIDA, Hyderabad) & UAS Bengaluru',
    summary: 'Best low-water, drought-tolerant crops for sandy soils: Bajra (Pearl Millet), Ragi, Horsegram (Kulthi), Cowpea, Castor, Sesame, and Groundnut with soil moisture conservation techniques.',
    summaryKn: 'ಮರಳು ಮಣ್ಣು ಮತ್ತು ಕಡಿಮೆ ನೀರಾವರಿ ಪರಿಸ್ಥಿತಿಗೆ ಸೂಕ್ತವಾದ ಬೆಳೆಗಳು: ಸಜ್ಜೆ (Bajra), ರಾಗಿ, ಹುರುಳಿ (Horsegram), ಅಲಸಂದೆ, ಔಡಲ (Castor), ಎಳ್ಳು, ಕಡಲೆಕಾಯಿ ಮತ್ತು ತೇವಾಂಶ ಸಂರಕ್ಷಣಾ ಪದ್ಧತಿಗಳು.',
    summaryHi: 'बलुई मिट्टी और कम पानी/सीमित सिंचाई के लिए उपयुक्त फसलें: बाजरा, रागी, कुलथी (हॉर्सग्राम), लोबिया, अरंडी (कैस्टर), तिल, मूंगफली और नमी संरक्षण के उपाय।',
    content: `
Direct Recommendations:
1. Soil Characteristics & Challenges: Sandy soils possess high macro-porosity, rapid drainage, low cation exchange capacity (CEC), and low water-holding capacity (50-80 mm/m). Moisture drops rapidly in the top 15 cm.
2. Recommended Low-Water & Drought-Resilient Field Crops:
   - Pearl Millet / Bajra (Sajje): Consumes only 250-350 mm water. Excellent heat and drought resilience with high grain and fodder biomass.
   - Finger Millet / Ragi (GPU-28, ML-365): Highly fibrous root system extracting subsoil moisture. Low water demand, excellent nutri-cereal with MSP support (₹4,290/Q).
   - Foxtail Millet (Navane) & Little Millet (Same): Maturing in 65-75 days, escape terminal drought.
   - Horsegram (Kulthi / Huruli): The ultimate hardy dryland pulse requiring minimal soil moisture and zero chemical nitrogen.
   - Cowpea (Alasande / Lobia): Quick vegetative soil cover that reduces evaporation and fixes nitrogen.
   - Green Gram (Moong) / Black Gram (Urad): Short 60-65 day duration fitting brief moisture windows.
   - Castor: Deep penetrating taproot (>1.5 m) tapping deep ground moisture; premier dryland industrial oilseed.
   - Groundnut (TMV-2, JL-24): Well-drained sandy loam prevents peg compaction and rotting while optimizing pod size.
   - Sesame (Til / Ellu): Drought hardy; requires only 1-2 protective irrigations.
3. Horticulture & Commercial Options: Cluster bean (Guar), Watermelon, and Muskmelon on riverbed sandy belts with drip lines.
4. Sandy Soil Moisture Retention Enhancements:
   - Apply 4-5 tonnes/acre well-decomposed Farmyard Manure (FYM) or coir pith compost to double soil organic matter and water retention.
   - Implement organic straw mulching or silver-black plastic mulch (25-30 micron) to reduce evaporation by 40%.
   - Use micro-irrigation (Drip system) operating in short, frequent pulses to maintain continuous root-zone field capacity.
`
  },

  // -------------------------------------------------------------------------
  // 19. SMART IRRIGATION SCHEDULING & CRITICAL GROWTH STAGES
  // -------------------------------------------------------------------------
  {
    id: 'kb_irrigation_scheduling_crops',
    title: 'Smart Irrigation Scheduling & Critical Growth Stage Water Management for Crops',
    topics: [
      'irrigation', 'watering', 'irrigation timing', 'when to irrigate', 'critical stages',
      'drip irrigation', 'sprinkler', 'water management', 'awd', 'cri', 'neeru', 'neeravari',
      'sinchai', 'watering schedule'
    ],
    crops: ['wheat', 'rice', 'paddy', 'maize', 'sugarcane', 'tomato', 'chilli', 'cotton', 'pulses'],
    soils: ['all soils', 'black soil', 'red loam', 'sandy loam'],
    regions: ['All India', 'Karnataka', 'Belagavi', 'Mandya'],
    source: 'ICAR - Directorate of Water Management & Indian Agricultural Research Institute (IARI, New Delhi)',
    summary: 'Scientific irrigation schedule based on critical crop growth stages, Alternate Wetting & Drying (AWD) in paddy, Crown Root Initiation (CRI) in wheat, and drip irrigation timing.',
    summaryKn: 'ಬೆಳೆಗಳ ಬೆಳವಣಿಗೆಯ ಪ್ರಮುಖ ಹಂತಗಳಿಗೆ ತಕ್ಕಂತೆ ನಿಖರ ನೀರಾವರಿ ವೇಳಾಪಟ್ಟಿ: ಗೋಧಿಗೆ CRI ಹಂತ, ಭತ್ತದಲ್ಲಿ AWD ಪದ್ಧತಿ, ಮೆಕ್ಕೆಜೋಳ, ಕಬ್ಬು ಮತ್ತು ತೋಟಗಾರಿಕಾ ಬೆಳೆಗಳಿಗೆ ಹನಿ ನೀರಾವರಿ ನಿರ್ವಹಣೆ.',
    summaryHi: 'फसलों की क्रांतिक अवस्थाओं के अनुसार सटीक सिंचाई समय सारणी: गेहूं में सीआरआई अवस्था, धान में एडब्ल्यूडी पद्धति, मक्का, गन्ना और सब्जियों में टपक सिंचाई प्रबंधन।',
    content: `
Direct Recommendations:
1. Wheat: 4-5 irrigations at critical windows: CRI (21 DAS - critical yield determiner), Tillering (40-45 DAS), Late Jointing (60-65 DAS), Flowering (80-85 DAS), and Milk stage (95-100 DAS). Avoid water stress at CRI.
2. Rice (Paddy): Maintain 2-3 cm standing water during transplanting and establishment (first 10 days). Transition to Alternate Wetting and Drying (AWD) using a perforated field water tube, saving 25-30% water. Maintain 5 cm water during panicle initiation and flowering. Stop water 10-12 days before harvest.
3. Maize: Requires 500-600 mm water. Critical stages: Knee-high (25-30 DAS), Tasseling (45-50 DAS), Silking (60-65 DAS), and Early Grain Fill (75-80 DAS). Maize cannot tolerate waterlogging; ensure ridge and furrow drainage.
4. Sugarcane: Formative stage (60-120 days) irrigate every 7-10 days in summer. Grand growth stage (120-270 days) irrigate every 10-12 days. Drip at 4-5 mm/day saves 40% water. Stop irrigation 15-20 days prior to harvest.
5. Tomato & Chilli: Light, frequent drip irrigations every 2-3 days. Avoid moisture fluctuation during flowering to prevent blossom and fruit drop. Maintain mulch to prevent soil splashing and fruit rot.
6. Cotton: Sensitive at Square Initiation (45-50 DAS), Peak Flowering (70-80 DAS), and Boll Development (90-110 DAS).
7. Best Irrigation Practices: Irrigate early mornings (6:00 - 8:30 AM) or late afternoons to avoid evaporation loss. Employ tensiometers or soil touch-feel test at 15 cm depth.
`
  }
];


