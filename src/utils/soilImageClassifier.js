/**
 * Genuine Soil Image Classifier & Multi-Spectral Validation Engine
 *
 * Dual-layer client-side image classification pipeline:
 * 1. Deep Learning Object Gate (MobileNet v2 ImageNet Pretrained Model):
 *    - Word-boundary keyword matching (avoids substring false positives)
 *    - Expanded brown/tan/dark non-soil categories (wood, cardboard, food, animals, bricks, utensils, etc.)
 *    - Aggregate non-soil probability check (catches split confidence across similar ImageNet labels)
 * 2. Computer Vision Multi-Spectral Munsell Mineral & Texture Analyzer:
 *    - Discrete Laplacian Variance & Micro-Texture Roughness (separates granular soil from smooth skin/walls/cardboard)
 *    - Directional Gradient Grid & Anisotropy Analysis (rejects glossy AND matte tiles, bricks, wood planks)
 *    - Luminance & Dynamic Range Exposure Checks (supports shadowed wet black cotton/regur soil)
 *    - Human Skin Locus combined with Smoothness (rejects close-up faces/hands without rejecting red loam)
 *    - Chlorophyll / Foliage & Synthetic Color Rejection (plants, sky, screens, documents)
 *    - Munsell Soil Spectrum Matching (Red, Black/Regur, Laterite, Alluvial, Sandy) with shadow-safe priority
 */

let mobilenetModelInstance = null;
let modelLoadingPromise = null;

/**
 * Lazy-load MobileNet v2 ImageNet classification model with safe timeout.
 */
export async function getMobileNetModel() {
  if (mobilenetModelInstance) return mobilenetModelInstance;
  if (modelLoadingPromise) return modelLoadingPromise;

  modelLoadingPromise = (async () => {
    let timer = null;
    try {
      const tf = await import('@tensorflow/tfjs');
      await tf.ready();
      const mobilenet = await import('@tensorflow-models/mobilenet');
      const loadPromise = mobilenet.load({ version: 2, alpha: 1.0 });
      const loadedModel = await Promise.race([
        loadPromise,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('MobileNet load timeout')), 15000);
        })
      ]);
      mobilenetModelInstance = loadedModel;
      return mobilenetModelInstance;
    } catch (err) {
      console.warn('MobileNet dynamic load note (using CV spectral/texture model):', err?.message || err);
      return null;
    } finally {
      if (timer) clearTimeout(timer);
      modelLoadingPromise = null;
    }
  })();

  return modelLoadingPromise;
}

/**
 * Load image source into an offscreen HTML Canvas with normalized 224x224 center crop.
 */
export function loadImageToCanvas(imageSource, targetSize = 224) {
  return new Promise((resolve, reject) => {
    let objectUrl = null;
    const img = new Image();

    if (typeof imageSource === 'string' && (imageSource.startsWith('http://') || imageSource.startsWith('https://'))) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      try {
        if (objectUrl) {
          URL.revokeObjectURL(objectUrl);
        }
        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        const naturalW = img.naturalWidth || img.width || targetSize;
        const naturalH = img.naturalHeight || img.height || targetSize;
        const minDim = Math.min(naturalW, naturalH);
        const sx = (naturalW - minDim) / 2;
        const sy = (naturalH - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, targetSize, targetSize);

        const imageData = ctx.getImageData(0, 0, targetSize, targetSize);
        resolve({
          img,
          canvas,
          ctx,
          imageData,
          width: targetSize,
          height: targetSize,
          naturalWidth: naturalW,
          naturalHeight: naturalH
        });
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
      reject(new Error('Failed to load image for validation.'));
    };

    if (typeof imageSource === 'string') {
      img.src = imageSource;
    } else if (imageSource instanceof Blob || imageSource instanceof File) {
      objectUrl = URL.createObjectURL(imageSource);
      img.src = objectUrl;
    } else {
      reject(new Error('Unsupported image source format.'));
    }
  });
}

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
  let sum = 0;
  let sumSq = 0;
  let count = 0;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const lap =
        grayscale[idx - 1] +
        grayscale[idx + 1] +
        grayscale[idx - width] +
        grayscale[idx + width] -
        4 * grayscale[idx];
      sum += lap;
      sumSq += lap * lap;
      count++;
    }
  }

  if (count === 0) return 0;
  const mean = sum / count;
  return Math.max(0, sumSq / count - mean * mean);
}

/**
 * Computes Sobel directional gradient metrics:
 * - hvAlignmentRatio: fraction of strong edges aligned horizontally/vertically (tiles, bricks, planks, UI)
 * - hDominanceRatio: horizontal vs vertical energy imbalance (wood planks / blinds / lined paper)
 * - strongEdgeDensity: proportion of pixels with strong gradient edges
 */
function computeGradientMetrics(grayscale, width, height) {
  let hvEnergy = 0;
  let hEnergy = 0;
  let vEnergy = 0;
  let totalEnergy = 0;
  let strongEdgeCount = 0;
  let sumAbsDx = 0;
  let sumAbsDy = 0;
  let sampled = 0;

  for (let y = 1; y < height - 1; y += 2) {
    for (let x = 1; x < width - 1; x += 2) {
      sampled++;
      const idx = y * width + x;
      sumAbsDx += Math.abs(grayscale[idx + 1] - grayscale[idx]);
      sumAbsDy += Math.abs(grayscale[idx + width] - grayscale[idx]);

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
      if (mag > 22) {
        strongEdgeCount++;
        totalEnergy += mag;
        hEnergy += Math.abs(gy);
        vEnergy += Math.abs(gx);
        const angle = Math.abs(Math.atan2(gy, gx) * (180 / Math.PI));
        if (angle < 14 || angle > 166 || (angle > 76 && angle < 104)) {
          hvEnergy += mag;
        }
      }
    }
  }

  const hvAlignmentRatio = totalEnergy > 0 ? hvEnergy / totalEnergy : 0;
  const maxDir = Math.max(hEnergy, vEnergy);
  const minDir = Math.min(hEnergy, vEnergy);
  const dirSum = hEnergy + vEnergy;
  const directionalAnisotropy = maxDir > 0 ? (maxDir - minDir) / (maxDir + minDir) : 0;
  const minAxisEdgeShare = dirSum > 0 ? minDir / dirSum : 0;
  const strongEdgeDensity = sampled > 0 ? strongEdgeCount / sampled : 0;
  const meanAbsDx = sampled > 0 ? sumAbsDx / sampled : 0;
  const meanAbsDy = sampled > 0 ? sumAbsDy / sampled : 0;
  const minAxisRoughness = Math.min(meanAbsDx, meanAbsDy);

  return { hvAlignmentRatio, directionalAnisotropy, minAxisEdgeShare, strongEdgeDensity, meanAbsDx, meanAbsDy, minAxisRoughness };
}

/**
 * Computes block-level local micro-texture statistics (8x8 patches):
 * Real granular soil and fine natural sand have textured patches across most of the image,
 * whereas smooth walls, skin portraits, cardboard, or plain objects have many flat patches.
 */
function computePatchTextureStats(grayscale, width, height, patchSize = 8) {
  let roughPatches = 0;
  let sandGrainPatches = 0;
  let flatPatches = 0;
  let totalPatches = 0;

  for (let py = 0; py + patchSize <= height; py += patchSize) {
    for (let px = 0; px + patchSize <= width; px += patchSize) {
      let sum = 0;
      let sumSq = 0;
      const n = patchSize * patchSize;
      for (let dy = 0; dy < patchSize; dy++) {
        const row = (py + dy) * width + px;
        for (let dx = 0; dx < patchSize; dx++) {
          const val = grayscale[row + dx];
          sum += val;
          sumSq += val * val;
        }
      }
      const mean = sum / n;
      const variance = Math.max(0, sumSq / n - mean * mean);
      if (variance >= 28) roughPatches++;
      if (variance >= 14) sandGrainPatches++;
      if (variance < 10) flatPatches++;
      totalPatches++;
    }
  }

  return {
    roughPatchRatio: totalPatches > 0 ? roughPatches / totalPatches : 0,
    sandGrainPatchRatio: totalPatches > 0 ? sandGrainPatches / totalPatches : 0,
    flatPatchRatio: totalPatches > 0 ? flatPatches / totalPatches : 0
  };
}

// Standardized Multilingual Validation Messages
const MSG = {
  UNCLEAR: {
    en: 'Image is blurry, too dark, or unclear. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
    kn: 'ಚಿತ್ರವು ಮಸುಕಾಗಿದೆ, ಕತ್ತಲೆಯಾಗಿದೆ ಅಥವಾ ಅಸ್ಪಷ್ಟವಾಗಿದೆ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
    hi: 'फोटो धुंधली, बहुत गहरी या अस्पष्ट है। मिट्टी जांच और फसल सिफारिश के लिए कृपया साफ मिट्टी की फोटो अपलोड या कैप्चर करें।'
  },
  INVALID: {
    en: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
    kn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
    hi: 'अमान्य चित्र। मिट्टी नहीं मिली। मृदा विश्लेषण व फसल सुझाव के लिए कृपया स्पष्ट मिट्टी की फोटो अपलोड करें।'
  }
};

// Word-boundary regex helper so 'car' doesn't match 'carton' or 'hat' match 'that'
function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildKeywordMatcher(keywords) {
  const escaped = keywords.map(escapeRegex).join('|');
  return new RegExp(`\\b(?:${escaped})\\b`, 'i');
}

export const PERSON_AND_APPAREL_KEYWORDS = [
  'person', 'groom', 'wig', 'sunglass', 'sunglasses', 'spectacles', 'glasses',
  'suit', 'jersey', 't-shirt', 'tee shirt', 'sweatshirt', 'cardigan',
  'coat', 'jacket', 'jean', 'jeans', 'pants', 'gown', 'dress', 'uniform', 'robe',
  'lab coat', 'trench coat', 'pajama', 'poncho', 'cloak', 'tie', 'bow tie',
  'necktie', 'hat', 'cap', 'bonnet', 'sombrero', 'cowboy hat', 'mortarboard',
  'helmet', 'shoe', 'sneaker', 'sandal', 'boot', 'sock', 'backpack', 'purse',
  'wallet', 'handbag', 'briefcase', 'suitcase', 'umbrella', 'face powder',
  'lipstick', 'lotion', 'belt', 'glove', 'mitten', 'scarf', 'wool', 'sweat'
];

export const NON_SOIL_OBJECT_KEYWORDS = [
  // Electronics & Documents
  'phone', 'cellular', 'cellphone', 'laptop', 'notebook', 'computer',
  'monitor', 'screen', 'television', 'mouse', 'keyboard', 'camera', 'printer',
  'remote', 'speaker', 'headphone', 'envelope', 'paper', 'book', 'binder',
  'menu', 'magazine', 'newspaper', 'crossword', 'web site', 'website', 'cardboard', 'carton',
  // Furniture, Wood, Fabrics & Indoor Surfaces
  'chair', 'table', 'desk', 'couch', 'sofa', 'bed', 'wardrobe', 'bookcase',
  'cabinet', 'shelf', 'lamp', 'pillow', 'quilt', 'blanket', 'curtain', 'towel',
  'mirror', 'tub', 'shower', 'sink', 'toilet', 'refrigerator', 'microwave',
  'oven', 'bathroom', 'kitchen', 'dining', 'bedroom', 'bench', 'stool',
  'wood', 'wooden', 'plank', 'parquet', 'floor', 'carpet', 'rug', 'mat', 'doormat',
  'door', 'fence', 'basket', 'crate', 'barrel', 'box', 'velvet', 'leather', 'denim',
  'sponge', 'brush', 'broom', 'clock', 'watch', 'window', 'stair', 'stairs',
  // Utensils & Containers
  'cup', 'mug', 'bowl', 'plate', 'vase', 'bottle', 'jar', 'bucket', 'pitcher',
  'teapot', 'coffeepot', 'frying pan', 'skillet', 'wok', 'ladle', 'spoon', 'fork',
  // Vehicles & Buildings / Artificial Masonry
  'car', 'convertible', 'pickup', 'truck', 'taxi', 'jeep', 'tractor', 'van',
  'bus', 'train', 'motorcycle', 'moped', 'scooter', 'bicycle', 'airplane',
  'boat', 'ship', 'building', 'church', 'castle', 'palace', 'barn', 'bridge',
  'lighthouse', 'monastery', 'mosque', 'temple', 'roof', 'shingle', 'thatch',
  'brick', 'stone wall', 'tile', 'roof tile', 'paving', 'asphalt', 'sidewalk',
  'marble', 'granite', 'concrete', 'cement', 'ceramic', 'porcelain', 'flooring',
  'countertop', 'plaster',
  'street sign', 'traffic light', 'manhole',
  // Animals
  'dog', 'cat', 'tabby', 'puppy', 'kitten', 'retriever', 'terrier', 'spaniel', 'shepherd',
  'bird', 'horse', 'pony', 'donkey', 'cow', 'ox', 'bull', 'buffalo', 'bison',
  'sheep', 'ram', 'goat', 'pig', 'hog', 'boar', 'chicken', 'rooster', 'hen',
  'duck', 'goose', 'bear', 'lion', 'tiger', 'leopard', 'cheetah', 'elephant',
  'zebra', 'giraffe', 'deer', 'elk', 'fox', 'wolf', 'squirrel', 'rabbit', 'hare',
  'monkey', 'ape', 'gorilla', 'chimpanzee', 'camel', 'kangaroo', 'hamster',
  'guinea pig', 'beaver', 'otter', 'snake', 'lizard', 'turtle', 'frog', 'toad',
  'spider', 'beetle', 'ant', 'bee', 'butterfly', 'fish',
  // Food & Brown/Tan Lookalike Foods
  'flower', 'rose', 'daisy', 'sunflower', 'tulip', 'orchid', 'grass', 'lawn',
  'apple', 'banana', 'orange', 'lemon', 'mango', 'grape', 'strawberry',
  'pizza', 'sandwich', 'burger', 'cheeseburger', 'bread', 'loaf', 'bagel',
  'pretzel', 'cookie', 'cake', 'muffin', 'waffle', 'pancake', 'dough',
  'chocolate', 'coffee', 'espresso', 'cocoa', 'steak', 'meat', 'soup', 'stew',
  'broccoli', 'cabbage', 'cucumber', 'carrot', 'pasta', 'spaghetti', 'noodle',
  'ice cream', 'mushroom', 'peanut', 'acorn', 'chestnut', 'popcorn', 'burrito'
];

// Ambiguous natural labels that sometimes fire softly on genuine dry/dusty farm soil, ploughed land, or natural sand
const SOFT_AMBIGUOUS_KEYWORDS = new Set([
  'patio', 'road', 'dirt', 'sandbar', 'seashore', 'beach', 'desert', 'dune',
  'valley', 'plain', 'cliff', 'volcano', 'barn', 'plow', 'plowed', 'field',
  'farmland', 'soil', 'ground', 'sand'
]);

const PERSON_REGEX = buildKeywordMatcher(PERSON_AND_APPAREL_KEYWORDS);
const NON_SOIL_REGEX = buildKeywordMatcher(NON_SOIL_OBJECT_KEYWORDS);
const ALL_NON_SOIL_KEYWORDS = [...PERSON_AND_APPAREL_KEYWORDS, ...NON_SOIL_OBJECT_KEYWORDS];
const ALL_NON_SOIL_REGEX = buildKeywordMatcher(ALL_NON_SOIL_KEYWORDS);

/**
 * Evaluates MobileNet ImageNet predictions with word-boundary matching and
 * aggregate probability checks to reject split-confidence non-soil images
 * without falsely rejecting genuine soil that gets a weak "patio"/"road" guess.
 */
export function evaluateMobileNetPredictions(predictions = [], soilSpectrumRatio = 0, roughPatchRatio = 0) {
  if (!Array.isArray(predictions) || predictions.length === 0) {
    return { rejected: false };
  }

  const topPred = predictions[0];
  const topLabel = String(topPred?.className || '').toLowerCase();
  const topProb = Number(topPred?.probability) || 0;

  // Check if top prediction is ambiguous landscape/surface and pixels strongly resemble genuine rough soil
  const isAmbiguousTop = [...SOFT_AMBIGUOUS_KEYWORDS].some(kw => new RegExp(`\\b${escapeRegex(kw)}\\b`, 'i').test(topLabel));
  const looksStronglyLikeSoil = soilSpectrumRatio >= 0.72 && roughPatchRatio >= 0.55;

  // 1. Person / Apparel
  if (PERSON_REGEX.test(topLabel) && topProb >= 0.25) {
    return { rejected: true, errorCode: 'PERSON_OR_SKIN_DETECTED', detectedLabel: topPred.className };
  }

  // 2. Top unambiguous non-soil object
  if (NON_SOIL_REGEX.test(topLabel)) {
    const threshold = isAmbiguousTop && looksStronglyLikeSoil ? 0.62 : 0.30;
    if (topProb >= threshold) {
      return { rejected: true, errorCode: 'NON_SOIL_OBJECT', detectedLabel: topPred.className };
    }
  }

  // 3. Any single strong non-soil prediction inside top 5
  const strongMatch = predictions.find(p => {
    const label = String(p?.className || '').toLowerCase();
    const prob = Number(p?.probability) || 0;
    return ALL_NON_SOIL_REGEX.test(label) && prob >= 0.42;
  });
  if (strongMatch) {
    return { rejected: true, errorCode: 'NON_SOIL_OBJECT', detectedLabel: strongMatch.className };
  }

  // 4. Aggregate non-soil probability across top predictions (catches split-confidence e.g. 0.24 tabby + 0.22 Egyptian cat)
  let personProbSum = 0;
  let nonSoilProbSum = 0;
  let topMatchedLabel = '';
  for (const p of predictions) {
    const label = String(p?.className || '').toLowerCase();
    const prob = Number(p?.probability) || 0;
    const matchedAmbiguous = [...SOFT_AMBIGUOUS_KEYWORDS].some(kw => new RegExp(`\\b${escapeRegex(kw)}\\b`, 'i').test(label));
    if (PERSON_REGEX.test(label)) {
      personProbSum += prob;
      if (!topMatchedLabel) topMatchedLabel = p.className;
    } else if (NON_SOIL_REGEX.test(label) && !(matchedAmbiguous && looksStronglyLikeSoil)) {
      nonSoilProbSum += prob;
      if (!topMatchedLabel) topMatchedLabel = p.className;
    }
  }

  if (personProbSum >= 0.40) {
    return { rejected: true, errorCode: 'PERSON_OR_SKIN_DETECTED', detectedLabel: topMatchedLabel };
  }
  if (nonSoilProbSum + personProbSum >= 0.50) {
    return { rejected: true, errorCode: 'NON_SOIL_OBJECT', detectedLabel: topMatchedLabel };
  }

  return { rejected: false };
}

function failResult(status, errorCode, kind = 'INVALID', extra = {}) {
  const m = kind === 'UNCLEAR' ? MSG.UNCLEAR : MSG.INVALID;
  const reason = extra.reason || (kind === 'UNCLEAR'
    ? 'Image is unclear. Please upload a clearer ground image.'
    : 'No natural soil or ground material detected.');
  return {
    isValidSoil: false,
    isSoil: false,
    soilType: 'Unknown',
    confidence: 0.0,
    reason,
    status,
    errorCode,
    ...extra,
    messageEn: m.en,
    messageKn: m.kn,
    messageHi: m.hi
  };
}

/**
 * Pure Computer Vision Multi-Spectral & Texture Evaluator.
 * Exported so both browser UI and Node.js unit tests run the exact same logic.
 */
export function evaluateSoilPixelBuffer(data, width = 224, height = 224, options = {}) {
  const totalPixels = width * height;
  const grayscale = new Float32Array(totalPixels);
  let totalLuminance = 0;
  let lumSqSum = 0;

  // Non-soil feature counters
  let greenFoliageCount = 0;
  let syntheticBlueCount = 0;
  let magentaPinkCount = 0;
  let humanSkinCount = 0;
  let specularGlossCount = 0;
  let pureWhiteCount = 0;
  let pureBlackCount = 0;
  let flatGrayCount = 0;
  let lowSatLightCount = 0;

  // Soil Munsell mineral counters
  let redSoilSpectrumCount = 0;
  let blackSoilSpectrumCount = 0;
  let alluvialSoilSpectrumCount = 0;
  let sandySoilSpectrumCount = 0;
  let lateriteSoilSpectrumCount = 0;
  let generalEarthyCount = 0;

  let totalR = 0;
  let totalG = 0;
  let totalB = 0;

  const bandH = Math.max(1, Math.floor(height / 3));
  const bandSoilCounts = [0, 0, 0];
  const bandPixelCounts = [
    width * bandH,
    width * bandH,
    Math.max(1, width * (height - 2 * bandH))
  ];

  for (let y = 0; y < height; y++) {
    const bandIdx = Math.min(2, Math.floor(y / bandH));
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const idx = i * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      totalR += r;
      totalG += g;
      totalB += b;

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      grayscale[i] = lum;
      totalLuminance += lum;
      lumSqSum += lum * lum;

      const { h, s, v } = rgbToHsv(r, g, b);
      const { cb, cr } = rgbToYCbCr(r, g, b);

      // 1. Extreme pure white / digital black (separate so shadowed wet regur isn't treated like a white screenshot)
      if (r > 246 && g > 246 && b > 246) pureWhiteCount++;
      if (r < 6 && g < 6 && b < 6) pureBlackCount++;

      // 2. Synthetic Blue / Cyan (sky, jeans, screens)
      if ((b > r + 18 && b > g + 12) || (h >= 185 && h <= 255 && s > 0.22 && v > 0.18)) {
        syntheticBlueCount++;
      }

      // 3. Chlorophyll / Green Foliage (plants, grass, leaves)
      if ((g > r + 14 && g > b + 14 && h >= 68 && h <= 165 && s > 0.18) || (h >= 75 && h <= 155 && s > 0.25)) {
        greenFoliageCount++;
      }

      // 4. Magenta / Purple (synthetic dyes, clothes, flowers)
      if (h >= 290 && h <= 335 && s > 0.20) {
        magentaPinkCount++;
      }

      // 5. Specular Gloss (ceramic tiles, plastic glare)
      if (v > 0.92 && s < 0.08 && lum > 230) {
        specularGlossCount++;
      }

      // 6. Achromatic Flat Gray (concrete, asphalt, neutral ceramic tiles)
      //    & Pale Low-Saturation Stone/Wall (cream/white/gray marble, plaster walls)
      const rgDiff = Math.abs(r - g);
      const gbDiff = Math.abs(g - b);
      const rbDiff = Math.abs(r - b);
      if (rgDiff < 4 && gbDiff < 4 && rbDiff < 4 && s < 0.04 && v > 0.24 && v < 0.88) {
        flatGrayCount++;
      }
      if (s < 0.16 && v >= 0.50) {
        lowSatLightCount++;
      }

      // 7. Human Skin Locus (covers fair, wheatish, and dusky tones under natural/indoor light)
      const rgRatio = g > 0 ? r / g : 1;
      const isSkinChromaticity =
        cr >= 133 && cr <= 175 &&
        cb >= 77 && cb <= 127 &&
        r > g && g > b &&
        r > 75 && g > 50 && b > 30 &&
        lum >= 60 &&
        (r - g) >= 12 &&
        (g - b) >= 10 &&
        rgRatio >= 1.15 && rgRatio <= 1.62 &&
        h >= 6 && h <= 36 && s >= 0.18 && s <= 0.64;

      if (isSkinChromaticity) {
        humanSkinCount++;
      }

      // 8. Genuine Soil Munsell Mineral Spectrum Matching
      // Require subtle warm/earthy balance so pure neutral grays don't automatically count as soil
      let isSoilPixel = false;
      const isWarmEarthy = (r >= g && g >= b - 3) || (rgDiff <= 6 && r >= b + 4);
      const hasMineralHue = s >= 0.06 || lum <= 75;

      // a) Laterite Soil (deep brick-red/rusty ochre — checked BEFORE red/black so shaded laterite isn't stolen)
      if (h >= 2 && h <= 18 && s >= 0.55 && s <= 0.85 && v >= 0.15 && v <= 0.62 && r > g + 35 && g <= r * 0.48 && g >= b - 4) {
        lateriteSoilSpectrumCount++;
        isSoilPixel = true;
      }
      // b) Red Soil / Red Loam (iron oxide rich — checked BEFORE black soil so shadowed red soil isn't stolen!)
      else if (((h >= 0 && h <= 32) || (h >= 345 && h <= 360)) && s >= 0.18 && s <= 0.78 && v >= 0.14 && v <= 0.80 && r > g + 10 && g >= b - 6) {
        redSoilSpectrumCount++;
        isSoilPixel = true;
      }
      // c) Black Soil / Regur (humic vertisol: dark charcoal/brown; excludes flat mid-gray walls & pure digital black)
      else if (v >= 0.06 && v <= 0.38 && s <= 0.34 && lum >= 14 && lum <= 92 && ((r >= g - 3 && g >= b - 6) || s <= 0.12)) {
        blackSoilSpectrumCount++;
        isSoilPixel = true;
      }
      // d) Alluvial Loam (silty riverine loam, greyish-brown to olive-brown)
      else if (h >= 24 && h <= 56 && s >= 0.07 && s <= 0.42 && v >= 0.20 && v <= 0.72 && rgDiff <= 18 && isWarmEarthy && hasMineralHue) {
        alluvialSoilSpectrumCount++;
        isSoilPixel = true;
      }
      // e) Sandy Soil / Natural Sandy Ground & Desert Sand (light tan, golden, or bright dry quartz sand)
      else if (h >= 20 && h <= 58 && s >= 0.08 && s <= 0.58 && v > 0.44 && v <= 0.95 && isWarmEarthy) {
        sandySoilSpectrumCount++;
        isSoilPixel = true;
      }
      // f) Narrow General Earthy Loam (requires genuine low-to-medium earthy saturation & warmth)
      else if (h >= 8 && h <= 52 && s >= 0.10 && s <= 0.62 && v >= 0.12 && v <= 0.76 && isWarmEarthy && (r - b) >= 10) {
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
  const { hvAlignmentRatio, directionalAnisotropy, minAxisEdgeShare, strongEdgeDensity, minAxisRoughness } = computeGradientMetrics(grayscale, width, height);
  const { roughPatchRatio, sandGrainPatchRatio, flatPatchRatio } = computePatchTextureStats(grayscale, width, height, 8);

  const mineralSoilCount =
    redSoilSpectrumCount +
    blackSoilSpectrumCount +
    lateriteSoilSpectrumCount +
    sandySoilSpectrumCount +
    alluvialSoilSpectrumCount;

  const totalSoilSpectrumCount = mineralSoilCount + generalEarthyCount;

  const soilSpectrumRatio = totalSoilSpectrumCount / totalPixels;
  const sandySpectrumRatio = sandySoilSpectrumCount / totalPixels;
  const greenFoliageRatio = greenFoliageCount / totalPixels;
  const syntheticBlueRatio = syntheticBlueCount / totalPixels;
  const magentaPinkRatio = magentaPinkCount / totalPixels;
  const humanSkinRatio = humanSkinCount / totalPixels;
  const specularGlossRatio = specularGlossCount / totalPixels;
  const pureWhiteRatio = pureWhiteCount / totalPixels;
  const pureBlackRatio = pureBlackCount / totalPixels;
  const pureWhiteBlackRatio = (pureWhiteCount + pureBlackCount) / totalPixels;
  const flatGrayRatio = flatGrayCount / totalPixels;
  const lowSatLightRatio = lowSatLightCount / totalPixels;

  const bandRatios = bandSoilCounts.map((c, idx) => c / Math.max(1, bandPixelCounts[idx]));
  const bandsWithSoil = bandRatios.filter(r => r >= 0.30).length;

  // Quality Rule 1: Exposure (allows dim wet black cotton soil down to lum=14 and sunlit desert sand up to lum=242)
  if (meanLuminance < 14) {
    return failResult('POOR_LIGHTING', 'IMAGE_TOO_DARK', 'UNCLEAR');
  }
  if (meanLuminance > 242) {
    return failResult('POOR_LIGHTING', 'IMAGE_OVEREXPOSED', 'UNCLEAR');
  }

  // Quality Rule 2: Blur / Featureless Uniform Surface Check
  if (laplacianVar < 14 || (luminanceStdDev < 5.0 && laplacianVar < 22)) {
    return failResult('UNCLEAR_OR_BLURRY', 'IMAGE_BLURRY', 'UNCLEAR');
  }

  // Quality Rule 3: Screenshots, Documents & Digital Graphics
  if (pureWhiteRatio > 0.35 || pureWhiteBlackRatio > 0.45 || pureBlackRatio > 0.55) {
    return failResult('NOT_SOIL', 'SCREENSHOT_OR_DOCUMENT_DETECTED', 'INVALID', {
      reason: 'Screenshot, document, or blank digital image detected.'
    });
  }

  // Quality Rule 4: Tiles, Marble, Concrete Floors, Brick Walls, Painted Walls & Wood Planks
  // Distinguishes sharp 2D grids (tiles/bricks), smooth/glossy slabs (marble/granite/walls),
  // and 1D smooth stripes (wood planks) from natural ploughed agricultural furrows and
  // wind-rippled desert sand ridges which carry 2D granular clod/quartz roughness along both axes.
  const isGlossyTile = specularGlossRatio > 0.06 && hvAlignmentRatio > 0.48;
  const isGlossySlab = specularGlossRatio > 0.08 && roughPatchRatio < 0.45;
  const isGridStructure = hvAlignmentRatio > 0.62 && minAxisEdgeShare > 0.16 && (specularGlossRatio > 0.025 || flatGrayRatio > 0.25 || flatPatchRatio > 0.30);
  const isMatteGrid = hvAlignmentRatio > 0.72 && strongEdgeDensity > 0.09 && minAxisEdgeShare > 0.20 && (flatGrayRatio > 0.12 || flatPatchRatio > 0.22 || roughPatchRatio < 0.68);
  const isWoodPlankOrStripes = strongEdgeDensity > 0.10 && directionalAnisotropy > 0.52 && minAxisRoughness < 3.6;
  const isFlatConcreteOrWall = flatGrayRatio > 0.42;
  const isMarbleOrSmoothWall = lowSatLightRatio > 0.45 && (flatPatchRatio > 0.30 || roughPatchRatio < 0.38 || specularGlossRatio > 0.03);
  if (
    isGlossyTile ||
    isGlossySlab ||
    isGridStructure ||
    isMatteGrid ||
    isWoodPlankOrStripes ||
    isFlatConcreteOrWall ||
    isMarbleOrSmoothWall
  ) {
    return failResult('NOT_SOIL', 'TILES_OR_FLOOR_DETECTED', 'INVALID', {
      reason: 'Artificial tiles, marble, concrete floor, wall, or wood surface detected.'
    });
  }

  // Quality Rule 5: Plants / Foliage / Grass
  if (greenFoliageRatio > 0.28) {
    return failResult('NOT_SOIL', 'PLANT_OR_FOLIAGE_DETECTED', 'INVALID', {
      reason: 'Image is dominated by dense green foliage rather than visible soil or ground.'
    });
  }

  // Quality Rule 6: Unrelated Synthetic Colors (sky, blue objects, purple/pink fabrics)
  if (syntheticBlueRatio > 0.20 || magentaPinkRatio > 0.14) {
    return failResult('NOT_SOIL', 'UNRELATED_SYNTHETIC_IMAGE', 'INVALID', {
      reason: 'Non-soil sky, water, or synthetic colored object detected.'
    });
  }

  // Quality Rule 7: Human Skin / Portraits / Close-Up Hands
  // Smooth skin has many flat patches & lower high-frequency roughness than granular red/sandy soil.
  // Protect textured dry sandy/desert ground that happens to share warm tan chromaticity.
  const looksLikeTexturedSand = sandySpectrumRatio >= 0.65 && sandGrainPatchRatio >= 0.75 && flatPatchRatio <= 0.08 && laplacianVar >= 160;
  const isSmoothSkin = !looksLikeTexturedSand && humanSkinRatio >= 0.22 && (flatPatchRatio >= 0.22 || roughPatchRatio < 0.60 || laplacianVar < 85);
  const isOverwhelmingSkin = !looksLikeTexturedSand && humanSkinRatio >= 0.48 && roughPatchRatio < 0.78;
  if (isSmoothSkin || isOverwhelmingSkin) {
    return failResult('NOT_SOIL', 'PERSON_OR_SKIN_DETECTED', 'INVALID', {
      reason: 'Portrait or close-up skin surface detected instead of natural soil.'
    });
  }

  // Quality Rule 8: Texture Granularity Check (rejects smooth brown cardboard, leather, painted walls)
  // Allows fine dry desert sand (sandGrainPatchRatio >= 0.55) while rejecting smooth cardboard (var ~3).
  const isSmoothNonSoil = (roughPatchRatio < 0.20 && flatPatchRatio > 0.55) && !(sandySpectrumRatio >= 0.60 && sandGrainPatchRatio >= 0.55);
  if (isSmoothNonSoil) {
    return failResult('NOT_SOIL', 'NON_SOIL_SMOOTH_SURFACE', 'INVALID', {
      reason: 'Smooth uniform surface detected without natural soil or sand grain texture.'
    });
  }

  // Quality Rule 9: Optional MobileNet Check (when called from browser pipeline with predictions)
  if (Array.isArray(options.predictions) && options.predictions.length > 0) {
    const mnCheck = evaluateMobileNetPredictions(options.predictions, soilSpectrumRatio, Math.max(roughPatchRatio, sandySpectrumRatio >= 0.60 ? sandGrainPatchRatio : 0));
    if (mnCheck.rejected) {
      return failResult('NOT_SOIL', mnCheck.errorCode, 'INVALID', {
        detectedLabel: mnCheck.detectedLabel,
        reason: `Non-soil object detected (${mnCheck.detectedLabel}).`
      });
    }
  }

  // Quality Rule 10: Munsell Mineral Soil Spectrum Verification
  if (soilSpectrumRatio < 0.48 || bandsWithSoil < 2) {
    if (soilSpectrumRatio >= 0.28 && (roughPatchRatio >= 0.25 || sandGrainPatchRatio >= 0.50)) {
      return failResult('UNCERTAIN_IMAGE', 'IMAGE_UNCLEAR', 'UNCLEAR', {
        reason: 'Image is unclear. Please upload a clearer ground image.'
      });
    }
    return failResult('NOT_SOIL', 'NO_SOIL_DETECTED', 'INVALID', {
      reason: 'No natural soil or ground material detected.'
    });
  }

  // Genuine Soil Confirmed — Derive Visual Assessment
  const avgR = Math.round(totalR / totalPixels);
  const avgG = Math.round(totalG / totalPixels);
  const avgB = Math.round(totalB / totalPixels);

  let estimatedSoilType = 'Red Loam / Red Soil';
  let colorSpectrum = 'Reddish Brown (Iron Oxide Rich)';
  let colorKn = 'ಕೆಂಪು-ಕಂದು (ಕಬ್ಬಿಣದ ಅಂಶ)';
  let colorHi = 'लाल-भूरी (लौह ऑक्साइड युक्त)';
  let organicMatterVisual = 'Medium (0.5% - 0.7%)';
  let moistureEstimate = 'Moderate (Dry to Slightly Moist)';
  let texture = 'Crumbly, fine to medium granular';
  let suitableCrops = ['Ragi (Finger Millet)', 'Groundnut', 'Tomato', 'Maize', 'Chilli'];
  let visualHealthIndex = 78;

  const maxSpectrum = Math.max(
    redSoilSpectrumCount,
    blackSoilSpectrumCount,
    lateriteSoilSpectrumCount,
    sandySoilSpectrumCount,
    alluvialSoilSpectrumCount
  );

  if (maxSpectrum === 0) {
    estimatedSoilType = 'General Earthy Loam';
    colorSpectrum = 'Mixed Earthy Brown';
    colorKn = 'ಮಿಶ್ರ ಕಂದು ಲೋಮ್ ಮಣ್ಣು';
    colorHi = 'मिश्रित भूरी दोमट मिट्टी';
    organicMatterVisual = 'Moderate (0.45% - 0.65%)';
    moistureEstimate = 'Moderate surface moisture';
    texture = 'Mixed granular loam';
    suitableCrops = ['Maize', 'Groundnut', 'Pulses', 'Tomato', 'Millets'];
    visualHealthIndex = 72;
  } else if (maxSpectrum === blackSoilSpectrumCount) {
    estimatedSoilType = 'Black Soil (Regur)';
    colorSpectrum = 'Deep Dark Black / Charcoal Brown';
    colorKn = 'ದಟ್ಟ ಕಪ್ಪು / ಎರೆ ಮಣ್ಣು';
    colorHi = 'गहरी काली / रेगुर मिट्टी';
    organicMatterVisual = 'High (0.75% - 1.1%)';
    moistureEstimate = 'High moisture retention capability';
    texture = 'Clayey, fine-textured, deep cracking potential';
    suitableCrops = ['Cotton', 'Sugarcane', 'Soybean', 'Wheat', 'Gram / Chickpea'];
    visualHealthIndex = 86;
  } else if (maxSpectrum === alluvialSoilSpectrumCount) {
    estimatedSoilType = 'Alluvial Loam';
    colorSpectrum = 'Greyish Brown / Olive Brown';
    colorKn = 'ಮೆಕ್ಕಲು ಮಣ್ಣು (ಬೂದು-ಕಂದು)';
    colorHi = 'जलोढ़ दोमट मिट्टी (धूसर-भूरी)';
    organicMatterVisual = 'Medium-High (0.65% - 0.85%)';
    moistureEstimate = 'Optimum field capacity moisture';
    texture = 'Smooth, silty loam, highly friable';
    suitableCrops = ['Rice (Paddy)', 'Wheat', 'Sugarcane', 'Maize', 'Mustard', 'Potato'];
    visualHealthIndex = 90;
  } else if (maxSpectrum === sandySoilSpectrumCount) {
    estimatedSoilType = 'Sandy Loam';
    colorSpectrum = 'Light Tan / Yellowish Grey';
    colorKn = 'ಮರಳು ಮಿಶ್ರಿತ ಮಣ್ಣು (ತಿಳಿ ಹಳದಿ-ಬೂದು)';
    colorHi = 'बलुई दोमट मिट्टी (हल्का पीला-भूरा)';
    organicMatterVisual = 'Low (0.3% - 0.45%)';
    moistureEstimate = 'Rapid drainage, low surface moisture';
    texture = 'Coarse gritty sand with low plasticity';
    suitableCrops = ['Groundnut', 'Potato', 'Watermelon', 'Onion', 'Millets'];
    visualHealthIndex = 64;
  } else if (maxSpectrum === lateriteSoilSpectrumCount) {
    estimatedSoilType = 'Laterite Soil';
    colorSpectrum = 'Brick Red / Rusty Ochre';
    colorKn = 'ಲ್ಯಾಟರೈಟ್ / ಜಂಬಿಟ್ಟಿಗೆ ಮಣ್ಣು (ಇಟ್ಟಿಗೆ ಕೆಂಪು)';
    colorHi = 'लैटेराइट मिट्टी (ईंट जैसी लाल)';
    organicMatterVisual = 'Low-Medium (0.4% - 0.6%)';
    moistureEstimate = 'Porous with high permeability';
    texture = 'Vesicular, gravelly structure with leached bases';
    suitableCrops = ['Cashew', 'Coffee', 'Coconut', 'Arecanut', 'Ragi (Finger Millet)'];
    visualHealthIndex = 70;
  }

  // Calibrated Confidence Score (factors coverage, isotropic granular texture, focus, and purity)
  const totalMineralPixels = Math.max(1, mineralSoilCount);
  const spectrumPurity = maxSpectrum > 0 ? (maxSpectrum / totalMineralPixels) : 0.30;
  const focusPurity = Math.min(1.0, laplacianVar / 200);
  const ratioPurity = Math.max(0, Math.min(1.0, (soilSpectrumRatio - 0.45) / 0.45));
  const effectiveTextureRatio = sandySpectrumRatio >= 0.60 ? Math.max(roughPatchRatio, sandGrainPatchRatio) : roughPatchRatio;
  const texturePurity = Math.max(0, Math.min(1.0, effectiveTextureRatio / 0.75));
  const hasVisibleFurrows = strongEdgeDensity > 0.08 && directionalAnisotropy > 0.32 && minAxisRoughness >= 3.6 && soilSpectrumRatio >= 0.65;

  const structuredSoilType =
    maxSpectrum === 0 ? 'Loamy Soil' :
    maxSpectrum === blackSoilSpectrumCount ? 'Black Soil' :
    maxSpectrum === alluvialSoilSpectrumCount ? 'Alluvial Soil' :
    maxSpectrum === sandySoilSpectrumCount ? 'Sandy Soil' :
    maxSpectrum === lateriteSoilSpectrumCount ? 'Laterite Soil' :
    'Red Soil';

  const structuredReason = hasVisibleFurrows
    ? `Natural ${structuredSoilType.toLowerCase()} ground with visible furrows or soil ridges.`
    : maxSpectrum === sandySoilSpectrumCount
      ? 'Natural sandy ground with granular mineral texture.'
      : `Natural ${structuredSoilType.toLowerCase()} surface with characteristic earthy color and granular texture.`;

  const rawConf = Math.round(
    (ratioPurity * 35) +
    (texturePurity * 25) +
    (focusPurity * 20) +
    (spectrumPurity * 20)
  );
  const confidenceScore = Math.min(94, Math.max(42, rawConf));
  const confidenceDecimal = Number((confidenceScore / 100).toFixed(2));
  const isUncertain = confidenceScore < 68 || laplacianVar < 45 || soilSpectrumRatio < 0.60 || maxSpectrum === 0;
  const uncertaintyLevel = isUncertain ? (confidenceScore < 56 ? 'HIGH' : 'MODERATE') : 'LOW';

  const uncertaintyWarningEn = isUncertain
    ? `Visual classification confidence is ${confidenceScore}% (${uncertaintyLevel} Uncertainty). Lighting, shadows, moisture glare, or nearby debris may affect accuracy. Authorized laboratory testing is essential for exact nutrient and pH values.`
    : `High confidence visual match (${confidenceScore}%). Surface mineral hue and isotropic granular texture match characteristic Indian soil profiles.`;

  const uncertaintyWarningKn = isUncertain
    ? `ದೃಶ್ಯ ವರ್ಗೀಕರಣದ ವಿಶ್ವಾಸಾರ್ಹತೆ ${confidenceScore}% (${uncertaintyLevel === 'HIGH' ? 'ಹೆಚ್ಚು' : 'ಸಾಧಾರಣ'} ಅನಿಶ್ಚಿತ). ಬೆಳಕಿನ ನೆರಳು ಅಥವಾ ತೇವಾಂಶದಿಂದ ನಿಖರತೆ ಬದಲಾಗಬಹುದು. ನಿಖರ ಪೋಷಕಾಂಶಗಳಿಗಾಗಿ ಮಣ್ಣು ಪರೀಕ್ಷಾ ಪ್ರಯೋಗಾಲಯದಲ್ಲಿ ಪರೀಕ್ಷಿಸುವುದು ಅತ್ಯಗತ್ಯ.`
    : `ಉತ್ತಮ ನಿಖರತೆಯ ದೃಶ್ಯ ಹೊಂದಾಣಿಕೆ (${confidenceScore}%). ಮಣ್ಣಿನ ಖನಿಜ ಬಣ್ಣ ಮತ್ತು ಕಣಗಳ ರಚನೆ ಸ್ಪಷ್ಟವಾಗಿ ಹೊಂದಿಕೆಯಾಗಿದೆ.`;

  const uncertaintyWarningHi = isUncertain
    ? `दृश्य वर्गीकरण विश्वसनीयता ${confidenceScore}% (${uncertaintyLevel === 'HIGH' ? 'उच्च' : 'मध्यम'} अनिश्चितता)। छाया, नमी या चमक के कारण रंग का अनुमान बदल सकता है। सटीक पोषक तत्वों और pH के लिए प्रयोगशाला जांच आवश्यक है।`
    : `उच्च विश्वसनीयता दृश्य मिलान (${confidenceScore}%)। सतह के खनिज रंग और दानेदार बनावट भारतीय मिट्टी प्रोफ़ाइल से स्पष्ट रूप से मेल खाते हैं।`;

  return {
    isValidSoil: true,
    isSoil: true,
    soilType: structuredSoilType,
    confidence: confidenceDecimal,
    reason: structuredReason,
    status: 'VALID_SOIL',
    metrics: {
      soilSpectrumRatio: Number(soilSpectrumRatio.toFixed(3)),
      laplacianVar: Number(laplacianVar.toFixed(1)),
      meanLuminance: Number(meanLuminance.toFixed(1)),
      hvAlignmentRatio: Number(hvAlignmentRatio.toFixed(3)),
      directionalAnisotropy: Number(directionalAnisotropy.toFixed(3)),
      roughPatchRatio: Number(roughPatchRatio.toFixed(3)),
      sandGrainPatchRatio: Number(sandGrainPatchRatio.toFixed(3)),
      flatPatchRatio: Number(flatPatchRatio.toFixed(3)),
      hasVisibleFurrows,
      dominantRgb: `rgb(${avgR}, ${avgG}, ${avgB})`,
      mobilenetUsed: Boolean(options.mobilenetUsed),
      confidenceScore,
      isUncertain,
      uncertaintyLevel
    },
    assessment: {
      estimatedSoilType,
      colorSpectrum,
      colorKn,
      colorHi,
      organicMatterVisual,
      moistureEstimate,
      texture,
      suitableCrops,
      visualHealthIndex,
      confidenceScore,
      isUncertain,
      uncertaintyLevel,
      uncertaintyWarningEn,
      uncertaintyWarningKn,
      uncertaintyWarningHi,
      reason: structuredReason
    }
  };
}

/**
 * Browser entry point: loads image to 224x224 canvas, runs MobileNet v2 + CV analyzer.
 *
 * @param {string|File|Blob} imageSource - Base64 Data URL or File
 * @returns {Promise<Object>} Classification result
 */
export async function classifyAndValidateSoilImage(imageSource) {
  try {
    const { canvas, imageData, width, height } = await loadImageToCanvas(imageSource, 224);

    let predictions = [];
    let mobilenetUsed = false;
    try {
      const model = await getMobileNetModel();
      if (model) {
        predictions = await model.classify(canvas, 5);
        mobilenetUsed = Array.isArray(predictions) && predictions.length > 0;
      }
    } catch (e) {
      console.warn('MobileNet classify warning:', e?.message || e);
    }

    return evaluateSoilPixelBuffer(imageData.data, width, height, {
      predictions,
      mobilenetUsed
    });
  } catch (err) {
    console.error('Soil image classification error:', err);
    return failResult('ERROR', 'PROCESSING_ERROR', 'INVALID');
  }
}
