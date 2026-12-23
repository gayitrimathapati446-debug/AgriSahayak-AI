import zlib from 'zlib';

/**
 * Server-Side Soil Image Validation & Metadata Verification Engine
 * Validates size bounds, Base64 structure, binary image headers, dimensions (PNG/JPEG/WebP/GIF/BMP),
 * and server-side PNG pixel sanity (rejects flat monochrome or non-soil green-foliage bitmaps).
 */

const MAX_BASE64_CHARS = 14 * 1024 * 1024; // ~10.5 MB binary limit
const MIN_IMAGE_BYTES = 100;

const DEFAULT_ERR_EN = 'Invalid image. No soil detected. Please upload or capture a clear soil photo to get soil analysis and crop recommendations.';
const DEFAULT_ERR_KN = 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣು ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಸೆರೆಹಿಡಿಯಿರಿ.';
const DEFAULT_ERR_HI = 'अमान्य छवि। मिट्टी का पता नहीं चला। कृपया मृदा विश्लेषण और फसल सुझाव के लिए मिट्टी की स्पष्ट तस्वीर अपलोड या कैप्चर करें।';

function parseImageDimensions(buffer, format) {
  try {
    if (format === 'png' && buffer.length >= 24) {
      return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
    }
    if (format === 'gif' && buffer.length >= 10) {
      return { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) };
    }
    if (format === 'bmp' && buffer.length >= 26) {
      return { width: Math.abs(buffer.readInt32LE(18)), height: Math.abs(buffer.readInt32LE(22)) };
    }
    if (format === 'webp' && buffer.length >= 30) {
      const chunkHeader = buffer.subarray(12, 16).toString('ascii');
      if (chunkHeader === 'VP8X' && buffer.length >= 30) {
        const w = 1 + buffer[24] + (buffer[25] << 8) + (buffer[26] << 16);
        const h = 1 + buffer[27] + (buffer[28] << 8) + (buffer[29] << 16);
        return { width: w, height: h };
      }
      if (chunkHeader === 'VP8 ' && buffer.length >= 30) {
        return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff };
      }
      if (chunkHeader === 'VP8L' && buffer.length >= 25) {
        const b1 = buffer[21];
        const b2 = buffer[22];
        const b3 = buffer[23];
        const b4 = buffer[24];
        const width = 1 + (((b2 & 0x3f) << 8) | b1);
        const height = 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6));
        return { width, height };
      }
    }
    if (format === 'jpeg') {
      let offset = 2;
      while (offset + 4 < buffer.length) {
        while (offset < buffer.length && buffer[offset] !== 0xff) offset += 1;
        while (offset < buffer.length && buffer[offset] === 0xff) offset += 1;
        if (offset >= buffer.length) break;
        const marker = buffer[offset];
        offset += 1;
        if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
          continue;
        }
        if (marker === 0xda) break; // Start of scan
        if (offset + 2 > buffer.length) break;
        const segLen = buffer.readUInt16BE(offset);
        if (segLen < 2 || offset + segLen > buffer.length) break;
        if ((marker >= 0xc0 && marker <= 0xc3) || marker === 0xc5 || marker === 0xc6 || marker === 0xc7 || marker === 0xc9) {
          if (offset + 7 <= buffer.length) {
            return { height: buffer.readUInt16BE(offset + 3), width: buffer.readUInt16BE(offset + 5) };
          }
        }
        offset += segLen;
      }
    }
  } catch { /* ignore parse errors */ }
  return null;
}

/**
 * Lightweight server-side PNG pixel check (rejects solid blank PNGs and overwhelmingly green/blue fake PNGs).
 */
function verifyPngPixelSanity(buffer) {
  try {
    if (buffer.length < 33) return { ok: true };
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    const bitDepth = buffer[24];
    const colorType = buffer[25];
    if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6) || width > 2048 || height > 2048) {
      return { ok: true };
    }
    const idatChunks = [];
    let pos = 8;
    while (pos + 8 <= buffer.length) {
      const len = buffer.readUInt32BE(pos);
      const type = buffer.subarray(pos + 4, pos + 8).toString('ascii');
      const dataStart = pos + 8;
      if (dataStart + len + 4 > buffer.length) break;
      if (type === 'IDAT') idatChunks.push(buffer.subarray(dataStart, dataStart + len));
      if (type === 'IEND') break;
      pos = dataStart + len + 4;
    }
    if (idatChunks.length === 0) return { ok: true };
    const raw = zlib.inflateSync(Buffer.concat(idatChunks));
    const bpp = colorType === 6 ? 4 : 3;
    const stride = 1 + width * bpp;
    if (raw.length < stride * Math.min(height, 16)) return { ok: true };

    let total = 0;
    let sumLum = 0;
    let sumLumSq = 0;
    let strongGreen = 0;
    let strongBlue = 0;
    const rowStep = Math.max(1, Math.floor(height / 32));
    const colStep = Math.max(1, Math.floor(width / 32));
    for (let y = 0; y < height; y += rowStep) {
      const rowOffset = y * stride;
      if (raw[rowOffset] !== 0) return { ok: true }; // Only analyze unfiltered scanlines reliably without full unfilter
      for (let x = 0; x < width; x += colStep) {
        const px = rowOffset + 1 + x * bpp;
        const r = raw[px];
        const g = raw[px + 1];
        const b = raw[px + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        sumLum += lum;
        sumLumSq += lum * lum;
        if (g > r + 22 && g > b + 22) strongGreen += 1;
        if (b > r + 25 && b > g + 15) strongBlue += 1;
        total += 1;
      }
    }
    if (total >= 64) {
      const mean = sumLum / total;
      const variance = Math.max(0, sumLumSq / total - mean * mean);
      if (variance < 1.5) {
        return { ok: false, errorCode: 'FLAT_OR_BLANK_IMAGE' };
      }
      if (strongGreen / total > 0.65) {
        return { ok: false, errorCode: 'PLANT_OR_FOLIAGE_DETECTED' };
      }
      if (strongBlue / total > 0.65) {
        return { ok: false, errorCode: 'NON_SOIL_SKY_OR_WATER' };
      }
    }
  } catch { /* ignore PNG inflate edge cases */ }
  return { ok: true };
}

export function validateSoilImageBuffer(imageBase64, clientValidation) {
  if (!imageBase64 || typeof imageBase64 !== 'string') {
    return {
      isValid: false,
      errorCode: 'MISSING_IMAGE',
      messageEn: DEFAULT_ERR_EN,
      messageKn: DEFAULT_ERR_KN,
      messageHi: DEFAULT_ERR_HI
    };
  }

  if (clientValidation && clientValidation.isValidSoil === false) {
    return {
      isValid: false,
      errorCode: clientValidation.errorCode || 'UNVERIFIED_NON_SOIL',
      messageEn: clientValidation.messageEn || DEFAULT_ERR_EN,
      messageKn: clientValidation.messageKn || DEFAULT_ERR_KN,
      messageHi: clientValidation.messageHi || DEFAULT_ERR_HI
    };
  }

  if (imageBase64.length > MAX_BASE64_CHARS) {
    return {
      isValid: false,
      errorCode: 'IMAGE_TOO_LARGE',
      messageEn: 'Image file is too large (max 10 MB). Please upload a smaller soil photo.',
      messageKn: 'ಚಿತ್ರದ ಗಾತ್ರ ತುಂಬಾ ದೊಡ್ಡದಿದೆ (ಗರಿಷ್ಠ 10 MB). ದಯವಿಟ್ಟು ಚಿಕ್ಕ ಮಣ್ಣಿನ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ.',
      messageHi: 'छवि फ़ाइल बहुत बड़ी है (अधिकतम 10 MB)। कृपया छोटी मिट्टी की तस्वीर अपलोड करें।'
    };
  }

  let base64Data = imageBase64;
  const base64Index = imageBase64.indexOf(';base64,');
  if (base64Index !== -1) {
    base64Data = imageBase64.slice(base64Index + 8);
  } else if (imageBase64.startsWith('data:')) {
    const commaIndex = imageBase64.indexOf(',');
    if (commaIndex !== -1) base64Data = imageBase64.slice(commaIndex + 1);
  }
  base64Data = base64Data.trim().replace(/\s+/g, '');

  // Strictly validate Base64 alphabet before decoding (Buffer.from never throws on invalid chars)
  if (!base64Data || base64Data.length < 64 || !/^[A-Za-z0-9+/]+=*$/.test(base64Data)) {
    return {
      isValid: false,
      errorCode: 'INVALID_BASE64',
      messageEn: DEFAULT_ERR_EN,
      messageKn: DEFAULT_ERR_KN,
      messageHi: DEFAULT_ERR_HI
    };
  }

  const buffer = Buffer.from(base64Data, 'base64');
  if (buffer.length < MIN_IMAGE_BYTES) {
    return {
      isValid: false,
      errorCode: 'IMAGE_TOO_SMALL',
      messageEn: 'Image is blurry, too dark, or unclear. Please upload or capture a clear soil photo.',
      messageKn: 'ಚಿತ್ರವು ಮಸುಕಾಗಿದೆ, ಕತ್ತಲೆಯಾಗಿದೆ ಅಥವಾ ಅಸ್ಪಷ್ಟವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ.',
      messageHi: 'छवि धुंधली, बहुत गहरी या अस्पष्ट है। कृपया मिट्टी की स्पष्ट तस्वीर अपलोड या कैप्चर करें।'
    };
  }

  const isJpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng = buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isWebp = buffer.length >= 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  const isBmp = buffer.length >= 2 && buffer[0] === 0x42 && buffer[1] === 0x4d;
  const isGif = buffer.length >= 3 && buffer.subarray(0, 3).toString('ascii') === 'GIF';

  const format = isJpeg ? 'jpeg' : isPng ? 'png' : isWebp ? 'webp' : isBmp ? 'bmp' : isGif ? 'gif' : null;
  if (!format) {
    return {
      isValid: false,
      errorCode: 'UNSUPPORTED_FORMAT',
      messageEn: DEFAULT_ERR_EN,
      messageKn: DEFAULT_ERR_KN,
      messageHi: DEFAULT_ERR_HI
    };
  }

  const dims = parseImageDimensions(buffer, format);
  if (dims && (dims.width < 32 || dims.height < 32)) {
    return {
      isValid: false,
      errorCode: 'IMAGE_RESOLUTION_TOO_LOW',
      messageEn: 'Image resolution is too low to analyze soil texture. Please capture a clearer photo.',
      messageKn: 'ಚಿತ್ರದ ರೆಸಲ್ಯೂಶನ್ ತುಂಬಾ ಕಡಿಮೆಯಿದೆ. ದಯವಿಟ್ಟು ಸ್ಪಷ್ಟವಾದ ಮಣ್ಣಿನ ಚಿತ್ರವನ್ನು ತೆಗೆಯಿರಿ.',
      messageHi: 'मिट्टी की बनावट का विश्लेषण करने के लिए छवि का रिज़ॉल्यूशन बहुत कम है। कृपया स्पष्ट तस्वीर लें।'
    };
  }

  if (format === 'png') {
    const pixelCheck = verifyPngPixelSanity(buffer);
    if (!pixelCheck.ok) {
      return {
        isValid: false,
        errorCode: pixelCheck.errorCode || 'NON_SOIL_IMAGE_REJECTED',
        messageEn: DEFAULT_ERR_EN,
        messageKn: DEFAULT_ERR_KN,
        messageHi: DEFAULT_ERR_HI
      };
    }
  }

  return {
    isValid: true,
    metadata: {
      format,
      bytes: buffer.length,
      width: dims?.width || null,
      height: dims?.height || null
    }
  };
}
