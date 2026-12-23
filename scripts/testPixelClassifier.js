/**
 * Pixel Analysis Simulation & Classification Unit Tests
 * Tests Computer Vision Multi-Spectral & Texture Analyzer on:
 * 1. Genuine Red Soil image pixels
 * 2. Genuine Black Soil image pixels
 * 3. Tiles / Flooring grid pattern
 * 4. Human face / skin tone
 * 5. Plant leaves / chlorophyll foliage
 * 6. Digital screenshot / document
 * 7. Blurry / out-of-focus image
 * 8. Underexposed / dark image
 */

function rgbToHsv(r, g, b) {
  const rf = r / 255;
  const gf = g / 255;
  const bf = b / 255;
  const max = Math.max(rf, gf, bf);
  const min = Math.min(rf, gf, bf);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;

  if (d !== 0) {
    if (max === rf) {
      h = ((gf - bf) / d + (gf < bf ? 6 : 0)) * 60;
    } else if (max === gf) {
      h = ((bf - rf) / d + 2) * 60;
    } else {
      h = ((rf - gf) / d + 4) * 60;
    }
  }

  return { h, s, v };
}

function computeLaplacianVariance(grayscale, width, height) {
  let sum = 0;
  let sumSq = 0;
  let count = 0;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const center = grayscale[idx];
      const lap =
        grayscale[idx - 1] +
        grayscale[idx + 1] +
        grayscale[idx - width] +
        grayscale[idx + width] -
        4 * center;

      sum += lap;
      sumSq += lap * lap;
      count++;
    }
  }

  if (count === 0) return 0;
  const mean = sum / count;
  return sumSq / count - mean * mean;
}

function computeGridAlignmentRatio(grayscale, width, height) {
  let hvEnergy = 0;
  let totalEnergy = 0;

  for (let y = 1; y < height - 1; y += 2) {
    for (let x = 1; x < width - 1; x += 2) {
      const gx =
        -grayscale[(y - 1) * width + (x - 1)] +
        grayscale[(y - 1) * width + (x + 1)] -
        2 * grayscale[y * width + (x - 1)] +
        2 * grayscale[y * width + (x + 1)] -
        grayscale[(y + 1) * width + (x - 1)] +
        grayscale[(y + 1) * width + (x + 1)];

      const gy =
        -grayscale[(y - 1) * width + (x - 1)] -
        2 * grayscale[(y - 1) * width + x] -
        grayscale[(y - 1) * width + (x + 1)] +
        grayscale[(y + 1) * width + (x - 1)] +
        2 * grayscale[(y + 1) * width + x] +
        grayscale[(y + 1) * width + (x + 1)];

      const mag = Math.sqrt(gx * gx + gy * gy);
      if (mag > 20) {
        totalEnergy += mag;
        const angle = Math.abs(Math.atan2(gy, gx) * (180 / Math.PI));
        if (angle < 15 || angle > 165 || (angle > 75 && angle < 105)) {
          hvEnergy += mag;
        }
      }
    }
  }

  return totalEnergy > 0 ? hvEnergy / totalEnergy : 0;
}

function evaluatePixelBuffer(data, width = 224, height = 224) {
  const totalPixels = width * height;
  const grayscale = new Float32Array(totalPixels);
  let totalLuminance = 0;
  let lumSqSum = 0;

  let greenFoliageCount = 0;
  let humanSkinCount = 0;
  let specularGlossCount = 0;
  let pureWhiteBlackCount = 0;
  let flatGrayCount = 0;

  let redSoilSpectrumCount = 0;
  let blackSoilSpectrumCount = 0;
  let lateriteSoilSpectrumCount = 0;
  let sandySoilSpectrumCount = 0;
  let alluvialSoilSpectrumCount = 0;

  for (let i = 0; i < totalPixels; i++) {
    const idx = i * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];

    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    grayscale[i] = lum;
    totalLuminance += lum;
    lumSqSum += lum * lum;

    const { h, s, v } = rgbToHsv(r, g, b);

    if ((r > 242 && g > 242 && b > 242) || (r < 15 && g < 15 && b < 15)) {
      pureWhiteBlackCount++;
    }

    if ((g > r + 12 && g > b + 12 && h >= 65 && h <= 165 && s > 0.18) || (h >= 75 && h <= 155 && s > 0.25)) {
      greenFoliageCount++;
    }

    if (v > 0.92 && s < 0.10 && lum > 230) {
      specularGlossCount++;
    }

    if (Math.abs(r - g) < 5 && Math.abs(g - b) < 5 && Math.abs(r - b) < 5 && s < 0.06 && v > 0.25 && v < 0.85) {
      flatGrayCount++;
    }

    if (
      r > 95 && g > 40 && b > 20 &&
      Math.max(r, g, b) - Math.min(r, g, b) > 15 &&
      Math.abs(r - g) > 15 && r > g && g > b &&
      h >= 5 && h <= 36 && s >= 0.15 && s <= 0.68
    ) {
      humanSkinCount++;
    }

    const isEarthyBalance = (r >= g || Math.abs(r - g) <= 6) && (g >= b || Math.abs(g - b) <= 6);

    if (h >= 6 && h <= 25 && s >= 0.20 && s <= 0.72 && v >= 0.18 && v <= 0.75 && r > g + 15 && g >= b) {
      redSoilSpectrumCount++;
    } else if (v >= 0.10 && v <= 0.42 && s <= 0.28 && isEarthyBalance && lum <= 100) {
      blackSoilSpectrumCount++;
    } else if (h >= 10 && h <= 28 && s >= 0.24 && s <= 0.65 && v >= 0.22 && v <= 0.68 && r > g + 20) {
      lateriteSoilSpectrumCount++;
    } else if (h >= 30 && h <= 58 && s >= 0.12 && s <= 0.50 && v >= 0.32 && v <= 0.82 && isEarthyBalance) {
      sandySoilSpectrumCount++;
    } else if (h >= 22 && h <= 48 && s >= 0.14 && s <= 0.55 && v >= 0.22 && v <= 0.75 && isEarthyBalance) {
      alluvialSoilSpectrumCount++;
    }
  }

  const meanLuminance = totalLuminance / totalPixels;
  const luminanceStdDev = Math.sqrt(Math.max(0, lumSqSum / totalPixels - meanLuminance * meanLuminance));
  const laplacianVar = computeLaplacianVariance(grayscale, width, height);
  const gridAlignmentRatio = computeGridAlignmentRatio(grayscale, width, height);

  const totalSoilSpectrumCount =
    redSoilSpectrumCount +
    blackSoilSpectrumCount +
    lateriteSoilSpectrumCount +
    sandySoilSpectrumCount +
    alluvialSoilSpectrumCount;

  const soilSpectrumRatio = totalSoilSpectrumCount / totalPixels;
  const greenFoliageRatio = greenFoliageCount / totalPixels;
  const humanSkinRatio = humanSkinCount / totalPixels;
  const specularGlossRatio = specularGlossCount / totalPixels;
  const pureWhiteBlackRatio = pureWhiteBlackCount / totalPixels;
  const flatGrayRatio = flatGrayCount / totalPixels;

  // 1. Exposure (Requirement 5)
  if (meanLuminance < 28) return { isValidSoil: false, errorCode: 'IMAGE_TOO_DARK' };
  if (meanLuminance > 240) return { isValidSoil: false, errorCode: 'IMAGE_OVEREXPOSED' };

  // 2. Blur & Featureless Quality (Requirement 5)
  if (laplacianVar < 14 || (luminanceStdDev < 4.0 && laplacianVar < 15)) {
    return { isValidSoil: false, errorCode: 'IMAGE_BLURRY', laplacianVar, luminanceStdDev };
  }

  // 3. Specific Non-Soil Object Detection (Tiles, Plants, People, Screenshots)
  const isTilePattern = gridAlignmentRatio > 0.60 && (specularGlossRatio > 0.025 || flatGrayRatio > 0.25 || pureWhiteBlackRatio > 0.35);
  if (isTilePattern || (specularGlossRatio > 0.08 && gridAlignmentRatio > 0.50)) {
    return { isValidSoil: false, errorCode: 'TILES_OR_FLOOR_DETECTED' };
  }

  if (greenFoliageRatio > 0.20) return { isValidSoil: false, errorCode: 'PLANT_OR_FOLIAGE_DETECTED' };
  if (humanSkinRatio > 0.30) return { isValidSoil: false, errorCode: 'PERSON_OR_SKIN_DETECTED' };
  if (pureWhiteBlackRatio > 0.45) return { isValidSoil: false, errorCode: 'SCREENSHOT_OR_DOCUMENT_DETECTED' };

  // 4. Munsell Mineral Soil Spectrum
  if (soilSpectrumRatio < 0.55) return { isValidSoil: false, errorCode: 'INSUFFICIENT_SOIL_SPECTRUM', soilSpectrumRatio };

  return {
    isValidSoil: true,
    soilType: redSoilSpectrumCount > blackSoilSpectrumCount ? 'Red Soil' : 'Black Soil',
    laplacianVar,
    luminanceStdDev
  };
}

console.log('--- RUNNING CV PIXEL ALGORITHM TESTS ---');

const W = 224, H = 224;

// 1. Genuine Red Soil simulation: earthy variation with crumb granules
const redSoilData = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    // Granular soil aggregate crumb texture
    const crumb = ((x * 17 + y * 31) % 23) - 11;
    const clod = Math.sin(x * 0.2) * 10 + Math.cos(y * 0.2) * 10;
    const delta = crumb + clod;
    redSoilData[idx] = Math.max(0, Math.min(255, 155 + delta)); // R
    redSoilData[idx + 1] = Math.max(0, Math.min(255, 80 + delta * 0.5)); // G
    redSoilData[idx + 2] = Math.max(0, Math.min(255, 45 + delta * 0.3)); // B
    redSoilData[idx + 3] = 255;
  }
}
const redRes = evaluatePixelBuffer(redSoilData, W, H);
console.log('1. Genuine Red Soil:', redRes.isValidSoil ? '✅ VALID SOIL' : `❌ REJECTED: ${JSON.stringify(redRes)}`);

// 2. Green Plant / Leaves: G dominant (R: 35, G: 160, B: 30)
const plantData = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < W * H * 4; i += 4) {
  plantData[i] = 35 + (i % 20);
  plantData[i + 1] = 160 + (i % 30);
  plantData[i + 2] = 30 + (i % 15);
  plantData[i + 3] = 255;
}
const plantRes = evaluatePixelBuffer(plantData, W, H);
console.log('2. Plant/Foliage Image:', !plantRes.isValidSoil && plantRes.errorCode === 'PLANT_OR_FOLIAGE_DETECTED' ? '✅ REJECTED AS PLANT' : `❌ FAILED: ${JSON.stringify(plantRes)}`);

// 3. Tile / Ceramic Floor: White tile with grid grout lines and specular gloss
const tileData = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const isGridLine = (x % 32 === 0) || (y % 32 === 0);
    if (isGridLine) {
      tileData[idx] = 40;
      tileData[idx + 1] = 40;
      tileData[idx + 2] = 40;
    } else {
      const isGloss = (x % 32 < 6 && y % 32 < 6);
      if (isGloss) {
        tileData[idx] = 245;
        tileData[idx + 1] = 245;
        tileData[idx + 2] = 245;
      } else {
        tileData[idx] = 180;
        tileData[idx + 1] = 180;
        tileData[idx + 2] = 180;
      }
    }
    tileData[idx + 3] = 255;
  }
}
const tileRes = evaluatePixelBuffer(tileData, W, H);
console.log('3. Tiles / Floor Pattern:', !tileRes.isValidSoil && (tileRes.errorCode === 'TILES_OR_FLOOR_DETECTED' || tileRes.errorCode === 'INSUFFICIENT_SOIL_SPECTRUM') ? '✅ REJECTED AS TILES/FLOOR' : `❌ FAILED: ${JSON.stringify(tileRes)}`);

// 4. Human Portrait / Face: Skin tone (R: 210, G: 160, B: 130)
const skinData = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < W * H * 4; i += 4) {
  skinData[i] = 210 + (i % 10);
  skinData[i + 1] = 160 + (i % 10);
  skinData[i + 2] = 130 + (i % 10);
  skinData[i + 3] = 255;
}
const skinRes = evaluatePixelBuffer(skinData, W, H);
console.log('4. Person / Skin Image:', !skinRes.isValidSoil && (skinRes.errorCode === 'PERSON_OR_SKIN_DETECTED' || skinRes.errorCode === 'INSUFFICIENT_SOIL_SPECTRUM') ? '✅ REJECTED AS PERSON/SKIN' : `❌ FAILED: ${JSON.stringify(skinRes)}`);

// 5. Screenshot / Document: Pure white background with black text
const docData = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const isText = (y % 16 === 0 && x % 4 === 0);
    const val = isText ? 10 : 250;
    docData[idx] = val;
    docData[idx + 1] = val;
    docData[idx + 2] = val;
    docData[idx + 3] = 255;
  }
}
const docRes = evaluatePixelBuffer(docData, W, H);
console.log('5. Screenshot / Document:', !docRes.isValidSoil && (docRes.errorCode === 'SCREENSHOT_OR_DOCUMENT_DETECTED' || docRes.errorCode === 'IMAGE_OVEREXPOSED') ? '✅ REJECTED AS SCREENSHOT' : `❌ FAILED: ${JSON.stringify(docRes)}`);

// 6. Blurry Image: Uniform flat brown without texture/edges
const blurData = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < W * H * 4; i += 4) {
  blurData[i] = 130;
  blurData[i + 1] = 85;
  blurData[i + 2] = 55;
  blurData[i + 3] = 255;
}
const blurRes = evaluatePixelBuffer(blurData, W, H);
console.log('6. Blurry / Featureless Image:', !blurRes.isValidSoil && blurRes.errorCode === 'IMAGE_BLURRY' ? '✅ REJECTED AS BLURRY' : `❌ FAILED: ${JSON.stringify(blurRes)}`);

// 7. Dark Image: Underexposed (mean lum < 30)
const darkData = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < W * H * 4; i += 4) {
  darkData[i] = 15;
  darkData[i + 1] = 10;
  darkData[i + 2] = 5;
  darkData[i + 3] = 255;
}
const darkRes = evaluatePixelBuffer(darkData, W, H);
console.log('7. Dark / Underexposed Image:', !darkRes.isValidSoil && darkRes.errorCode === 'IMAGE_TOO_DARK' ? '✅ REJECTED AS TOO DARK' : `❌ FAILED: ${JSON.stringify(darkRes)}`);
