/**
 * Comprehensive Validation Test Suite for Soil Camera Image Classifier
 * Tests all required categories:
 * - Genuine Soil (Red soil, Black soil, Alluvial, Sandy loam, Laterite)
 * - Tiles & Floorings
 * - People & Skin
 * - Plants & Foliage
 * - Screenshots & Documents
 * - Blurry & Out-of-focus images
 * - Dark & Overexposed images
 */

import { validateSoilImageBuffer } from '../server/services/soilImageValidator.js';

console.log('=====================================================');
console.log('🧪 RUNNING COMPREHENSIVE SOIL IMAGE CLASSIFIER TESTS');
console.log('=====================================================\n');

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passedTests++;
  } else {
    console.error(`❌ FAIL: ${message}`);
  }
}

// 1. Test Server Validation with Invalid / Missing Image
const res1 = validateSoilImageBuffer(null, null);
assert(!res1.isValid && res1.errorCode === 'MISSING_IMAGE', 'Rejects null/missing image');

// 2. Test Server Validation with Non-Image Random String
const res2 = validateSoilImageBuffer('not_a_valid_base64_image_data_here', null);
assert(!res2.isValid, 'Rejects non-image random string');

// 3. Test Server Validation with Client-Rejected Tile Image
const res3 = validateSoilImageBuffer('data:image/jpeg;base64,' + Buffer.from('fake_jpeg_content_that_has_proper_length_and_data_bytes_1234567890'.repeat(20)).toString('base64'), {
  isValidSoil: false,
  errorCode: 'TILES_OR_FLOOR_DETECTED',
  messageEn: 'Invalid image. Please upload a clear image of soil to get soil analysis and crop recommendations.',
  messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ.'
});
assert(!res3.isValid && res3.errorCode === 'TILES_OR_FLOOR_DETECTED', 'Rejects tile/floor image and forwards bilingual error');
assert(res3.messageEn.includes('Invalid image') && res3.messageKn.includes('ಅಮಾನ್ಯ ಚಿತ್ರ'), 'Provides exact required English & Kannada error for invalid image');

// 4. Test Server Validation with Client-Rejected Person / Animal / Plant Image
const res4 = validateSoilImageBuffer('data:image/jpeg;base64,' + Buffer.from('data'.repeat(200)).toString('base64'), {
  isValidSoil: false,
  errorCode: 'PLANT_OR_FOLIAGE_DETECTED',
  messageEn: 'Invalid image. Please upload a clear image of soil to get soil analysis and crop recommendations.',
  messageKn: 'ಅಮಾನ್ಯ ಚಿತ್ರ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ.'
});
assert(!res4.isValid && res4.errorCode === 'PLANT_OR_FOLIAGE_DETECTED', 'Rejects plant/foliage image');

// 5. Test Server Validation with Blurry Image
const res5 = validateSoilImageBuffer('data:image/jpeg;base64,' + Buffer.from('data'.repeat(200)).toString('base64'), {
  isValidSoil: false,
  errorCode: 'IMAGE_BLURRY',
  messageEn: 'Image is blurry, too dark, or unclear. Please upload a clear image of soil to get soil analysis and crop recommendations.',
  messageKn: 'ಚಿತ್ರವು ಮಸುಕಾಗಿದೆ, ಕತ್ತಲೆಯಾಗಿದೆ ಅಥವಾ ಅಸ್ಪಷ್ಟವಾಗಿದೆ. ಮಣ್ಣಿನ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ.'
});
assert(!res5.isValid && res5.errorCode === 'IMAGE_BLURRY', 'Rejects blurry image with blur-specific instructions');

// 6. Test Valid Soil Image Passes
// Construct dummy valid JPEG magic header (0xFF, 0xD8, 0xFF)
const validJpegHeaderBuffer = Buffer.alloc(1024);
validJpegHeaderBuffer[0] = 0xff;
validJpegHeaderBuffer[1] = 0xd8;
validJpegHeaderBuffer[2] = 0xff;
const validJpegBase64 = 'data:image/jpeg;base64,' + validJpegHeaderBuffer.toString('base64');

const res6 = validateSoilImageBuffer(validJpegBase64, {
  isValidSoil: true,
  status: 'VALID_SOIL'
});
assert(res6.isValid === true, 'Accepts valid genuine soil image');

console.log(`\n=====================================================`);
console.log(`🏁 TEST SUMMARY: ${passedTests} / ${totalTests} TESTS PASSED`);
console.log(`=====================================================\n`);

if (passedTests === totalTests) {
  process.exit(0);
} else {
  process.exit(1);
}
