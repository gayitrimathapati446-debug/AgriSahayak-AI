import { retrieveAgriculturalKnowledge } from '../server/services/ragService.js';
import { AGRICULTURAL_KNOWLEDGE_BASE } from '../server/services/agriculturalKnowledgeBase.js';

console.log('Total KB articles:', AGRICULTURAL_KNOWLEDGE_BASE.length);

const testQueries = [
  'What is the fertilizer recommendation for maize crop in red soil?',
  'ಕಬ್ಬು ನಾಟಿ ಮಾಡಲು ಸೂಕ್ತ ಸಮಯ ಯಾವುದು?',
  'How to cure yellow leaves and acidic soil with lime?',
  'Groundnut gypsum application timing at pegging',
  'What is the market price for tomato in Kolar?'
];

for (const q of testQueries) {
  const docs = retrieveAgriculturalKnowledge({ query: q, language: 'en', maxDocs: 2 });
  console.log(`\nQuery: "${q}"`);
  console.log(`Retrieved ${docs.length} docs:`);
  docs.forEach((d, idx) => console.log(`  [${idx+1}] ${d.id}: ${d.title} (Source: ${d.source})`));
}
