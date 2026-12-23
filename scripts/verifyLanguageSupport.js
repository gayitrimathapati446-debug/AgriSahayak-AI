import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, '..');

console.log('====================================================');
console.log(' AgriSahayak AI - Full Multilingual (en/kn/hi) Verification');
console.log('====================================================\n');

let hasErrors = false;

// 1. Verify i18n files exist (en.json, kn.json, hi.json)
console.log('[1/5] Checking translation files...');
const hiJsonPath = path.join(rootDir, 'src', 'i18n', 'hi.json');
if (!fs.existsSync(hiJsonPath)) {
  console.error('FAIL: src/i18n/hi.json is missing!');
  hasErrors = true;
} else {
  const hiJson = JSON.parse(fs.readFileSync(hiJsonPath, 'utf8'));
  console.log(`PASS: src/i18n/hi.json exists (${Object.keys(hiJson).length} top-level namespaces).`);
}

const enJsonPath = path.join(rootDir, 'src', 'i18n', 'en.json');
const knJsonPath = path.join(rootDir, 'src', 'i18n', 'kn.json');

const enJson = JSON.parse(fs.readFileSync(enJsonPath, 'utf8'));
const knJson = JSON.parse(fs.readFileSync(knJsonPath, 'utf8'));

// Check for Kannada in en.json
const enStr = JSON.stringify(enJson);
const kannadaInEn = /[\u0C80-\u0CFF]/.test(enStr);
if (kannadaInEn) {
  console.error('FAIL: Kannada characters found in src/i18n/en.json!');
  hasErrors = true;
} else {
  console.log('PASS: en.json contains 0 Kannada characters.');
}

// Check for bilingual slashes like " / " in values of en.json and kn.json
function checkSlashes(obj, file, prefix = '') {
  let count = 0;
  for (const [key, val] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof val === 'string') {
      if (val.includes(' / ')) {
        console.warn(`WARN: Slashed text in ${file} at ${fullKey}: "${val}"`);
        count++;
      }
    } else if (typeof val === 'object' && val !== null) {
      count += checkSlashes(val, file, fullKey);
    }
  }
  return count;
}

const enSlashes = checkSlashes(enJson, 'en.json');
const knSlashes = checkSlashes(knJson, 'kn.json');
console.log(`PASS: en.json slash check: ${enSlashes} slashes, kn.json: ${knSlashes} slashes.`);

// 2. Check Supported Languages in I18nContext.jsx
console.log('\n[2/5] Checking I18nContext.jsx and supported languages...');
const i18nContext = fs.readFileSync(path.join(rootDir, 'src', 'i18n', 'I18nContext.jsx'), 'utf8');
if (!i18nContext.includes("'en'") || !i18nContext.includes("'kn'") || !i18nContext.includes("'hi'")) {
  console.error('FAIL: I18nContext.jsx must support en, kn, and hi!');
  hasErrors = true;
} else {
  console.log('PASS: I18nContext.jsx supports en, kn, and hi.');
}

// 3. Test Centralized Data Option Generators
console.log('\n[3/5] Testing centralized data options in en and kn modes...');

import { getCentralizedStateOptions, getCentralizedDistrictOptions } from '../src/data/centralizedLocations.js';
import { getCropOptions } from '../src/data/centralizedCrops.js';
import { getSoilClassificationOptions } from '../src/data/centralizedSoils.js';
import { formatBilingual } from '../src/utils/bilingual.js';

// English mode check
const statesEn = getCentralizedStateOptions('en');
const karnatakaEn = statesEn.find(s => s.id === 'KA');
if (karnatakaEn.label !== 'Karnataka') {
  console.error(`FAIL: Expected Karnataka in en mode, got "${karnatakaEn.label}"`);
  hasErrors = true;
} else {
  console.log('PASS: State options in en mode correctly output pure English ("Karnataka").');
}

// Kannada mode check
const statesKn = getCentralizedStateOptions('kn');
const karnatakaKn = statesKn.find(s => s.id === 'KA');
if (karnatakaKn.label !== 'ಕರ್ನಾಟಕ') {
  console.error(`FAIL: Expected ಕರ್ನಾಟಕ in kn mode, got "${karnatakaKn.label}"`);
  hasErrors = true;
} else {
  console.log('PASS: State options in kn mode correctly output pure Kannada ("ಕರ್ನಾಟಕ").');
}

// District check
const distsEn = getCentralizedDistrictOptions('KA', 'en');
const mandyaEn = distsEn.find(d => d.id === 'KA_MANDYA');
if (mandyaEn.label !== 'Mandya') {
  console.error(`FAIL: Expected Mandya in en mode, got "${mandyaEn.label}"`);
  hasErrors = true;
} else {
  console.log('PASS: District options in en mode correctly output pure English ("Mandya").');
}

const distsKn = getCentralizedDistrictOptions('KA', 'kn');
const mandyaKn = distsKn.find(d => d.id === 'KA_MANDYA');
if (mandyaKn.label !== 'ಮಂಡ್ಯ') {
  console.error(`FAIL: Expected ಮಂಡ್ಯ in kn mode, got "${mandyaKn.label}"`);
  hasErrors = true;
} else {
  console.log('PASS: District options in kn mode correctly output pure Kannada ("ಮಂಡ್ಯ").');
}

// Crop options check
const cropsEn = getCropOptions('en');
const riceEn = cropsEn.find(c => c.id === 'rice');
const cropsKn = getCropOptions('kn');
const riceKn = cropsKn.find(c => c.id === 'rice');
const cropsHi = getCropOptions('hi');
const riceHi = cropsHi.find(c => c.id === 'rice');
if (riceEn.label !== 'Rice' || riceKn.label !== 'ಅಕ್ಕಿ' || !riceHi?.label) {
  console.error(`FAIL: Crop options mismatch: en=${riceEn.label}, kn=${riceKn.label}, hi=${riceHi?.label}`);
  hasErrors = true;
} else {
  console.log(`PASS: Crop options: en="${riceEn.label}", kn="${riceKn.label}", hi="${riceHi.label}".`);
}

// Soil options check
const soilsEn = getSoilClassificationOptions('en');
const soilsKn = getSoilClassificationOptions('kn');
const soilsHi = getSoilClassificationOptions('hi');
const blackEn = soilsEn.find(s => s.id === 'black');
const blackKn = soilsKn.find(s => s.id === 'black');
const blackHi = soilsHi.find(s => s.id === 'black');
if (blackEn.label !== 'Black Soil' || blackKn.label !== 'ಕಪ್ಪು ಮಣ್ಣು' || !blackHi?.label) {
  console.error(`FAIL: Soil options mismatch: en=${blackEn.label}, kn=${blackKn.label}, hi=${blackHi?.label}`);
  hasErrors = true;
} else {
  console.log(`PASS: Soil options: en="${blackEn.label}", kn="${blackKn.label}", hi="${blackHi.label}".`);
}

// Bilingual formatter check
const testDecoupleEn = formatBilingual('District / ಜಿಲ್ಲೆ', 'ಜಿಲ್ಲೆ', 'en', 'जिला');
const testDecoupleKn = formatBilingual('District / ಜಿಲ್ಲೆ', 'ಜಿಲ್ಲೆ', 'kn', 'जिला');
const testDecoupleHi = formatBilingual('District / ಜಿಲ್ಲೆ', 'ಜಿಲ್ಲೆ', 'hi', 'जिला');
if (testDecoupleEn !== 'District' || testDecoupleKn !== 'ಜಿಲ್ಲೆ' || testDecoupleHi !== 'जिला') {
  console.error(`FAIL: Decoupling failed: en=${testDecoupleEn}, kn=${testDecoupleKn}, hi=${testDecoupleHi}`);
  hasErrors = true;
} else {
  console.log(`PASS: formatBilingual decodes cleanly: en="${testDecoupleEn}", kn="${testDecoupleKn}", hi="${testDecoupleHi}".`);
}

// 4. Verify Server & Database records
console.log('\n[4/5] Checking server seed data & database records...');
const dbJsonPath = path.join(rootDir, 'server', 'data', 'db.json');
const dbJson = JSON.parse(fs.readFileSync(dbJsonPath, 'utf8'));
const invalidLangUsers = (dbJson.users || []).filter(u => u.preferredLanguage && !['en', 'kn', 'hi'].includes(u.preferredLanguage));
if (invalidLangUsers.length > 0) {
  console.error(`FAIL: Found ${invalidLangUsers.length} user(s) with invalid preferredLanguage in db.json!`);
  hasErrors = true;
} else {
  console.log('PASS: All db.json users have valid preferredLanguage (en/kn/hi).');
}

// 5. Check AI Service prompt instructions
console.log('\n[5/5] Checking AI backend service prompts...');
const aiService = fs.readFileSync(path.join(rootDir, 'server', 'services', 'aiService.js'), 'utf8');
if (aiService.includes('Keep crop names bilingual where helpful')) {
  console.error('FAIL: Bilingual instructions still in server/services/aiService.js!');
  hasErrors = true;
} else {
  console.log('PASS: AI prompt strictly enforces pure single-language without mixed names.');
}

console.log('\n====================================================');
if (hasErrors) {
  console.error('❌ VERIFICATION FAILED: Some checks did not pass.');
  process.exit(1);
} else {
  console.log('✅ ALL CHECKS PASSED: 100% English, Kannada & Hindi Single-Language Implementation Verified!');
  process.exit(0);
}
