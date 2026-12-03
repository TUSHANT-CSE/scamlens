export type Text = { en: string; hi: string };
export type RescueStep = { id: string; label: Text; note: Text };
export type RescuePhase = {
  id: string;
  when: Text;
  window: Text;
  steps: RescueStep[];
};

/**
 * Static post-scam guidance. Deliberately narrow: the only phone number and
 * portal this app ever names are 1930 and cybercrime.gov.in, plus the number
 * printed on the person's own card, because those are the channels that exist
 * for everyone and cost nothing to use.
 */
export const RESCUE_PHASES: RescuePhase[] = [
  {
    id: "now",
    when: { en: "Right now", hi: "अभी" },
    window: { en: "The first few minutes", hi: "पहले कुछ मिनट" },
    steps: [
      {
        id: "stop-replying",
        label: {
          en: "Stop replying to them",
          hi: "उनका जवाब देना बंद करें",
        },
        note: {
          en: "End the call. Do not call back the number in the message, and do not tap any link they sent.",
          hi: "फोन काटें। मैसेज में दिए नंबर पर वापस कॉल न करें और भेजे गए किसी लिंक पर टैप न करें।",
        },
      },
      {
        id: "call-bank",
        label: {
          en: "Call your bank from the number on your card",
          hi: "कार्ड पर छपे नंबर से बैंक को कॉल करें",
        },
        note: {
          en: "Use the back of your card or your own banking app, never a number someone gave you. Ask them to stop the payment and block the card.",
          hi: "कार्ड के पीछे या अपने बैंक ऐप का नंबर इस्तेमाल करें, किसी दिए गए नंबर से नहीं। पैसे रोकने और कार्ड ब्लॉक करने को कहें।",
        },
      },
      {
        id: "cut-access",
        label: {
          en: "Take the device offline if they had remote access",
          hi: "रिमोट एक्सेस मिला हो तो डिवाइस ऑफलाइन करें",
        },
        note: {
          en: "Airplane mode first. Then change passwords from a device you trust, not the one they touched.",
          hi: "पहले एयरप्लेन मोड। फिर पासवर्ड किसी भरोसेमंद डिवाइस से बदलें, उस डिवाइस से नहीं जिस पर उनका एक्सेस था।",
        },
      },
      {
        id: "check-upi",
        label: {
          en: "Check UPI mandates and linked accounts",
          hi: "UPI मैंडेट और लिंक्ड अकाउंट चेक करें",
        },
        note: {
          en: "Open your own UPI or bank app and cancel any auto-debit or linked account you did not create.",
          hi: "अपने UPI या बैंक ऐप में खुद जाएँ और जो ऑटो-डेबिट या लिंक्ड अकाउंट आपने नहीं बनाए, उन्हें रद्द करें।",
        },
      },
    ],
  },
  {
    id: "today",
    when: { en: "Today", hi: "आज" },
    window: {
      en: "While the trail is still warm",
      hi: "जब तक सबूत ताज़ा हैं",
    },
    steps: [
      {
        id: "helpline",
        label: { en: "Call 1930", hi: "1930 पर कॉल करें" },
        note: {
          en: "India’s cyber fraud helpline. Report as early as you can — the sooner the bank is involved, the more options it has.",
          hi: "भारत की साइबर फ्रॉड हेल्पलाइन। जितनी जल्दी हो सके रिपोर्ट करें — बैंक जल्दी जुड़ेगा तो विकल्प भी ज़्यादा रहते हैं।",
        },
      },
      {
        id: "portal",
        label: {
          en: "File on cybercrime.gov.in",
          hi: "cybercrime.gov.in पर शिकायत दर्ज करें",
        },
        note: {
          en: "The complaint gives you a reference number. Write it below and keep it somewhere safe.",
          hi: "शिकायत पर एक रेफरेंस नंबर मिलता है। उसे नीचे लिखें और सुरक्षित रखें।",
        },
      },
      {
        id: "police",
        label: {
          en: "Tell the local police or cyber cell",
          hi: "नजदीकी पुलिस या साइबर सेल को बताएं",
        },
        note: {
          en: "Especially for extortion, “digital arrest” threats or large amounts. Keep a copy of the complaint.",
          hi: "खासकर एक्सटॉर्शन, ‘डिजिटल अरेस्ट’ धमकी या बड़ी रकम के मामले में। शिकायत की कॉपी अपने पास रखें।",
        },
      },
      {
        id: "keep-evidence",
        label: {
          en: "Keep every message",
          hi: "हर मैसेज सुरक्षित रखें",
        },
        note: {
          en: "Screenshots, numbers, UPI reference IDs and times. Do not delete anything, even what embarrasses you.",
          hi: "स्क्रीनशॉट, नंबर, UPI रेफरेंस आईडी और समय। कुछ भी डिलीट न करें, शर्मिंदा करने वाला हो तो भी।",
        },
      },
    ],
  },
  {
    id: "after",
    when: { en: "Next few days", hi: "अगले कुछ दिन" },
    window: { en: "Following up", hi: "आगे की कार्रवाई" },
    steps: [
      {
        id: "dispute",
        label: {
          en: "Ask the bank to dispute it in writing",
          hi: "बैंक से लिखित में डिसप्यूट दाखिल कराएं",
        },
        note: {
          en: "Note the grievance reference and the date, and follow up in writing if you hear nothing.",
          hi: "ग्रीवांस रेफरेंस और तारीख नोट करें, और जवाब न मिले तो लिखित में दोबारा संपर्क करें।",
        },
      },
      {
        id: "no-recovery",
        label: {
          en: "Ignore anyone who will “recover” your money for a fee",
          hi: "पैसे लेकर ‘रिकवरी’ करने वालों से दूर रहें",
        },
        note: {
          en: "Recovery agents are a second scam aimed at the same person. The official channels above cost nothing.",
          hi: "रिकवरी एजेंट दूसरा फ्रॉड हैं, वही शिकार दोबारा। ऊपर दिए आधिकारिक रास्ते मुफ़्त हैं।",
        },
      },
      {
        id: "warn-circle",
        label: {
          en: "Warn the people they might try next",
          hi: "जिन्हें वे अगली बार टारगेट कर सकते हैं, उन्हें बताएं",
        },
        note: {
          en: "Send the card below to family or colleagues. A warning shared early spares someone the whole rescue list.",
          hi: "नीचे दिया कार्ड परिवार या सहकर्मियों को भेजें। समय पर दी चेतावनी किसी को यह पूरी सूची भरने से बचा सकती है।",
        },
      },
    ],
  },
];

export const RESCUE_STEPS: RescueStep[] = RESCUE_PHASES.flatMap(
  (phase) => phase.steps,
);

export const CARD_TITLE: Text = {
  en: "A quick warning for the family",
  hi: "परिवार के लिए एक छोटी चेतावनी",
};

export const CARD_RULES: Text[] = [
  {
    en: "No bank, police or company official asks for your OTP, PIN or password.",
    hi: "कोई बैंक, पुलिस या कंपनी का अधिकारी OTP, PIN या पासवर्ड नहीं माँगता।",
  },
  {
    en: "Nobody makes you pay first to receive money, a prize or a job.",
    hi: "पैसे, इनाम या नौकरी पाने के लिए पहले पैसे देने को कोई सच्चा नहीं कहता।",
  },
  {
    en: "Verify on a number you already have — never one from the message.",
    hi: "अपने पास पहले से मौजूद नंबर से वेरिफ़ाई करें — मैसेज वाले नंबर से कभी नहीं।",
  },
  {
    en: "If it pressures you to act in minutes, that pressure is the warning.",
    hi: "अगर कुछ मिनटों में जल्दी करवाई जाए, वही सबसे बड़ी चेतावनी है।",
  },
];

export const CARD_FOOTER = "1930 · cybercrime.gov.in";

/** The same card as plain text, for anyone whose browser blocks downloads. */
export function cardText(language: "en" | "hi", name = ""): string {
  const hi = language === "hi";
  const head = hi ? CARD_TITLE.hi : CARD_TITLE.en;
  const rules = CARD_RULES.map(
    (rule, i) => `${i + 1}. ${hi ? rule.hi : rule.en}`,
  );
  const from = name.trim()
    ? hi
      ? `— ${name.trim()}, अपने प्यार के साथ`
      : `— with love, ${name.trim()}`
    : "";
  return [head, "", ...rules, "", CARD_FOOTER, from].filter(Boolean).join("\n");
}
