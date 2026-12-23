import express from 'express';
import { resolveSoilType } from '../services/soilEngine.js';
import { fetchLiveWeather } from '../services/weatherService.js';
import { getSiteConfig, getCurrentSeason, SERVER_CONFIG } from '../config.js';
import { generateGeminiCropAdvisory, checkGeminiStatus } from '../services/geminiService.js';

const router = express.Router();


// Comprehensive Indian Agronomic Crop Database (Strictly English & Kannada, Zero Hindi)
const CROPS_DATABASE = [
  {
    id: 'rice',
    name: 'Rice (Paddy)',
    nameEn: 'Rice (Paddy)',
    nameKn: 'ಭತ್ತ',
    category: 'Cereals & Foodgrains',
    categoryEn: 'Cereals & Foodgrains',
    categoryKn: 'ಆಹಾರ ಧಾನ್ಯಗಳು',
    suitableSoils: ['Alluvial Soil', 'Clay Soil', 'Loamy Soil', 'Silty Soil'],
    suitableSoilIds: ['alluvial', 'clay', 'loamy', 'silty'],
    minPh: 5.5,
    maxPh: 7.5,
    minN: 80,
    minP: 40,
    minK: 40,
    seasons: ['Kharif', 'Monsoon', 'Summer'],
    tempRange: '20°C - 35°C',
    waterRequirement: '1200 - 1500 mm (High)',
    waterReqEn: '1200 - 1500 mm (High / Irrigated)',
    waterReqKn: '1200 - 1500 ಮಿಮೀ (ಹೆಚ್ಚು ನೀರು / ನೀರಾವರಿ)',
    durationDays: '115 - 140 days',
    suitableSoilEn: 'Alluvial, Clay, and Loamy soils',
    suitableSoilKn: 'ಮೆಕ್ಕಲು, ಜೇಡಿ ಮತ್ತು ಗೋಡು ಮಣ್ಣು',
    growingSeasonEn: 'Kharif / Monsoon',
    growingSeasonKn: 'ಖರೀಫ್ / ಮುಂಗಾರು',
    yieldPotential: '45 - 60 Quintals/Hectare',
    reasonsEn: 'High yield potential under fertile alluvial/clay soils and adequate irrigation. Strong government MSP support and steady APMC procurement.',
    reasonsKn: 'ಫಲವತ್ತಾದ ಮೆಕ್ಕಲು/ಜೇಡಿ ಮಣ್ಣು ಮತ್ತು ಸಮರ್ಪಕ ನೀರಾವರಿಯಲ್ಲಿ ಗರಿಷ್ಠ ಇಳುವರಿ. ಸರಕಾರದ ಕನಿಷ್ಠ ಬೆಂಬಲ ಬೆಲೆ (MSP) ಮತ್ತು ಸುಲಭ ಮಾರುಕಟ್ಟೆ ಸೌಲಭ್ಯವಿದೆ.',
    basicAgronomyEn: 'Transplant 21-day seedlings with 20x15 cm spacing. Apply balanced NPK (100:50:50 kg/ha) with Zinc Sulphate. Maintain 3-5 cm water layer until heading stage.',
    basicAgronomyKn: '21 ದಿನದ ಸಸಿಗಳನ್ನು 20x15 ಸೆಂಮೀ ಅಂತರದಲ್ಲಿ ನಾಟಿ ಮಾಡಿ. ಸಮತೋಲಿತ NPK ಗೊಬ್ಬರ ಮತ್ತು ಸತುವಿನ ಸಲ್ಫೇಟ್ ಬಳಸಿ. ತೆನೆ ಬರುವವರೆಗೆ 3-5 ಸೆಂಮೀ ನೀರು ನಿಲ್ಲಿಸಿ.'
  },
  {
    id: 'wheat',
    name: 'Wheat',
    nameEn: 'Wheat',
    nameKn: 'ಗೋಧಿ',
    category: 'Cereals & Foodgrains',
    categoryEn: 'Cereals & Foodgrains',
    categoryKn: 'ಆಹಾರ ಧಾನ್ಯಗಳು',
    suitableSoils: ['Alluvial Soil', 'Black Soil', 'Loamy Soil', 'Silty Soil'],
    suitableSoilIds: ['alluvial', 'black', 'loamy', 'silty'],
    minPh: 6.0,
    maxPh: 8.0,
    minN: 100,
    minP: 50,
    minK: 40,
    seasons: ['Rabi', 'Winter'],
    tempRange: '12°C - 25°C',
    waterRequirement: '450 - 600 mm (Medium)',
    waterReqEn: '450 - 600 mm (Medium / 4-5 Irrigations)',
    waterReqKn: '450 - 600 ಮಿಮೀ (ಮಧ್ಯಮ / 4-5 ಬಾರಿ ನೀರು)',
    durationDays: '110 - 130 days',
    suitableSoilEn: 'Alluvial, Black, and Loamy soils',
    suitableSoilKn: 'ಮೆಕ್ಕಲು, ಕಪ್ಪು ಮತ್ತು ಗೋಡು ಮಣ್ಣು',
    growingSeasonEn: 'Rabi / Winter',
    growingSeasonKn: 'ರಬಿ / ಚಳಿಗಾಲ',
    yieldPotential: '40 - 55 Quintals/Hectare',
    reasonsEn: 'Ideal winter Rabi crop for cool temperate weather and well-drained loamy or black soils. High domestic consumption and assured MSP.',
    reasonsKn: 'ಹಿಂಗಾರು (ಚಳಿಗಾಲ) ಋತುವಿಗೆ ಅತ್ಯಂತ ಸೂಕ್ತವಾದ ಬೆಳೆ. ಮೆಕ್ಕಲು ಮತ್ತು ಕಪ್ಪು ಮಣ್ಣಿನಲ್ಲಿ ಕಡಿಮೆ ವೆಚ್ಚದಲ್ಲಿ ಅತ್ಯುತ್ತಮ ಆದಾಯ ನೀಡುತ್ತದೆ.',
    basicAgronomyEn: 'Sow in November with seed drill at 5 cm depth. Provide critical irrigation at Crown Root Initiation (21 DAS) and Flowering stages.',
    basicAgronomyKn: 'ನವೆಂಬರ್ ತಿಂಗಳಲ್ಲಿ 5 ಸೆಂಮೀ ಆಳದಲ್ಲಿ ಬಿತ್ತನೆ ಮಾಡಿ. ಕಿರೀಟ ಬೇರು ಬಿಡುವ (21 ದಿನ) ಮತ್ತು ಹೂವಾಡುವ ಹಂತದಲ್ಲಿ ನೀರು ಅತ್ಯಗತ್ಯ.'
  },
  {
    id: 'maize',
    name: 'Maize',
    nameEn: 'Maize',
    nameKn: 'ಮೆಕ್ಕೆಜೋಳ',
    category: 'Cereals & Coarse Grains',
    categoryEn: 'Cereals & Coarse Grains',
    categoryKn: 'ಧಾನ್ಯ ಬೆಳೆಗಳು',
    suitableSoils: ['Red Soil', 'Alluvial Soil', 'Loamy Soil', 'Black Soil'],
    suitableSoilIds: ['red', 'alluvial', 'loamy', 'black'],
    minPh: 5.8,
    maxPh: 7.8,
    minN: 90,
    minP: 45,
    minK: 40,
    seasons: ['Kharif', 'Rabi', 'Zaid', 'Summer', 'Monsoon'],
    tempRange: '18°C - 34°C',
    waterRequirement: '500 - 700 mm (Medium)',
    waterReqEn: '500 - 700 mm (Medium)',
    waterReqKn: '500 - 700 ಮಿಮೀ (ಮಧ್ಯಮ)',
    durationDays: '90 - 110 days',
    suitableSoilEn: 'Red, Alluvial, Loamy, and Black soils',
    suitableSoilKn: 'ಕೆಂಪು, ಮೆಕ್ಕಲು, ಗೋಡು ಮತ್ತು ಕಪ್ಪು ಮಣ್ಣು',
    growingSeasonEn: 'Kharif / Rabi / Summer',
    growingSeasonKn: 'ಖರೀಫ್ / ರಬಿ / ಬೇಸಿಗೆ',
    yieldPotential: '50 - 70 Quintals/Hectare',
    reasonsEn: 'High biomass, short duration (90-100 days), wide soil adaptability, and surging industrial starch and poultry feed demand.',
    reasonsKn: 'ಕಡಿಮೆ ಅವಧಿಯ (90-100 ದಿನ) ಬಹುಉಪಯೋಗಿ ಬೆಳೆ. ವಿವಿಧ ಮಣ್ಣುಗಳಿಗೆ ಹೊಂದಿಕೊಳ್ಳುತ್ತದೆ ಮತ್ತು ಕೋಳಿ ಆಹಾರ ಹಾಗೂ ಕೈಗಾರಿಕೆಗಳಿಂದ ಉತ್ತಮ ಬೇಡಿಕೆ.',
    basicAgronomyEn: 'Maintain 60x20 cm spacing. Top-dress nitrogen at knee-high and tasseling stages for bold cob formation.',
    basicAgronomyKn: '60x20 ಸೆಂಮೀ ಅಂತರ ಕಾಪಾಡಿ. ಮೊಣಕಾಲು ಎತ್ತರ ಬೆಳೆದಾಗ ಮತ್ತು ತೆನೆ ಮೂಡುವಾಗ ಯೂರಿಯಾ ಮೇಲುಗೊಬ್ಬರ ನೀಡಿ.'
  },
  {
    id: 'ragi',
    name: 'Ragi (Finger Millet)',
    nameEn: 'Ragi (Finger Millet)',
    nameKn: 'ರಾಗಿ',
    category: 'Nutri-Cereals / Millets',
    categoryEn: 'Nutri-Cereals / Millets',
    categoryKn: 'ಸಿರಿಧಾನ್ಯ / ರಾಗಿ',
    suitableSoils: ['Red Soil', 'Laterite Soil', 'Sandy Soil', 'Loamy Soil'],
    suitableSoilIds: ['red', 'laterite', 'sandy', 'loamy'],
    minPh: 5.0,
    maxPh: 7.5,
    minN: 40,
    minP: 20,
    minK: 20,
    seasons: ['Kharif', 'Monsoon', 'Summer'],
    tempRange: '18°C - 33°C',
    waterRequirement: '300 - 450 mm (Low / Drought Tolerant)',
    waterReqEn: '300 - 450 mm (Low / Drought Resistant)',
    waterReqKn: '300 - 450 ಮಿಮೀ (ಕಡಿಮೆ ನೀರು / ಬರ ನಿರೋಧಕ)',
    durationDays: '100 - 120 days',
    suitableSoilEn: 'Red, Laterite, and Sandy Loam soils',
    suitableSoilKn: 'ಕೆಂಪು, ಲ್ಯಾಟರೈಟ್ ಮತ್ತು ಮರಳು ಗೋಡು ಮಣ್ಣು',
    growingSeasonEn: 'Kharif / Monsoon',
    growingSeasonKn: 'ಖರೀಫ್ / ಮುಂಗಾರು',
    yieldPotential: '25 - 35 Quintals/Hectare',
    reasonsEn: 'Exceptional climate resilience, superior drought resistance, high calcium/iron content, and direct government procurement support.',
    reasonsKn: 'ಬರ ನಿರೋಧಕ, ಪೌಷ್ಟಿಕಾಂಶ ಭರಿತ ಸೂಪರ್ ಸಿರಿಧಾನ್ಯ. ಕರ್ನಾಟಕ ಸರಕಾರದಿಂದ ಕ್ವಿಂಟಾಲ್‌ಗೆ ಉತ್ತಮ ಬೆಂಬಲ ಬೆಲೆ ಮತ್ತು ರೋಗ ನಿರೋಧಕ ಶಕ್ತಿ.',
    basicAgronomyEn: 'Line-sow or transplant at 30x10 cm. Apply 5 tons FYM/ha with bio-fertilizers (Azospirillum & PSB).',
    basicAgronomyKn: '30x10 ಸೆಂಮೀ ಅಂತರದಲ್ಲಿ ಸಾಲು ಬಿತ್ತನೆ ಮಾಡಿ. ಹೆಕ್ಟೇರಿಗೆ 5 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಮತ್ತು ಜೈವಿಕ ಗೊಬ್ಬರ ಬಳಸಿ.'
  },
  {
    id: 'sugarcane',
    name: 'Sugarcane',
    nameEn: 'Sugarcane',
    nameKn: 'ಕಬ್ಬು',
    category: 'Commercial Cash Crop',
    categoryEn: 'Commercial Cash Crop',
    categoryKn: 'ವಾಣಿಜ್ಯ ನಗದು ಬೆಳೆ',
    suitableSoils: ['Black Soil', 'Alluvial Soil', 'Clay Soil', 'Loamy Soil'],
    suitableSoilIds: ['black', 'alluvial', 'clay', 'loamy'],
    minPh: 6.0,
    maxPh: 8.2,
    minN: 150,
    minP: 60,
    minK: 80,
    seasons: ['Kharif', 'Rabi', 'Zaid', 'Summer'],
    tempRange: '20°C - 38°C',
    waterRequirement: '1500 - 2200 mm (High)',
    waterReqEn: '1500 - 2200 mm (High / Perennial)',
    waterReqKn: '1500 - 2200 ಮಿಮೀ (ಹೆಚ್ಚು ನೀರು / ವಾರ್ಷಿಕ)',
    durationDays: '300 - 360 days',
    suitableSoilEn: 'Deep Black, Alluvial, and Heavy Clay soils',
    suitableSoilKn: 'ಆಳವಾದ ಕಪ್ಪು, ಮೆಕ್ಕಲು ಮತ್ತು ಜೇಡಿ ಮಣ್ಣು',
    growingSeasonEn: 'Annual / Perennial',
    growingSeasonKn: 'ವಾರ್ಷಿಕ ವಾಣಿಜ್ಯ ಬೆಳೆ',
    yieldPotential: '90 - 130 Tons/Hectare',
    reasonsEn: 'Lucrative commercial cash crop for irrigated tracts with direct sugar factory tie-ups, cogeneration byproducts, and assured FRP payment.',
    reasonsKn: 'ಉತ್ತಮ ನೀರಾವರಿ ಸೌಲಭ್ಯವಿರುವ ಪ್ರದೇಶಗಳಿಗೆ ಅತ್ಯಂತ ಲಾಭದಾಯಕ ವಾಣಿಜ್ಯ ಬೆಳೆ. ಸಕ್ಕರೆ ಕಾರ್ಖಾನೆಗಳಿಂದ ಖಚಿತ ಖರೀದಿ ಮತ್ತು ನಿಗದಿತ ದರ.',
    basicAgronomyEn: 'Plant two-bud setts treated with Trichoderma. Use drip fertigation with sugarcane trash mulching to conserve 40% water.',
    basicAgronomyKn: 'ಟ್ರೈಕೋಡರ್ಮಾದಿಂದ ಸಂಸ್ಕರಿಸಿದ ಎರಡು ಕಣ್ಣಿನ ಕಬ್ಬಿನ ತುಂಡುಗಳನ್ನು ನಾಟಿ ಮಾಡಿ. ಕಸದ ಹೊದಿಕೆ ಮತ್ತು ಹನಿ ನೀರಾವರಿ ಮೂಲಕ ಗೊಬ್ಬರ ನೀಡಿ.'
  },
  {
    id: 'cotton',
    name: 'Cotton',
    nameEn: 'Cotton',
    nameKn: 'ಹತ್ತಿ',
    category: 'Fiber & Commercial Crop',
    categoryEn: 'Fiber & Commercial Crop',
    categoryKn: 'ನಾರಿನ ಬೆಳೆ ಮತ್ತು ವಾಣಿಜ್ಯ',
    suitableSoils: ['Black Soil', 'Alluvial Soil', 'Clay Soil'],
    suitableSoilIds: ['black', 'alluvial', 'clay'],
    minPh: 6.0,
    maxPh: 8.5,
    minN: 80,
    minP: 40,
    minK: 40,
    seasons: ['Kharif', 'Monsoon'],
    tempRange: '21°C - 36°C',
    waterRequirement: '600 - 850 mm (Medium)',
    waterReqEn: '600 - 850 mm (Medium)',
    waterReqKn: '600 - 850 ಮಿಮೀ (ಮಧ್ಯಮ)',
    durationDays: '150 - 180 days',
    suitableSoilEn: 'Black Cotton Soil (Regur) and Alluvial soils',
    suitableSoilKn: 'ಕಪ್ಪು ಹತ್ತಿ ಮಣ್ಣು (ರೆಗೂರ್) ಮತ್ತು ಮೆಕ್ಕಲು ಮಣ್ಣು',
    growingSeasonEn: 'Kharif / Monsoon',
    growingSeasonKn: 'ಖರೀಫ್ / ಮುಂಗಾರು',
    yieldPotential: '20 - 30 Quintals/Hectare',
    reasonsEn: 'Deep-rooted commercial fiber crop that thrives in moisture-retentive black cotton soil with high textile and export demand.',
    reasonsKn: 'ಕಪ್ಪು ಹತ್ತಿ ಮಣ್ಣಿಗೆ ಅತ್ಯಂತ ಸೂಕ್ತವಾದ ಪ್ರಮುಖ ನಾರಿನ ಬೆಳೆ. ಜವಳಿ ಉದ್ಯಮ ಮತ್ತು ರಫ್ತು ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ನಿರಂತರ ಉತ್ತಮ ಧಾರಣೆ.',
    basicAgronomyEn: 'Adopt 90x60 cm spacing. Install yellow sticky traps and pheromone traps for pink bollworm management; spray neem oil.',
    basicAgronomyKn: '90x60 ಸೆಂಮೀ ಅಂತರದಲ್ಲಿ ಬಿತ್ತನೆ ಮಾಡಿ. ಕಾಯಿಕೊರಕ ನಿಯಂತ್ರಣಕ್ಕೆ ಹಳದಿ ಜಿಗುಟು ಬಲೆ ಮತ್ತು ಬೇವಿನ ಎಣ್ಣೆ ಸಿಂಪಡಿಸಿ.'
  },
  {
    id: 'tur_dal',
    name: 'Tur / Arhar (Pigeon Pea)',
    nameEn: 'Tur / Arhar (Pigeon Pea)',
    nameKn: 'ತೊಗರಿ',
    category: 'Pulses & Legumes',
    categoryEn: 'Pulses & Legumes',
    categoryKn: 'ದ್ವಿದಳ ಧಾನ್ಯಗಳು',
    suitableSoils: ['Black Soil', 'Red Soil', 'Loamy Soil', 'Alluvial Soil'],
    suitableSoilIds: ['black', 'red', 'loamy', 'alluvial'],
    minPh: 6.0,
    maxPh: 8.0,
    minN: 20,
    minP: 50,
    minK: 20,
    seasons: ['Kharif', 'Monsoon'],
    tempRange: '20°C - 35°C',
    waterRequirement: '400 - 600 mm (Low to Medium)',
    waterReqEn: '400 - 600 mm (Low / Drought Tolerant)',
    waterReqKn: '400 - 600 ಮಿಮೀ (ಕಡಿಮೆ ನೀರು / ಬರ ನಿರೋಧಕ)',
    durationDays: '140 - 170 days',
    suitableSoilEn: 'Black, Red, and Loamy soils',
    suitableSoilKn: 'ಕಪ್ಪು, ಕೆಂಪು ಮತ್ತು ಗೋಡು ಮಣ್ಣು',
    growingSeasonEn: 'Kharif / Monsoon',
    growingSeasonKn: 'ಖರೀಫ್ / ಮುಂಗಾರು',
    yieldPotential: '15 - 22 Quintals/Hectare',
    reasonsEn: 'High protein pulse crop with biological atmospheric nitrogen fixation, low water requirements, and excellent market prices.',
    reasonsKn: 'ವಾತಾವರಣದ ಸಾರಜನಕವನ್ನು ಮಣ್ಣಿನಲ್ಲಿ ಸ್ಥಿರೀಕರಿಸಿ ಫಲವತ್ತತೆ ಹೆಚ್ಚಿಸುವ ಪ್ರಮುಖ ಬೇಳೆಕಾಳು ಬೆಳೆ. ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಅತ್ಯಧಿಕ ಬೆಲೆ.',
    basicAgronomyEn: 'Treat seed with Rhizobium and Trichoderma. Pinch terminal shoot at 45-50 days to induce maximum lateral fruiting branches.',
    basicAgronomyKn: 'ರೈಜೋಬಿಯಂ ಮತ್ತು ಟ್ರೈಕೋಡರ್ಮಾದಿಂದ ಬೀಜೋಪಚಾರ ಮಾಡಿ. 45-50 ದಿನಗಳಲ್ಲಿ ಕುಡಿ ಚಿವುಟಿದರೆ ಹೆಚ್ಚು ಕವಲುಗಳು ಬರುತ್ತವೆ.'
  },
  {
    id: 'chickpea',
    name: 'Chickpea (Gram)',
    nameEn: 'Chickpea (Gram)',
    nameKn: 'ಕಡಲೆ',
    category: 'Pulses & Legumes',
    categoryEn: 'Pulses & Legumes',
    categoryKn: 'ದ್ವಿದಳ ಧಾನ್ಯಗಳು',
    suitableSoils: ['Black Soil', 'Loamy Soil', 'Alluvial Soil', 'Silty Soil'],
    suitableSoilIds: ['black', 'loamy', 'alluvial', 'silty'],
    minPh: 6.0,
    maxPh: 8.5,
    minN: 20,
    minP: 40,
    minK: 20,
    seasons: ['Rabi', 'Winter'],
    tempRange: '12°C - 28°C',
    waterRequirement: '250 - 400 mm (Low)',
    waterReqEn: '250 - 400 mm (Low / Residual Moisture)',
    waterReqKn: '250 - 400 ಮಿಮೀ (ಕಡಿಮೆ ನೀರು / ತೇವಾಂಶ ಆಧಾರಿತ)',
    durationDays: '90 - 115 days',
    suitableSoilEn: 'Black Soil and Well-drained Loams',
    suitableSoilKn: 'ಕಪ್ಪು ಮಣ್ಣು ಮತ್ತು ಗೋಡು ಮಣ್ಣು',
    growingSeasonEn: 'Rabi / Winter',
    growingSeasonKn: 'ರಬಿ / ಚಳಿಗಾಲ',
    yieldPotential: '18 - 25 Quintals/Hectare',
    reasonsEn: 'Premier winter pulse crop requiring minimal irrigation, thriving on residual soil moisture in post-monsoon black and alluvial soils.',
    reasonsKn: 'ಕಡಿಮೆ ನೀರಿನಲ್ಲಿ ಬೆಳೆಯುವ ಪ್ರಮುಖ ಹಿಂಗಾರು ಬೇಳೆಕಾಳು ಬೆಳೆ. ಕಪ್ಪು ಮಣ್ಣಿನ ಉಳಿಕೆ ತೇವಾಂಶದಲ್ಲೇ ಉತ್ತಮ ಇಳುವರಿ ಕೊಡುತ್ತದೆ.',
    basicAgronomyEn: 'Sow in October-November at 30x10 cm spacing. Provide single protective irrigation at pod initiation stage.',
    basicAgronomyKn: 'ಅಕ್ಟೋಬರ್-ನವೆಂಬರ್‌ನಲ್ಲಿ 30x10 ಸೆಂಮೀ ಅಂತರದಲ್ಲಿ ಬಿತ್ತನೆ ಮಾಡಿ. ಕಾಯಿ ಕಟ್ಟುವ ಹಂತದಲ್ಲಿ ಒಂದು ಲಘು ನೀರು ಕೊಡಿ.'
  },
  {
    id: 'tomato',
    name: 'Tomato',
    nameEn: 'Tomato',
    nameKn: 'ಟೊಮೇಟೊ',
    category: 'Horticultural Vegetables',
    categoryEn: 'Horticultural Vegetables',
    categoryKn: 'ತರಕಾರಿ ಬೆಳೆಗಳು',
    suitableSoils: ['Red Soil', 'Loamy Soil', 'Alluvial Soil', 'Sandy Soil'],
    suitableSoilIds: ['red', 'loamy', 'alluvial', 'sandy'],
    minPh: 6.0,
    maxPh: 7.5,
    minN: 90,
    minP: 60,
    minK: 60,
    seasons: ['Kharif', 'Rabi', 'Summer', 'Zaid'],
    tempRange: '18°C - 32°C',
    waterRequirement: '400 - 600 mm (Medium)',
    waterReqEn: '400 - 600 mm (Medium / Drip Preferred)',
    waterReqKn: '400 - 600 ಮಿಮೀ (ಮಧ್ಯಮ / ಹನಿ ನೀರಾವರಿ)',
    durationDays: '80 - 110 days',
    suitableSoilEn: 'Red Loam, Loamy, and Alluvial soils',
    suitableSoilKn: 'ಕೆಂಪು ಗೋಡು, ಗೋಡು ಮತ್ತು ಮೆಕ್ಕಲು ಮಣ್ಣು',
    growingSeasonEn: 'All Seasons / Year-Round',
    growingSeasonKn: 'ವರ್ಷಪೂರ್ತಿ / ಎಲ್ಲಾ ಋತುಗಳು',
    yieldPotential: '350 - 550 Quintals/Hectare',
    reasonsEn: 'High cash turnover horticulture crop delivering fast income cycles (80-90 days) with massive daily market consumption.',
    reasonsKn: 'ಕಡಿಮೆ ಅವಧಿಯಲ್ಲಿ (80-90 ದಿನ) ತ್ವರಿತ ಆದಾಯ ನೀಡುವ ಜನಪ್ರಿಯ ತರಕಾರಿ ಬೆಳೆ. ನಿತ್ಯದ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ನಿರಂತರ ಬೇಡಿಕೆ.',
    basicAgronomyEn: 'Stake hybrid plants with bamboo poles. Apply Calcium Nitrate fertigation to eliminate blossom end rot.',
    basicAgronomyKn: 'ಗಿಡಗಳಿಗೆ ಬಿದಿರಿನ ಕೋಲಿನ ಆಸರೆ ಕೊಡಿ. ಕಾಯಿ ಕೊಳೆಯುವುದನ್ನು ತಡೆಯಲು ಕ್ಯಾಲ್ಸಿಯಂ ನೈಟ್ರೇಟ್ ಗೊಬ್ಬರ ಸಿಂಪಡಿಸಿ.'
  },
  {
    id: 'potato',
    name: 'Potato',
    nameEn: 'Potato',
    nameKn: 'ಆಲೂಗಡ್ಡೆ',
    category: 'Horticultural Tubers',
    categoryEn: 'Horticultural Tubers',
    categoryKn: 'ಗಡ್ಡೆ ಬೆಳೆಗಳು',
    suitableSoils: ['Sandy Soil', 'Loamy Soil', 'Alluvial Soil', 'Silty Soil'],
    suitableSoilIds: ['sandy', 'loamy', 'alluvial', 'silty'],
    minPh: 5.2,
    maxPh: 6.8,
    minN: 120,
    minP: 60,
    minK: 100,
    seasons: ['Rabi', 'Winter', 'Kharif'],
    tempRange: '15°C - 24°C',
    waterRequirement: '400 - 550 mm (Medium)',
    waterReqEn: '400 - 550 mm (Medium)',
    waterReqKn: '400 - 550 ಮಿಮೀ (ಮಧ್ಯಮ)',
    durationDays: '75 - 95 days',
    suitableSoilEn: 'Friable Sandy Loam and Alluvial soils',
    suitableSoilKn: 'ಸಡಿಲವಾದ ಮರಳು ಗೋಡು ಮತ್ತು ಮೆಕ್ಕಲು ಮಣ್ಣು',
    growingSeasonEn: 'Rabi / Winter',
    growingSeasonKn: 'ರಬಿ / ಚಳಿಗಾಲ',
    yieldPotential: '250 - 380 Quintals/Hectare',
    reasonsEn: 'Massive caloric and commercial productivity per acre in well-aerated sandy loam soils with cool winter temperatures.',
    reasonsKn: 'ಉಸುಕು ಮಿಶ್ರಿತ ಮರಳು ಗೋಡು ಮಣ್ಣಿನಲ್ಲಿ ಅತ್ಯಧಿಕ ಇಳುವರಿ ನೀಡುವ ಗಡ್ಡೆ ಬೆಳೆ. ಶೀತಲ ಹವಾಮಾನದಲ್ಲಿ ಗಡ್ಡೆಗಳು ಚೆನ್ನಾಗಿ ಬೆಳೆಯುತ್ತವೆ.',
    basicAgronomyEn: 'Plant certified virus-free tubers. Perform earthing-up at 30 days to protect tubers from direct sunlight.',
    basicAgronomyKn: 'ರೋಗ ರಹಿತ ಬಿತ್ತನೆ ಆಲೂಗಡ್ಡೆ ಬಳಸಿ. 30 ದಿನಗಳ ನಂತರ ಮಣ್ಣು ಏರಿಸಿ (Earthing-up) ಗಡ್ಡೆಗಳು ಹಸಿರಾಗದಂತೆ ನೋಡಿಕೊಳ್ಳಿ.'
  },
  {
    id: 'groundnut',
    name: 'Groundnut',
    nameEn: 'Groundnut',
    nameKn: 'ಕಡಲೆಕಾಯಿ',
    category: 'Oilseeds & Cash Crops',
    categoryEn: 'Oilseeds & Cash Crops',
    categoryKn: 'ಎಣ್ಣೆಕಾಳು ಮತ್ತು ದ್ವಿದಳ ಧಾನ್ಯ',
    suitableSoils: ['Sandy Soil', 'Red Soil', 'Loamy Soil', 'Alluvial Soil'],
    suitableSoilIds: ['sandy', 'red', 'loamy', 'alluvial'],
    minPh: 5.8,
    maxPh: 7.2,
    minN: 25,
    minP: 50,
    minK: 40,
    seasons: ['Kharif', 'Rabi', 'Summer', 'Zaid'],
    tempRange: '22°C - 34°C',
    waterRequirement: '400 - 600 mm (Medium)',
    waterReqEn: '400 - 600 mm (Medium)',
    waterReqKn: '400 - 600 ಮಿಮೀ (ಮಧ್ಯಮ)',
    durationDays: '100 - 125 days',
    suitableSoilEn: 'Light Sandy Loam and Red Loamy soils',
    suitableSoilKn: 'ಸಡಿಲವಾದ ಮರಳು ಗೋಡು ಮತ್ತು ಕೆಂಪು ಮಣ್ಣು',
    growingSeasonEn: 'Kharif / Summer',
    growingSeasonKn: 'ಖರೀಫ್ / ಬೇಸಿಗೆ',
    yieldPotential: '22 - 32 Quintals/Hectare',
    reasonsEn: 'High-value oilseed and protein-rich cattle fodder crop thriving in loose, well-drained friable soils with nitrogen-fixing root nodules.',
    reasonsKn: 'ಉತ್ತಮ ಎಣ್ಣೆಕಾಳು ಮತ್ತು ಗುಣಮಟ್ಟದ ಮೇವು ನೀಡುವ ಬೆಳೆ. ಸಡಿಲವಾದ ಮರಳು ಮಿಶ್ರಿತ ಕೆಂಪು ಮಣ್ಣಿನಲ್ಲಿ ಕಾಯಿಗಳು ಚೆನ್ನಾಗಿ ಕಟ್ಟುತ್ತವೆ.',
    basicAgronomyEn: 'Apply 200 kg/ha Gypsum at 40-45 days (pegging stage) to ensure full pod filling and calcium nourishment.',
    basicAgronomyKn: 'ಬಿತ್ತಿದ 40 ದಿನಗಳಿಗೆ (ಕಾಯಿ ಕಟ್ಟುವ ಹಂತ) ಎಕರೆಗೆ 100 ಕೆಜಿ ಜಿಪ್ಸಮ್ ಕೊಡಿ. ಇದರಿಂದ ಕಾಯಿಗಳು ಟೊಳ್ಳಾಗದೆ ಗಟ್ಟಿಯಾಗುತ್ತವೆ.'
  },
  {
    id: 'mustard',
    name: 'Mustard',
    nameEn: 'Mustard',
    nameKn: 'ಸಾಸಿವೆ',
    category: 'Oilseeds',
    categoryEn: 'Oilseeds',
    categoryKn: 'ಎಣ್ಣೆಕಾಳುಗಳು',
    suitableSoils: ['Alluvial Soil', 'Loamy Soil', 'Silty Soil', 'Sandy Soil'],
    suitableSoilIds: ['alluvial', 'loamy', 'silty', 'sandy'],
    minPh: 6.0,
    maxPh: 8.0,
    minN: 60,
    minP: 30,
    minK: 20,
    seasons: ['Rabi', 'Winter'],
    tempRange: '10°C - 25°C',
    waterRequirement: '250 - 400 mm (Low)',
    waterReqEn: '250 - 400 mm (Low / 2-3 Irrigations)',
    waterReqKn: '250 - 400 ಮಿಮೀ (ಕಡಿಮೆ ನೀರು / 2-3 ಬಾರಿ ನೀರು)',
    durationDays: '95 - 120 days',
    suitableSoilEn: 'Alluvial, Loamy, and Silty soils',
    suitableSoilKn: 'ಮೆಕ್ಕಲು, ಗೋಡು ಮತ್ತು ಸಿಲ್ಟ್ ಮಣ್ಣು',
    growingSeasonEn: 'Rabi / Winter',
    growingSeasonKn: 'ರಬಿ / ಚಳಿಗಾಲ',
    yieldPotential: '16 - 24 Quintals/Hectare',
    reasonsEn: 'High oil percentage winter crop requiring very little water, thriving on residual soil moisture in northern and central agricultural belts.',
    reasonsKn: 'ಕಡಿಮೆ ನೀರಿನ ಅಗತ್ಯವಿರುವ ಹಿಂಗಾರು ಎಣ್ಣೆಕಾಳು ಬೆಳೆ. ಕಡಿಮೆ ಖರ್ಚಿನಲ್ಲಿ ಹೆಚ್ಚಿನ ಎಣ್ಣೆ ಇಳುವರಿ ಮತ್ತು ಉತ್ತಮ ಮಾರುಕಟ್ಟೆ ಧಾರಣೆ.',
    basicAgronomyEn: 'Sow in October at 30x10 cm spacing. Provide first irrigation at 25-30 DAS (rosette stage) and second at pod formation.',
    basicAgronomyKn: 'ಅಕ್ಟೋಬರ್‌ನಲ್ಲಿ ಬಿತ್ತನೆ ಮಾಡಿ. ಬಿತ್ತಿದ 30 ದಿನಗಳಿಗೆ ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವಾಗ ಲಘು ನೀರು ಕೊಡಿ.'
  },
  {
    id: 'chilli',
    name: 'Chilli',
    nameEn: 'Chilli',
    nameKn: 'ಮೆಣಸಿನಕಾಯಿ',
    category: 'Spices & Horticultural Cash Crops',
    categoryEn: 'Spices & Horticultural Cash Crops',
    categoryKn: 'ಮಸಾಲೆ ಮತ್ತು ತೋಟಗಾರಿಕಾ ಬೆಳೆಗಳು',
    suitableSoils: ['Red Soil', 'Black Soil', 'Loamy Soil', 'Sandy Soil'],
    suitableSoilIds: ['red', 'black', 'loamy', 'sandy'],
    minPh: 6.0,
    maxPh: 7.5,
    minN: 80,
    minP: 40,
    minK: 50,
    seasons: ['Kharif', 'Rabi', 'Monsoon', 'Summer'],
    tempRange: '18°C - 35°C',
    waterRequirement: '500 - 750 mm (Medium)',
    waterReqEn: '500 - 750 mm (Medium / Drip Recommended)',
    waterReqKn: '500 - 750 ಮಿಮೀ (ಮಧ್ಯಮ / ಹನಿ ನೀರಾವರಿ)',
    durationDays: '120 - 160 days',
    suitableSoilEn: 'Red Loam, Black, and Loamy soils',
    suitableSoilKn: 'ಕೆಂಪು ಗೋಡು, ಕಪ್ಪು ಮತ್ತು ಗೋಡು ಮಣ್ಣು',
    growingSeasonEn: 'Kharif / Rabi',
    growingSeasonKn: 'ಖರೀಫ್ / ರಬಿ',
    yieldPotential: '25 - 40 Quintals (Dry)/Hectare',
    reasonsEn: 'High commercial cash value in domestic and export spice markets (Byadagi, Guntur varieties) with strong sustained pricing.',
    reasonsKn: 'ರಾಷ್ಟ್ರೀಯ ಮತ್ತು ಅಂತರರಾಷ್ಟ್ರೀಯ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಅತ್ಯಂತ ಹೆಚ್ಚಿನ ಧಾರಣೆ ಹೊಂದಿರುವ ವಾಣಿಜ್ಯ ಮಸಾಲೆ ಬೆಳೆ (ಬ್ಯಾಡಗಿ/ಗುಂಟೂರು ತಳಿಗಳು).',
    basicAgronomyEn: 'Transplant 35-day seedlings. Spray neem oil at early stages to prevent thrips and mite infestation.',
    basicAgronomyKn: '35 ದಿನದ ಆರೋಗ್ಯಕರ ಸಸಿಗಳನ್ನು ನಾಟಿ ಮಾಡಿ. ನುಸಿ ಮತ್ತು ಹೇನು ಕೀಟಗಳ ಹತೋಟಿಗೆ ಬೇವಿನ ಎಣ್ಣೆ ಸಿಂಪಡಿಸಿ.'
  },
  {
    id: 'soybean',
    name: 'Soybean',
    nameEn: 'Soybean',
    nameKn: 'ಸೋಯಾಬೀನ್',
    category: 'Oilseeds & Legumes',
    categoryEn: 'Oilseeds & Legumes',
    categoryKn: 'ಎಣ್ಣೆಕಾಳು ಮತ್ತು ದ್ವಿದಳ ಧಾನ್ಯ',
    suitableSoils: ['Black Soil', 'Alluvial Soil', 'Clay Soil', 'Loamy Soil'],
    suitableSoilIds: ['black', 'alluvial', 'clay', 'loamy'],
    minPh: 6.0,
    maxPh: 7.8,
    minN: 20,
    minP: 60,
    minK: 40,
    seasons: ['Kharif', 'Monsoon'],
    tempRange: '20°C - 32°C',
    waterRequirement: '450 - 650 mm (Medium)',
    waterReqEn: '450 - 650 mm (Medium / Rainfed Friendly)',
    waterReqKn: '450 - 650 ಮಿಮೀ (ಮಧ್ಯಮ / ಮಳೆಯಾಶ್ರಿತ)',
    durationDays: '90 - 105 days',
    suitableSoilEn: 'Black Soil and Loamy Clay soils',
    suitableSoilKn: 'ಕಪ್ಪು ಮಣ್ಣು ಮತ್ತು ಜೇಡಿ ಗೋಡು ಮಣ್ಣು',
    growingSeasonEn: 'Kharif / Monsoon',
    growingSeasonKn: 'ಖರೀಫ್ / ಮುಂಗಾರು',
    yieldPotential: '20 - 30 Quintals/Hectare',
    reasonsEn: 'Dual-purpose oilseed and protein crop that improves soil health through biological nitrogen fixation with strong solvent plant demand.',
    reasonsKn: 'ಮಣ್ಣಿನಲ್ಲಿ ಸಾರಜನಕ ಸ್ಥಿರೀಕರಿಸಿ ಫಲವತ್ತತೆ ಹೆಚ್ಚಿಸುವ ಎಣ್ಣೆಕಾಳು ಬೆಳೆ. ಕಡಿಮೆ ಖರ್ಚಿನಲ್ಲಿ ಉತ್ತಮ ಆದಾಯ ಮತ್ತು ಎಣ್ಣೆ ಗಿರಣಿಗಳಿಂದ ಬೇಡಿಕೆ.',
    basicAgronomyEn: 'Inoculate seed with Bradyrhizobium japonicum before sowing. Maintain adequate field drainage to prevent waterlogging.',
    basicAgronomyKn: 'ಬಿತ್ತನೆಗೆ ಮುನ್ನ ರೈಜೋಬಿಯಂ ಜೈವಿಕ ಗೊಬ್ಬರದಿಂದ ಬೀಜೋಪಚಾರ ಮಾಡಿ. ಜಮೀನಿನಲ್ಲಿ ನೀರು ನಿಲ್ಲದಂತೆ ಬಸಿಗಾಲುವೆ ಮಾಡಿ.'
  },
  {
    id: 'onion',
    name: 'Onion',
    nameEn: 'Onion',
    nameKn: 'ಈರುಳ್ಳಿ',
    category: 'Horticultural Commercial Vegetables',
    categoryEn: 'Horticultural Commercial Vegetables',
    categoryKn: 'ತರಕಾರಿ ಬೆಳೆಗಳು',
    suitableSoils: ['Loamy Soil', 'Alluvial Soil', 'Red Soil', 'Sandy Soil'],
    suitableSoilIds: ['loamy', 'alluvial', 'red', 'sandy'],
    minPh: 6.0,
    maxPh: 7.5,
    minN: 80,
    minP: 50,
    minK: 60,
    seasons: ['Kharif', 'Rabi', 'Zaid', 'Summer', 'Winter'],
    tempRange: '15°C - 30°C',
    waterRequirement: '350 - 550 mm (Medium)',
    waterReqEn: '350 - 550 mm (Medium / Light Frequent)',
    waterReqKn: '350 - 550 ಮಿಮೀ (ಮಧ್ಯಮ / ನಿಯಮಿತ ಲಘು ನೀರು)',
    durationDays: '90 - 120 days',
    suitableSoilEn: 'Friable Sandy Loam and Red Loamy soils',
    suitableSoilKn: 'ಸಡಿಲವಾದ ಮರಳು ಗೋಡು ಮತ್ತು ಕೆಂಪು ಗೋಡು ಮಣ್ಣು',
    growingSeasonEn: 'Rabi / Kharif',
    growingSeasonKn: 'ರಬಿ / ಖರೀಫ್',
    yieldPotential: '200 - 300 Quintals/Hectare',
    reasonsEn: 'High-value staple culinary vegetable with extensive storage life, high APMC price spikes, and rapid local liquidity.',
    reasonsKn: 'ಉತ್ತಮ ಸಂಗ್ರಹಣಾ ಸಾಮರ್ಥ್ಯ ಮತ್ತು ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಗರಿಷ್ಠ ಬೆಲೆ ತಂದುಕೊಡುವ ಪ್ರಮುಖ ವಾಣಿಜ್ಯ ಈರುಳ್ಳಿ ಬೆಳೆ.',
    basicAgronomyEn: 'Transplant 40-45 day seedlings at 15x10 cm. Stop irrigation 15 days before harvest for proper curing.',
    basicAgronomyKn: '40-45 ದಿನದ ಸಸಿಗಳನ್ನು 15x10 ಸೆಂಮೀ ಅಂತರದಲ್ಲಿ ನಾಟಿ ಮಾಡಿ. ಕಟಾವಿಗೆ 15 ದಿನ ಮುನ್ನ ನೀರು ಕೊಡುವುದನ್ನು ನಿಲ್ಲಿಸಿ.'
  }
];

const CROP_HINDI_EXT = {
  rice: { nameHi: 'धान / चावल', categoryHi: 'अनाज एवं खाद्यान्न', waterReqHi: '1200 - 1500 मिमी (अधिक / सिंचित)', suitableSoilHi: 'जलोढ़, चिकनी और दोमट मिट्टी', growingSeasonHi: 'खरीफ / मानसून' },
  wheat: { nameHi: 'गेहूं', categoryHi: 'अनाज एवं खाद्यान्न', waterReqHi: '450 - 650 मिमी (मध्यम)', suitableSoilHi: 'जलोढ़ और काली मिट्टी', growingSeasonHi: 'रबी / सर्दी' },
  maize: { nameHi: 'मक्का', categoryHi: 'अनाज एवं खाद्यान्न', waterReqHi: '500 - 700 मिमी (मध्यम)', suitableSoilHi: 'दोमट, लाल और जलोढ़ मिट्टी', growingSeasonHi: 'खरीफ और रबी' },
  ragi: { nameHi: 'रागी (मडुआ)', categoryHi: 'मोटा अनाज / श्रीअन्न', waterReqHi: '350 - 500 मिमी (कम / सूखा रोधी)', suitableSoilHi: 'लाल और बलुई दोमट मिट्टी', growingSeasonHi: 'खरीफ / मानसून' },
  cotton: { nameHi: 'कपास', categoryHi: 'नकदी एवं रेशा फसलें', waterReqHi: '700 - 950 मिमी (मध्यम-अधिक)', suitableSoilHi: 'काली मिट्टी (रेगुर) और जलोढ़ मिट्टी', growingSeasonHi: 'खरीफ / मानसून' },
  sugarcane: { nameHi: 'गन्ना', categoryHi: 'नकदी फसलें', waterReqHi: '1500 - 2200 मिमी (बहुत अधिक)', suitableSoilHi: 'काली और गहरी जलोढ़ मिट्टी', growingSeasonHi: 'वार्षिक / एकसाली-अडसाली' },
  groundnut: { nameHi: 'मूंगफली', categoryHi: 'तिलहन एवं दलहन', waterReqHi: '450 - 600 मिमी (मध्यम)', suitableSoilHi: 'बलुई दोमट और भुरभुरी लाल मिट्टी', growingSeasonHi: 'खरीफ और जायद' },
  soybean: { nameHi: 'सोयाबीन', categoryHi: 'तिलहन एवं दलहन', waterReqHi: '500 - 700 मिमी (मध्यम)', suitableSoilHi: 'काली और जलोढ़ मिट्टी', growingSeasonHi: 'खरीफ / मानसून' },
  chickpea: { nameHi: 'चना', categoryHi: 'दलहन फसलें', waterReqHi: '300 - 400 मिमी (कम)', suitableSoilHi: 'काली दोमट और जलोढ़ मिट्टी', growingSeasonHi: 'रबी / सर्दी' },
  tur_dal: { nameHi: 'अरहर / तूर दाल', categoryHi: 'दलहन फसलें', waterReqHi: '400 - 600 मिमी (मध्यम)', suitableSoilHi: 'लाल, काली और दोमट मिट्टी', growingSeasonHi: 'खरीफ / मानसून' },
  tomato: { nameHi: 'टमाटर', categoryHi: 'बागवानी एवं सब्जियां', waterReqHi: '600 - 800 मिमी (नियंत्रित सिंचाई)', suitableSoilHi: 'लाल दोमट और जलोढ़ मिट्टी', growingSeasonHi: 'सभी मौसम' },
  onion: { nameHi: 'प्याज', categoryHi: 'बागवानी एवं सब्जियां', waterReqHi: '450 - 600 मिमी (मध्यम)', suitableSoilHi: 'बलुई दोमट और काली दोमट मिट्टी', growingSeasonHi: 'रबी और खरीफ' },
  potato: { nameHi: 'आलू', categoryHi: 'बागवानी एवं सब्जियां', waterReqHi: '500 - 700 मिमी (नियमित सिंचाई)', suitableSoilHi: 'भुरभुरी दोमट और बलुई दोमट मिट्टी', growingSeasonHi: 'रबी / सर्दी' },
  chilli: { nameHi: 'मिर्च', categoryHi: 'मसाले एवं सब्जियां', waterReqHi: '550 - 750 मिमी (मध्यम)', suitableSoilHi: 'काली और जल निकासी वाली लाल मिट्टी', growingSeasonHi: 'खरीफ और रबी' },
  mustard: { nameHi: 'सरसों', categoryHi: 'तिलहन फसलें', waterReqHi: '300 - 400 मिमी (कम)', suitableSoilHi: 'दोमट और बलुई दोमट मिट्टी', growingSeasonHi: 'रबी / सर्दी' }
};

// Helper: resolve clean soil object
function getSoilMeta(soilInput) {
  return resolveSoilType(soilInput);
}

// Helper: parse temperature range from crop record
function parseTempRange(tempStr) {
  const matches = (tempStr || '').match(/(\d+)[^\d]+(\d+)/);
  if (matches) {
    return { minTemp: parseInt(matches[1], 10), maxTemp: parseInt(matches[2], 10) };
  }
  return { minTemp: 18, maxTemp: 35 };
}

// Helper to parse numeric inputs without clobbering valid 0 or turning "" into NaN
function parseFiniteNumber(val, fallback) {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

// Helper: deterministic multilingual fallback when Gemini is unavailable
function buildDeterministicCropAdvisory({ parameters = {}, recommendedCrops = [], language = 'en' }) {
  const top = recommendedCrops[0];
  const second = recommendedCrops[1];
  const third = recommendedCrops[2];
  const district = parameters.district || 'your district';
  const state = parameters.state || '';
  const loc = state ? `${district}, ${state}` : district;
  const soil = parameters.soilType || 'your soil';
  const ph = parameters.soilPh ?? 'N/A';
  const season = parameters.season || 'current season';
  const irrigation = parameters.irrigationAvailability || 'available water';
  const npk = `${parameters.nitrogen ?? 'N/A'}-${parameters.phosphorus ?? 'N/A'}-${parameters.potassium ?? 'N/A'}`;

  if (language === 'kn') {
    const names = [top?.nameKn || top?.nameEn, second?.nameKn || second?.nameEn, third?.nameKn || third?.nameEn].filter(Boolean).join(', ');
    return `1. **ಅಗ್ರ ಬೆಳೆ ಆಯ್ಕೆ ಮತ್ತು ಕಾರಣ:** ${loc} ಪ್ರದೇಶದಲ್ಲಿ ${soil} (pH ${ph}), ${season} ಋತು ಮತ್ತು ${irrigation} ವ್ಯವಸ್ಥೆಗೆ **${names || 'ಶಿಫಾರಸು ಮಾಡಿದ ಬೆಳೆಗಳು'}** ಅತ್ಯುತ್ತಮವಾಗಿವೆ (${top ? `${top.matchPercentage}% ಹೊಂದಾಣಿಕೆ` : 'ಉತ್ತಮ ಹೊಂದಾಣಿಕೆ'}).\n\n2. **ಮಣ್ಣು ಮತ್ತು ಪೋಷಕಾಂಶ ಸಲಹೆ:** ಪ್ರಸ್ತುತ N-P-K ಮಟ್ಟ ${npk} kg/ha ಆಗಿದೆ. ಬಿತ್ತನೆಗೆ ಮುನ್ನ ಎಕರೆಗೆ 4-5 ಟನ್ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ (FYM) ಸೇರಿಸಿ, ಮಣ್ಣು ಪರೀಕ್ಷೆಯ ಆಧಾರದಲ್ಲಿ ಸಮತೋಲಿತ ರಸಗೊಬ್ಬರ ಬಳಸಿ.\n\n3. **ಬಿತ್ತನೆ ಮತ್ತು ಬೆಳೆ ಯೋಜನೆ:** ${top?.basicAgronomyKn || top?.basicAgronomyEn || 'ಪ್ರಮಾಣೀಕೃತ ಬೀಜಗಳನ್ನು ಸೂಕ್ತ ಅಂತರದಲ್ಲಿ ಬಿತ್ತನೆ ಮಾಡಿ.'}\n\n4. **ನೀರಾವರಿ ಮತ್ತು ಹವಾಮಾನ ಮುನ್ನೆಚ್ಚರಿಕೆ:** ಹೂವಾಡುವ ಮತ್ತು ಕಾಳು ಕಟ್ಟುವ ಹಂತದಲ್ಲಿ ತೇವಾಂಶ ಕಡಿಮೆಯಾಗದಂತೆ ನೋಡಿಕೊಳ್ಳಿ; ಹನಿ ನೀರಾವರಿ ಮೂಲಕ ನೀರು ಉಳಿಸಿ.\n\n5. **KVK/RSK ಸಲಹೆ:** ಹೆಚ್ಚಿನ ಇಳುವರಿ ಮತ್ತು ತಳಿ ಆಯ್ಕೆಗೆ ಸಮೀಪದ ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ (RSK) ಅಥವಾ ಕೃಷಿ ವಿಜ್ಞಾನ ಕೇಂದ್ರವನ್ನು (KVK) ಸಂಪರ್ಕಿಸಿ.`;
  }
  if (language === 'hi') {
    const names = [top?.nameHi || top?.nameEn, second?.nameHi || second?.nameEn, third?.nameHi || third?.nameEn].filter(Boolean).join(', ');
    return `1. **शीर्ष फसल चयन एवं कारण:** ${loc} में ${soil} (pH ${ph}), ${season} मौसम और ${irrigation} स्थिति के लिए **${names || 'अनुशंसित फसलें'}** सर्वोत्तम हैं (${top ? `${top.matchPercentage}% मिलान` : 'उत्तम अनुकूलता'})।\n\n2. **मिट्टी सुधार एवं संतुलित खाद:** वर्तमान N-P-K स्तर ${npk} kg/ha है। बुआई से पहले 4-5 टन सड़ी गोबर खाद प्रति एकड़ मिलाएं और संतुलित उर्वरक दें।\n\n3. **बुवाई एवं फसल योजना:** ${top?.basicAgronomyHi || top?.basicAgronomyEn || 'प्रमाणित बीजों की उचित दूरी पर बुआई करें और फसल चक्र अपनाएं।'}\n\n4. **सिंचाई एवं मौसम सावधानियां:** फूल और दाना भरने की अवस्था में नमी बनाए रखें। ड्रिप सिंचाई से पानी की बचत करें।\n\n5. **KVK सलाह:** स्थानीय उन्नत किस्मों और खाद मात्रा की पुष्टि के लिए नजदीकी कृषि विज्ञान केंद्र (KVK) से संपर्क करें।`;
  }
  const names = [top?.nameEn || top?.name, second?.nameEn || second?.name, third?.nameEn || third?.name].filter(Boolean).join(', ');
  return `1. **Top Crop Choice & Why:** For ${loc} with ${soil} (pH ${ph}), ${season} season, and ${irrigation}, **${names || 'the top-ranked crops'}** offer the strongest fit${top ? ` (${top.matchPercentage}% top match)` : ''}.\n\n2. **Soil & Fertilizer Plan:** Current soil reading is N-P-K ${npk} kg/ha. Incorporate 4-5 tonnes/acre well-rotted FYM or vermicompost before sowing and apply stage-wise balanced nutrients.\n\n3. **Sowing & Rotation Strategy:** ${top?.basicAgronomyEn || 'Use certified seed lots at university-recommended spacing and integrate legume rotation where feasible.'}\n\n4. **Irrigation & Weather Precautions:** Protect moisture during flowering and grain/pod filling stages, avoid waterlogging, and prefer drip irrigation for water-use efficiency.\n\n5. **KVK Extension Tip:** Consult your local Krishi Vigyan Kendra (KVK) or Raitha Samparka Kendra (RSK) for district-certified seed varieties and updated fertilizer schedules.`;
}

// Weather & Soil-based dynamic crop recommendation engine
router.post('/recommend', async (req, res) => {
  try {
    const body = req.body || {};
    const siteCfg = getSiteConfig();
    const activeSeason = getCurrentSeason().id;
    const {
      state = siteCfg.defaultState,
      district = siteCfg.defaultDistrict,
      taluk = '',
      village = '',
      lat = null,
      lon = null,
      soilType = siteCfg.defaultSoilType || 'Red Soil',
      soilPh = 6.8,
      season = activeSeason,
      irrigationAvailability = 'Irrigated',
      farmArea = siteCfg.defaultLandSize || 2.5,
      farmAreaUnit = 'acres',
      farmingType = 'Conventional',
      previousCrop = 'Fallow',
      nitrogen = 280,
      phosphorus = 24,
      potassium = 180,
      organicCarbon = 0.65,
      soilMoisture = 35,
      temperature = null,
      rainfall = null,
      humidity = null,
      includeAiAdvisory = false,
      language = 'en',
      userQuestion = '',
      conversationHistory = []
    } = body;

    const phNum = Math.min(14, Math.max(0, parseFiniteNumber(soilPh, 6.8)));
    const nVal = Math.max(0, parseFiniteNumber(nitrogen, 280));
    const pVal = Math.max(0, parseFiniteNumber(phosphorus, 24));
    const kVal = Math.max(0, parseFiniteNumber(potassium, 180));
    const ocVal = Math.max(0, parseFiniteNumber(organicCarbon, 0.65));
    const moistureVal = Math.min(100, Math.max(0, parseFiniteNumber(soilMoisture, 35)));
    const rawAreaVal = Math.max(0.1, parseFiniteNumber(farmArea, siteCfg.defaultLandSize || 2.0));
    const cleanAreaUnit = ['acres', 'hectares', 'guntas'].includes(String(farmAreaUnit || '').toLowerCase())
      ? String(farmAreaUnit).toLowerCase()
      : 'acres';
    const areaVal = cleanAreaUnit === 'hectares'
      ? Number((rawAreaVal * 2.47105).toFixed(2))
      : cleanAreaUnit === 'guntas'
        ? Number((rawAreaVal / 40).toFixed(2))
        : rawAreaVal;
    const soilMeta = getSoilMeta(soilType);
    const soilId = soilMeta?.id || 'red';
    const soilDisplayEn = soilMeta?.nameEn || String(soilType || 'Red Soil');
    const soilDisplayKn = soilMeta?.nameKn || soilDisplayEn;

    // Weather Resolution: Use provided parameters or fetch live district weather (empty string treated as null)
    let currTemp = parseFiniteNumber(temperature, null);
    let currHumidity = parseFiniteNumber(humidity, null);
    let currRainfall = parseFiniteNumber(rainfall, null);
    let isWeatherLive = false;

    if (currTemp == null || currHumidity == null) {
      try {
        const parsedLat = parseFiniteNumber(lat, null);
        const parsedLon = parseFiniteNumber(lon, null);
        const hasCoords = parsedLat != null && parsedLon != null && parsedLat >= -90 && parsedLat <= 90 && parsedLon >= -180 && parsedLon <= 180;
        const liveWeather = await fetchLiveWeather(district, state, taluk, village, hasCoords ? { lat: parsedLat, lon: parsedLon } : null);
        if (liveWeather && liveWeather.current) {
          if (currTemp == null && Number.isFinite(liveWeather.current.temperature)) currTemp = liveWeather.current.temperature;
          if (currHumidity == null && Number.isFinite(liveWeather.current.humidity)) currHumidity = liveWeather.current.humidity;
          if (currRainfall == null) currRainfall = liveWeather.current.precipitation ?? (liveWeather.daily?.[0]?.rainSum ?? 0);
          isWeatherLive = Boolean(liveWeather.isLive);
        }
      } catch (wErr) {
        console.warn('Weather lookup fallback in crop recommendation:', wErr.message);
      }
    }
    // Leave unavailable weather metrics as null rather than injecting synthetic numbers

    // Normalized weighted suitability engine (exact 0-100 scale, prevents ties & rewards multi-factor fit)
    const scoredCrops = CROPS_DATABASE.map(crop => {
      let score = 0;
      const prosEn = [];
      const consEn = [];
      const prosKn = [];
      const consKn = [];
      const prosHi = [];
      const consHi = [];

      // 1. Soil Match (max 22 pts)
      const soilMatch = Boolean(crop.suitableSoilIds && crop.suitableSoilIds.includes(soilId));
      if (soilMatch) {
        score += 22;
        prosEn.push(`${soilDisplayEn} is well suited`);
        prosKn.push(`${soilDisplayKn} ಈ ಬೆಳೆಗೆ ಸೂಕ್ತವಾಗಿದೆ`);
        prosHi.push(`${soilDisplayEn} इस फसल के लिए उपयुक्त है`);
      } else {
        score += 5;
        consEn.push(`${soilDisplayEn} is sub-optimal`);
        consKn.push(`${soilDisplayKn} ಕಡಿಮೆ ಸೂಕ್ತ`);
        consHi.push(`${soilDisplayEn} कम उपयुक्त है`);
      }

      // 2. pH Reaction Match (max 18 pts)
      const phMatch = phNum >= crop.minPh && phNum <= crop.maxPh;
      if (phMatch) {
        score += 18;
        prosEn.push(`pH ${phNum} is within optimal ${crop.minPh}-${crop.maxPh}`);
        prosKn.push(`pH ${phNum} ಸೂಕ್ತ ವ್ಯಾಪ್ತಿಯಲ್ಲಿದೆ (${crop.minPh}-${crop.maxPh})`);
        prosHi.push(`pH ${phNum} उपयुक्त सीमा (${crop.minPh}-${crop.maxPh}) में है`);
      } else if (Math.abs(phNum - crop.minPh) <= 0.6 || Math.abs(phNum - crop.maxPh) <= 0.6) {
        score += 10;
        consEn.push(`pH ${phNum} is slightly outside ${crop.minPh}-${crop.maxPh}`);
        consKn.push(`pH ${phNum} ಸ್ವಲ್ಪ ಹೊರಗಿದೆ (${crop.minPh}-${crop.maxPh})`);
        consHi.push(`pH ${phNum} आदर्श सीमा (${crop.minPh}-${crop.maxPh}) से थोड़ा बाहर है`);
      } else {
        score += 2;
        consEn.push(`pH ${phNum} requires soil amendment (${crop.minPh}-${crop.maxPh} ideal)`);
        consKn.push(`pH ${phNum} ಸುಧಾರಣೆ ಅಗತ್ಯವಿದೆ`);
        consHi.push(`pH ${phNum} के लिए मृदा सुधार आवश्यक है`);
      }

      // 3. Temperature Match (max 16 pts)
      const { minTemp, maxTemp } = parseTempRange(crop.tempRange);
      if (currTemp != null && Number.isFinite(Number(currTemp))) {
        const tempMatch = currTemp >= minTemp && currTemp <= maxTemp;
        if (tempMatch) {
          score += 16;
          prosEn.push(`temperature ${currTemp}°C matches ${crop.tempRange}`);
          prosKn.push(`ತಾಪಮಾನ ${currTemp}°C ಸೂಕ್ತ (${crop.tempRange})`);
          prosHi.push(`तापमान ${currTemp}°C उपयुक्त (${crop.tempRange}) है`);
        } else if (currTemp >= minTemp - 3 && currTemp <= maxTemp + 3) {
          score += 9;
        } else {
          score += 1;
          consEn.push(`temperature ${currTemp}°C is outside ideal ${crop.tempRange}`);
          consKn.push(`ತಾಪಮಾನ ${currTemp}°C ಆದರ್ಶ ವ್ಯಾಪ್ತಿಗಿಂತ ಹೊರಗಿದೆ`);
          consHi.push(`तापमान ${currTemp}°C आदर्श सीमा से बाहर है`);
        }
      } else {
        score += 8;
      }

      // 4. Humidity & Rainfall Compatibility (max 10 pts)
      const isHighWaterCrop = crop.waterRequirement.includes('High') || crop.id === 'rice' || crop.id === 'sugarcane';
      if (currHumidity == null && currRainfall == null) {
        score += 5;
      } else {
        const humVal = currHumidity ?? 0;
        const rainVal = currRainfall ?? 0;
        if (isHighWaterCrop) {
          if ((currHumidity != null && humVal >= 55) || (currRainfall != null && rainVal >= 15) || moistureVal >= 50) score += 10;
          else if (currHumidity != null && humVal >= 45) score += 6;
          else score += 3;
        } else {
          if (currHumidity != null && humVal >= 35 && humVal <= 75) score += 10;
          else if (currHumidity != null && humVal > 82 && moistureVal > 75) {
            score += 3;
            consEn.push('excess moisture/humidity raises fungal risk');
            consKn.push('ಹೆಚ್ಚಿನ ತೇವಾಂಶದಿಂದ ಶಿಲೀಂಧ್ರ ರೋಗದ ಅಪಾಯ');
            consHi.push('अधिक नमी से फफूंद रोग का जोखिम');
          } else {
            score += 6;
          }
        }
      }

      // 5. Season Compatibility (max 14 pts)
      const sLower = String(season).toLowerCase();
      const seasonMatch = crop.seasons.some(s => {
        const cs = s.toLowerCase();
        return cs === sLower ||
          (sLower === 'monsoon' && cs === 'kharif') ||
          (sLower === 'winter' && cs === 'rabi') ||
          (sLower === 'summer' && (cs === 'zaid' || cs === 'summer'));
      });
      if (seasonMatch) {
        score += 14;
        prosEn.push(`${season} season aligns with sowing window`);
        prosKn.push(`${season} ಹಂಗಾಮಿಗೆ ಹೊಂದುತ್ತದೆ`);
        prosHi.push(`${season} मौसम बुवाई के अनुकूल है`);
      } else {
        score += 2;
        consEn.push(`typically grown in ${crop.seasons.join('/')}, not ${season}`);
        consKn.push(`ಸಾಮಾನ್ಯವಾಗಿ ${crop.seasons.join('/')} ಹಂಗಾಮಿನ ಬೆಳೆ`);
        consHi.push(`आमतौर पर ${crop.seasons.join('/')} मौसम की फसल है`);
      }

      // 6. Irrigation & Moisture Compatibility (max 10 pts)
      const isIrrigated = irrigationAvailability === 'Irrigated' || irrigationAvailability === 'Drip';
      const isRainfed = irrigationAvailability === 'Rainfed';
      if (isIrrigated) {
        score += (crop.waterRequirement.includes('High') || crop.waterRequirement.includes('Medium')) ? 10 : 8;
      } else if (isRainfed) {
        if (crop.waterRequirement.includes('Low') || crop.waterRequirement.includes('Drought')) {
          score += 10;
          prosEn.push('drought-hardy under rainfed farming');
          prosKn.push('ಮಳೆಯಾಶ್ರಿತ ಬೇಸಾಯಕ್ಕೆ ಬರ ಸಹಿಷ್ಣು');
          prosHi.push('वर्षा आधारित खेती के लिए सूखा सहनशील');
        } else if (crop.waterRequirement.includes('High')) {
          score += 1;
          consEn.push('high water requirement unsuitable for rainfed land');
          consKn.push('ಮಳೆಯಾಶ್ರಿತ ಭೂಮಿಗೆ ನೀರಿನ ಬೇಡಿಕೆ ಹೆಚ್ಚು');
          consHi.push('वर्षा आधारित भूमि के लिए पानी की मांग बहुत अधिक है');
        } else {
          score += 6;
        }
      } else {
        score += 7;
      }

      // 7. NPK & Organic Carbon Fitness (max 7 pts)
      const npkFull = nVal >= crop.minN && pVal >= crop.minP && kVal >= crop.minK;
      if (npkFull) score += 6;
      else if (nVal >= crop.minN * 0.7 && pVal >= crop.minP * 0.7) score += 4;
      else score += 1;
      if (ocVal >= 0.5) score += 1;

      // 8. Rotation & Organic Farming Synergy (max 3 pts)
      if (String(previousCrop).includes('Pulses') && (crop.category.includes('Cereals') || crop.id === 'cotton')) {
        score += 2;
      }
      if (farmingType === 'Organic' && (crop.id === 'ragi' || crop.category.includes('Pulses') || crop.id === 'mustard')) {
        score += 1;
      }

      const finalMatch = Math.min(98, Math.max(15, Math.round(score)));
      const isSuitable = finalMatch >= 65;

      const dynamicReasonEn = `${isSuitable ? 'Strong match' : 'Caution advised'} (${finalMatch}%): ` +
        (prosEn.length ? `Strengths: ${prosEn.join('; ')}. ` : '') +
        (consEn.length ? `Watch-outs: ${consEn.join('; ')}. ` : '') +
        `Basal check: N-P-K ${nVal}-${pVal}-${kVal} kg/ha, OC ${ocVal}%, moisture ${moistureVal}%, area ${areaVal} acres.`;

      const dynamicReasonKn = `${isSuitable ? 'ಸೂಕ್ತ ಶಿಫಾರಸು' : 'ಎಚ್ಚರಿಕೆ ಅಗತ್ಯ'} (${finalMatch}%): ` +
        (prosKn.length ? `ಅನುಕೂಲಗಳು: ${prosKn.join('; ')}. ` : '') +
        (consKn.length ? `ಗಮನಿಸಬೇಕಾದ ಅಂಶಗಳು: ${consKn.join('; ')}. ` : '') +
        `ಮಣ್ಣು: N-P-K ${nVal}-${pVal}-${kVal} kg/ha, OC ${ocVal}%, ತೇವಾಂಶ ${moistureVal}%.`;

      const dynamicReasonHi = `${isSuitable ? 'उपयुक्त सुझाव' : 'सावधानी आवश्यक'} (${finalMatch}%): ` +
        (prosHi.length ? `अनुकूल कारण: ${prosHi.join('; ')}। ` : '') +
        (consHi.length ? `ध्यान दें: ${consHi.join('; ')}। ` : '') +
        `मृदा मान: N-P-K ${nVal}-${pVal}-${kVal} kg/ha, OC ${ocVal}%, नमी ${moistureVal}%।`;

      const hiExt = CROP_HINDI_EXT[crop.id] || {};
      return {
        ...crop,
        nameHi: crop.nameHi || hiExt.nameHi || crop.nameEn,
        categoryHi: crop.categoryHi || hiExt.categoryHi || crop.categoryEn,
        waterReqHi: crop.waterReqHi || hiExt.waterReqHi || crop.waterReqEn,
        suitableSoilHi: crop.suitableSoilHi || hiExt.suitableSoilHi || crop.suitableSoilEn,
        growingSeasonHi: crop.growingSeasonHi || hiExt.growingSeasonHi || crop.growingSeasonEn,
        matchPercentage: finalMatch,
        score: finalMatch,
        isSuitable,
        reasonsEn: dynamicReasonEn,
        reasonsKn: dynamicReasonKn,
        reasonsHi: dynamicReasonHi,
        weatherFactored: {
          temperature: currTemp,
          humidity: currHumidity,
          rainfall: currRainfall,
          tempRange: crop.tempRange,
          isWeatherLive
        }
      };
    });

    scoredCrops.sort((a, b) => b.matchPercentage - a.matchPercentage);

    const suitableCrops = scoredCrops.filter(c => c.matchPercentage >= 65);
    const topRecommendations = suitableCrops.length > 0 ? suitableCrops.slice(0, 8) : scoredCrops.slice(0, 4);

    const paramsPayload = {
      state,
      district,
      soilType: soilDisplayEn,
      soilTypeId: soilId,
      soilPh: phNum,
      season,
      irrigationAvailability,
      farmArea: rawAreaVal,
      farmAreaUnit: cleanAreaUnit,
      farmAreaAcres: areaVal,
      farmingType,
      previousCrop,
      nitrogen: nVal,
      phosphorus: pVal,
      potassium: kVal,
      organicCarbon: ocVal,
      soilMoisture: moistureVal,
      weather: {
        temperature: currTemp,
        humidity: currHumidity,
        rainfall: currRainfall,
        isLive: isWeatherLive
      }
    };

    let aiAdvisory = null;
    if (includeAiAdvisory) {
      const safeLang = ['en', 'kn', 'hi'].includes(language) ? language : 'en';
      const safeHistory = Array.isArray(conversationHistory)
        ? conversationHistory
            .filter(m => m && typeof m.content === 'string' && m.content.trim())
            .slice(-12)
            .map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content.trim().slice(0, 1200) }))
        : [];
      const geminiStatus = checkGeminiStatus();
      if (geminiStatus.configured && geminiStatus.error !== 'INVALID_API_KEY' && geminiStatus.error !== 'NO_KEY') {
        const gRes = await generateGeminiCropAdvisory({
          parameters: paramsPayload,
          recommendedCrops: topRecommendations,
          userQuestion: typeof userQuestion === 'string' ? userQuestion.trim().slice(0, 1000) : '',
          conversationHistory: safeHistory,
          language: safeLang
        });
        if (gRes && gRes.success && gRes.text) {
          aiAdvisory = {
            source: 'gemini',
            model: gRes.model || SERVER_CONFIG.geminiModel,
            lang: safeLang,
            text: gRes.text
          };
        }
      }
      if (!aiAdvisory) {
        aiAdvisory = {
          source: 'agronomy_engine',
          model: 'deterministic_icar',
          lang: safeLang,
          text: buildDeterministicCropAdvisory({
            parameters: paramsPayload,
            recommendedCrops: topRecommendations,
            language: safeLang
          })
        };
      }
    }

    res.json({
      success: true,
      parameters: paramsPayload,
      totalEvaluatedCrops: scoredCrops.length,
      suitableCropsCount: suitableCrops.length,
      count: topRecommendations.length,
      recommendations: topRecommendations,
      evaluatedCrops: scoredCrops,
      ...(aiAdvisory ? { aiAdvisory } : {})
    });
  } catch (err) {
    console.error('Crop recommendation engine error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to generate crop recommendation'
    });
  }
});

// POST /api/crops/ai-advisory - Dedicated Gemini AI Crop Advisory with multilingual & multi-turn context support
router.post('/ai-advisory', async (req, res) => {
  try {
    const body = req.body || {};
    const safeLang = ['en', 'kn', 'hi'].includes(body.language) ? body.language : 'en';
    const parameters = body.parameters && typeof body.parameters === 'object' ? body.parameters : {};
    const recommendedCrops = Array.isArray(body.recommendedCrops) ? body.recommendedCrops.slice(0, 8) : [];
    const userQuestion = typeof body.userQuestion === 'string' ? body.userQuestion.trim().slice(0, 1000) : '';
    const safeHistory = Array.isArray(body.conversationHistory)
      ? body.conversationHistory
          .filter(m => m && typeof m.content === 'string' && m.content.trim())
          .slice(-12)
          .map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content.trim().slice(0, 1200) }))
      : [];

    const geminiStatus = checkGeminiStatus();
    if (geminiStatus.configured && geminiStatus.error !== 'INVALID_API_KEY' && geminiStatus.error !== 'NO_KEY') {
      const gRes = await generateGeminiCropAdvisory({
        parameters,
        recommendedCrops,
        userQuestion,
        conversationHistory: safeHistory,
        language: safeLang
      });
      if (gRes && gRes.success && gRes.text) {
        return res.json({
          success: true,
          advisory: {
            source: 'gemini',
            model: gRes.model || SERVER_CONFIG.geminiModel,
            lang: safeLang,
            text: gRes.text
          }
        });
      }
    }

    return res.json({
      success: true,
      advisory: {
        source: 'agronomy_engine',
        model: 'deterministic_icar',
        lang: safeLang,
        text: buildDeterministicCropAdvisory({
          parameters,
          recommendedCrops,
          language: safeLang
        })
      }
    });
  } catch (err) {
    console.error('AI crop advisory endpoint error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to generate AI crop advisory.'
    });
  }
});

export default router;
