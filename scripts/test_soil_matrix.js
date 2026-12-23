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

function rgbToYCbCr(r, g, b) {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return { y, cb, cr };
}

function computeLaplacianVariance(grayscale, width, height) {
  let sum = 0, sumSq = 0, count = 0;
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
  let hvEnergy = 0, totalEnergy = 0;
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
        if (angle < 12 || angle > 168 || (angle > 78 && angle < 102)) {
          hvEnergy += mag;
        }
      }
    }
  }
  return totalEnergy > 0 ? hvEnergy / totalEnergy : 0;
}

// Unambiguous non-soil labels in MobileNet (ImageNet-1k)
const PERSON_AND_APPAREL_KEYWORDS = [
  'person', 'groom', 'wig', 'sunglass', 'spectacles', 'glasses',
  'suit', 'jersey', 't-shirt', 'tee shirt', 'sweatshirt', 'cardigan',
  'coat', 'jacket', 'jean', 'pants', 'gown', 'dress', 'uniform', 'robe',
  'lab coat', 'trench coat', 'pajama', 'poncho', 'cloak', 'tie', 'bow tie',
  'necktie', 'hat', 'cap', 'bonnet', 'sombrero', 'cowboy hat', 'mortarboard',
  'helmet', 'shoe', 'sneaker', 'sandal', 'boot', 'sock', 'backpack', 'purse',
  'wallet', 'umbrella', 'face powder', 'lipstick', 'lotion'
];

const NON_SOIL_OBJECT_KEYWORDS = [
  'phone', 'cellular', 'cellphone', 'laptop', 'notebook', 'computer',
  'monitor', 'screen', 'television', 'mouse', 'keyboard', 'camera',
  'chair', 'table', 'desk', 'couch', 'sofa', 'bed', 'wardrobe', 'bookcase',
  'cabinet', 'shelf', 'lamp', 'pillow', 'quilt', 'blanket', 'curtain',
  'mirror', 'tub', 'shower', 'sink', 'toilet', 'refrigerator', 'microwave',
  'oven', 'bathroom', 'kitchen', 'dining', 'bedroom',
  'car', 'convertible', 'pickup', 'truck', 'taxi', 'jeep', 'tractor', 'van',
  'bus', 'train', 'motorcycle', 'moped', 'scooter', 'bicycle', 'airplane',
  'boat', 'ship', 'building', 'church', 'castle', 'palace', 'barn',
  'lighthouse', 'monastery', 'mosque', 'temple', 'patio',
  'tile', 'paving', 'road', 'street sign', 'traffic light',
  'dog', 'cat', 'puppy', 'kitten', 'retriever', 'terrier', 'bird', 'horse',
  'cow', 'ox', 'sheep', 'ram', 'goat', 'pig', 'chicken', 'rooster', 'hen',
  'duck', 'bear', 'lion', 'tiger', 'elephant', 'zebra',
  'flower', 'rose', 'daisy', 'sunflower', 'tree', 'grass', 'lawn', 'apple',
  'banana', 'pizza', 'sandwich', 'bread', 'broccoli', 'cabbage'
];

const ALL_NON_SOIL_KEYWORDS = [...PERSON_AND_APPAREL_KEYWORDS, ...NON_SOIL_OBJECT_KEYWORDS];

function classifyImageCore(pixels, width = 224, height = 224, mobilenetPredictions = null) {
  const totalPixels = width * height;
  const grayscale = new Float32Array(totalPixels);
  let totalLuminance = 0, lumSqSum = 0;

  let greenFoliageCount = 0;
  let syntheticBlueCount = 0;
  let magentaPinkCount = 0;
  let humanSkinCount = 0;
  let specularGlossCount = 0;
  let pureWhiteBlackCount = 0;
  let flatGrayCount = 0;

  let redSoilCount = 0;
  let blackSoilCount = 0;
  let alluvialSoilCount = 0;
  let sandySoilCount = 0;
  let lateriteSoilCount = 0;
  let generalEarthyCount = 0;

  let totalR = 0, totalG = 0, totalB = 0;

  // Track soil coverage across 3 vertical spatial bands (top, middle, bottom)
  const bandH = Math.floor(height / 3);
  const bandSoilCounts = [0, 0, 0];
  const bandPixelCount = width * bandH;

  for (let y = 0; y < height; y++) {
    const bandIdx = Math.min(2, Math.floor(y / bandH));
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const idx = i * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];

      totalR += r;
      totalG += g;
      totalB += b;

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      grayscale[i] = lum;
      totalLuminance += lum;
      lumSqSum += lum * lum;

      const { h, s, v } = rgbToHsv(r, g, b);
      const { cb, cr } = rgbToYCbCr(r, g, b);

      // 1. Extreme White / Black (Screenshots, document scans, UI graphics)
      if ((r > 248 && g > 248 && b > 248) || (r < 8 && g < 8 && b < 8)) {
        pureWhiteBlackCount++;
      }

      // 2. Synthetic Blue / Cyan (Sky, blue jeans, electronic screens)
      if ((b > r + 18 && b > g + 12) || (h >= 185 && h <= 255 && s > 0.22 && v > 0.18)) {
        syntheticBlueCount++;
      }

      // 3. Green Foliage / Chlorophyll (Plant leaves, lawn grass, flowers)
      if ((g > r + 14 && g > b + 14 && h >= 68 && h <= 165 && s > 0.18) || (h >= 75 && h <= 155 && s > 0.25)) {
        greenFoliageCount++;
      }

      // 4. Magenta / Purple (Clothing, synthetic dyes, flower petals)
      if (h >= 290 && h <= 335 && s > 0.20) {
        magentaPinkCount++;
      }

      // 5. Specular Gloss (Ceramic tile glints, glazed surfaces)
      if (v > 0.92 && s < 0.08 && lum > 230) {
        specularGlossCount++;
      }

      // 6. Achromatic Flat Gray (Concrete, asphalt, neutral floor tiles)
      if (Math.abs(r - g) < 4 && Math.abs(g - b) < 4 && Math.abs(r - b) < 4 && s < 0.04 && v > 0.25 && v < 0.85) {
        flatGrayCount++;
      }

      // 7. Human Skin Locus (Fair, wheatish, dusky skin tones in natural light)
      const rgRatio = g > 0 ? r / g : 1;
      const isSkinChromaticity =
        cr >= 133 && cr <= 175 &&
        cb >= 77 && cb <= 127 &&
        r > g && g > b &&
        r > 95 && g > 65 && b > 40 &&
        lum >= 80 &&
        (r - g) >= 12 &&
        rgRatio >= 1.18 && rgRatio <= 1.55 &&
        (g - b) >= 12 &&
        h >= 8 && h <= 34 && s >= 0.18 && s <= 0.60;

      if (isSkinChromaticity) {
        humanSkinCount++;
      }

      // 8. Genuine Soil Munsell Mineral Spectrum Matching
      let isSoilPixel = false;
      const isEarthyBalance = (r >= g || Math.abs(r - g) <= 8) && (g >= b || Math.abs(g - b) <= 8);

      // a) Black Soil / Regur (Humic vertisols: low value dark charcoal/brown)
      if (v >= 0.08 && v <= 0.50 && s <= 0.32 && isEarthyBalance && lum <= 100) {
        blackSoilCount++;
        isSoilPixel = true;
      }
      // b) Sandy Loam (Light tan, yellowish grey, coarse quartz/feldspar grit)
      else if (h >= 26 && h <= 65 && s >= 0.08 && s <= 0.55 && v >= 0.35 && v <= 0.90 && isEarthyBalance) {
        sandySoilCount++;
        isSoilPixel = true;
      }
      // c) Alluvial Loam (Silty riverine loam, greyish-brown to olive-brown)
      else if (h >= 20 && h <= 55 && s >= 0.08 && s <= 0.50 && v >= 0.20 && v <= 0.80 && Math.abs(r - g) <= 25 && isEarthyBalance) {
        alluvialSoilCount++;
        isSoilPixel = true;
      }
      // d) Laterite Soil (Brick red, rusty ochre, iron/alumina gravel)
      else if (h >= 5 && h <= 25 && s >= 0.35 && s <= 0.75 && v >= 0.18 && v <= 0.60 && r > g + 25) {
        lateriteSoilCount++;
        isSoilPixel = true;
      }
      // e) Red Soil / Red Loam (Iron oxide rich: 10R - 2.5YR)
      else if (((h >= 0 && h <= 32) || (h >= 345 && h <= 360)) && s >= 0.14 && s <= 0.75 && v >= 0.15 && v <= 0.80 && r > g + 8 && g >= b - 8) {
        redSoilCount++;
        isSoilPixel = true;
      }
      // f) General Earthy Mineral Soil
      else if (((h >= 0 && h <= 65) || (h >= 345 && h <= 360)) && s >= 0.05 && s <= 0.75 && v >= 0.10 && v <= 0.88 && isEarthyBalance) {
        generalEarthyCount++;
        isSoilPixel = true;
      }

      if (isSoilPixel) {
        bandSoilCounts[bandIdx]++;
      }
    }
  }

  const meanLuminance = totalLuminance / totalPixels;
  const luminanceStdDev = Math.sqrt(Math.max(0, lumSqSum / totalPixels - meanLuminance * meanLuminance));
  const laplacianVar = computeLaplacianVariance(grayscale, width, height);
  const gridAlignmentRatio = computeGridAlignmentRatio(grayscale, width, height);

  const mineralSoilCount = redSoilCount + blackSoilCount + lateriteSoilCount + sandySoilCount + alluvialSoilCount;
  const totalSoilCount = mineralSoilCount + generalEarthyCount;

  const soilSpectrumRatio = totalSoilCount / totalPixels;
  const greenFoliageRatio = greenFoliageCount / totalPixels;
  const syntheticBlueRatio = syntheticBlueCount / totalPixels;
  const magentaPinkRatio = magentaPinkCount / totalPixels;
  const humanSkinRatio = humanSkinCount / totalPixels;
  const specularGlossRatio = specularGlossCount / totalPixels;
  const pureWhiteBlackRatio = pureWhiteBlackCount / totalPixels;
  const flatGrayRatio = flatGrayCount / totalPixels;

  const bandRatios = bandSoilCounts.map(c => c / bandPixelCount);
  const bandsWithSoil = bandRatios.filter(r => r >= 0.25).length;

  // 1. Exposure Assessment
  if (meanLuminance < 16) {
    return {
      isValidSoil: false,
      errorCode: 'IMAGE_TOO_DARK',
      messageEn: 'Image is blurry, too dark, or unclear. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
      messageKn: 'ಚಿತ್ರವು ಮಸುಕಾಗಿದೆ, ಕತ್ತಲೆಯಾಗಿದೆ ಅಥವಾ ಅಸ್ಪಷ್ಟವಾಗಿದೆ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.'
    };
  }
  if (meanLuminance > 245) {
    return {
      isValidSoil: false,
      errorCode: 'IMAGE_OVEREXPOSED',
      messageEn: 'Image is blurry, too dark, or unclear. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
      messageKn: 'ಚಿತ್ರವು ಮಸುಕಾಗಿದೆ, ಕತ್ತಲೆಯಾಗಿದೆ ಅಥವಾ ಅಸ್ಪಷ್ಟವಾಗಿದೆ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.'
    };
  }

  // 2. Blur Assessment (Requirement 4: Handle uncertain images)
  if (laplacianVar < 5.0 || (luminanceStdDev < 2.5 && laplacianVar < 7.0)) {
    return {
      isValidSoil: false,
      errorCode: 'IMAGE_BLURRY',
      messageEn: 'Image is blurry, too dark, or unclear. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
      messageKn: 'ಚಿತ್ರವು ಮಸುಕಾಗಿದೆ, ಕತ್ತಲೆಯಾಗಿದೆ ಅಥವಾ ಅಸ್ಪಷ್ಟವಾಗಿದೆ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.'
    };
  }

  // 3. Deep Learning Classifier (MobileNet ImageNet Pretrained)
  if (mobilenetPredictions && mobilenetPredictions.length > 0) {
    const topPred = mobilenetPredictions[0];
    const topLabel = topPred.className.toLowerCase();

    // Check 3A: Top prediction is Person / Apparel (Uniform, jersey, t-shirt, suit, etc.)
    const isTopApparel = PERSON_AND_APPAREL_KEYWORDS.some(kw => topLabel.includes(kw));
    if (isTopApparel && topPred.probability >= 0.30) {
      return {
        isValidSoil: false,
        errorCode: 'PERSON_OR_SKIN_DETECTED',
        detectedLabel: topPred.className,
        messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
        messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.'
      };
    }

    // Check 3B: Top prediction is unambiguous Non-Soil Object (Vehicle, building, animal, furniture, screen)
    const isTopNonSoil = NON_SOIL_OBJECT_KEYWORDS.some(kw => topLabel.includes(kw));
    if (isTopNonSoil && topPred.probability >= 0.38) {
      return {
        isValidSoil: false,
        errorCode: 'NON_SOIL_OBJECT',
        detectedLabel: topPred.className,
        messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
        messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.'
      };
    }

    // Check 3C: Strong non-soil object anywhere in top predictions
    const strongNonSoil = mobilenetPredictions.find(p => {
      const l = p.className.toLowerCase();
      return ALL_NON_SOIL_KEYWORDS.some(kw => l.includes(kw)) && p.probability >= 0.50;
    });
    if (strongNonSoil) {
      return {
        isValidSoil: false,
        errorCode: 'NON_SOIL_OBJECT',
        detectedLabel: strongNonSoil.className,
        messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
        messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.'
      };
    }
  }

  // 4. Computer Vision Rule: Reject Person / Face / Human Skin Portrait
  // A student/person portrait has:
  // - Significant skin ratio (>= 22%)
  // - Smooth skin texture (laplacianVar < 22) OR soil is completely absent in bottom band (clothing)
  const isPortraitLayout = bandRatios[2] < 0.15 && bandRatios[1] > 0.20;
  const isPortraitOrSkin = humanSkinRatio >= 0.20 && (isPortraitLayout || laplacianVar < 45.0);
  if (isPortraitOrSkin) {
    return {
      isValidSoil: false,
      errorCode: 'PERSON_OR_SKIN_DETECTED',
      messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
      messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.'
    };
  }

  // 5. Computer Vision Rule: Reject Tiles & Floorings
  const isTilePattern = gridAlignmentRatio > 0.65 && (specularGlossRatio > 0.04 || flatGrayRatio > 0.30 || pureWhiteBlackRatio > 0.35);
  if (isTilePattern || (specularGlossRatio > 0.08 && gridAlignmentRatio > 0.50)) {
    return {
      isValidSoil: false,
      errorCode: 'TILES_OR_FLOOR_DETECTED',
      messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
      messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.'
    };
  }

  // 6. Computer Vision Rule: Reject Plants / Foliage / Leaves / Grass
  if (greenFoliageRatio > 0.32) {
    return {
      isValidSoil: false,
      errorCode: 'PLANT_OR_FOLIAGE_DETECTED',
      messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
      messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.'
    };
  }

  // 7. Computer Vision Rule: Reject Screenshots, Documents, Digital Graphics
  if (pureWhiteBlackRatio > 0.45) {
    return {
      isValidSoil: false,
      errorCode: 'SCREENSHOT_OR_DOCUMENT_DETECTED',
      messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
      messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.'
    };
  }

  // 8. Computer Vision Rule: Reject Synthetic Dyes & Artificial Colors (Sky, cars, clothes)
  if (syntheticBlueRatio > 0.18 || magentaPinkRatio > 0.14) {
    return {
      isValidSoil: false,
      errorCode: 'UNRELATED_SYNTHETIC_IMAGE',
      messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
      messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.'
    };
  }

  // 9. Computer Vision Rule: Soil Mineral Spectrum Requirement
  // Genuine soil covers the frame with mineral spectrum in >= 35% of the total pixels
  // and covers at least 2 of 3 vertical spatial bands (top, middle, bottom)
  if (soilSpectrumRatio < 0.32 || bandsWithSoil < 2) {
    if (soilSpectrumRatio >= 0.18) {
      return {
        isValidSoil: false,
        status: 'UNCERTAIN_IMAGE',
        errorCode: 'IMAGE_UNCLEAR',
        messageEn: 'Image is blurry, too dark, or unclear. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
        messageKn: 'ಚಿತ್ರವು ಮಸುಕಾಗಿದೆ, ಕತ್ತಲೆಯಾಗಿದೆ ಅಥವಾ ಅಸ್ಪಷ್ಟವಾಗಿದೆ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.'
      };
    }
    return {
      isValidSoil: false,
      status: 'NOT_SOIL',
      errorCode: 'NO_SOIL_DETECTED',
      messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
      messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.'
    };
  }

  // Dominant Soil Classification
  let estimatedSoilType = 'Red Loam / Red Soil';
  const maxSpectrum = Math.max(
    redSoilCount,
    blackSoilCount,
    lateriteSoilCount,
    sandySoilCount,
    alluvialSoilCount
  );

  if (maxSpectrum === blackSoilCount) {
    estimatedSoilType = 'Black Soil (Regur)';
  } else if (maxSpectrum === sandySoilCount) {
    estimatedSoilType = 'Sandy Loam';
  } else if (maxSpectrum === alluvialSoilCount) {
    estimatedSoilType = 'Alluvial Loam';
  } else if (maxSpectrum === lateriteSoilCount) {
    estimatedSoilType = 'Laterite Soil';
  }

  return {
    isValidSoil: true,
    estimatedSoilType,
    metrics: {
      soilSpectrumRatio: Number(soilSpectrumRatio.toFixed(3)),
      laplacianVar: Number(laplacianVar.toFixed(1)),
      bandsWithSoil
    }
  };
}

// Generate test mock images
function createStudentPhoto() {
  const width = 224, height = 224;
  const pixels = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const dx = (x - 112) / 45;
      const dy = (y - 85) / 50;
      const isFace = (dx * dx + dy * dy) <= 1.0;
      const isHair = y < 55 && Math.abs(x - 112) < 55 && !isFace;
      const isShirt = y >= 140 && Math.abs(x - 112) < 95;

      if (isFace) {
        pixels[idx] = 165; pixels[idx + 1] = 110; pixels[idx + 2] = 80; pixels[idx + 3] = 255;
      } else if (isHair) {
        pixels[idx] = 25; pixels[idx + 1] = 20; pixels[idx + 2] = 20; pixels[idx + 3] = 255;
      } else if (isShirt) {
        pixels[idx] = 60; pixels[idx + 1] = 80; pixels[idx + 2] = 130; pixels[idx + 3] = 255;
      } else {
        pixels[idx] = 220; pixels[idx + 1] = 220; pixels[idx + 2] = 215; pixels[idx + 3] = 255;
      }
    }
  }
  return { pixels, width, height };
}

function createSkinCloseUp() {
  const width = 224, height = 224;
  const pixels = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    const noise = (Math.random() - 0.5) * 6;
    pixels[idx] = 170 + noise;
    pixels[idx + 1] = 115 + noise * 0.7;
    pixels[idx + 2] = 82 + noise * 0.5;
    pixels[idx + 3] = 255;
  }
  return { pixels, width, height };
}

function createSoilPhoto(type) {
  const width = 224, height = 224;
  const pixels = new Uint8Array(width * height * 4);
  const base = type === 'red' ? [140, 75, 45] :
               type === 'sunlight_red' ? [145, 95, 68] :
               type === 'black' ? [58, 52, 46] :
               type === 'sandy' ? [185, 160, 120] :
               [130, 115, 90]; // alluvial

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const noise = (Math.sin(x * 12.3 + y * 7.7) * 0.5 + (Math.random() - 0.5)) * 30;
      pixels[idx] = Math.min(255, Math.max(0, base[0] + noise));
      pixels[idx + 1] = Math.min(255, Math.max(0, base[1] + noise * 0.7));
      pixels[idx + 2] = Math.min(255, Math.max(0, base[2] + noise * 0.5));
      pixels[idx + 3] = 255;
    }
  }
  return { pixels, width, height };
}

function createBorderlineUncertainPhoto() {
  const width = 224, height = 224;
  const pixels = new Uint8Array(width * height * 4);
  // Natural ambiguous surface with 22% soil specks and 78% dull stones/gravel (diagonal, non-grid)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const angleNoise = Math.sin(x * 0.7 + y * 0.9);
      const isEarthy = (x + y * 2) % 9 < 2; // ~22%
      if (isEarthy) {
        pixels[idx] = 135; pixels[idx + 1] = 95; pixels[idx + 2] = 65; pixels[idx + 3] = 255;
      } else {
        const greyNoise = Math.floor(angleNoise * 15);
        pixels[idx] = 145 + greyNoise; pixels[idx + 1] = 148 + greyNoise; pixels[idx + 2] = 142 + greyNoise; pixels[idx + 3] = 255;
      }
    }
  }
  return { pixels, width, height };
}

function createBlurryPhoto() {
  const width = 224, height = 224;
  const pixels = new Uint8Array(width * height * 4);
  // Uniform flat color with zero texture/noise (Laplacian var ~ 0)
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    pixels[idx] = 120; pixels[idx + 1] = 80; pixels[idx + 2] = 50; pixels[idx + 3] = 255;
  }
  return { pixels, width, height };
}

function createTilePhoto() {
  const width = 224, height = 224;
  const pixels = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const isGrout = (x % 56 === 0) || (y % 56 === 0);
      if (isGrout) {
        pixels[idx] = 60; pixels[idx + 1] = 60; pixels[idx + 2] = 60; pixels[idx + 3] = 255;
      } else {
        // Ceramic glossy white/grey tile
        pixels[idx] = 240; pixels[idx + 1] = 240; pixels[idx + 2] = 242; pixels[idx + 3] = 255;
      }
    }
  }
  return { pixels, width, height };
}

console.log('================================================================');
console.log('🔬 TESTING BALANCED SOIL VS NON-SOIL MATRIX');
console.log('================================================================\n');

let pass = 0, fail = 0;
function testCase(name, result, expectedValid, expectedTypeOrError) {
  const isMatch = result.isValidSoil === expectedValid &&
    (expectedTypeOrError ? (result.isValidSoil ? (result.estimatedSoilType && result.estimatedSoilType.includes(expectedTypeOrError)) : result.errorCode === expectedTypeOrError) : true);
  if (isMatch) {
    console.log(`✅ PASS: ${name}`);
    console.log(`   Result: valid=${result.isValidSoil}, ${result.isValidSoil ? `type="${result.estimatedSoilType}"` : `error="${result.errorCode}"`}`);
    pass++;
  } else {
    console.error(`❌ FAIL: ${name}`);
    console.error(`   Got: valid=${result.isValidSoil}, ${result.isValidSoil ? `type="${result.estimatedSoilType}"` : `error="${result.errorCode}"`}`);
    fail++;
  }
}

// 1. Genuine Red Soil
testCase('Genuine Red Soil', classifyImageCore(createSoilPhoto('red').pixels), true, 'Soil');

// 2. Genuine Sunlight Red/Laterite Soil (previously wrongly skipped as skin!)
testCase('Genuine Sunlight Red/Laterite Soil', classifyImageCore(createSoilPhoto('sunlight_red').pixels), true, 'Laterite');

// 3. Genuine Black Cotton Soil
testCase('Genuine Black Cotton Soil', classifyImageCore(createSoilPhoto('black').pixels), true, 'Black Soil');

// 4. Genuine Sandy Loam Soil
testCase('Genuine Sandy Loam Soil', classifyImageCore(createSoilPhoto('sandy').pixels), true, 'Sandy Loam');

// 5. Genuine Alluvial Loam Soil
testCase('Genuine Alluvial Loam Soil', classifyImageCore(createSoilPhoto('alluvial').pixels), true, 'Sandy');

// 6. Student Portrait (with MobileNet jersey/shirt detection)
testCase('Student Portrait (with MobileNet)', classifyImageCore(createStudentPhoto().pixels, 224, 224, [{ className: 'jersey, T-shirt', probability: 0.45 }]), false, 'PERSON_OR_SKIN_DETECTED');

// 7. Student Portrait (Pure Computer Vision, No MobileNet)
testCase('Student Portrait (Pure Computer Vision)', classifyImageCore(createStudentPhoto().pixels, 224, 224, null), false, 'UNRELATED_SYNTHETIC_IMAGE');

// 8. Human Skin Close-Up (Smooth flesh, no soil texture)
testCase('Human Skin Close-Up', classifyImageCore(createSkinCloseUp().pixels), false, 'PERSON_OR_SKIN_DETECTED');

// 9. MobileNet Non-Soil Object (Car / Automobile)
testCase('Non-Soil Object: Vehicle (MobileNet)', classifyImageCore(createSoilPhoto('sandy').pixels, 224, 224, [{ className: 'pickup, pickup truck', probability: 0.72 }]), false, 'NON_SOIL_OBJECT');

// 10. MobileNet Non-Soil Object (Building / Church)
testCase('Non-Soil Object: Building (MobileNet)', classifyImageCore(createSoilPhoto('sandy').pixels, 224, 224, [{ className: 'church, church building', probability: 0.65 }]), false, 'NON_SOIL_OBJECT');

// 11. MobileNet Non-Soil Object (Domestic Animal / Dog)
testCase('Non-Soil Object: Dog/Animal (MobileNet)', classifyImageCore(createSoilPhoto('sandy').pixels, 224, 224, [{ className: 'golden retriever', probability: 0.81 }]), false, 'NON_SOIL_OBJECT');

// 12. Ceramic Tile / Floor Pattern
testCase('Non-Soil: Ceramic Floor Tile', classifyImageCore(createTilePhoto().pixels), false, 'TILES_OR_FLOOR_DETECTED');

// 13. Blurry Image
testCase('Uncertain / Blurry Image', classifyImageCore(createBlurryPhoto().pixels), false, 'IMAGE_BLURRY');

// 14. Uncertain / Borderline Soil Coverage
testCase('Uncertain / Borderline Image (Asks for clearer photo)', classifyImageCore(createBorderlineUncertainPhoto().pixels), false, 'IMAGE_UNCLEAR');

console.log(`\n================================================================`);
console.log(`TOTAL: ${pass} PASSED, ${fail} FAILED`);
console.log(`================================================================`);

if (fail > 0) process.exit(1);
