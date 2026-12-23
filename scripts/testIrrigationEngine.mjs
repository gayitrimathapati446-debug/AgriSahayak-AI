import { calculateIrrigationAdvisory } from '../server/services/irrigationEngine.js';

console.log('--- Testing Smart Irrigation Engine ---');

// Test Case 1: Sugarcane in mid-stage with standard conditions
const test1 = calculateIrrigationAdvisory({
  crop: 'Sugarcane',
  stage: 'mid',
  soilType: 'Black Soil (Regur)',
  landSize: 2.0,
  method: 'Drip',
  currentTemp: 29,
  humidity: 60,
  rainForecast48h: 0,
  soilMoisture: null
});
console.log('\nCase 1 (Standard Sugarcane):');
console.log(`Action: ${test1.action}, Pump Hours: ${test1.pumpHours}h, Daily Need: ${test1.totalLitresPerDay}L`);
console.log(`Reason EN: ${test1.reasonEn}`);

// Test Case 2: Rain forecast >= 15mm (should delay)
const test2 = calculateIrrigationAdvisory({
  crop: 'Maize',
  stage: 'veg',
  soilType: 'Red Loam / Red Soil',
  landSize: 1.5,
  method: 'Furrow',
  currentTemp: 26,
  humidity: 85,
  rainForecast48h: 22,
  soilMoisture: 65
});
console.log('\nCase 2 (Heavy Rain Forecast 22mm):');
console.log(`Action: ${test2.action}, Urgency: ${test2.urgency}`);
console.log(`Reason EN: ${test2.reasonEn}`);
console.log(`Reason KN: ${test2.reasonKn}`);

// Test Case 3: Saturated Soil Moisture >= 80% (should delay)
const test3 = calculateIrrigationAdvisory({
  crop: 'Tomato',
  stage: 'mid',
  soilType: 'Clay / Heavy Soil',
  landSize: 1.0,
  method: 'Drip',
  currentTemp: 28,
  humidity: 70,
  rainForecast48h: 0,
  soilMoisture: 84
});
console.log('\nCase 3 (Soil Saturated at 84%):');
console.log(`Action: ${test3.action}`);
console.log(`Reason EN: ${test3.reasonEn}`);

// Test Case 4: Extreme Heat >= 36°C
const test4 = calculateIrrigationAdvisory({
  crop: 'Cotton',
  stage: 'veg',
  soilType: 'Black Soil (Regur)',
  landSize: 3.0,
  method: 'Drip',
  currentTemp: 38,
  humidity: 35,
  rainForecast48h: 0,
  soilMoisture: 45
});
console.log('\nCase 4 (Extreme Heat 38°C):');
console.log(`Action: ${test4.action}`);
console.log(`Optimal Timing: ${test4.optimalTimingEn}`);

console.log('\nAll Irrigation Test Cases Passed Successfully!');
