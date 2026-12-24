const questions = [
  { id: 1, text: "How do I grow tomatoes?", lang: "en" },
  { id: 2, text: "Why are my tomato leaves turning yellow?", lang: "en" },
  { id: 3, text: "What should I check before buying seeds?", lang: "en" },
  { id: 4, text: "How can I improve soil fertility?", lang: "en" },
  { id: 5, text: "What is crop rotation?", lang: "en" },
  { id: 6, text: "How can I reduce water usage?", lang: "en" },
  { id: 7, text: "What should I do after heavy rainfall?", lang: "en" },
  { id: 8, text: "How should I store harvested onions?", lang: "en" },
  { id: 9, text: "What causes poor crop growth?", lang: "en" },
  { id: 10, text: "What is organic farming?", lang: "en" },
  { id: 11, text: "How can I prevent soil erosion?", lang: "en" },
  { id: 12, text: "What are the important stages of rice cultivation?", lang: "en" },
  { id: 13, text: "nanna tomato ele yellow agide yake?", lang: "kn" },
  { id: 14, text: "bele ge yava gobbara hakbeku?", lang: "kn" },
  { id: 15, text: "male jasthi bandre en madbeku?", lang: "kn" },
  { id: 16, text: "nanna mannina pH jasthi ide en madbeku?", lang: "kn" },
  { id: 17, text: "Which crop should I grow?", lang: "en" },
  { id: 18, text: "What is today's weather?", lang: "en" },
  { id: 19, text: "What is today's APMC price?", lang: "en" },
  { id: 20, text: "What government schemes are available?", lang: "en" }
];

async function postQuestion(item) {
  const payload = {
    message: item.text,
    language: item.lang,
    userContext: {
      state: "Karnataka",
      district: "Belagavi",
      taluk: "Chikkodi",
      village: "Ankali",
      primaryCrop: "Sugarcane",
      secondaryCrop: "Tomato",
      farmArea: 2.5,
      soilType: "Black Clayey Loam",
      soilPH: 7.4,
      preferredLanguage: item.lang
    },
    conversationHistory: []
  };

  const apiBase = process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 5000}/api`;
  const response = await fetch(`${apiBase}/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await response.json();
  return { status: response.status, data };
}

async function runAllTests() {
  console.log("================================================================================");
  console.log("TESTING ALL 20 AGRISAHAYAK BROAD AGRICULTURAL AI VOICE ASSISTANT QUESTIONS");
  console.log("================================================================================\n");

  let passedCount = 0;

  for (const item of questions) {
    try {
      const res = await postQuestion(item);
      const reply = res.data?.reply;
      const answer = reply?.text || "";
      const detectedLang = reply?.language || item.lang;
      const intent = reply?.intent || "general_agriculture";

      const hasContent = answer.length > 50;
      const notRejected = !answer.includes("I can only answer questions about") && !answer.includes("ಕೇವಲ ಇವುಗಳ ಬಗ್ಗೆ ಮಾತ್ರ");
      
      console.log(`[Q${item.id.toString().padStart(2, '0')}] "${item.text}" (${item.lang.toUpperCase()})`);
      console.log(`     Intent Detected   : ${intent}`);
      console.log(`     Language Returned : ${detectedLang}`);
      console.log(`     Answer Preview    : ${answer.substring(0, 120).replace(/\n/g, ' ')}...`);

      if (hasContent && notRejected) {
        console.log(`     Status            : ✅ PASSED (Relevant & Unrestricted)\n`);
        passedCount++;
      } else {
        console.log(`     Status            : ❌ FAILED (Empty or restricted)\n`);
      }
    } catch (err) {
      console.error(`     ❌ ERROR: ${err.message}\n`);
    }
  }

  console.log("================================================================================");
  console.log(`FINAL RESULTS: ${passedCount} / ${questions.length} QUESTIONS PASSED SUCCESSFULLY`);
  console.log("================================================================================");

  if (passedCount === questions.length) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runAllTests();
