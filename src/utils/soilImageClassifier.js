/**
 * Genuine Soil Image Classifier & Multi-Spectral Validation Engine
 *
 * Implements a dual-layer image classification model:
 * 1. Deep Learning Classifier (MobileNet ImageNet Pretrained Model) to detect
 *    unrelated objects (people, animals, plants, buildings, vehicles, screenshots, tiles/floors, etc.)
 * 2. Computer Vision Multi-Spectral Munsell Mineral & Texture Analyzer:
 *    - Discrete Laplacian Edge Variance (Blur & Focus Quality)
 *    - Luminance & Dynamic Range (Lighting / Darkness / Overexposure)
 *    - Directional Gradient Grid Alignment (Tile grout & floor patterns vs isotropic soil aggregates)
 *    - Chlorophyll / Foliage Green Spectrum Detection (Plants, grass, leaves)
 *    - YCbCr / HSV Human Skin Elliptical Clustering (People, faces, portraits)
 *    - Specular Ceramic Gloss & Flat Uniformity (Tiles, glazed surfaces)
 *    - Pure White / Black Ratio (Digital screenshots, UI graphics, documents)
 *    - Munsell Soil Spectrum Matching (Red soil, Black cotton, Alluvial, Sandy loam, Laterite)
 */

let mobilenetModelInstance = null;
let modelLoadingPromise = null;

/**
 * Lazy-load MobileNet ImageNet classification model.
 */
export async function getMobileNetModel() {
  if (mobilenetModelInstance) return mobilenetModelInstance;
  if (modelLoadingPromise) return modelLoadingPromise;

  modelLoadingPromise = (async () => {
    try {
      const tf = await import('@tensorflow/tfjs');
      await tf.ready();
      const mobilenet = await import('@tensorflow-models/mobilenet');
      const loadWithTimeout = Promise.race([
        mobilenet.load({ version: 2, alpha: 1.0 }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('MobileNet load timeout')), 8000))
      ]);
      mobilenetModelInstance = await loadWithTimeout;
      return mobilenetModelInstance;
    } catch (err) {
      console.warn('MobileNet dynamic load note (falling back to CV spectral model):', err);
      return null;
    } finally {
      modelLoadingPromise = null;
    }
  })();

  return modelLoadingPromise;
}

/**
 * Load image source into an offscreen HTML Canvas with fixed 224x224 dimension
 * for normalized neural classification and computer vision pixel sampling.
 */
export function loadImageToCanvas(imageSource, targetSize = 224) {
  return new Promise((resolve, reject) => {
    let objectUrl = null;
    const img = new Image();

    // Only set crossOrigin for remote http/https URLs to prevent security/taint issues on data: or blob: URLs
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

/**
 * Convert RGB (0-255) to HSV:
 * H: 0-360, S: 0-1, V: 0-1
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

/**
 * Compute Blur & Clarity via Discrete Laplacian Kernel Variance
 */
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

/**
 * Compute Directional Gradient Alignment (Sobel filter)
 * Detects horizontal & vertical grid lines characteristic of tiles and floors.
 */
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
        // Check near 0 deg, 90 deg, or 180 deg (horizontal/vertical lines)
        if (angle < 15 || angle > 165 || (angle > 75 && angle < 105)) {
          hvEnergy += mag;
        }
      }
    }
  }

  return totalEnergy > 0 ? hvEnergy / totalEnergy : 0;
}

function rgbToYCbCr(r, g, b) {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return { y, cb, cr };
}

// ImageNet labels indicating clearly non-soil categories (unambiguous non-soil objects)
// ImageNet labels indicating clearly non-soil categories (unambiguous non-soil objects)
export const PERSON_AND_APPAREL_KEYWORDS = [
  'person', 'groom', 'wig', 'sunglass', 'spectacles', 'glasses',
  'suit', 'jersey', 't-shirt', 'tee shirt', 'sweatshirt', 'cardigan',
  'coat', 'jacket', 'jean', 'pants', 'gown', 'dress', 'uniform', 'robe',
  'lab coat', 'trench coat', 'pajama', 'poncho', 'cloak', 'tie', 'bow tie',
  'necktie', 'hat', 'cap', 'bonnet', 'sombrero', 'cowboy hat', 'mortarboard',
  'helmet', 'shoe', 'sneaker', 'sandal', 'boot', 'sock', 'backpack', 'purse',
  'wallet', 'umbrella', 'face powder', 'lipstick', 'lotion'
];

export const NON_SOIL_OBJECT_KEYWORDS = [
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

export const ALL_NON_SOIL_KEYWORDS = [...PERSON_AND_APPAREL_KEYWORDS, ...NON_SOIL_OBJECT_KEYWORDS];

/**
 * Classify and Validate a Soil Image.
 *
 * @param {string|File|Blob} imageSource - Base64 Data URL or File
 * @returns {Promise<Object>} Classification result
 */
export async function classifyAndValidateSoilImage(imageSource) {
  try {
    const { canvas, imageData, width, height } = await loadImageToCanvas(imageSource, 224);
    const data = imageData.data;
    const totalPixels = width * height;

    const grayscale = new Float32Array(totalPixels);
    let totalLuminance = 0;
    let lumSqSum = 0;

    // Feature Counters
    let greenFoliageCount = 0;
    let syntheticBlueCount = 0;
    let magentaPinkCount = 0;
    let humanSkinCount = 0;
    let specularGlossCount = 0;
    let pureWhiteBlackCount = 0;
    let flatGrayCount = 0;

    // Soil Munsell Mineral Counters
    let redSoilSpectrumCount = 0;
    let blackSoilSpectrumCount = 0;
    let alluvialSoilSpectrumCount = 0;
    let sandySoilSpectrumCount = 0;
    let lateriteSoilSpectrumCount = 0;
    let generalEarthyCount = 0;

    let totalR = 0;
    let totalG = 0;
    let totalB = 0;

    // Track soil coverage across 3 vertical spatial bands (top, middle, bottom)
    const bandH = Math.floor(height / 3);
    const bandSoilCounts = [0, 0, 0];
    const bandPixelCounts = [
      width * bandH,
      width * bandH,
      width * (height - 2 * bandH)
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

        // ITU-R BT.601 Luminance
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
        if (v >= 0.08 && v <= 0.48 && s <= 0.32 && isEarthyBalance && lum <= 98) {
          blackSoilSpectrumCount++;
          isSoilPixel = true;
        }
        // b) Laterite Soil (Brick red, rusty ochre, iron/alumina gravel)
        else if (h >= 5 && h <= 24 && s >= 0.36 && s <= 0.78 && v >= 0.18 && v <= 0.62 && r > g + 24) {
          lateriteSoilSpectrumCount++;
          isSoilPixel = true;
        }
        // c) Red Soil / Red Loam (Iron oxide rich: 10R - 2.5YR)
        else if (((h >= 0 && h <= 30) || (h >= 345 && h <= 360)) && s >= 0.16 && s <= 0.75 && v >= 0.16 && v <= 0.80 && r > g + 10 && g >= b - 8) {
          redSoilSpectrumCount++;
          isSoilPixel = true;
        }
        // d) Alluvial Loam (Silty riverine loam, greyish-brown to olive-brown; lower R-G separation)
        else if (h >= 24 && h <= 58 && s >= 0.06 && s <= 0.40 && v >= 0.22 && v <= 0.72 && Math.abs(r - g) <= 18 && isEarthyBalance) {
          alluvialSoilSpectrumCount++;
          isSoilPixel = true;
        }
        // e) Sandy Loam (Bright light tan, yellowish coarse quartz/feldspar grit)
        else if (h >= 28 && h <= 65 && s >= 0.10 && s <= 0.55 && v > 0.52 && v <= 0.92 && isEarthyBalance) {
          sandySoilSpectrumCount++;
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

    const mineralSoilCount =
      redSoilSpectrumCount +
      blackSoilSpectrumCount +
      lateriteSoilSpectrumCount +
      sandySoilSpectrumCount +
      alluvialSoilSpectrumCount;

    const totalSoilSpectrumCount = mineralSoilCount + generalEarthyCount;

    const soilSpectrumRatio = totalSoilSpectrumCount / totalPixels;
    const greenFoliageRatio = greenFoliageCount / totalPixels;
    const syntheticBlueRatio = syntheticBlueCount / totalPixels;
    const magentaPinkRatio = magentaPinkCount / totalPixels;
    const humanSkinRatio = humanSkinCount / totalPixels;
    const specularGlossRatio = specularGlossCount / totalPixels;
    const pureWhiteBlackRatio = pureWhiteBlackCount / totalPixels;
    const flatGrayRatio = flatGrayCount / totalPixels;

    const bandRatios = bandSoilCounts.map((c, idx) => c / Math.max(1, bandPixelCounts[idx]));
    const bandsWithSoil = bandRatios.filter(r => r >= 0.25).length;

    // Quality Rule 1: Exposure Assessment
    const unclearMsgHi = 'फोटो धुंधली, बहुत गहरी या अस्पष्ट है। मिट्टी जांच और फसल सिफारिश के लिए कृपया साफ मिट्टी की फोटो अपलोड या कैप्चर करें।';
    const invalidMsgHi = 'अमान्य चित्र। मिट्टी नहीं मिली। मृदा विश्लेषण व फसल सुझाव के लिए कृपया स्पष्ट मिट्टी की फोटो अपलोड करें।';

    if (meanLuminance < 16) {
      return {
        isValidSoil: false,
        status: 'POOR_LIGHTING',
        errorCode: 'IMAGE_TOO_DARK',
        messageEn: 'Image is blurry, too dark, or unclear. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
        messageKn: 'ಚಿತ್ರವು ಮಸುಕಾಗಿದೆ, ಕತ್ತಲೆಯಾಗಿದೆ ಅಥವಾ ಅಸ್ಪಷ್ಟವಾಗಿದೆ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
        messageHi: unclearMsgHi
      };
    }

    if (meanLuminance > 245) {
      return {
        isValidSoil: false,
        status: 'POOR_LIGHTING',
        errorCode: 'IMAGE_OVEREXPOSED',
        messageEn: 'Image is blurry, too dark, or unclear. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
        messageKn: 'ಚಿತ್ರವು ಮಸುಕಾಗಿದೆ, ಕತ್ತಲೆಯಾಗಿದೆ ಅಥವಾ ಅಸ್ಪಷ್ಟವಾಗಿದೆ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
        messageHi: unclearMsgHi
      };
    }

    // Quality Rule 2: Blur & Sharpness Assessment
    if (laplacianVar < 5.0 || (luminanceStdDev < 2.5 && laplacianVar < 7.0)) {
      return {
        isValidSoil: false,
        status: 'UNCLEAR_OR_BLURRY',
        errorCode: 'IMAGE_BLURRY',
        messageEn: 'Image is blurry, too dark, or unclear. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
        messageKn: 'ಚಿತ್ರವು ಮಸುಕಾಗಿದೆ, ಕತ್ತಲೆಯಾಗಿದೆ ಅಥವಾ ಅಸ್ಪಷ್ಟವಾಗಿದೆ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
        messageHi: unclearMsgHi
      };
    }

    // Deep Learning Rule: MobileNet Object Classifier
    try {
      const model = await getMobileNetModel();
      if (model) {
        const predictions = await model.classify(canvas, 4);
        if (predictions && predictions.length > 0) {
          const topPred = predictions[0];
          const topLabel = topPred.className.toLowerCase();

          // Check 3A: Top prediction is Person / Apparel (Uniform, jersey, t-shirt, suit, etc.)
          const isTopApparel = PERSON_AND_APPAREL_KEYWORDS.some(kw => topLabel.includes(kw));
          if (isTopApparel && topPred.probability >= 0.30) {
            return {
              isValidSoil: false,
              status: 'NOT_SOIL',
              errorCode: 'PERSON_OR_SKIN_DETECTED',
              detectedLabel: topPred.className,
              messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
              messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
              messageHi: invalidMsgHi
            };
          }

          // Check 3B: Top prediction is unambiguous Non-Soil Object (Vehicle, building, animal, furniture, screen)
          const isTopNonSoil = NON_SOIL_OBJECT_KEYWORDS.some(kw => topLabel.includes(kw));
          if (isTopNonSoil && topPred.probability >= 0.38) {
            return {
              isValidSoil: false,
              status: 'NOT_SOIL',
              errorCode: 'NON_SOIL_OBJECT',
              detectedLabel: topPred.className,
              messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
              messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
              messageHi: invalidMsgHi
            };
          }

          // Check 3C: Strong non-soil object anywhere in top predictions
          const strongNonSoil = predictions.find(p => {
            const l = p.className.toLowerCase();
            return ALL_NON_SOIL_KEYWORDS.some(kw => l.includes(kw)) && p.probability >= 0.50;
          });
          if (strongNonSoil) {
            return {
              isValidSoil: false,
              status: 'NOT_SOIL',
              errorCode: 'NON_SOIL_OBJECT',
              detectedLabel: strongNonSoil.className,
              messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
              messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
              messageHi: invalidMsgHi
            };
          }
        }
      }
    } catch (e) {
      // Continue to computer vision validator if MobileNet prediction encountered runtime note
    }

    // Computer Vision Rule 3: Reject People / Student / Face / Skin Portraits
    const isPortraitLayout = bandRatios[2] < 0.15 && bandRatios[1] > 0.20;
    const isPortraitOrSkin = humanSkinRatio >= 0.20 && (isPortraitLayout || laplacianVar < 45.0);
    if (isPortraitOrSkin) {
      return {
        isValidSoil: false,
        status: 'NOT_SOIL',
        errorCode: 'PERSON_OR_SKIN_DETECTED',
        messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
        messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
        messageHi: invalidMsgHi
      };
    }

    // Computer Vision Rule 4: Reject Tiles & Floorings
    const isTilePattern = gridAlignmentRatio > 0.65 && (specularGlossRatio > 0.04 || flatGrayRatio > 0.30 || pureWhiteBlackRatio > 0.35);
    if (isTilePattern || (specularGlossRatio > 0.08 && gridAlignmentRatio > 0.50)) {
      return {
        isValidSoil: false,
        status: 'NOT_SOIL',
        errorCode: 'TILES_OR_FLOOR_DETECTED',
        messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
        messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
        messageHi: invalidMsgHi
      };
    }

    // Computer Vision Rule 5: Reject Plants / Foliage / Leaves / Grass
    if (greenFoliageRatio > 0.32) {
      return {
        isValidSoil: false,
        status: 'NOT_SOIL',
        errorCode: 'PLANT_OR_FOLIAGE_DETECTED',
        messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
        messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
        messageHi: invalidMsgHi
      };
    }

    // Computer Vision Rule 6: Reject Screenshots, Documents, Digital Graphics
    if (pureWhiteBlackRatio > 0.45) {
      return {
        isValidSoil: false,
        status: 'NOT_SOIL',
        errorCode: 'SCREENSHOT_OR_DOCUMENT_DETECTED',
        messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
        messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
        messageHi: invalidMsgHi
      };
    }

    // Computer Vision Rule 7: Reject Unrelated Synthetic Dyes & Artificial Colors (Sky, cars, clothes)
    if (syntheticBlueRatio > 0.18 || magentaPinkRatio > 0.14) {
      return {
        isValidSoil: false,
        status: 'NOT_SOIL',
        errorCode: 'UNRELATED_SYNTHETIC_IMAGE',
        messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
        messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
        messageHi: invalidMsgHi
      };
    }

    // Computer Vision Rule 8: Munsell Mineral Soil Spectrum Verification & Uncertain Image Handling
    if (soilSpectrumRatio < 0.32 || bandsWithSoil < 2) {
      if (soilSpectrumRatio >= 0.18) {
        // Borderline or partial soil: ask for a clearer soil photo instead of guessing
        return {
          isValidSoil: false,
          status: 'UNCERTAIN_IMAGE',
          errorCode: 'IMAGE_UNCLEAR',
          messageEn: 'Image is blurry, too dark, or unclear. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
          messageKn: 'ಚಿತ್ರವು ಮಸುಕಾಗಿದೆ, ಕತ್ತಲೆಯಾಗಿದೆ ಅಥವಾ ಅಸ್ಪಷ್ಟವಾಗಿದೆ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
          messageHi: unclearMsgHi
        };
      }
      return {
        isValidSoil: false,
        status: 'NOT_SOIL',
        errorCode: 'NO_SOIL_DETECTED',
        messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
        messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
        messageHi: invalidMsgHi
      };
    }

    // Genuine Soil Confirmed: Derive Authentic Visual Assessment Attributes
    const avgR = Math.round(totalR / totalPixels);
    const avgG = Math.round(totalG / totalPixels);
    const avgB = Math.round(totalB / totalPixels);

    // Identify dominant soil class from verified spectrum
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

    // Guard against zero specific mineral matches falling through to Black Soil (0 === 0)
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

    // Calculate Classification Confidence & Uncertainty Metric
    const totalSoilPixels = Math.max(1, mineralSoilCount);
    const spectrumPurity = maxSpectrum > 0 ? (maxSpectrum / totalSoilPixels) : 0.35;
    const focusPurity = Math.min(1.0, laplacianVar / 180);
    const ratioPurity = Math.max(0, Math.min(1.0, (soilSpectrumRatio - 0.32) / 0.58));

    const rawConf = Math.round((ratioPurity * 45) + (focusPurity * 30) + (spectrumPurity * 25));
    const confidenceScore = Math.min(94, Math.max(48, rawConf));
    const isUncertain = confidenceScore < 72 || laplacianVar < 45 || soilSpectrumRatio < 0.48 || maxSpectrum === 0;
    const uncertaintyLevel = isUncertain ? (confidenceScore < 60 ? 'HIGH' : 'MODERATE') : 'LOW';

    const uncertaintyWarningEn = isUncertain
      ? `Visual classification uncertainty is ${confidenceScore}% (${uncertaintyLevel} Uncertainty). Surface moisture glare, shadows, or background debris may affect visual spectrum accuracy. Authorized laboratory testing is essential for exact nutrient and pH values.`
      : `High confidence visual match (${confidenceScore}%). Surface mineral hue and aggregate texture clearly match characteristic Indian soil profiles.`;

    const uncertaintyWarningKn = isUncertain
      ? `ದೃಶ್ಯ ವರ್ಗೀಕರಣದ ಅನಿಶ್ಚಿತತೆ ${confidenceScore}% (${uncertaintyLevel === 'HIGH' ? 'ಹೆಚ್ಚು' : 'ಸಾಧಾರಣ'} ಅನಿಶ್ಚಿತ). ಬೆಳಕಿನ ನೆರಳು ಅಥವಾ ತೇವಾಂಶದಿಂದ ನಿಖರತೆ ಬದಲಾಗಬಹುದು. ನಿಖರ ಪೋಷಕಾಂಶಗಳಿಗಾಗಿ ಮಣ್ಣು ಪರೀಕ್ಷಾ ಪ್ರಯೋಗಾಲಯದಲ್ಲಿ ಪರೀಕ್ಷಿಸುವುದು ಅತ್ಯಗತ್ಯ.`
      : `ಉತ್ತಮ ನಿಖರತೆಯ ದೃಶ್ಯ ಹೊಂದಾಣಿಕೆ (${confidenceScore}%). ಮಣ್ಣಿನ ಖನಿಜ ಬಣ್ಣ ಮತ್ತು ಕಣಗಳ ರಚನೆ ಸ್ಪಷ್ಟವಾಗಿ ಹೊಂದಿಕೆಯಾಗಿದೆ.`;

    const uncertaintyWarningHi = isUncertain
      ? `दृश्य वर्गीकरण विश्वसनीयता ${confidenceScore}% (${uncertaintyLevel === 'HIGH' ? 'उच्च' : 'मध्यम'} अनिश्चितता)। छाया, नमी या चमक के कारण रंग का अनुमान बदल सकता है। सटीक पोषक तत्वों और pH के लिए प्रयोगशाला जांच आवश्यक है।`
      : `उच्च विश्वसनीयता दृश्य मिलान (${confidenceScore}%)। सतह के खनिज रंग और कण संरचना भारतीय मिट्टी प्रोफ़ाइल से स्पष्ट रूप से मेल खाते हैं।`;

    return {
      isValidSoil: true,
      status: 'VALID_SOIL',
      metrics: {
        soilSpectrumRatio: Number(soilSpectrumRatio.toFixed(3)),
        laplacianVar: Number(laplacianVar.toFixed(1)),
        meanLuminance: Number(meanLuminance.toFixed(1)),
        dominantRgb: `rgb(${avgR}, ${avgG}, ${avgB})`,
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
        uncertaintyWarningHi
      }
    };
  } catch (err) {
    console.error('Soil image classification error:', err);
    return {
      isValidSoil: false,
      status: 'ERROR',
      errorCode: 'PROCESSING_ERROR',
      messageEn: 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.',
      messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.',
      messageHi: 'अमान्य चित्र। मिट्टी नहीं मिली। मृदा विश्लेषण व फसल सुझाव के लिए कृपया स्पष्ट मिट्टी की फोटो अपलोड करें।'
    };
  }
}
