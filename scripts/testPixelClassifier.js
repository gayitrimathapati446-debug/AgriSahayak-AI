/**
 * Comprehensive Unit Tests for the REAL Soil Image Classifier
 * Imports directly from src/utils/soilImageClassifier.js so tests never drift from production logic.
 */

import {
  evaluateSoilPixelBuffer,
  evaluateMobileNetPredictions
} from '../src/utils/soilImageClassifier.js';

const W = 224;
const H = 224;
let passed = 0;
let failed = 0;

function check(name, condition, detail = '') {
  if (condition) {
    console.log(`✅ PASS: ${name}${detail ? ` (${detail})` : ''}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${name}${detail ? ` (${detail})` : ''}`);
    failed++;
  }
}

// Deterministic pseudo-random helper for repeatable granular soil textures
function noise(x, y, seed = 1) {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 37.719) * 43758.5453;
  return n - Math.floor(n); // 0..1
}

function makeGranularSoil(baseR, baseG, baseB, spread = 32, seed = 1) {
  const buf = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      const fine = (noise(x, y, seed) - 0.5) * spread;
      const clod = (noise(Math.floor(x / 5), Math.floor(y / 5), seed + 7) - 0.5) * spread * 0.9;
      const delta = fine + clod;
      buf[idx] = Math.max(0, Math.min(255, Math.round(baseR + delta)));
      buf[idx + 1] = Math.max(0, Math.min(255, Math.round(baseG + delta * 0.72)));
      buf[idx + 2] = Math.max(0, Math.min(255, Math.round(baseB + delta * 0.55)));
      buf[idx + 3] = 255;
    }
  }
  return buf;
}

console.log('--- REAL SOIL IMAGE CLASSIFIER TESTS (src/utils/soilImageClassifier.js) ---\n');

// 1. Genuine Red Soil
const redRes = evaluateSoilPixelBuffer(makeGranularSoil(155, 82, 46, 36, 1), W, H);
check('Genuine Red Soil accepted as Red Loam', redRes.isValidSoil && redRes.assessment.estimatedSoilType === 'Red Loam / Red Soil', `${redRes.assessment?.estimatedSoilType}, conf=${redRes.metrics?.confidenceScore}%`);

// 2. Shadowed Red Soil (must NOT be stolen by Black Soil!)
const darkRedRes = evaluateSoilPixelBuffer(makeGranularSoil(96, 50, 30, 26, 2), W, H);
check('Shadowed Red Soil accepted & not misclassified as Black Soil', darkRedRes.isValidSoil && darkRedRes.assessment.estimatedSoilType === 'Red Loam / Red Soil', `${darkRedRes.assessment?.estimatedSoilType}, conf=${darkRedRes.metrics?.confidenceScore}%`);

// 3. Genuine Black Cotton Soil (Regur) — wet dim shade
const blackRes = evaluateSoilPixelBuffer(makeGranularSoil(44, 41, 37, 22, 3), W, H);
check('Wet Black Cotton Soil (Regur) accepted', blackRes.isValidSoil && blackRes.assessment.estimatedSoilType === 'Black Soil (Regur)', `${blackRes.assessment?.estimatedSoilType}, conf=${blackRes.metrics?.confidenceScore}%`);

// 4. Genuine Alluvial Loam
const alluvialRes = evaluateSoilPixelBuffer(makeGranularSoil(132, 118, 92, 30, 4), W, H);
check('Genuine Alluvial Loam accepted', alluvialRes.isValidSoil && alluvialRes.assessment.estimatedSoilType === 'Alluvial Loam', `${alluvialRes.assessment?.estimatedSoilType}, conf=${alluvialRes.metrics?.confidenceScore}%`);

// 5. Genuine Sandy Loam
const sandyRes = evaluateSoilPixelBuffer(makeGranularSoil(192, 168, 122, 32, 5), W, H);
check('Genuine Sandy Loam accepted', sandyRes.isValidSoil && sandyRes.assessment.estimatedSoilType === 'Sandy Loam', `${sandyRes.assessment?.estimatedSoilType}, conf=${sandyRes.metrics?.confidenceScore}%`);

// 6. Genuine Laterite Soil
const latRes = evaluateSoilPixelBuffer(makeGranularSoil(146, 62, 32, 34, 6), W, H);
check('Genuine Laterite Soil accepted', latRes.isValidSoil && latRes.assessment.estimatedSoilType === 'Laterite Soil', `${latRes.assessment?.estimatedSoilType}, conf=${latRes.metrics?.confidenceScore}%`);

// 7. Green Plant / Foliage
const plantBuf = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const d = (noise(x, y, 8) - 0.5) * 30;
    plantBuf[idx] = Math.max(0, Math.min(255, 42 + d));
    plantBuf[idx + 1] = Math.max(0, Math.min(255, 155 + d));
    plantBuf[idx + 2] = Math.max(0, Math.min(255, 34 + d));
    plantBuf[idx + 3] = 255;
  }
}
const plantRes = evaluateSoilPixelBuffer(plantBuf, W, H);
check('Green plant/foliage rejected', !plantRes.isValidSoil && plantRes.errorCode === 'PLANT_OR_FOLIAGE_DETECTED', plantRes.errorCode);

// 8. Glossy Ceramic Tiles
const tileBuf = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const isGrout = x % 32 === 0 || y % 32 === 0;
    const isGloss = x % 32 < 6 && y % 32 < 6;
    const val = isGrout ? 40 : isGloss ? 248 : 185;
    tileBuf[idx] = val; tileBuf[idx + 1] = val; tileBuf[idx + 2] = val; tileBuf[idx + 3] = 255;
  }
}
const tileRes = evaluateSoilPixelBuffer(tileBuf, W, H);
check('Glossy ceramic tiles rejected', !tileRes.isValidSoil, tileRes.errorCode);

// 9. Matte Brown Brick Wall (grid pattern, NO specular gloss)
const brickBuf = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) {
  const row = Math.floor(y / 24);
  const offset = (row % 2) * 28;
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const mortar = (y % 24 < 3) || ((x + offset) % 56 < 3);
    const n = (noise(x, y, 9) - 0.5) * 14;
    if (mortar) {
      brickBuf[idx] = 175 + n; brickBuf[idx + 1] = 165 + n; brickBuf[idx + 2] = 150 + n;
    } else {
      brickBuf[idx] = 148 + n; brickBuf[idx + 1] = 74 + n; brickBuf[idx + 2] = 52 + n;
    }
    brickBuf[idx + 3] = 255;
  }
}
const brickRes = evaluateSoilPixelBuffer(brickBuf, W, H);
check('Matte brown brick wall rejected', !brickRes.isValidSoil, brickRes.errorCode);

// 10. Wood Plank Stripes (horizontal grain, NO gloss)
const woodBuf = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) {
  const grain = Math.sin(y * 0.65) * 18 + Math.sin(y * 1.9) * 8;
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const d = grain + (noise(x, y, 10) - 0.5) * 6;
    woodBuf[idx] = 145 + d; woodBuf[idx + 1] = 98 + d * 0.7; woodBuf[idx + 2] = 58 + d * 0.5; woodBuf[idx + 3] = 255;
  }
}
const woodRes = evaluateSoilPixelBuffer(woodBuf, W, H);
check('Brown wood grain planks rejected', !woodRes.isValidSoil, woodRes.errorCode);

// 11. Smooth Brown Cardboard / Painted Wall
const cardBuf = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const d = (noise(x, y, 11) - 0.5) * 6; // slight paper grain
    cardBuf[idx] = 162 + d; cardBuf[idx + 1] = 128 + d; cardBuf[idx + 2] = 92 + d; cardBuf[idx + 3] = 255;
  }
}
const cardRes = evaluateSoilPixelBuffer(cardBuf, W, H);
check('Smooth brown cardboard rejected', !cardRes.isValidSoil, cardRes.errorCode);

// 12. Close-up Human Skin / Hand (with subtle pore texture)
const skinBuf = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const d = (noise(x, y, 12) - 0.5) * 12;
    skinBuf[idx] = 205 + d; skinBuf[idx + 1] = 152 + d * 0.8; skinBuf[idx + 2] = 118 + d * 0.7; skinBuf[idx + 3] = 255;
  }
}
const skinRes = evaluateSoilPixelBuffer(skinBuf, W, H);
check('Close-up human skin/hand rejected', !skinRes.isValidSoil, skinRes.errorCode);

// 13. Screenshot / Document
const docBuf = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const val = (y % 16 === 0 && x % 4 === 0) ? 10 : 250;
    docBuf[idx] = val; docBuf[idx + 1] = val; docBuf[idx + 2] = val; docBuf[idx + 3] = 255;
  }
}
const docRes = evaluateSoilPixelBuffer(docBuf, W, H);
check('Screenshot/document rejected', !docRes.isValidSoil, docRes.errorCode);

// 14. Blurry Uniform Brown
const blurBuf = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < W * H * 4; i += 4) {
  blurBuf[i] = 130; blurBuf[i + 1] = 85; blurBuf[i + 2] = 55; blurBuf[i + 3] = 255;
}
const blurRes = evaluateSoilPixelBuffer(blurBuf, W, H);
check('Blurry uniform brown rejected', !blurRes.isValidSoil && blurRes.errorCode === 'IMAGE_BLURRY', blurRes.errorCode);

// 15. Dark / Underexposed
const darkBuf = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < W * H * 4; i += 4) {
  darkBuf[i] = 10; darkBuf[i + 1] = 8; darkBuf[i + 2] = 6; darkBuf[i + 3] = 255;
}
const darkRes = evaluateSoilPixelBuffer(darkBuf, W, H);
check('Underexposed/dark image rejected', !darkRes.isValidSoil && darkRes.errorCode === 'IMAGE_TOO_DARK', darkRes.errorCode);

// 16. Neutral Gray Concrete Wall
const grayBuf = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const v = 115 + (noise(x, y, 16) - 0.5) * 28;
    grayBuf[idx] = v; grayBuf[idx + 1] = v; grayBuf[idx + 2] = v; grayBuf[idx + 3] = 255;
  }
}
const grayRes = evaluateSoilPixelBuffer(grayBuf, W, H);
check('Neutral gray concrete wall rejected', !grayRes.isValidSoil, grayRes.errorCode);

// 17. MobileNet Split-Confidence & Word-Boundary Checks
const mnSplit = evaluateMobileNetPredictions([
  { className: 'tabby, tabby cat', probability: 0.26 },
  { className: 'Egyptian cat', probability: 0.24 }
], 0.80, 0.70);
check('MobileNet split-confidence cat rejected', mnSplit.rejected, mnSplit.detectedLabel);

const mnFood = evaluateMobileNetPredictions([
  { className: 'chocolate sauce', probability: 0.38 }
], 0.85, 0.75);
check('MobileNet brown food (chocolate) rejected', mnFood.rejected, mnFood.detectedLabel);

const mnCarton = evaluateMobileNetPredictions([
  { className: 'carton', probability: 0.35 }
], 0.80, 0.65);
check('MobileNet cardboard carton rejected cleanly', mnCarton.rejected && mnCarton.detectedLabel === 'carton', mnCarton.detectedLabel);

const mnSoftSoil = evaluateMobileNetPredictions([
  { className: 'patio, terrace', probability: 0.42 }
], 0.88, 0.82);
check('Genuine rough soil with weak "patio" MobileNet guess accepted', !mnSoftSoil.rejected);

const mnDesert = evaluateMobileNetPredictions([
  { className: 'desert, sandbar', probability: 0.58 }
], 0.86, 0.72);
check('Natural sandy ground / desert sand MobileNet guess accepted', !mnDesert.rejected);

const mnMug = evaluateMobileNetPredictions([
  { className: 'coffee mug', probability: 0.75 }
], 0.80, 0.60);
check('Strong unambiguous non-soil object (coffee mug) rejected', mnMug.rejected, mnMug.detectedLabel);

// 18. Ploughed agricultural land with visible horizontal furrows (must NOT be rejected as wood planks!)
const furrowBuf = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) {
  const ridge = Math.sin(y * 0.35) * 20;
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const fine = (noise(x, y, 21) - 0.5) * 34;
    const clod = (noise(Math.floor(x / 4), Math.floor(y / 4), 22) - 0.5) * 26;
    const d = ridge + fine + clod;
    furrowBuf[idx] = Math.max(0, Math.min(255, Math.round(138 + d)));
    furrowBuf[idx + 1] = Math.max(0, Math.min(255, Math.round(98 + d * 0.78)));
    furrowBuf[idx + 2] = Math.max(0, Math.min(255, Math.round(64 + d * 0.6)));
    furrowBuf[idx + 3] = 255;
  }
}
const furrowRes = evaluateSoilPixelBuffer(furrowBuf, W, H);
check('Ploughed agricultural land with visible furrows accepted', furrowRes.isValidSoil && furrowRes.isSoil === true, `${furrowRes.soilType}, conf=${furrowRes.confidence}`);

// 19. Bright dry desert sand with wind ripples (must NOT be rejected as white/gloss/skin/wood!)
const desertBuf = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) {
  const ripple = Math.sin(y * 0.28) * 14;
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const grain = (noise(x, y, 23) - 0.5) * 20;
    const d = ripple + grain;
    desertBuf[idx] = Math.max(0, Math.min(255, Math.round(224 + d)));
    desertBuf[idx + 1] = Math.max(0, Math.min(255, Math.round(198 + d * 0.9)));
    desertBuf[idx + 2] = Math.max(0, Math.min(255, Math.round(152 + d * 0.75)));
    desertBuf[idx + 3] = 255;
  }
}
const desertRes = evaluateSoilPixelBuffer(desertBuf, W, H);
check('Bright dry desert sand with ripples accepted as Sandy Soil', desertRes.isValidSoil && desertRes.soilType === 'Sandy Soil', `${desertRes.soilType}, conf=${desertRes.confidence}`);

// 20. Dark dry/wet clay soil
const clayRes = evaluateSoilPixelBuffer(makeGranularSoil(108, 78, 56, 26, 24), W, H);
check('Natural dark clay/loamy soil accepted', clayRes.isValidSoil && clayRes.isSoil === true, `${clayRes.soilType}, conf=${clayRes.confidence}`);

// 21. Structured JSON fields contract check
check(
  'Structured JSON fields present on accepted soil result',
  typeof desertRes.isSoil === 'boolean' &&
    typeof desertRes.soilType === 'string' &&
    typeof desertRes.confidence === 'number' &&
    desertRes.confidence >= 0 &&
    desertRes.confidence <= 1 &&
    typeof desertRes.reason === 'string' &&
    desertRes.reason.length > 0,
  JSON.stringify({ isSoil: desertRes.isSoil, soilType: desertRes.soilType, confidence: desertRes.confidence })
);

check(
  'Structured JSON fields present on rejected image result',
  cardRes.isSoil === false &&
    cardRes.soilType === 'Unknown' &&
    cardRes.confidence === 0.0 &&
    typeof cardRes.reason === 'string' &&
    cardRes.reason.length > 0,
  JSON.stringify({ isSoil: cardRes.isSoil, soilType: cardRes.soilType, confidence: cardRes.confidence })
);

// 22. Pale veined marble floor (no grout lines!) must be rejected
const marbleBuf = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const vein = Math.sin((x + y * 0.7) * 0.08 + Math.sin(y * 0.05) * 2.5) > 0.92 ? -35 : 0;
    const n = (noise(x, y, 25) - 0.5) * 6;
    marbleBuf[idx] = Math.max(0, Math.min(255, Math.round(228 + vein + n)));
    marbleBuf[idx + 1] = Math.max(0, Math.min(255, Math.round(222 + vein + n)));
    marbleBuf[idx + 2] = Math.max(0, Math.min(255, Math.round(210 + vein + n)));
    marbleBuf[idx + 3] = 255;
  }
}
const marbleRes = evaluateSoilPixelBuffer(marbleBuf, W, H);
check('Pale veined marble floor rejected', !marbleRes.isValidSoil && marbleRes.errorCode === 'TILES_OR_FLOOR_DETECTED', marbleRes.errorCode);

// 23. Painted beige/off-white plaster wall must be rejected
const wallBuf = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const n = (noise(x, y, 26) - 0.5) * 8;
    wallBuf[idx] = Math.max(0, Math.min(255, Math.round(215 + n)));
    wallBuf[idx + 1] = Math.max(0, Math.min(255, Math.round(210 + n)));
    wallBuf[idx + 2] = Math.max(0, Math.min(255, Math.round(200 + n)));
    wallBuf[idx + 3] = 255;
  }
}
const wallRes = evaluateSoilPixelBuffer(wallBuf, W, H);
check('Painted beige/off-white wall rejected', !wallRes.isValidSoil && wallRes.errorCode === 'TILES_OR_FLOOR_DETECTED', wallRes.errorCode);

// 24. Polished glossy marble/granite slab (strong glare, smooth surface, no grout)
const glossySlabBuf = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const isGlare = y > 40 && y < 110 && x > 30 && x < 140;
    const n = (noise(x, y, 27) - 0.5) * 8;
    if (isGlare) {
      glossySlabBuf[idx] = 242; glossySlabBuf[idx + 1] = 241; glossySlabBuf[idx + 2] = 238;
    } else {
      glossySlabBuf[idx] = Math.round(145 + n); glossySlabBuf[idx + 1] = Math.round(135 + n); glossySlabBuf[idx + 2] = Math.round(122 + n);
    }
    glossySlabBuf[idx + 3] = 255;
  }
}
const glossySlabRes = evaluateSoilPixelBuffer(glossySlabBuf, W, H);
check('Polished glossy slab/marble rejected', !glossySlabRes.isValidSoil, glossySlabRes.errorCode);

// 25. MobileNet marble/concrete labels rejected cleanly
const mnMarble = evaluateMobileNetPredictions([
  { className: 'marble', probability: 0.45 }
], 0.80, 0.70);
check('MobileNet marble label rejected', mnMarble.rejected && mnMarble.errorCode === 'NON_SOIL_OBJECT', mnMarble.detectedLabel);

const mnConcrete = evaluateMobileNetPredictions([
  { className: 'concrete', probability: 0.52 }
], 0.80, 0.70);
check('MobileNet concrete label rejected', mnConcrete.rejected && mnConcrete.errorCode === 'NON_SOIL_OBJECT', mnConcrete.detectedLabel);

console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
