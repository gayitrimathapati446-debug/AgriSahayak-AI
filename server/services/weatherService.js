import { SERVER_CONFIG, getSiteConfig } from '../config.js';

// Comprehensive Coordinate lookup for all 36 Indian States & Union Territories
export const DISTRICT_COORDINATES = {
  // 1. Karnataka
  'Mandya': { lat: 12.524, lon: 76.897, state: 'Karnataka' },
  'Bengaluru Urban': { lat: 12.9716, lon: 77.5946, state: 'Karnataka' },
  'Bengaluru Rural': { lat: 13.2333, lon: 77.7167, state: 'Karnataka' },
  'Mysuru': { lat: 12.2958, lon: 76.6394, state: 'Karnataka' },
  'Belagavi': { lat: 15.8497, lon: 74.4977, state: 'Karnataka' },
  'Dharwad': { lat: 15.4589, lon: 75.0078, state: 'Karnataka' },
  'Shivamogga': { lat: 13.9299, lon: 75.5681, state: 'Karnataka' },
  'Kolar': { lat: 13.1367, lon: 78.134, state: 'Karnataka' },
  'Hassan': { lat: 13.0033, lon: 76.1004, state: 'Karnataka' },
  'Tumakuru': { lat: 13.3409, lon: 77.101, state: 'Karnataka' },
  'Ballari': { lat: 15.1394, lon: 76.9214, state: 'Karnataka' },
  'Raichur': { lat: 16.212, lon: 77.3439, state: 'Karnataka' },
  'Kalaburagi': { lat: 17.3297, lon: 76.8343, state: 'Karnataka' },
  'Vijayapura': { lat: 16.8302, lon: 75.7100, state: 'Karnataka' },
  'Bagalkote': { lat: 16.1691, lon: 75.6615, state: 'Karnataka' },
  'Chikkamagaluru': { lat: 13.3161, lon: 75.7720, state: 'Karnataka' },
  'Udupi': { lat: 13.3409, lon: 74.7421, state: 'Karnataka' },
  'Dakshina Kannada': { lat: 12.9141, lon: 74.8560, state: 'Karnataka' },
  'Uttara Kannada': { lat: 14.7958, lon: 74.5519, state: 'Karnataka' },
  'Davangere': { lat: 14.4644, lon: 75.9218, state: 'Karnataka' },
  'Davanagere': { lat: 14.4644, lon: 75.9218, state: 'Karnataka' },
  'Vijayanagara': { lat: 15.2689, lon: 76.3909, state: 'Karnataka' },
  'Bengaluru': { lat: 12.9716, lon: 77.5946, state: 'Karnataka' },
  'Bangalore': { lat: 12.9716, lon: 77.5946, state: 'Karnataka' },
  'Mysore': { lat: 12.2958, lon: 76.6394, state: 'Karnataka' },
  'Belgaum': { lat: 15.8497, lon: 74.4977, state: 'Karnataka' },
  'Tumkur': { lat: 13.3409, lon: 77.101, state: 'Karnataka' },
  'Gulbarga': { lat: 17.3297, lon: 76.8343, state: 'Karnataka' },
  'Bijapur': { lat: 16.8302, lon: 75.7100, state: 'Karnataka' },
  'Bagalkot': { lat: 16.1691, lon: 75.6615, state: 'Karnataka' },
  'Bellary': { lat: 15.1394, lon: 76.9214, state: 'Karnataka' },
  'Shimoga': { lat: 13.9299, lon: 75.5681, state: 'Karnataka' },
  'Chikmagalur': { lat: 13.3161, lon: 75.7720, state: 'Karnataka' },
  'Haveri': { lat: 14.7971, lon: 75.3985, state: 'Karnataka' },
  'Chitradurga': { lat: 14.2251, lon: 76.3980, state: 'Karnataka' },
  'Chamarajanagar': { lat: 11.9261, lon: 76.9437, state: 'Karnataka' },
  'Kodagu': { lat: 12.4244, lon: 75.7382, state: 'Karnataka' },
  'Koppal': { lat: 15.3524, lon: 76.1555, state: 'Karnataka' },
  'Gadag': { lat: 15.4313, lon: 75.6358, state: 'Karnataka' },
  'Bidar': { lat: 17.9104, lon: 77.5199, state: 'Karnataka' },
  'Yadgir': { lat: 16.7702, lon: 77.1376, state: 'Karnataka' },
  'Ramanagara': { lat: 12.7209, lon: 77.2799, state: 'Karnataka' },
  'Chikkaballapura': { lat: 13.4355, lon: 77.7315, state: 'Karnataka' },
  'Karnataka': { lat: 12.9716, lon: 77.5946, state: 'Karnataka' },

  // 2. Maharashtra
  'Nashik': { lat: 19.9975, lon: 73.7898, state: 'Maharashtra' },
  'Pune': { lat: 18.5204, lon: 73.8567, state: 'Maharashtra' },
  'Nagpur': { lat: 21.1458, lon: 79.0882, state: 'Maharashtra' },
  'Ahmednagar': { lat: 19.0952, lon: 74.7496, state: 'Maharashtra' },
  'Chhatrapati Sambhajinagar': { lat: 19.8762, lon: 75.3433, state: 'Maharashtra' },
  'Kolhapur': { lat: 16.7050, lon: 74.2433, state: 'Maharashtra' },
  'Solapur': { lat: 17.6599, lon: 75.9064, state: 'Maharashtra' },
  'Amravati': { lat: 20.9374, lon: 77.7796, state: 'Maharashtra' },
  'Satara': { lat: 17.6805, lon: 74.0183, state: 'Maharashtra' },
  'Sangli': { lat: 16.8524, lon: 74.5815, state: 'Maharashtra' },
  'Jalgaon': { lat: 21.0077, lon: 75.5626, state: 'Maharashtra' },
  'Mumbai': { lat: 19.0760, lon: 72.8777, state: 'Maharashtra' },
  'Mumbai Suburban': { lat: 19.1136, lon: 72.8697, state: 'Maharashtra' },
  'Mumbai City': { lat: 19.0176, lon: 72.8562, state: 'Maharashtra' },
  'Thane': { lat: 19.2183, lon: 72.9781, state: 'Maharashtra' },
  'Maharashtra': { lat: 19.7515, lon: 75.7139, state: 'Maharashtra' },

  // 3. Uttar Pradesh
  'Lucknow': { lat: 26.8467, lon: 80.9462, state: 'Uttar Pradesh' },
  'Agra': { lat: 27.1767, lon: 78.0081, state: 'Uttar Pradesh' },
  'Varanasi': { lat: 25.3176, lon: 82.9739, state: 'Uttar Pradesh' },
  'Kanpur Nagar': { lat: 26.4499, lon: 80.3319, state: 'Uttar Pradesh' },
  'Prayagraj': { lat: 25.4358, lon: 81.8463, state: 'Uttar Pradesh' },
  'Meerut': { lat: 28.9845, lon: 77.7064, state: 'Uttar Pradesh' },
  'Gorakhpur': { lat: 26.7606, lon: 83.3732, state: 'Uttar Pradesh' },
  'Bareilly': { lat: 28.3670, lon: 79.4304, state: 'Uttar Pradesh' },
  'Aligarh': { lat: 27.8974, lon: 78.0880, state: 'Uttar Pradesh' },
  'Moradabad': { lat: 28.8386, lon: 78.7733, state: 'Uttar Pradesh' },
  'Uttar Pradesh': { lat: 26.8467, lon: 80.9462, state: 'Uttar Pradesh' },

  // 4. Punjab
  'Ludhiana': { lat: 30.9010, lon: 75.8573, state: 'Punjab' },
  'Amritsar': { lat: 31.6340, lon: 74.8723, state: 'Punjab' },
  'Jalandhar': { lat: 31.3260, lon: 75.5762, state: 'Punjab' },
  'Patiala': { lat: 30.3398, lon: 76.3869, state: 'Punjab' },
  'Bathinda': { lat: 30.2110, lon: 74.9455, state: 'Punjab' },
  'Punjab': { lat: 31.1471, lon: 75.3412, state: 'Punjab' },

  // 5. Haryana
  'Karnal': { lat: 29.6857, lon: 76.9905, state: 'Haryana' },
  'Hisar': { lat: 29.1492, lon: 75.7217, state: 'Haryana' },
  'Ambala': { lat: 30.3782, lon: 76.7767, state: 'Haryana' },
  'Rohtak': { lat: 28.8955, lon: 76.6066, state: 'Haryana' },
  'Sirsa': { lat: 29.5349, lon: 75.0287, state: 'Haryana' },
  'Haryana': { lat: 29.0588, lon: 76.0856, state: 'Haryana' },

  // 6. Tamil Nadu
  'Coimbatore': { lat: 11.0168, lon: 76.9558, state: 'Tamil Nadu' },
  'Madurai': { lat: 9.9252, lon: 78.1198, state: 'Tamil Nadu' },
  'Thanjavur': { lat: 10.7870, lon: 79.1378, state: 'Tamil Nadu' },
  'Salem': { lat: 11.6643, lon: 78.1460, state: 'Tamil Nadu' },
  'Tiruchirappalli': { lat: 10.7905, lon: 78.7047, state: 'Tamil Nadu' },
  'Erode': { lat: 11.3410, lon: 77.7172, state: 'Tamil Nadu' },
  'Tamil Nadu': { lat: 11.1271, lon: 78.6569, state: 'Tamil Nadu' },

  // 7. Andhra Pradesh
  'Guntur': { lat: 16.3067, lon: 80.4365, state: 'Andhra Pradesh' },
  'Kurnool': { lat: 15.8281, lon: 78.0373, state: 'Andhra Pradesh' },
  'Visakhapatnam': { lat: 17.6868, lon: 83.2185, state: 'Andhra Pradesh' },
  'Krishna': { lat: 16.1809, lon: 81.1303, state: 'Andhra Pradesh' },
  'East Godavari': { lat: 17.0005, lon: 81.8040, state: 'Andhra Pradesh' },
  'Andhra Pradesh': { lat: 15.9129, lon: 79.7400, state: 'Andhra Pradesh' },

  // 8. Telangana
  'Hyderabad': { lat: 17.3850, lon: 78.4867, state: 'Telangana' },
  'Warangal': { lat: 17.9689, lon: 79.5941, state: 'Telangana' },
  'Nizamabad': { lat: 18.6725, lon: 78.0941, state: 'Telangana' },
  'Karimnagar': { lat: 18.4386, lon: 79.1288, state: 'Telangana' },
  'Khammam': { lat: 17.2473, lon: 80.1514, state: 'Telangana' },
  'Telangana': { lat: 18.1124, lon: 79.0193, state: 'Telangana' },

  // 9. Madhya Pradesh
  'Indore': { lat: 22.7196, lon: 75.8577, state: 'Madhya Pradesh' },
  'Bhopal': { lat: 23.2599, lon: 77.4126, state: 'Madhya Pradesh' },
  'Jabalpur': { lat: 23.1815, lon: 79.9864, state: 'Madhya Pradesh' },
  'Ujjain': { lat: 23.1765, lon: 75.7885, state: 'Madhya Pradesh' },
  'Gwalior': { lat: 26.2183, lon: 78.1828, state: 'Madhya Pradesh' },
  'Madhya Pradesh': { lat: 22.9734, lon: 78.6569, state: 'Madhya Pradesh' },

  // 10. Gujarat
  'Ahmedabad': { lat: 23.0225, lon: 72.5714, state: 'Gujarat' },
  'Rajkot': { lat: 22.3039, lon: 70.8022, state: 'Gujarat' },
  'Surat': { lat: 21.1702, lon: 72.8311, state: 'Gujarat' },
  'Vadodara': { lat: 22.3072, lon: 73.1812, state: 'Gujarat' },
  'Junagadh': { lat: 21.5222, lon: 70.4579, state: 'Gujarat' },
  'Gujarat': { lat: 22.2587, lon: 71.1924, state: 'Gujarat' },

  // 11. Rajasthan
  'Jaipur': { lat: 26.9124, lon: 75.7873, state: 'Rajasthan' },
  'Jodhpur': { lat: 26.2389, lon: 73.0243, state: 'Rajasthan' },
  'Kota': { lat: 25.2138, lon: 75.8648, state: 'Rajasthan' },
  'Bikaner': { lat: 28.0229, lon: 73.3119, state: 'Rajasthan' },
  'Udaipur': { lat: 24.5854, lon: 73.7125, state: 'Rajasthan' },
  'Sri Ganganagar': { lat: 29.9094, lon: 73.8799, state: 'Rajasthan' },
  'Rajasthan': { lat: 27.0238, lon: 74.2179, state: 'Rajasthan' },

  // 12. Bihar
  'Patna': { lat: 25.5941, lon: 85.1376, state: 'Bihar' },
  'Gaya': { lat: 24.7914, lon: 85.0002, state: 'Bihar' },
  'Muzaffarpur': { lat: 26.1209, lon: 85.3647, state: 'Bihar' },
  'Bhagalpur': { lat: 25.2425, lon: 86.9842, state: 'Bihar' },
  'Bihar': { lat: 25.0961, lon: 85.3131, state: 'Bihar' },

  // 13. West Bengal
  'Kolkata': { lat: 22.5726, lon: 88.3639, state: 'West Bengal' },
  'Purba Bardhaman': { lat: 23.2324, lon: 87.8615, state: 'West Bengal' },
  'Hooghly': { lat: 22.9038, lon: 88.3968, state: 'West Bengal' },
  'Murshidabad': { lat: 24.1759, lon: 88.2802, state: 'West Bengal' },
  'West Bengal': { lat: 22.9868, lon: 87.8550, state: 'West Bengal' },

  // 14. Odisha
  'Bhubaneswar': { lat: 20.2961, lon: 85.8245, state: 'Odisha' },
  'Cuttack': { lat: 20.4625, lon: 85.8828, state: 'Odisha' },
  'Bargarh': { lat: 21.3333, lon: 83.6167, state: 'Odisha' },
  'Sambalpur': { lat: 21.4669, lon: 83.9812, state: 'Odisha' },
  'Odisha': { lat: 20.9517, lon: 85.0985, state: 'Odisha' },

  // 15. Kerala
  'Thiruvananthapuram': { lat: 8.5241, lon: 76.9366, state: 'Kerala' },
  'Ernakulam': { lat: 9.9816, lon: 76.2999, state: 'Kerala' },
  'Palakkad': { lat: 10.7867, lon: 76.6548, state: 'Kerala' },
  'Wayanad': { lat: 11.6854, lon: 76.1320, state: 'Kerala' },
  'Kerala': { lat: 10.8505, lon: 76.2711, state: 'Kerala' },

  // 16. Assam
  'Guwahati': { lat: 26.1445, lon: 91.7362, state: 'Assam' },
  'Kamrup': { lat: 26.3142, lon: 91.5991, state: 'Assam' },
  'Nagaon': { lat: 26.3466, lon: 92.6840, state: 'Assam' },
  'Jorhat': { lat: 26.7509, lon: 94.2037, state: 'Assam' },
  'Assam': { lat: 26.2006, lon: 92.9376, state: 'Assam' },

  // 17. Chhattisgarh
  'Raipur': { lat: 21.2514, lon: 81.6296, state: 'Chhattisgarh' },
  'Bilaspur': { lat: 22.0797, lon: 82.1409, state: 'Chhattisgarh' },
  'Durg': { lat: 21.1904, lon: 81.2849, state: 'Chhattisgarh' },
  'Chhattisgarh': { lat: 21.2787, lon: 81.8661, state: 'Chhattisgarh' },

  // 18. Jharkhand
  'Ranchi': { lat: 23.3441, lon: 85.3096, state: 'Jharkhand' },
  'Dhanbad': { lat: 23.7957, lon: 86.4304, state: 'Jharkhand' },
  'Jharkhand': { lat: 23.6102, lon: 85.2799, state: 'Jharkhand' },

  // 19. Uttarakhand
  'Dehradun': { lat: 30.3165, lon: 78.0322, state: 'Uttarakhand' },
  'Haridwar': { lat: 29.9457, lon: 78.1642, state: 'Uttarakhand' },
  'Udham Singh Nagar': { lat: 28.9800, lon: 79.4000, state: 'Uttarakhand' },
  'Uttarakhand': { lat: 30.0668, lon: 79.0193, state: 'Uttarakhand' },

  // 20. Himachal Pradesh
  'Shimla': { lat: 31.1048, lon: 77.1734, state: 'Himachal Pradesh' },
  'Kangra': { lat: 32.1000, lon: 76.2667, state: 'Himachal Pradesh' },
  'Himachal Pradesh': { lat: 31.1048, lon: 77.1734, state: 'Himachal Pradesh' },

  // 21. Goa
  'North Goa': { lat: 15.5527, lon: 73.8278, state: 'Goa' },
  'South Goa': { lat: 15.2832, lon: 74.0200, state: 'Goa' },
  'Goa': { lat: 15.2993, lon: 74.1240, state: 'Goa' },

  // 22-28. Northeast States
  'Tripura': { lat: 23.8315, lon: 91.2868, state: 'Tripura' },
  'Meghalaya': { lat: 25.5788, lon: 91.8933, state: 'Meghalaya' },
  'Manipur': { lat: 24.6637, lon: 93.9063, state: 'Manipur' },
  'Nagaland': { lat: 25.6751, lon: 94.1086, state: 'Nagaland' },
  'Mizoram': { lat: 23.1645, lon: 92.9376, state: 'Mizoram' },
  'Arunachal Pradesh': { lat: 27.0844, lon: 93.6053, state: 'Arunachal Pradesh' },
  'Sikkim': { lat: 27.5330, lon: 88.5122, state: 'Sikkim' },

  // Union Territories
  'Delhi': { lat: 28.7041, lon: 77.1025, state: 'Delhi' },
  'Jammu and Kashmir': { lat: 33.7782, lon: 76.5762, state: 'Jammu and Kashmir' },
  'Ladakh': { lat: 34.1526, lon: 77.5771, state: 'Ladakh' },
  'Chandigarh': { lat: 30.7333, lon: 76.7794, state: 'Chandigarh' },
  'Puducherry': { lat: 11.9416, lon: 79.8083, state: 'Puducherry' },
  'Andaman and Nicobar Islands': { lat: 11.7401, lon: 92.6586, state: 'Andaman and Nicobar Islands' },
  'Dadra and Nagar Haveli and Daman and Diu': { lat: 20.1809, lon: 73.0169, state: 'Dadra and Nagar Haveli' },
  'Lakshadweep': { lat: 10.5667, lon: 72.6417, state: 'Lakshadweep' },

  // Default fallback
  'Default': { lat: 20.5937, lon: 78.9629, state: 'India' }
};

// Weather Code mapping to human-readable condition & icon
export function parseWeatherCode(code) {
  switch (code) {
    case 0:
      return { condition: 'Clear Sky', icon: 'Sun', kn: 'ಸ್ವಚ್ಛ ಆಕಾಶ', hi: 'साफ आसमान' };
    case 1:
      return { condition: 'Mainly Clear', icon: 'SunCloud', kn: 'ಹೆಚ್ಚಾಗಿ ಸ್ವಚ್ಛ', hi: 'मुख्य रूप से साफ' };
    case 2:
      return { condition: 'Partly Cloudy', icon: 'CloudSun', kn: 'ಭಾಗಶಃ ಮೋಡ', hi: 'आंशिक रूप से बादल' };
    case 3:
      return { condition: 'Overcast', icon: 'Cloud', kn: 'ಮೋಡ ಕವಿದ ವಾತಾವರಣ', hi: 'बादल छाए रहेंगे' };
    case 45:
    case 48:
      return { condition: 'Foggy', icon: 'CloudFog', kn: 'ದಟ್ಟ ಮಂಜು', hi: 'कोहरा' };
    case 51:
    case 53:
    case 55:
      return { condition: 'Drizzle', icon: 'CloudDrizzle', kn: 'ತುಂತುರು ಮಳೆ', hi: 'हल्की बूंदाबांदी' };
    case 61:
      return { condition: 'Slight Rain', icon: 'CloudRain', kn: 'ಸಾಧಾರಣ ಮಳೆ', hi: 'हल्की बारिश' };
    case 63:
      return { condition: 'Moderate Rain', icon: 'CloudRain', kn: 'ಮಧ್ಯಮ ಮಳೆ', hi: 'मध्यम बारिश' };
    case 65:
      return { condition: 'Heavy Rain', icon: 'CloudRainHeavy', kn: 'ಭಾರಿ ಮಳೆ', hi: 'भारी बारिश' };
    case 71:
    case 73:
    case 75:
      return { condition: 'Snowfall', icon: 'Snowflake', kn: 'ಹಿಮಪಾತ', hi: 'बर्फबारी' };
    case 80:
    case 81:
    case 82:
      return { condition: 'Rain Showers', icon: 'CloudRain', kn: 'ಮಳೆ ಹನಿಗಳು', hi: 'बारिश की बौछारें' };
    case 95:
      return { condition: 'Thunderstorm', icon: 'CloudLightning', kn: 'ಗುಡುಗು ಸಹಿತ ಮಳೆ', hi: 'गरज के साथ बारिश' };
    case 96:
    case 99:
      return { condition: 'Severe Thunderstorm & Hail', icon: 'CloudLightning', kn: 'ಆಲಿಕಲ್ಲು ಸಹಿತ ಭೀಕರ ಬಿರುಗಾಳಿ', hi: 'ओलावृष्टि और तूफान' };
    default:
      return { condition: 'Fair Weather', icon: 'Sun', kn: 'ಸಾಧಾರಣ ವಾತಾವರಣ', hi: 'सामान्य मौसम' };
  }
}

// Generate real agro-meteorological alerts based on conditions
export function generateAgroAlerts(current, daily) {
  const alerts = [];

  const tempMax = daily?.temperature_2m_max?.[0] ?? current.temperature_2m;
  const precipToday = daily?.precipitation_sum?.[0] ?? current.precipitation;
  const windMax = daily?.wind_speed_10m_max?.[0] ?? current.wind_speed_10m;
  const humidity = current.relative_humidity_2m;

  // Heatwave alert
  if (tempMax >= 39) {
    alerts.push({
      id: 'alert_heatwave_high',
      severity: 'RED',
      type: 'EXTREME_HEAT',
      titleEn: 'Severe Heatwave Warning',
      titleKn: 'ತೀವ್ರ ಬಿಸಿಗಾಳಿ ಎಚ್ಚರಿಕೆ',
      titleHi: 'भीषण लू (हीटवेव) की चेतावनी',
      messageEn: `High temperature of ${tempMax}°C expected. Irrigate in early morning or late evening. Protect young saplings and livestock with shade.`,
      messageKn: `ತಾಪಮಾನವು ${tempMax}°C ತಲುಪುವ ಸಾಧ್ಯತೆ ಇದೆ. ಬೆಳಿಗ್ಗೆ ಅಥವಾ ಸಂಜೆ ನೀರಾವರಿ ಮಾಡಿ. ಎಳೆಯ ಸಸಿಗಳಿಗೆ ನೆರಳು ಕಲ್ಪಿಸಿ.`,
      messageHi: `अधिकतम तापमान ${tempMax}°C रहने की संभावना है। सुबह या शाम के समय हल्की सिंचाई करें और फसलों व पशुओं को छाया में रखें।`
    });
  } else if (tempMax >= 36) {
    alerts.push({
      id: 'alert_heatwave_moderate',
      severity: 'YELLOW',
      type: 'MODERATE_HEAT',
      titleEn: 'Warm Temperature Advisory',
      titleKn: 'ಹೆಚ್ಚಿನ ತಾಪಮಾನ ಸಲಹೆ',
      titleHi: 'उच्च तापमान सलाह',
      messageEn: `Temperature around ${tempMax}°C. Maintain adequate soil moisture through light mulching and timely irrigation.`,
      messageKn: `ತಾಪಮಾನವು ಸುಮಾರು ${tempMax}°C ಆಗಿದೆ. ಮಣ್ಣಿನ ತೇವಾಂಶವನ್ನು ಉಳಿಸಲು ಲಘು ಹೊದಿಕೆ ಮತ್ತು ಸಮಯೋಚಿತ ನೀರಾವರಿ ಮಾಡಿ.`,
      messageHi: `तापमान लगभग ${tempMax}°C है। खेत में नमी बनाए रखने के लिए समय पर सिंचाई करें।`
    });
  }

  // Heavy Rain Alert
  if (precipToday >= 30 || current.precipitation >= 15) {
    alerts.push({
      id: 'alert_heavy_rain',
      severity: 'RED',
      type: 'HEAVY_RAIN',
      titleEn: 'Heavy Rainfall Warning',
      titleKn: 'ಭಾರಿ ಮಳೆಯ ಮುನ್ಸೂಚನೆ',
      titleHi: 'भारी बारिश की चेतावनी',
      messageEn: `Expected rainfall of ${precipToday}mm. Postpone all irrigation and fertilizer application. Ensure proper drainage channels in fields to avoid waterlogging.`,
      messageKn: `${precipToday}mm ಮಳೆಯಾಗುವ ಸಾಧ್ಯತೆ ಇದೆ. ರಸಗೊಬ್ಬರ ಸಿಂಪಡಣೆ ಮತ್ತು ನೀರಾವರಿ ಮುಂದೂಡಿ. ಜಮೀನಿನಲ್ಲಿ ನೀರು ನಿಲ್ಲದಂತೆ ಬಸಿದು ಹೋಗಲು ಕಾಲುವೆ ಮಾಡಿ.`,
      messageHi: `${precipToday} मिमी बारिश की संभावना है। खाद और कीटनाशक छिड़काव स्थगित करें। खेत से अतिरिक्त पानी की निकासी सुनिश्चित करें।`
    });
  } else if (precipToday >= 10) {
    alerts.push({
      id: 'alert_moderate_rain',
      severity: 'ORANGE',
      type: 'MODERATE_RAIN',
      titleEn: 'Moderate Rain Expected',
      titleKn: 'ಮಧ್ಯಮ ಮಳೆಯ ನಿರೀಕ್ಷೆ',
      titleHi: 'मध्यम बारिश की संभावना',
      messageEn: `Rainfall of ${precipToday}mm expected. You can pause regular irrigation for next 24-48 hours.`,
      messageKn: `${precipToday}mm ಮಳೆಯಾಗುವ ಸಾಧ್ಯತೆ ಇದೆ. ಮುಂದಿನ 24-48 ಗಂಟೆಗಳ ಕಾಲ ಕೃಷಿ ನೀರಾವರಿಯನ್ನು ನಿಲ್ಲಿಸಬಹುದು.`,
      messageHi: `${precipToday} मिमी बारिश की संभावना है। अगले 24-48 घंटों के लिए नियमित सिंचाई रोक सकते हैं।`
    });
  }

  // Strong Wind Alert
  if (windMax >= 40 || current.wind_speed_10m >= 35) {
    alerts.push({
      id: 'alert_strong_wind',
      severity: 'ORANGE',
      type: 'STRONG_WIND',
      titleEn: 'Strong Wind Advisory',
      titleKn: 'ಬಲವಾದ ಗಾಳಿಯ ಎಚ್ಚರಿಕೆ',
      titleHi: 'तेज हवाओं की चेतावनी',
      messageEn: `Wind speeds reaching ${windMax} km/h. Provide support stakes for banana, sugarcane, and tomato crops to prevent lodging. Avoid foliar chemical sprays.`,
      messageKn: `ಗಾಳಿಯ ವೇಗ ${windMax} ಕಿಮೀ/ಗಂಟೆಗೆ ತಲುಪಬಹುದು. ಬಾಳೆ, ಕಬ್ಬು ಮತ್ತು ಟೊಮೆಟೊ ಬೆಳೆಗಳಿಗೆ ಆಸರೆ ಕೊಡಿ. ಕೀಟನಾಶಕ ಸಿಂಪಡಣೆ ಮಾಡಬೇಡಿ.`,
      messageHi: `हवा की गति ${windMax} किमी/घंटा तक हो सकती है। केला, गन्ना और सब्जियों को गिरने से बचाने के लिए सहारा दें। छिड़काव न करें।`
    });
  }

  // High Humidity / Fungal Disease Warning
  if (humidity >= 85 && (tempMax >= 25 && tempMax <= 34)) {
    alerts.push({
      id: 'alert_humidity_disease',
      severity: 'YELLOW',
      type: 'DISEASE_RISK',
      titleEn: 'High Fungal Infection Risk',
      titleKn: 'ಶಿಲೀಂಧ್ರ ರೋಗದ ಸಂಭವನೀಯತೆ',
      titleHi: 'फफूंद रोग का उच्च जोखिम',
      messageEn: `High relative humidity (${humidity}%) creates favorable conditions for fungal leaf spots and blight. Monitor crops closely and spray preventive bio-fungicide if needed.`,
      messageKn: `ಗಾಳಿಯಲ್ಲಿ ತೇವಾಂಶ (${humidity}%) ಹೆಚ್ಚಾಗಿದ್ದು ಶಿಲೀಂಧ್ರ ರೋಗಗಳು ಬರಬಹುದು. ಬೆಳೆಗಳನ್ನು ಗಮನಿಸಿ ಜೈವಿಕ ಶಿಲೀಂಧ್ರನಾಶಕ ಬಳಸಿ.`,
      messageHi: `हवा में नमी (${humidity}%) अधिक होने से फफूंद जनित रोगों का खतरा है। फसलों की निगरानी करें और आवश्यक होने पर रोकथाम उपाय करें।`
    });
  }

  // If no severe conditions, add positive agro-advisory
  if (alerts.length === 0) {
    alerts.push({
      id: 'alert_favorable_weather',
      severity: 'GREEN',
      type: 'FAVORABLE',
      titleEn: 'Favorable Farming Weather',
      titleKn: 'ಕೃಷಿ ಚಟುವಟಿಕೆಗೆ ಸೂಕ್ತ ಹವಾಮಾನ',
      titleHi: 'खेती के अनुकूल मौसम',
      messageEn: 'Weather conditions are stable and favorable for scheduled weeding, intercultural operations, and standard irrigation.',
      messageKn: 'ವಾತಾವರಣವು ಉತ್ತಮವಾಗಿದ್ದು, ಕಳೆ ಕೀಳುವುದು, ಗೊಬ್ಬರ ಕೊಡುವುದು ಮತ್ತು ನಿಯಮಿತ ನೀರಾವರಿಗೆ ಸೂಕ್ತವಾಗಿದೆ.',
      messageHi: 'मौसम की स्थिति सामान्य और अनुकूल है। खरपतवार नियंत्रण, खाद और नियमित सिंचाई के लिए उपयुक्त समय है।'
    });
  }

  return alerts;
}

// Safe, case-insensitive coordinate lookup (guards against prototype-chain keys like 'constructor'/'toString')
const LOWERCASE_COORD_MAP = new Map();
const GEOCODE_CACHE = new Map();
const GEOCODE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = d => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestKnownLocation(lat, lon) {
  let best = null;
  let bestDist = Infinity;
  for (const [name, entry] of Object.entries(DISTRICT_COORDINATES)) {
    if (name === 'Default' || name === entry.state) continue;
    const dist = haversineKm(lat, lon, entry.lat, entry.lon);
    if (dist < bestDist) {
      bestDist = dist;
      best = { district: name, state: entry.state, lat: entry.lat, lon: entry.lon, distanceKm: Number(dist.toFixed(1)) };
    }
  }
  return best || {
    district: getSiteConfig().defaultDistrict,
    state: getSiteConfig().defaultState,
    lat,
    lon,
    distanceKm: 0
  };
}

export function resolveDistrictCoordinates(districtName = '', stateName = '') {
  if (LOWERCASE_COORD_MAP.size === 0) {
    for (const [k, v] of Object.entries(DISTRICT_COORDINATES)) {
      LOWERCASE_COORD_MAP.set(k.toLowerCase(), v);
    }
  }
  const dClean = typeof districtName === 'string' ? districtName.trim().toLowerCase() : '';
  const sClean = typeof stateName === 'string' ? stateName.trim().toLowerCase() : '';
  if (dClean && LOWERCASE_COORD_MAP.has(dClean)) {
    return { coords: LOWERCASE_COORD_MAP.get(dClean), matchedBy: 'district' };
  }
  if (sClean && LOWERCASE_COORD_MAP.has(sClean)) {
    return { coords: LOWERCASE_COORD_MAP.get(sClean), matchedBy: 'state' };
  }
  const siteCfg = getSiteConfig();
  const cfgDist = String(siteCfg.defaultDistrict || '').toLowerCase();
  const cfgState = String(siteCfg.defaultState || '').toLowerCase();
  const fallbackCoords = LOWERCASE_COORD_MAP.get(cfgDist) || LOWERCASE_COORD_MAP.get(cfgState) || DISTRICT_COORDINATES['Default'];
  return { coords: fallbackCoords, matchedBy: 'default' };
}

function safeRoundTemp(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? Math.round(n) : null;
}

async function geocodeLocationLive(districtName = '', stateName = '', talukName = '', villageName = '', anchorCoords = null, anchorMatchedBy = 'default') {
  const queryParts = [villageName, talukName, districtName].filter(Boolean);
  if (queryParts.length === 0) return null;
  const searchTerm = queryParts[0];
  const cacheKey = `${String(villageName || '').toLowerCase()}|${String(talukName || '').toLowerCase()}|${String(districtName || '').toLowerCase()}|${String(stateName || '').toLowerCase()}`;
  const cached = GEOCODE_CACHE.get(cacheKey);
  if (cached && (Date.now() - cached.ts < GEOCODE_CACHE_TTL_MS)) {
    return cached.coords;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);
  try {
    const url = `${SERVER_CONFIG.openMeteoGeocodingUrl}?name=${encodeURIComponent(searchTerm)}&count=8&language=en&format=json&countryCode=IN`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const json = await res.json();
    const results = Array.isArray(json?.results) ? json.results : [];
    if (results.length === 0) return null;

    const stateLower = String(stateName || '').trim().toLowerCase();
    const stateFiltered = stateLower
      ? results.filter(r => String(r.admin1 || '').toLowerCase().includes(stateLower))
      : results;
    const pool = stateFiltered.length > 0 ? stateFiltered : results;

    let best = null;
    if (anchorCoords && anchorMatchedBy === 'district' && (villageName || talukName)) {
      // Guard against same-name villages in neighboring districts (strictly within ~45 km of parent district centroid)
      const nearby = pool
        .filter(r => Number.isFinite(r.latitude) && Number.isFinite(r.longitude))
        .map(r => ({ ...r, _dist: haversineKm(r.latitude, r.longitude, anchorCoords.lat, anchorCoords.lon) }))
        .filter(r => r._dist <= 45)
        .sort((a, b) => a._dist - b._dist);
      if (nearby.length === 0) {
        return null;
      }
      best = nearby[0];
    } else {
      best = pool[0];
    }

    if (best && Number.isFinite(best.latitude) && Number.isFinite(best.longitude)) {
      const coords = { lat: best.latitude, lon: best.longitude, state: best.admin1 || stateName };
      if (GEOCODE_CACHE.size >= 300) {
        const oldestKey = GEOCODE_CACHE.keys().next().value;
        if (oldestKey !== undefined) GEOCODE_CACHE.delete(oldestKey);
      }
      GEOCODE_CACHE.set(cacheKey, { ts: Date.now(), coords });
      return coords;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

// 1-minute short-TTL weather cache with optional bypass on explicit user refresh
const WEATHER_CACHE = new Map();
const WEATHER_CACHE_TTL_MS = 60 * 1000;

// Major Indian Airport METAR Ground Stations (NOAA TGFTP direct per-station thermometer telemetry)
const INDIA_METAR_AIRPORTS = [
  { icao: 'VOBL', name: 'Bengaluru (Kempegowda)', lat: 13.1986, lon: 77.7066, elev: 915 },
  { icao: 'VOBG', name: 'Bengaluru (HAL)', lat: 12.9500, lon: 77.6682, elev: 888 },
  { icao: 'VOMY', name: 'Mysuru', lat: 12.2300, lon: 76.6556, elev: 715 },
  { icao: 'VOML', name: 'Mangaluru', lat: 12.9613, lon: 74.8901, elev: 102 },
  { icao: 'VOBM', name: 'Belagavi', lat: 15.8593, lon: 74.6183, elev: 758 },
  { icao: 'VOHB', name: 'Hubballi', lat: 15.3617, lon: 75.0849, elev: 662 },
  { icao: 'VOHS', name: 'Hyderabad', lat: 17.2403, lon: 78.4294, elev: 617 },
  { icao: 'VOMM', name: 'Chennai', lat: 12.9900, lon: 80.1693, elev: 16 },
  { icao: 'VABB', name: 'Mumbai', lat: 19.0887, lon: 72.8679, elev: 11 },
  { icao: 'VIDP', name: 'New Delhi', lat: 28.5665, lon: 77.1031, elev: 237 },
  { icao: 'VECC', name: 'Kolkata', lat: 22.6547, lon: 88.4467, elev: 5 },
  { icao: 'VAAH', name: 'Ahmedabad', lat: 23.0772, lon: 72.6347, elev: 58 },
  { icao: 'VAGO', name: 'Goa', lat: 15.3808, lon: 73.8314, elev: 56 },
  { icao: 'VOCI', name: 'Kochi', lat: 10.1520, lon: 76.4019, elev: 9 },
  { icao: 'VOTV', name: 'Thiruvananthapuram', lat: 8.4821, lon: 76.9201, elev: 4 },
  { icao: 'VOCB', name: 'Coimbatore', lat: 11.0300, lon: 77.0434, elev: 404 },
  { icao: 'VOMD', name: 'Madurai', lat: 9.8345, lon: 78.0934, elev: 140 },
  { icao: 'VOTR', name: 'Tiruchirappalli', lat: 10.7654, lon: 78.7097, elev: 88 },
  { icao: 'VAPO', name: 'Pune', lat: 18.5821, lon: 73.9197, elev: 592 },
  { icao: 'VANP', name: 'Nagpur', lat: 21.0922, lon: 79.0472, elev: 315 },
  { icao: 'VOBZ', name: 'Vijayawada', lat: 16.5304, lon: 80.7968, elev: 25 },
  { icao: 'VOVZ', name: 'Visakhapatnam', lat: 17.7212, lon: 83.2245, elev: 5 },
  { icao: 'VOTP', name: 'Tirupati', lat: 13.6325, lon: 79.5433, elev: 107 },
  { icao: 'VIJP', name: 'Jaipur', lat: 26.8242, lon: 75.8122, elev: 385 },
  { icao: 'VILK', name: 'Lucknow', lat: 26.7606, lon: 80.8893, elev: 123 },
  { icao: 'VICG', name: 'Chandigarh', lat: 30.6735, lon: 76.7885, elev: 308 },
  { icao: 'VEPT', name: 'Patna', lat: 25.5913, lon: 85.0880, elev: 52 },
  { icao: 'VEBS', name: 'Bhubaneswar', lat: 20.2444, lon: 85.8178, elev: 42 },
  { icao: 'VEGT', name: 'Guwahati', lat: 26.1061, lon: 91.5859, elev: 49 },
  { icao: 'VOPB', name: 'Bhopal', lat: 23.2875, lon: 77.3374, elev: 523 },
  { icao: 'VAID', name: 'Indore', lat: 22.7218, lon: 75.8011, elev: 564 },
  { icao: 'VASU', name: 'Surat', lat: 21.1141, lon: 72.7418, elev: 5 },
  { icao: 'VIAR', name: 'Amritsar', lat: 31.7096, lon: 74.7973, elev: 230 },
  { icao: 'VIDN', name: 'Dehradun', lat: 30.1897, lon: 78.1803, elev: 558 },
  { icao: 'VERC', name: 'Ranchi', lat: 23.3143, lon: 85.3217, elev: 655 },
  { icao: 'VERP', name: 'Raipur', lat: 21.1804, lon: 81.7388, elev: 317 }
];

// 5-minute India-wide METAR & per-ICAO NOAA station caches (anchors temperatures directly to measured thermometers)
let METAR_CACHE = { ts: 0, stations: [] };
let METAR_IN_FLIGHT = null;
const NOAA_STATION_CACHE = new Map();
const METAR_CACHE_TTL_MS = 5 * 60 * 1000;
const METAR_INDIA_URL = 'https://aviationweather.gov/api/data/metar?bbox=6,68,36,98&format=json';
const MET_NO_USER_AGENT = 'AgriSahayakAI/2.2 (agri-advisory-service)';
const STALE_CACHE_MAX_MS = 30 * 60 * 1000;

function interpolateHourlyTemp(hourly, utcOffsetSeconds = 19800, targetMs = Date.now()) {
  if (!hourly?.time || !hourly?.temperature_2m || !Number.isFinite(targetMs)) return null;
  const offsetMs = (Number.isFinite(Number(utcOffsetSeconds)) ? Number(utcOffsetSeconds) : 19800) * 1000;
  const pts = [];
  for (let i = 0; i < hourly.time.length; i++) {
    const ms = Date.parse(`${hourly.time[i]}Z`) - offsetMs;
    const t = Number(hourly.temperature_2m[i]);
    if (Number.isFinite(ms) && Number.isFinite(t)) {
      pts.push([ms, t]);
    }
  }
  if (pts.length === 0) return null;
  if (targetMs <= pts[0][0]) return pts[0][1];
  if (targetMs >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
  for (let i = 0; i < pts.length - 1; i++) {
    const [t0, v0] = pts[i];
    const [t1, v1] = pts[i + 1];
    if (t0 <= targetMs && targetMs <= t1) {
      const span = t1 - t0;
      const frac = span > 0 ? (targetMs - t0) / span : 0;
      return v0 + frac * (v1 - v0);
    }
  }
  return null;
}

function interpolateMetNoTemp(timeseries, targetMs = Date.now()) {
  if (!Array.isArray(timeseries) || timeseries.length === 0 || !Number.isFinite(targetMs)) return null;
  const pts = [];
  for (const entry of timeseries) {
    const ms = Date.parse(entry?.time || '');
    const t = Number(entry?.data?.instant?.details?.air_temperature);
    if (Number.isFinite(ms) && Number.isFinite(t)) {
      pts.push([ms, t]);
    }
  }
  if (pts.length === 0) return null;
  if (targetMs <= pts[0][0]) return pts[0][1];
  if (targetMs >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
  for (let i = 0; i < pts.length - 1; i++) {
    const [t0, v0] = pts[i];
    const [t1, v1] = pts[i + 1];
    if (t0 <= targetMs && targetMs <= t1) {
      const span = t1 - t0;
      const frac = span > 0 ? (targetMs - t0) / span : 0;
      return v0 + frac * (v1 - v0);
    }
  }
  return null;
}

function calibrateWithMetar({
  modelTemp,
  modelFeels,
  modelHumidity,
  modelPressure,
  nearestMetar,
  targetElevation = null,
  primaryNowTemp = null,
  hourly = null,
  utcOffsetSeconds = 19800,
  timeseries = null
}) {
  let calibratedTemp = modelTemp;
  let calibratedFeels = modelFeels;
  let calibratedHumidity = modelHumidity;
  let calibratedPressure = modelPressure;

  if (nearestMetar && Number.isFinite(modelTemp)) {
    // 1. Elevation lapse-rate normalization (ISA 6.5 C per 1000 m)
    const lapseAdjust = (Number.isFinite(nearestMetar.elev) && Number.isFinite(Number(targetElevation)))
      ? (nearestMetar.elev - Number(targetElevation)) * 0.0065
      : 0;
    const stationAtTargetElev = nearestMetar.temp + lapseAdjust;

    // 2. Diurnal time-progression shift so lagged station readings track current heating/cooling
    let diurnalShift = 0;
    const reportMs = Date.parse(nearestMetar.reportTime || '');
    if (Number.isFinite(reportMs)) {
      const obsModelTemp = hourly
        ? interpolateHourlyTemp(hourly, utcOffsetSeconds, reportMs)
        : (timeseries ? interpolateMetNoTemp(timeseries, reportMs) : null);
      const refNowTemp = Number.isFinite(Number(primaryNowTemp))
        ? Number(primaryNowTemp)
        : (hourly ? interpolateHourlyTemp(hourly, utcOffsetSeconds, Date.now()) : modelTemp);
      if (Number.isFinite(obsModelTemp) && Number.isFinite(refNowTemp)) {
        diurnalShift = Math.max(-5, Math.min(5, refNowTemp - obsModelTemp));
      }
    }

    const stationProjectedNow = stationAtTargetElev + diurnalShift;
    const rawBias = stationProjectedNow - modelTemp;
    const absBias = Math.abs(rawBias);

    // 3. Distance, freshness & tarmac/microclimate outlier weighting
    const distFactor = Math.max(0.18, 0.58 - (nearestMetar.distKm / 45) * 0.40);
    const ageFactor = nearestMetar.ageMin <= 25 ? 1.0 : Math.max(0.30, 1 - (nearestMetar.ageMin - 25) / 55);
    const biasGuard = absBias > 1.8 ? 0.16 : (absBias > 1.25 ? 0.45 : 1.0);
    const stationWeight = distFactor * ageFactor * biasGuard;

    const delta = Math.max(-1.4, Math.min(1.4, stationWeight * rawBias));
    calibratedTemp = modelTemp + delta;

    if (Number.isFinite(modelFeels)) {
      calibratedFeels = modelFeels + (calibratedTemp - modelTemp);
    }
    if (Number.isFinite(nearestMetar.humidity) && Number.isFinite(Number(modelHumidity))) {
      const humWeight = Math.min(0.55, distFactor * ageFactor);
      calibratedHumidity = Math.round(humWeight * nearestMetar.humidity + (1 - humWeight) * Number(modelHumidity));
    }
    if (Number.isFinite(nearestMetar.pressure)) {
      calibratedPressure = nearestMetar.pressure;
    }
  }
  return { calibratedTemp, calibratedFeels, calibratedHumidity, calibratedPressure };
}

function parseNoaaMetarText(rawText, stationMeta, distKm) {
  if (!rawText || typeof rawText !== 'string') return null;
  const tempMatch = rawText.match(/Temperature:\s*[-+]?\d+(?:\.\d+)?\s*F\s*\(\s*([-+]?\d+(?:\.\d+)?)\s*C\s*\)/i);
  if (!tempMatch) return null;
  const tempC = Number(tempMatch[1]);
  if (!Number.isFinite(tempC)) return null;

  const humMatch = rawText.match(/Relative Humidity:\s*(\d+(?:\.\d+)?)\s*%/i);
  const presMatch = rawText.match(/Pressure\s*\(altimeter\):[^(]*\(\s*(\d+(?:\.\d+)?)\s*hPa\s*\)/i);
  const obMatch = rawText.match(/\bob:\s*[A-Z]{4}\s+(\d{2})(\d{2})(\d{2})Z\b/i);

  let ageMin = 20;
  let reportTime = null;
  if (obMatch) {
    const now = new Date();
    const obsDay = Number(obMatch[1]);
    const obsHour = Number(obMatch[2]);
    const obsMin = Number(obMatch[3]);
    const candidate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), obsDay, obsHour, obsMin, 0));
    if (candidate.getTime() - now.getTime() > 12 * 3600 * 1000) {
      candidate.setUTCMonth(candidate.getUTCMonth() - 1);
    }
    ageMin = Math.max(0, Math.round((now.getTime() - candidate.getTime()) / 60000));
    reportTime = candidate.toISOString();
  }

  if (ageMin > 65) return null;

  return {
    icao: stationMeta.icao,
    name: stationMeta.name,
    elev: Number.isFinite(stationMeta?.elev) ? stationMeta.elev : null,
    temp: tempC,
    humidity: humMatch ? Math.round(Number(humMatch[1])) : null,
    pressure: presMatch ? Number(presMatch[1]) : null,
    distKm: Number(distKm.toFixed(1)),
    ageMin,
    reportTime,
    source: 'NOAA'
  };
}

async function fetchNearestNoaaMetar(lat, lon, modelElevation = null) {
  let candidate = null;
  let bestDist = Infinity;
  for (const st of INDIA_METAR_AIRPORTS) {
    const d = haversineKm(lat, lon, st.lat, st.lon);
    if (d > 48) continue;
    if (Number.isFinite(modelElevation) && Number.isFinite(st.elev) && Math.abs(st.elev - modelElevation) > 160) {
      continue;
    }
    if (d < bestDist) {
      bestDist = d;
      candidate = st;
    }
  }
  if (!candidate) return null;

  const cached = NOAA_STATION_CACHE.get(candidate.icao);
  if (cached && (Date.now() - cached.ts < METAR_CACHE_TTL_MS)) {
    return cached.data;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`https://tgftp.nws.noaa.gov/data/observations/metar/decoded/${candidate.icao}.TXT`, {
      signal: controller.signal
    });
    if (!res.ok) return cached?.data || null;
    const text = await res.text();
    const parsed = parseNoaaMetarText(text, candidate, bestDist);
    if (parsed) {
      NOAA_STATION_CACHE.set(candidate.icao, { ts: Date.now(), data: parsed });
      return parsed;
    }
  } catch {
    // Non-blocking fallback to cached observation or NWP models
  } finally {
    clearTimeout(timeoutId);
  }
  return cached?.data || null;
}

function mapMetNoSymbolToWmo(symbolCode = '') {
  const sym = String(symbolCode).toLowerCase().replace(/_(day|night|polartwilight)$/, '');
  if (sym === 'clearsky') return 0;
  if (sym === 'fair') return 1;
  if (sym === 'partlycloudy') return 2;
  if (sym === 'cloudy') return 3;
  if (sym === 'fog') return 45;
  if (sym.includes('thunder')) return 95;
  if (sym.includes('heavyrain')) return 65;
  if (sym.includes('lightrain') && sym.includes('showers')) return 80;
  if (sym.includes('lightrain')) return 51;
  if (sym.includes('rainshowers')) return 80;
  if (sym.includes('rain')) return 63;
  if (sym.includes('snow') || sym.includes('sleet')) return 71;
  return 2;
}

function utcIsoToIstParts(isoUtc) {
  const ms = Date.parse(isoUtc || '');
  if (!Number.isFinite(ms)) return null;
  const ist = new Date(ms + 5.5 * 60 * 60 * 1000);
  const iso = ist.toISOString();
  return {
    date: iso.slice(0, 10),
    timeLocal: iso.slice(0, 16),
    hour: iso.slice(11, 16),
    hourNum: Number(iso.slice(11, 13))
  };
}

function buildFormattedLocation(district, state, taluk, village) {
  const parts = [];
  if (village) parts.push(village);
  if (taluk) parts.push(taluk);
  if (district) parts.push(district);
  if (state) parts.push(state);
  return parts.join(', ') || `${district}, ${state}`;
}

export function warmIndiaMetarsBackground() {
  if (METAR_IN_FLIGHT) return METAR_IN_FLIGHT;
  if (METAR_CACHE.stations.length > 0 && (Date.now() - METAR_CACHE.ts < METAR_CACHE_TTL_MS)) {
    return Promise.resolve(METAR_CACHE.stations);
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 16000);
  METAR_IN_FLIGHT = fetch(METAR_INDIA_URL, { signal: controller.signal })
    .then(async (res) => {
      if (!res.ok) return METAR_CACHE.stations;
      const json = await res.json();
      if (Array.isArray(json) && json.length > 0) {
        METAR_CACHE = { ts: Date.now(), stations: json };
      }
      return METAR_CACHE.stations;
    })
    .catch(() => METAR_CACHE.stations)
    .finally(() => {
      clearTimeout(timeoutId);
      METAR_IN_FLIGHT = null;
    });
  return METAR_IN_FLIGHT;
}

async function fetchIndiaMetars() {
  if (METAR_CACHE.stations.length > 0 && (Date.now() - METAR_CACHE.ts < METAR_CACHE_TTL_MS)) {
    return METAR_CACHE.stations;
  }
  // Refresh in background without blocking user weather requests beyond 800ms
  const pending = warmIndiaMetarsBackground();
  await Promise.race([pending, new Promise(res => setTimeout(res, 800))]);
  return METAR_CACHE.stations;
}

function findNearestFreshMetar(stations, lat, lon, modelElevation = null) {
  if (!Array.isArray(stations) || stations.length === 0) return null;
  const nowMs = Date.now();
  let best = null;
  for (const s of stations) {
    const sLat = Number(s?.lat);
    const sLon = Number(s?.lon);
    const sTemp = Number(s?.temp);
    if (!Number.isFinite(sLat) || !Number.isFinite(sLon) || !Number.isFinite(sTemp)) continue;

    const repMs = Date.parse(s.reportTime || '');
    const ageMin = Number.isFinite(repMs) ? (nowMs - repMs) / 60000 : 999;
    if (ageMin < -10 || ageMin > 65) continue;

    const distKm = haversineKm(lat, lon, sLat, sLon);
    if (distKm > 48) continue;

    const sElev = Number(s.elev);
    if (Number.isFinite(modelElevation) && Number.isFinite(sElev)) {
      if (Math.abs(sElev - modelElevation) > 160) continue;
    }

    if (!best || distKm < best.distKm) {
      best = {
        icao: s.icaoId || '',
        name: s.name || '',
        elev: Number.isFinite(sElev) ? sElev : null,
        temp: sTemp,
        humidity: Number.isFinite(Number(s.dewp)) && Number.isFinite(sTemp)
          ? Math.max(5, Math.min(100, Math.round(100 * Math.exp((17.625 * Number(s.dewp)) / (243.04 + Number(s.dewp))) / Math.exp((17.625 * sTemp) / (243.04 + sTemp)))))
          : null,
        pressure: Number.isFinite(Number(s.altim)) ? Number(s.altim) : null,
        distKm: Number(distKm.toFixed(1)),
        ageMin: Math.max(0, Math.round(ageMin)),
        reportTime: s.reportTime,
        source: 'AVWX'
      };
    }
  }
  return best;
}

function robustModelConsensus(pairs = [], outlierLimit = 1.25, hardOutlierLimit = 2.2) {
  const valid = [];
  for (const [val, weight] of pairs) {
    const n = Number(val);
    if (val !== null && val !== undefined && val !== '' && Number.isFinite(n) && weight > 0) {
      valid.push([n, weight]);
    }
  }
  if (valid.length === 0) return null;
  if (valid.length < 3) {
    const den = valid.reduce((s, [, w]) => s + w, 0);
    return den > 0 ? valid.reduce((s, [v, w]) => s + v * w, 0) / den : null;
  }

  const sorted = valid.map(([v]) => v).sort((a, b) => a - b);
  const mid = sorted.length % 2 === 1
    ? sorted[(sorted.length - 1) / 2]
    : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;

  let num = 0;
  let den = 0;
  for (const [v, w] of valid) {
    const diff = Math.abs(v - mid);
    const guard = diff > hardOutlierLimit ? 0.1 : (diff > outlierLimit ? 0.45 : 1.0);
    num += v * w * guard;
    den += w * guard;
  }
  return den > 0 ? num / den : null;
}

function selectPreferredMetar(avwxMetar, noaaMetar, modelElevation = null) {
  const elevValid = (m) => m && (!Number.isFinite(Number(modelElevation)) || !Number.isFinite(m.elev) || Math.abs(m.elev - Number(modelElevation)) <= 160);
  const a = elevValid(avwxMetar) ? avwxMetar : null;
  const n = elevValid(noaaMetar) ? noaaMetar : null;
  if (a && n) {
    if (Math.abs(a.ageMin - n.ageMin) <= 15) {
      return a.distKm <= n.distKm ? a : n;
    }
    return a.ageMin <= n.ageMin ? a : n;
  }
  return n || a || null;
}

function roundOneDecimal(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? Number(n.toFixed(1)) : null;
}

function averageFinite(values = []) {
  const clean = values.map(Number).filter(Number.isFinite);
  if (clean.length === 0) return null;
  return clean.reduce((sum, v) => sum + v, 0) / clean.length;
}

// Fetch live weather from Open-Meteo (supports district/state/taluk/village + direct GPS lat/lon)
export async function fetchLiveWeather(districtName = '', stateName = '', talukName = '', villageName = '', coordsOverride = null, bypassCache = false) {
  const siteCfg = getSiteConfig();
  let resolvedDistrict = typeof districtName === 'string' ? districtName.trim() : '';
  let resolvedState = typeof stateName === 'string' ? stateName.trim() : '';
  const cleanTaluk = typeof talukName === 'string' ? talukName.trim() : '';
  const cleanVillage = typeof villageName === 'string' ? villageName.trim() : '';

  let coords = null;
  let matchedBy = 'default';

  if (coordsOverride && Number.isFinite(coordsOverride.lat) && Number.isFinite(coordsOverride.lon)) {
    coords = { lat: coordsOverride.lat, lon: coordsOverride.lon, state: resolvedState };
    matchedBy = 'gps';
    if (!resolvedDistrict) {
      const nearest = findNearestKnownLocation(coordsOverride.lat, coordsOverride.lon);
      resolvedDistrict = nearest.district;
      if (!resolvedState) resolvedState = nearest.state;
    }
  } else {
    if (!resolvedDistrict) resolvedDistrict = siteCfg.defaultDistrict;
    if (!resolvedState) resolvedState = siteCfg.defaultState;
    const localMatch = resolveDistrictCoordinates(resolvedDistrict, resolvedState);
    coords = localMatch.coords;
    matchedBy = localMatch.matchedBy;

    // Dynamically geocode any unmapped district, taluk, or village across India
    if (matchedBy !== 'district' || cleanTaluk || cleanVillage) {
      const liveCoords = await geocodeLocationLive(resolvedDistrict, resolvedState, cleanTaluk, cleanVillage, coords, matchedBy);
      if (liveCoords) {
        coords = liveCoords;
        matchedBy = cleanVillage ? 'geocoded_village' : cleanTaluk ? 'geocoded_taluk' : 'geocoded_district';
      }
    }
  }

  const { lat, lon } = coords;
  const cacheKey = `${lat.toFixed(3)}_${lon.toFixed(3)}_${resolvedDistrict}_${resolvedState}_${cleanTaluk}_${cleanVillage}`;
  const cached = !bypassCache ? WEATHER_CACHE.get(cacheKey) : null;
  if (cached && (Date.now() - cached.ts < WEATHER_CACHE_TTL_MS)) {
    return cached.data;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6500);

  try {
    const primaryUrl = `${SERVER_CONFIG.openMeteoBaseUrl}?latitude=${lat}&longitude=${lon}&past_hours=3&current=temperature_2m,relative_humidity_2m,apparent_temperature,dew_point_2m,is_day,precipitation,rain,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max,wind_speed_10m_max&timezone=auto&forecast_days=7&models=best_match&cell_selection=land`;
    const ecmwfUrl = `${SERVER_CONFIG.openMeteoBaseUrl}?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature&timezone=auto&models=ecmwf_ifs025&cell_selection=land`;
    const iconUrl = `${SERVER_CONFIG.openMeteoBaseUrl}?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m&timezone=auto&models=icon_seamless&cell_selection=land`;
    const metNoUrl = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`;

    const modelController = new AbortController();
    const modelTimeout = setTimeout(() => modelController.abort(), 3500);
    const [primaryRes, ecmwfSettled, iconSettled, metNoSettled, metarStations, noaaMetar] = await Promise.all([
      fetch(primaryUrl, { signal: controller.signal }),
      fetch(ecmwfUrl, { signal: modelController.signal }).then(r => (r.ok ? r.json() : null)).catch(() => null),
      fetch(iconUrl, { signal: modelController.signal }).then(r => (r.ok ? r.json() : null)).catch(() => null),
      fetch(metNoUrl, {
        signal: modelController.signal,
        headers: { 'User-Agent': MET_NO_USER_AGENT }
      }).then(r => (r.ok ? r.json() : null)).catch(() => null),
      fetchIndiaMetars(),
      fetchNearestNoaaMetar(lat, lon, null)
    ]).finally(() => clearTimeout(modelTimeout));

    if (!primaryRes.ok) {
      throw new Error(`Open-Meteo returned status ${primaryRes.status}`);
    }

    const data = await primaryRes.json();
    const metNoDetails = metNoSettled?.properties?.timeseries?.[0]?.data?.instant?.details || null;
    const metNoTemp = metNoDetails?.air_temperature ?? null;
    const metNoHum = metNoDetails?.relative_humidity ?? null;

    const modelTemp = robustModelConsensus([
      [ecmwfSettled?.current?.temperature_2m, 0.36],
      [data.current?.temperature_2m, 0.32],
      [iconSettled?.current?.temperature_2m, 0.20],
      [metNoTemp, 0.12]
    ]) ?? data.current?.temperature_2m;
    const modelFeels = averageFinite([ecmwfSettled?.current?.apparent_temperature, data.current?.apparent_temperature]) ?? data.current?.apparent_temperature;
    const modelHumidity = robustModelConsensus([
      [ecmwfSettled?.current?.relative_humidity_2m, 0.36],
      [data.current?.relative_humidity_2m, 0.32],
      [iconSettled?.current?.relative_humidity_2m, 0.20],
      [metNoHum, 0.12]
    ], 10, 20) ?? data.current?.relative_humidity_2m;

    const avwxMetar = findNearestFreshMetar(metarStations, lat, lon, data.elevation);
    const nearestMetar = selectPreferredMetar(avwxMetar, noaaMetar, data.elevation);
    const {
      calibratedTemp,
      calibratedFeels,
      calibratedHumidity,
      calibratedPressure
    } = calibrateWithMetar({
      modelTemp,
      modelFeels,
      modelHumidity,
      modelPressure: data.current?.surface_pressure ?? null,
      nearestMetar,
      targetElevation: data.elevation,
      primaryNowTemp: data.current?.temperature_2m ?? null,
      hourly: data.hourly,
      utcOffsetSeconds: data.utc_offset_seconds ?? 19800
    });

    const currentCode = parseWeatherCode(data.current?.weather_code || 0);

    // Format 7-day forecast
    const dailyForecast = [];
    if (data.daily && data.daily.time) {
      for (let i = 0; i < data.daily.time.length; i++) {
        const codeInfo = parseWeatherCode(data.daily.weather_code[i]);
        dailyForecast.push({
          date: data.daily.time[i],
          maxTemp: safeRoundTemp(data.daily.temperature_2m_max?.[i]),
          minTemp: safeRoundTemp(data.daily.temperature_2m_min?.[i]),
          weatherCode: data.daily.weather_code[i],
          condition: codeInfo.condition,
          conditionKn: codeInfo.kn,
          conditionHi: codeInfo.hi,
          icon: codeInfo.icon,
          rainSum: data.daily.precipitation_sum[i],
          rainProb: data.daily.precipitation_probability_max[i] || 0,
          maxWind: data.daily.wind_speed_10m_max[i],
          sunrise: data.daily.sunrise?.[i]?.split('T')[1] || null,
          sunset: data.daily.sunset?.[i]?.split('T')[1] || null
        });
      }
    }

    // Format hourly forecast for next 24 hours aligned to Open-Meteo's local current.time (IST), NOT UTC!
    const hourlyForecast = [];
    if (data.hourly && data.hourly.time) {
      const localNowHour = data.current?.time
        ? String(data.current.time).substring(0, 13)
        : new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().substring(0, 13);
      let startIndex = data.hourly.time.findIndex(t => t.startsWith(localNowHour));
      if (startIndex === -1) startIndex = 0;

      const nearHourCorrection = (Number.isFinite(calibratedTemp) && Number.isFinite(Number(data.current?.temperature_2m)))
        ? (calibratedTemp - Number(data.current.temperature_2m))
        : 0;
      for (let i = startIndex; i < Math.min(startIndex + 24, data.hourly.time.length); i++) {
        const hoursAhead = i - startIndex;
        const decayWeight = hoursAhead < 6 ? Math.max(0, 1 - hoursAhead / 6) : 0;
        const hCodeInfo = parseWeatherCode(data.hourly.weather_code[i]);
        hourlyForecast.push({
          time: data.hourly.time[i],
          hour: data.hourly.time[i].split('T')[1]?.substring(0, 5) || '00:00',
          temp: Math.round(data.hourly.temperature_2m[i] + nearHourCorrection * decayWeight),
          humidity: data.hourly.relative_humidity_2m[i],
          rainProb: data.hourly.precipitation_probability[i] || 0,
          windSpeed: data.hourly.wind_speed_10m[i],
          condition: hCodeInfo.condition,
          icon: hCodeInfo.icon
        });
      }
    }

    const alerts = generateAgroAlerts({
      ...(data.current || {}),
      temperature_2m: calibratedTemp,
      apparent_temperature: calibratedFeels
    }, data.daily || {});

    const exactTemp = roundOneDecimal(calibratedTemp);
    const exactFeels = roundOneDecimal(calibratedFeels);
    const result = {
      success: true,
      isLive: true,
      provider: 'open-meteo',
      coordinateMatch: matchedBy,
      location: {
        village: villageName,
        taluk: talukName,
        district: resolvedDistrict,
        state: resolvedState,
        formattedLocation: buildFormattedLocation(resolvedDistrict, resolvedState, talukName, villageName),
        latitude: lat,
        longitude: lon,
        elevation: data.elevation,
        observationStation: nearestMetar ? `${nearestMetar.icao} (${nearestMetar.distKm} km)` : null,
        lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      },
      current: {
        temperature: safeRoundTemp(exactTemp ?? calibratedTemp),
        temperatureExact: exactTemp,
        feelsLike: safeRoundTemp(exactFeels ?? calibratedFeels),
        feelsLikeExact: exactFeels,
        dewPoint: roundOneDecimal(data.current?.dew_point_2m),
        humidity: calibratedHumidity != null
          ? Math.round(Number(calibratedHumidity))
          : (data.current?.relative_humidity_2m != null ? Math.round(Number(data.current.relative_humidity_2m)) : null),
        windSpeed: data.current?.wind_speed_10m ?? null,
        windDirection: data.current?.wind_direction_10m ?? null,
        precipitation: data.current?.precipitation ?? 0,
        pressure: calibratedPressure ?? data.current?.surface_pressure ?? null,
        weatherCode: data.current?.weather_code ?? 0,
        condition: currentCode.condition,
        conditionKn: currentCode.kn,
        conditionHi: currentCode.hi,
        icon: currentCode.icon,
        isDay: data.current?.is_day === 1,
        sunrise: dailyForecast[0]?.sunrise || null,
        sunset: dailyForecast[0]?.sunset || null,
        timestamp: data.current?.time,
        observationTime: data.current?.time || null
      },
      alerts,
      daily: dailyForecast,
      hourly: hourlyForecast
    };

    if (WEATHER_CACHE.size >= 200) {
      const oldestKey = WEATHER_CACHE.keys().next().value;
      if (oldestKey !== undefined) WEATHER_CACHE.delete(oldestKey);
    }
    WEATHER_CACHE.set(cacheKey, { ts: Date.now(), data: result });
    return result;
  } catch (error) {
    console.warn(`Primary weather fetch error for ${resolvedDistrict}: ${error.message}. Trying MET.no live backup.`);
    const backup = await fetchMetNoBackupWeather({
      lat,
      lon,
      district: resolvedDistrict,
      state: resolvedState,
      taluk: cleanTaluk,
      village: cleanVillage,
      matchedBy
    });
    if (backup) {
      if (WEATHER_CACHE.size >= 200) {
        const oldestKey = WEATHER_CACHE.keys().next().value;
        if (oldestKey !== undefined) WEATHER_CACHE.delete(oldestKey);
      }
      WEATHER_CACHE.set(cacheKey, { ts: Date.now(), data: backup });
      return backup;
    }

    if (cached && (Date.now() - cached.ts < STALE_CACHE_MAX_MS)) {
      console.warn(`Serving recent live-cached observation for ${resolvedDistrict} (${Math.round((Date.now() - cached.ts) / 60000)}m old).`);
      return {
        ...cached.data,
        isStaleCache: true
      };
    }

    return {
      success: false,
      isLive: false,
      message: 'Live meteorological telemetry is temporarily unavailable from upstream weather providers. Please verify network connectivity and retry.',
      location: {
        village: cleanVillage,
        taluk: cleanTaluk,
        district: resolvedDistrict,
        state: resolvedState,
        formattedLocation: buildFormattedLocation(resolvedDistrict, resolvedState, cleanTaluk, cleanVillage),
        latitude: lat,
        longitude: lon
      }
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchMetNoBackupWeather({ lat, lon, district, state, taluk, village, matchedBy }) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const metUrl = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`;
    const [metRes, metarStations, noaaMetar] = await Promise.all([
      fetch(metUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': MET_NO_USER_AGENT }
      }),
      fetchIndiaMetars(),
      fetchNearestNoaaMetar(lat, lon, null)
    ]);

    if (!metRes.ok) return null;
    const json = await metRes.json();
    const timeseries = json?.properties?.timeseries;
    if (!Array.isArray(timeseries) || timeseries.length === 0) return null;

    const metElev = Number(json?.geometry?.coordinates?.[2]);
    const elevVal = Number.isFinite(metElev) ? metElev : null;
    const nowEntry = timeseries[0];
    const details = nowEntry?.data?.instant?.details || {};
    const rawTemp = Number(details.air_temperature);
    if (!Number.isFinite(rawTemp)) return null;

    const avwxMetar = findNearestFreshMetar(metarStations, lat, lon, elevVal);
    const nearestMetar = selectPreferredMetar(avwxMetar, noaaMetar, elevVal);
    const {
      calibratedTemp,
      calibratedFeels,
      calibratedHumidity,
      calibratedPressure
    } = calibrateWithMetar({
      modelTemp: rawTemp,
      modelFeels: rawTemp,
      modelHumidity: details.relative_humidity ?? null,
      modelPressure: details.air_pressure_at_sea_level ?? null,
      nearestMetar,
      targetElevation: elevVal,
      primaryNowTemp: rawTemp,
      timeseries
    });
    const sym0 = nowEntry?.data?.next_1_hours?.summary?.symbol_code || nowEntry?.data?.next_6_hours?.summary?.symbol_code || '';
    const wmo0 = mapMetNoSymbolToWmo(sym0);
    const currentCode = parseWeatherCode(wmo0);
    const precipNow = Number(nowEntry?.data?.next_1_hours?.details?.precipitation_amount ?? 0) || 0;
    const windKmhNow = Number.isFinite(Number(details.wind_speed)) ? roundOneDecimal(Number(details.wind_speed) * 3.6) : null;
    const nowIst = utcIsoToIstParts(nowEntry.time);

    const hourlyForecast = [];
    const dailyBuckets = new Map();

    for (const entry of timeseries) {
      const ist = utcIsoToIstParts(entry.time);
      if (!ist) continue;
      const d = entry?.data?.instant?.details || {};
      const tVal = Number(d.air_temperature);
      if (!Number.isFinite(tVal)) continue;

      const sym = entry?.data?.next_1_hours?.summary?.symbol_code || entry?.data?.next_6_hours?.summary?.symbol_code || sym0;
      const wmo = mapMetNoSymbolToWmo(sym);
      const codeInfo = parseWeatherCode(wmo);
      const rainHr = Number(entry?.data?.next_1_hours?.details?.precipitation_amount ?? entry?.data?.next_6_hours?.details?.precipitation_amount ?? 0) || 0;
      const windKmh = Number.isFinite(Number(d.wind_speed)) ? roundOneDecimal(Number(d.wind_speed) * 3.6) : 0;

      if (hourlyForecast.length < 24) {
        hourlyForecast.push({
          time: ist.timeLocal,
          hour: ist.hour,
          temp: Math.round(tVal),
          humidity: d.relative_humidity != null ? Math.round(Number(d.relative_humidity)) : null,
          rainProb: rainHr > 0 ? 60 : 10,
          windSpeed: windKmh,
          condition: codeInfo.condition,
          icon: codeInfo.icon
        });
      }

      if (!dailyBuckets.has(ist.date) && dailyBuckets.size < 7) {
        dailyBuckets.set(ist.date, {
          date: ist.date,
          temps: [],
          winds: [],
          rainSum: 0,
          maxRainProb: 0,
          repCode: wmo
        });
      }
      const bucket = dailyBuckets.get(ist.date);
      if (bucket) {
        bucket.temps.push(tVal);
        bucket.winds.push(windKmh || 0);
        if (entry?.data?.next_1_hours?.details?.precipitation_amount != null) {
          bucket.rainSum += Number(entry.data.next_1_hours.details.precipitation_amount) || 0;
        }
        if (rainHr > 0) bucket.maxRainProb = Math.max(bucket.maxRainProb, 60);
        if (ist.hourNum >= 11 && ist.hourNum <= 15) bucket.repCode = wmo;
      }
    }

    const dailyForecast = [];
    for (const bucket of dailyBuckets.values()) {
      const codeInfo = parseWeatherCode(bucket.repCode);
      dailyForecast.push({
        date: bucket.date,
        maxTemp: safeRoundTemp(Math.max(...bucket.temps)),
        minTemp: safeRoundTemp(Math.min(...bucket.temps)),
        weatherCode: bucket.repCode,
        condition: codeInfo.condition,
        conditionKn: codeInfo.kn,
        conditionHi: codeInfo.hi,
        icon: codeInfo.icon,
        rainSum: Number(bucket.rainSum.toFixed(1)),
        rainProb: bucket.maxRainProb,
        maxWind: roundOneDecimal(Math.max(...bucket.winds)),
        sunrise: null,
        sunset: null
      });
    }

    const alerts = generateAgroAlerts({
      temperature_2m: calibratedTemp,
      apparent_temperature: calibratedFeels,
      relative_humidity_2m: details.relative_humidity ?? null,
      precipitation: precipNow,
      wind_speed_10m: windKmhNow ?? 0
    }, {
      temperature_2m_max: dailyForecast.map(d => d.maxTemp),
      precipitation_sum: dailyForecast.map(d => d.rainSum),
      wind_speed_10m_max: dailyForecast.map(d => d.maxWind)
    });

    const exactBackupTemp = roundOneDecimal(calibratedTemp);
    const exactBackupFeels = roundOneDecimal(calibratedFeels);
    return {
      success: true,
      isLive: true,
      provider: 'met.no',
      coordinateMatch: `${matchedBy}_metno`,
      location: {
        village,
        taluk,
        district,
        state,
        formattedLocation: buildFormattedLocation(district, state, taluk, village),
        latitude: lat,
        longitude: lon,
        elevation: elevVal,
        observationStation: nearestMetar ? `${nearestMetar.icao} (${nearestMetar.distKm} km)` : null,
        lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      },
      current: {
        temperature: safeRoundTemp(exactBackupTemp ?? calibratedTemp),
        temperatureExact: exactBackupTemp,
        feelsLike: safeRoundTemp(exactBackupFeels ?? calibratedFeels),
        feelsLikeExact: exactBackupFeels,
        dewPoint: null,
        humidity: calibratedHumidity != null ? Math.round(Number(calibratedHumidity)) : null,
        windSpeed: windKmhNow,
        windDirection: details.wind_from_direction ?? null,
        precipitation: precipNow,
        pressure: calibratedPressure ?? details.air_pressure_at_sea_level ?? null,
        weatherCode: wmo0,
        condition: currentCode.condition,
        conditionKn: currentCode.kn,
        conditionHi: currentCode.hi,
        icon: currentCode.icon,
        isDay: nowIst ? (nowIst.hourNum >= 6 && nowIst.hourNum < 18) : true,
        sunrise: null,
        sunset: null,
        timestamp: nowIst?.timeLocal || nowEntry.time,
        observationTime: nowEntry.time || null
      },
      alerts,
      daily: dailyForecast,
      hourly: hourlyForecast
    };
  } catch (backupErr) {
    console.warn(`MET.no backup weather fetch error for ${district}:`, backupErr.message);
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}
