// Offline safety guides used by local guide mode when no provider is configured.
//
// Every entry describes a pattern that is commonly reported in Indian consumer
// fraud. Replies deliberately avoid declaring a message fraudulent or genuine:
// the product boundary is a second opinion, never a verdict or a guarantee.
// Content rules: no invented statistics, law sections, amounts, brand behaviour,
// phone numbers or URLs. Only 1930 and cybercrime.gov.in may be named, plus the
// generic phrasing "the number printed on your card" for banks.

const DEVANAGARI_RANGE = /[\u0900-\u097F]/;

// Mirrors the modest negation guard in analysis.mjs so that advice someone is
// quoting ("I never share my OTP") is not treated as a request for a secret.
const NEGATION_BEFORE =
  /\b(?:never|nobody|no one|none|not|don'?t|dont|does not|doesn'?t|did not|didn'?t|will not|won'?t|cannot|can'?t|avoid|refuse|reject|forgot|ignore)\b[^,;]{0,48}$/i;

function positiveMatch(text, pattern) {
  const flags = pattern.flags.includes("g")
    ? pattern.flags
    : `${pattern.flags}g`;
  for (const found of text.matchAll(new RegExp(pattern.source, flags))) {
    const before = text
      .slice(Math.max(0, found.index - 60), found.index)
      .split(/[.!?\n;]/)
      .at(-1);
    if (NEGATION_BEFORE.test(before)) continue;
    return true;
  }
  return false;
}

function scoreTopic(text, patterns) {
  let score = 0;
  for (const pattern of patterns) if (positiveMatch(text, pattern)) score += 1;
  return score;
}

export function detectLanguage(text) {
  return DEVANAGARI_RANGE.test(typeof text === "string" ? text : "")
    ? "hi"
    : "en";
}

export const GUIDE_TOPICS = [
  {
    id: "general-pause",
    patterns: [],
    label: { en: "Pause before you act", hi: "करने से पहले एक पल रुकें" },
    reply: {
      en: "Pause before you reply, pay, or click. Nothing genuinely important has to be settled in the next few minutes, and pressure is the one tactic almost everyone who misuses your trust depends on. Work out who contacted you, what they want, and whether you can confirm it through a channel you chose yourself. Paste the wording here without personal details to see which patterns deserve a closer look.",
      hi: "जवाब देने, पैसे भेजने या लिंक खोलने से पहले एक पल रुकें। अगले कुछ मिनटों में तय होना जरूरी हो, ऐसा सच में बहुत कम होता है। दबाव बनाना वही तरीका है जिस पर भरोसा तोड़ने वाले सबसे ज्यादा निर्भर रहते हैं। पहले समझें आपसे संपर्क कौन कर रहा है, वह क्या चाहता है, और क्या आप अपनी चुनी हुई रीत से इसकी पुष्टि कर सकते हैं। निजी जानकारी हटाकर संदेश का पाठ यहाँ रखें, फिर देखा जा सकता है कि किस बात पर सावधानी जरूरी है।",
    },
    steps: {
      en: [
        "Hold any payment, code, or reply until you have checked.",
        "Confirm with the organisation using an app or number you already have.",
        "Ask what changes if you wait till tomorrow; genuine requests can wait.",
      ],
      hi: [
        "पुष्टि तक कोई भुगतान, कोड या जवाब न दें।",
        "अपने ऐप या पहले से मौजूद नंबर से संगठन से पुष्टि करें।",
        "पूछें कि कल तक रुकने से क्या बदलेगा; असली मांगें रुक सकती हैं।",
      ],
    },
  },
  {
    id: "unexpected-otp",
    patterns: [
      /\b(?:got|received|came|getting)\b[^.!?\n]{0,28}\bOTP\b/i,
      /\bOTP\b[^.!?\n]{0,34}\b(?:never|didn'?t|did not|not|no one)\b[^.!?\n]{0,20}\b(?:ask|request|want|apply|generat)/i,
      /\bOTP\b[^.!?\n]{0,24}\b(?:without|even though|but i)\b/i,
    ],
    label: {
      en: "You received an OTP you did not ask for",
      hi: "आपको वो OTP नहीं मिला जो आपने माँगा था",
    },
    reply: {
      en: "A code that arrives without you asking usually means someone is trying to use your number or your account, or typed a wrong mobile number. It is not proof of anything on its own, but it deserves caution. Do not forward, read out, or type that code anywhere a caller points you to. Check the account it belongs to in your own app and, if the codes keep coming, ask the provider to look for attempted logins.",
      hi: "बिना आपके मांगे आया कोड आमतौर पर इस बात का संकेत है कि कोई आपके नंबर या आपके खाते का उपयोग करने की कोशिश कर रहा है, या किसी ने गलत मोबाइल नंबर डाल दिया है। अकेले में यह किसी बात का पक्का सबूत नहीं है, लेकिन सावधानी जरूरी है। वह कोड न आगे भेजें, न किसी फोन करने वाले को पढ़कर सुनाएं, न उसके भेजे लिंक में डालें। अपने ऐप में संबंधित खाता जांचें, कोड बार-बार आएं तो कंपनी से लॉगिन के प्रयास देखने को कहें।",
    },
    steps: {
      en: [
        "Treat the code as private, even if it came to your phone.",
        "Open your own app to see if a login or change was attempted.",
        "If codes repeat, tell the provider and change your password.",
      ],
      hi: [
        "कोड आपके फोन पर आया हो तो भी उसे निजी रखें।",
        "अपने ऐप में देखें कि लॉगइन या बदलाव का प्रयास तो नहीं हुआ।",
        "बार-बार आने पर कंपनी को बताएं और पासवर्ड बदलें।",
      ],
    },
  },
  {
    id: "upi-pin-receive",
    patterns: [
      /\bUPI\s*PIN\b/i,
      /\bPIN\b[^.!?\n]{0,48}\b(?:receive|receiv|get|credit|deposit|incoming|collect)\b/i,
      /\b(?:receive|credit|deposit|collect)\b[^.!?\n]{0,48}\bPIN\b/i,
    ],
    featured: true,
    label: {
      en: "UPI PIN to receive money",
      hi: "पैसे पाने के लिए UPI PIN",
    },
    reply: {
      en: "Money coming into your account never needs your UPI PIN. Incoming payments arrive on their own, and a PIN is only used to send money out, so being asked for it to receive funds is a pattern widely reported in payment fraud. Stop the request and check your own UPI app for what is pending. If you entered a PIN on a screen someone else opened, call the number printed on your card and report it.",
      hi: "आपके खाते में पैसे आने के लिए आपके UPI PIN की जरूरत नहीं होती। आने वाला भुगतान अपने आप आ जाता है, और PIN का उपयोग केवल पैसे भेजने के लिए होता है, इसलिए पैसे पाने के नाम पर PIN मांगना भुगतान धोखाधड़ी में बार-बार देखी गई बात है। सुरक्षित कदम यह है कि मांग रोकें और अपने UPI ऐप में देखें कि क्या लंबित है। अगर आपने किसी और के खोले पेज पर PIN डाल दिया है तो अपने कार्ड पर छपे नंबर पर कॉल करें और शिकायत दर्ज कराएं।",
    },
    steps: {
      en: [
        "Never enter a UPI PIN to receive money.",
        "Close the screen and open your own UPI app instead.",
        "If a PIN was entered, call the number printed on your card now.",
      ],
      hi: [
        "पैसे पाने के लिए UPI PIN कभी न डालें।",
        "वह पेज बंद करें और अपना UPI ऐप खोलें।",
        "PIN डाला हो तो अभी कार्ड पर छपा नंबर मिलाएं।",
      ],
    },
  },
  {
    id: "otp-request",
    patterns: [
      /\bOTP\b/i,
      /\b(?:share|send|tell|read|enter|provide|confirm|whatsapp|forward)\b[^.!?\n]{0,32}\bOTP\b/i,
      /\bone[- ]time (?:password|code)\b/i,
    ],
    label: { en: "Someone asked for your OTP", hi: "कोई आपका OTP मांग रहा है" },
    reply: {
      en: "A one-time code works like a key for a payment or an account change, which is why requests for it deserve strong caution. Most apps ask for a code only when you started the action yourself, on a screen you opened. If a caller or message wants the code, stop the conversation and check your own app for anything pending. Codes already shared should be reported to the bank or service through a channel you chose.",
      hi: "एक बार का कोड भुगतान या खाते में बदलाव के लिए चाबी की तरह काम करता है, इसी लिए इसे मांगने पर कड़ी सावधानी जरूरी है। ज्यादातर ऐप में कोड तभी मांगा जाता है जब आपने खुद काम शुरू किया हो और पेज आपने खोला हो। अगर कोई फोन या संदेश में कोड मांग रहा है तो बात रोकें और अपने ऐप में देखें कि कुछ लंबित तो नहीं है। कोड दे दिया हो तो अपनी चुनी हुई रीत से बैंक या सेवा को सूचित करें।",
    },
    steps: {
      en: [
        "Do not read out, forward, or type the code for anyone else.",
        "End the call and check the account in your own app.",
        "If it was shared, contact the number printed on your card.",
      ],
      hi: [
        "कोड न पढ़कर सुनाएं, न आगे भेजें, न किसी और के लिए डालें।",
        "कॉल रखें और अपने ऐप में खाता जांचें।",
        "दे दिया हो तो कार्ड पर छपे नंबर पर संपर्क करें।",
      ],
    },
  },
  {
    id: "atm-pin-request",
    patterns: [
      /\bATM\b[^.!?\n]{0,30}\bPIN\b/i,
      /\bPIN\b[^.!?\n]{0,30}\bATM\b/i,
      /\b(?:machine|clon|swip|skimming|generat)\b[^.!?\n]{0,30}\bPIN\b/i,
    ],
    label: {
      en: "Asked for your ATM or debit card PIN",
      hi: "आपका ATM या डेबिट कार्ड PIN मांगना",
    },
    reply: {
      en: "Your card PIN authorises money going out, so anyone who wants it does not need your card to spend from your account. Bank and ATM staff do not ask for a PIN, and neither does any legitimate refund, prize, or loan process. If someone is asking, end the contact and check the card status in your own banking app. If the PIN was shared, block the card in the app and tell your bank the same day.",
      hi: "कार्ड PIN पैसे बाहर भेजने की अनुमति देता है, इसलिए जो कोई इसे मांग रहा है उसे आपके खाते से पैसा निकालने के लिए कार्ड की जरूरत नहीं रहेगी। बैंक या ATM का कोई स्टाफ PIN नहीं मांगता, और न ही कोई असली रिफंड, इनाम या लोन प्रक्रिया मांगती है। अगर कोई मांग रहा है तो संपर्क रोकें और अपने बैंकिंग ऐप में कार्ड की स्थिति देखें। PIN दे दिया हो तो ऐप में कार्ड ब्लॉक करें और उसी दिन अपने बैंक को सूचना दें।",
    },
    steps: {
      en: [
        "Keep the PIN to yourself, whoever is asking.",
        "Check the card in your own banking app, not their link.",
        "If shared, freeze the card and call the number on it.",
      ],
      hi: [
        "जो कोई मांगे, PIN अपने पास रखें।",
        "लिंक नहीं, अपने बैंकिंग ऐप में कार्ड देखें।",
        "दे दिया हो तो कार्ड फ्रॉज करें और उस पर छपा नंबर मिलाएं।",
      ],
    },
  },
  {
    id: "cvv-card-details",
    patterns: [
      /\bCVV\b/i,
      /\bcard\b[^.!?\n]{0,34}\b(?:expir|cvv|cvv|number and|detail|three digit)\b/i,
      /\b(?:expir\w+|cvv)\b[^.!?\n]{0,26}\bcard\b/i,
    ],
    label: {
      en: "Asked for card number, CVV, or expiry",
      hi: "कार्ड नंबर, CVV या एक्सपायरी मांगना",
    },
    reply: {
      en: "Card number with CVV and expiry is enough to make many online payments, so a caller asking for all three deserves caution. Refunds are normally credited to the original card, and support staff do not need the CVV to send money back. Do not read the details out or type them into a link you were sent. If the numbers were shared, list the card as compromised in your own app and ask the bank about replacement.",
      hi: "कार्ड नंबर के साथ CVV और एक्सपायरी मिल जाए तो कई ऑनलाइन भुगतान हो सकते हैं, इसलिए तीनों चीजें एक साथ मांगने वाले फोन पर सावधानी जरूरी है। रिफंड आमतौर पर उसी कार्ड में वापस आता है, और सहायता कर्मी को पैसा लौटाने के लिए CVV की जरूरत नहीं होती। ये जानकारी न पढ़कर सुनाएं, न भेजे गए लिंक में भरें। नंबर दे दिए हो तो अपने ऐप में कार्ड को असुरक्षित बताएं और बैंक से बदली कार्ड के बारे में पूछें।",
    },
    steps: {
      en: [
        "Never share CVV, expiry, or the full card number by phone.",
        "Check whether the refund shows in your own app or statement.",
        "If shared, mark the card compromised and request a new one.",
      ],
      hi: [
        "फोन पर CVV, एक्सपायरी या पूरा कार्ड नंबर न दें।",
        "अपने ऐप या स्टेटमेंट में रिफंड खुद जांचें।",
        "दे दिया हो तो कार्ड असुरक्षित बताएं और नया कार्ड मांगें।",
      ],
    },
  },
  {
    id: "netbanking-login",
    patterns: [
      /\bnet\s*banking\b/i,
      /\b(?:user\s*id|login\s*id)\b[^.!?\n]{0,30}\bpassword\b/i,
      /\bMPIN\b/i,
    ],
    label: {
      en: "Asked for net banking or app login",
      hi: "नेट बैंकिंग या ऐप लॉगिन मांगना",
    },
    reply: {
      en: "Banking credentials open the same door you use to move money, so anyone asking for them, in any wording, deserves caution. Staff do not need your user ID and password to fix an issue, and a genuine team will never ask you to log in from a link they send. Open your own app to see whether anything is actually pending. If credentials were given away, change the password from your own device and tell the bank.",
      hi: "बैंकिंग लॉगिन वही दरवाजा खोलता है जिससे आप पैसा भेजते हैं, इसलिए कोई भी शब्दों में इसे मांगे तो सावधानी जरूरी है। किसी समस्या को ठीक करने के लिए स्टाफ को आपके यूजर ID और पासवर्ड की जरूरत नहीं होती, और असली टीम कभी नहीं कहती कि उनके भेजे लिंक से लॉगिन करें। अपने ऐप में खुद जांचें कि सच में कुछ लंबित है या नहीं। जानकारी दे दी हो तो अपने फोन से पासवर्ड बदलें और बैंक को सूचित करें।",
    },
    steps: {
      en: [
        "Keep login details private, whatever the reason given.",
        "Log in only through your own app or saved bookmark.",
        "If shared, reset the password and alert the bank today.",
      ],
      hi: [
        "कारण कुछ भी हो, लॉगिन जानकारी निजी रखें।",
        "सिर्फ अपने ऐप या सेव किए पते से लॉगिन करें।",
        "दे दिया हो तो पासवर्ड रीसेट करें और आज ही बैंक को बताएं।",
      ],
    },
  },
  {
    id: "password-request",
    patterns: [
      /\b(?:share|send|tell|asking for|ask\w* for|need|provide|confirm)\b[^.!?\n]{0,34}\bpassword\b/i,
      /\bpassword\b[^.!?\n]{0,30}\b(?:share|send|tell|verify|confirm|reset)\b/i,
      /\brecovery phrase\b/i,
      /\bsecurity (?:question|answer)\b[^.!?\n]{0,24}\b(?:answer|tell|share)\b/i,
    ],
    label: {
      en: "Someone wants your password",
      hi: "कोई आपका पासवर्ड मांग रहा है",
    },
    reply: {
      en: "A password protects everything behind it, so requests for it deserve caution even when they come from someone you know or a company you use. Support teams reset access without learning your password, and a password reset link is meant for you alone. Use your own app or saved address to check the account. If a password was shared, change it from your device and sign out other sessions.",
      hi: "पासवर्ड उसके पीछे की सारी चीजों को सुरक्षित रखता है, इसलिए मांग करने पर सावधानी जरूरी है, चाहे वह आपके जानने वाला हो या जो कंपनी आप इस्तेमाल करते हों। सहायता टीम आपका पासवर्ड जाने बिना भी पहुंच दोबारा दे सकती है, और पासवर्ड रीसेट का लिंक सिर्फ आपके लिए होता है। खाता जांचने के लिए अपना ऐप या सेव किया पता इस्तेमाल करें। पासवर्ड दे दिया हो तो अपने फोन से बदलें और दूसरे सत्रों से साइन आउट करें।",
    },
    steps: {
      en: [
        "Do not hand a password to anyone, on any channel.",
        "Change it yourself from your own device if it leaked.",
        "Sign out other sessions and turn on two-step verification.",
      ],
      hi: [
        "किसी भी माध्यम से पासवर्ड किसी को न दें।",
        "लोकत होने पर खुद अपने फोन से बदलें।",
        "दूसरे सत्र साइन आउट करें और दो-चरणीय सत्यापन चालू करें।",
      ],
    },
  },
  {
    id: "wallet-seed-phrase",
    patterns: [
      /\bseed phrase\b/i,
      /\brecovery (?:phrase|seed|words)\b/i,
      /\bcrypto\s*wallet\b[^.!?\n]{0,34}\b(?:recover|support|verify|help|unlock)\b/i,
    ],
    label: {
      en: "Wallet recovery phrase requested",
      hi: "वॉलेट रिकवरी फ्रेज मांगना",
    },
    reply: {
      en: "A recovery phrase is the master key to a crypto wallet, and with it another person can move everything out. Support staff for any wallet or exchange do not ask for it, and no legitimate verification process needs those words. Treat such a request as a serious warning sign and stop the conversation. If the phrase was entered somewhere, move any remaining funds to a fresh wallet created on your own device.",
      hi: "रिकवरी फ्रेज क्रिप्टो वॉलेट की मुख्य चाबी होती है, और उसे पाकर कोई दूसरा सारी रकम बाहर निकाल सकता है। किसी भी वॉलेट या एक्सचेंज की सहायता टीम उसे नहीं मांगती, और किसी असली सत्यापन में इन शब्दों की जरूरत नहीं होती। ऐसी मांग को गंभीर चेतावनी समझें और बात रोक दें। अगर फ्रेज कहीं डाल दिया है तो अपने फोन पर नया वॉलेट बनाकर बची रकम उसमें भेजें।",
    },
    steps: {
      en: [
        "Never type the phrase into a link or read it to a caller.",
        "Close the conversation and search support on your own.",
        "If exposed, create a new wallet and move funds there.",
      ],
      hi: [
        "फ्रेज न लिंक में डालें, न फोन पर सुनाएं।",
        "बात बंद करें और सहायता खुद खोजें।",
        "लोकत हो तो नया वॉलेट बनाकर रकम भेजें।",
      ],
    },
  },
  {
    id: "cardless-atm-cash",
    patterns: [
      /\b(?:without|no)\b[^.!?\n]{0,20}\b(?:your\s+)?card\b/i,
      /\b(?:cash|withdraw\w*|collect\w*|atm)\b[^.!?\n]{0,44}\b(?:code|OTP)\b/i,
      /\bcardless\b/i,
    ],
    label: {
      en: "Cardless cash withdrawal using your code",
      hi: "आपके कोड से कार्ड के बिना नकद निकालना",
    },
    reply: {
      en: "Cardless withdrawal is a real feature, and that is exactly why it is misused: the code you receive authorises cash to leave your account at a machine someone else is standing at. A stranger or helper who needs your code in order to give you money follows a widely reported pattern. Money you are owed does not arrive this way. Decline, step away, and check your own app.",
      hi: "कार्ड के बिना नकद निकालना असली सुविधा है, और इसी का गलत फायदा उठाया जाता है: जो कोड आपको मिलता है वह किसी और के खड़े मशीन पर आपके खाते से नकद निकालने की अनुमति देता है। अजनबी, मददगार या बैंक का स्टाफ बताकर चलने वाला अगर पैसा देने के लिए आपका कोड मांग रहा है तो यह बार-बार देखी गई बात है। आपका बकाया पैसा इस रीत से नहीं आता। मना करें, मशीन से हटें और अपने ऐप में स्टेटमेंट जांचें।",
    },
    steps: {
      en: [
        "Do not share a withdrawal code with anyone standing near you.",
        "Leave the machine and check your own app for the request.",
        "If cash went out, report it to the bank and file on cybercrime.gov.in.",
      ],
      hi: [
        "पास खड़े किसी को निकासी कोड न दें।",
        "मशीन छोड़ें और अपने ऐप में अनुरोध जांचें।",
        "नकद गया हो तो बैंक को बताएं और cybercrime.gov.in पर शिकायत करें।",
      ],
    },
  },
  {
    id: "card-skim-atm",
    patterns: [
      /\bskim\w*\b/i,
      /\bcard\b[^.!?\n]{0,34}\b(?:clon|copi|stolen at|copy)\b/i,
      /\b(?:atm|machine)\b[^.!?\n]{0,40}\b(?:clon|attach|loose|extra|helper|cover)\b/i,
    ],
    label: {
      en: "Card copied or misused at an ATM",
      hi: "ATM पर कार्ड की कॉपी बनना",
    },
    reply: {
      en: "Cards can be copied at machines with extra parts, a loose keypad, or a helper standing close, a pattern common enough that caution costs nothing. Shield the keypad, refuse help from strangers, and prefer machines inside branches. If you suspect a copy, change the PIN, mark the card for replacement in your own app, and review recent transactions. Report unfamiliar debits quickly, because delay weakens your case.",
      hi: "मशीनों पर अतिरिक्त हिस्सा, ढीला कीपैड, या पास मदद का प्रस्ताव देने वाला शख्स कार्ड की कॉपी बनवा सकता है, इसलिए सावधानी सस्ती पड़ती है। कीपैड हाथ से ढकें, अजनबी की मदद न लें, और जहां संभव हो शाखा के अंदर वाली मशीन इस्तेमाल करें। शक होने पर PIN बदलें, अपने ऐप में कार्ड बदलने का अनुरोध करें, और हाल के लेन-देन देखें। अनजान कटौती की सूचना जल्दी दें, देर से आपकी स्थिति कमजोर होती है।",
    },
    steps: {
      en: [
        "Shield the keypad and refuse help from strangers at machines.",
        "Change the PIN and replace the card from your own app.",
        "Review transactions and report unfamiliar debits today.",
      ],
      hi: [
        "मशीन पर कीपैड ढकें और अजनबी की मदद ठुकराएं।",
        "अपने ऐप से PIN बदलें और कार्ड बदलवाएं।",
        "लेन-देन जांचें और अनजान कटौती की सूचना आज ही दें।",
      ],
    },
  },
  {
    id: "two-factor-hygiene",
    patterns: [
      /\b(?:two[- ]step|two[- ]factor|2fa)\b/i,
      /\bauthenticator\b/i,
      /\b(?:turn on|enable|set up)\b[^.!?\n]{0,30}\bverification\b/i,
    ],
    label: {
      en: "Setting up two-step verification",
      hi: "दो-चरणीय सत्यापन सेट करना",
    },
    reply: {
      en: "Two-step verification is a sensible addition to your important accounts, and the way it works is worth understanding. The extra code proves you have the device, so it is never something to hand over to a caller, however official they sound. Keep it on accounts that hold money, mail, and the phone number itself. If a site offers app-based codes or a hardware key, those are usually better choices than SMS.",
      hi: "जरूरी खातों पर दो-चरणीय सत्यापन जोड़ना उचित है, और यह कैसे काम करता है यह समझना भी जरूरी है। अतिरिक्त कोड यह साबित करता है कि आपके पास फोन है, इसलिए यह फोन करने वाले को कभी न दें, चाहे वह कितना भी अफसर जैसा लगे। जिसमें पैसा है, मेल है, और जो आपके फोन नंबर से जुड़ा है, वहां इसे चालू रखें। अगर साइट ऐप-आधारित कोड या की देती है तो वे आमतौर पर SMS से बेहतर होते हैं।",
    },
    steps: {
      en: [
        "Turn it on for mail, payments, and your phone number account.",
        "Keep the codes to yourself; no support team needs them.",
        "Store backup codes offline where others cannot read them.",
      ],
      hi: [
        "मेल, भुगतान और फोन नंबर के खाते पर इसे चालू करें।",
        "कोड अपने पास रखें; सहायता टीम को जरूरत नहीं होती।",
        "बैकअप कोड ऑफलाइन रखें जहां कोई न पढ़ सके।",
      ],
    },
  },
  {
    id: "wrong-credit-return",
    patterns: [
      /\b(?:wrong|by mistake|mistakenly|accidental\w*)\b[^.!?\n]{0,40}\b(?:credit|credited|paid|sent|transfer\w*)\b/i,
      /\b(?:credit|credited|received|got|deposit\w*)\b[^.!?\n]{0,44}\b(?:by mistake|wrong (?:account|person)|by error|mistake)\b/i,
      /\breturn\b[^.!?\n]{0,26}\b(?:the )?(?:money|amount|it)\b/i,
    ],
    featured: true,
    label: {
      en: "Money credited by mistake, return it",
      hi: "गलती से आए पैसे वापस भेजें",
    },
    reply: {
      en: "Money credited by mistake does happen, but pressure to send it back quickly is a well-known trick: a bank can reverse the original credit on its own, while a transfer you make yourself may reach someone else. Never return it using a link, QR, or account they dictate. Call the number printed on your card, describe the credit, and ask the bank to handle the reversal. Keep the message that demanded it.",
      hi: "खाते में गलती से पैसे आना सच में हो सकता है, लेकिन उसे जल्दी वापस भेजने का दबाव एक जाना-माना तरीका है: मूल भुगतान बैंक खुद वापस लौटा सकता है, जबकि आपके भेजा हुआ पैसा किसी और के खाते में जा सकता है। उनके बताए लिंक, QR या खाते में खुद भेजें नहीं। कार्ड पर छपे नंबर पर कॉल करें, क्या आया है बताएं, और बैंक से वापसी की प्रक्रिया करवाएं। पैसा लौटाने की मांग वाला संदेश सुरक्षित रखें।",
    },
    steps: {
      en: [
        "Do not send the money out yourself in a hurry.",
        "Report the credit to your bank through the number on your card.",
        "Save the message and note the reference numbers shown to you.",
      ],
      hi: [
        "जल्दबाजी में खुद पैसा वापस न भेजें।",
        "कार्ड पर छपे नंबर से बैंक को क्रेडिट की सूचना दें।",
        "संदेश सुरक्षित रखें और दिखाए गए संदर्भ नंबर लिख लें।",
      ],
    },
  },
  {
    id: "bank-caller-details",
    patterns: [
      /\b(?:bank|account|relationship)\s*(?:manager|staff|officer|team|executive|representative)?\b[^.!?\n]{0,40}\b(?:called|calling|phoned|whatsapp\w*|message)\b[^.!?\n]{0,30}\b(?:me|my|to me)\b/i,
      /\b(?:ask\w*|want|need|requir\w*)\b[^.!?\n]{0,30}\b(?:account|bank)\b[^.!?\n]{0,26}\b(?:detail|information|info|number|balance)\b/i,
      /\bupdate\b[^.!?\n]{0,28}\b(?:kyc|account|bank|signature|photo|detail)\b/i,
    ],
    label: {
      en: "Caller claiming to be from your bank",
      hi: "खुद को बैंक का बताकर कॉल",
    },
    reply: {
      en: "People can learn enough about you to sound convincing, so a call claiming to be from your bank deserves verification rather than trust. Banks do not need your codes or passwords to help you, and real account changes usually show in your own app or statement first. End the call, then raise it through official app chat or a number you already have. Note what was asked; it helps whoever reviews a report.",
      hi: "लोग पर्याप्त जानकारी जुटाकर बात को भरोसेमंद बना सकते हैं, इसलिए खुद को बैंक का बताकर आने वाले फोन पर भरोसा नहीं, पुष्टि जरूरी है। मदद करने के लिए बैंक को आपके कोड या पासवर्ड की जरूरत नहीं होती, और खाते के जरूरी बदलाव आमतौर पर पहले आपके ऐप या स्टेटमेंट में दिखते हैं। कॉल रखें, फिर स्वयं आधिकारिक ऐप या अपने पास मौजूद नंबर से बात करें। क्या पूछा गया, यह लिख रखें; रिपोर्ट करते समय काम आएगा।",
    },
    steps: {
      en: [
        "Do not answer personal or financial questions on an inbound call.",
        "Hang up and contact the bank from your own app.",
        "Note the number, what was asked, and any claimed reference.",
      ],
      hi: [
        "आने वाली कॉल पर निजी या आर्थिक सवाल का जवाब न दें।",
        "फोन रखकर अपने ऐप से बैंक से संपर्क करें।",
        "नंबर, क्या पूछा गया और बताया गया संदर्भ लिख लें।",
      ],
    },
  },
  {
    id: "kyc-digilocker-deadline",
    patterns: [
      /\bKYC\b/i,
      /\bDigiLocker\b/i,
      /\bkyc\b[^.!?\n]{0,40}\b(?:due|pending|expir\w+|update|verif\w+|deadline|complete)\b/i,
    ],
    label: {
      en: "KYC or DigiLocker update before deadline",
      hi: "समय सीमा से पहले KYC या DigiLocker अपडेट",
    },
    reply: {
      en: "KYC reminders are genuine, which is exactly why the fake version works, so treat any link that arrives by message with caution. Real updates sit inside your banking app or the official portal you reach yourself, and no legitimate update needs a code read out to a caller. A threat that your account stops within hours deserves a double check. Open your own app to see the true status first.",
      hi: "KYC अपडेट की याद दिलाने वाले संदेश सच में आते हैं, इसी लिए नकली वाला काम कर जाता है; इसलिए संदेश में आया लिंक खोलने से पहले सावधानी रखें। असली अपडेट आपके बैंकिंग ऐप में या सरकारी पोर्टल पर होता है जहां आप खुद जाएं, और उसके लिए फोन पर कोड पढ़ने की जरूरत नहीं पड़ती। कुछ घंटों में खाता बंद होने की धमकी दबाव बनाने की चाल है, जिसे दोबारा जांचना चाहिए। पहले अपने ऐप में सही स्थिति देखें।",
    },
    steps: {
      en: [
        "Ignore links and attachments in KYC messages.",
        "Check the KYC status inside your own banking app.",
        "Never read a verification code to a caller.",
      ],
      hi: [
        "KYC संदेशों के लिंक और फाइलें न खोलें।",
        "अपने बैंकिंग ऐप में KYC की स्थिति देखें।",
        "फोन करने वाले को सत्यापन कोड न सुनाएं।",
      ],
    },
  },
  {
    id: "account-frozen",
    patterns: [
      /\b(?:account|fd|deposit|fixed deposit)\b[^.!?\n]{0,30}\b(?:freeze|frozen|sealed|block\w*|suspended|stop\w*|held)\b/i,
      /\b(?:freeze|frozen|seal\w+|unfreeze|unblock|reactivat\w+|activat\w+)\b[^.!?\n]{0,34}\baccount\b/i,
      /\b(?:income tax|enforcement|court|police|cyber)\b[^.!?\n]{0,34}\b(?:freeze|seal|block)\b/i,
    ],
    label: {
      en: "Bank account frozen or sealed",
      hi: "बैंक खाता फ्रॉज या सील",
    },
    reply: {
      en: "Accounts can be restricted for real compliance reasons, so the news deserves to be taken seriously, but the fix is never a payment to a caller. A notice on WhatsApp with an officer on a video call, or one asking for a code or fee to unseal an account, deserves strong caution. Visit your branch or use official in-app chat and ask in writing for the reference behind the restriction.",
      hi: "कानूनी और पालन संबंधी कारणों से खाता सीमित हो सकता है, इसलिए यह बात गंभीरता से लें, लेकिन समाधान फोन करने वाले को भुगतान करना कभी नहीं होता। WhatsApp पर आया सूचना, जिसमें अधिकारी वीडियो कॉल पर हों, या फ्रॉज हटाने के लिए कोड या फीस मांगी जाए, पर कड़ी सावधानी जरूरी है। स्वयं शाखा जाएं या ऐप में सहायता चैट इस्तेमाल करें, और सीमा का कारण लिखित में संदर्भ सहित पूछें। उस कागज से आगे का रास्ता तय होता है।",
    },
    steps: {
      en: [
        "Do not pay anyone offering to unfreeze an account.",
        "Ask your branch or in-app support for the written reference.",
        "Keep every notice, chat, and call log related to it.",
      ],
      hi: [
        "फ्रॉज हटाने का लालच देने वाले किसी को पैसा न दें।",
        "शाखा या ऐप सहायता से लिखित संदर्भ मांगें।",
        "सूचना, चैट और कॉल लॉग सब सुरक्षित रखें।",
      ],
    },
  },
  {
    id: "dormant-account-fee",
    patterns: [
      /\bdormant\b/i,
      /\b(?:inactive|reactivat\w+|re-?activat\w+|revive)\b[^.!?\n]{0,30}\baccount\b/i,
      /\b(?:fee|charge|amount|pay)\b[^.!?\n]{0,30}\b(?:to )?(?:reactivat|activate|unblock|reopen)\b/i,
    ],
    label: {
      en: "Fee to reactivate an old account",
      hi: "पुराना खाता चालू करने की फीस",
    },
    reply: {
      en: "Banks do have process steps for accounts that have been idle, and those are handled at a branch or in your app rather than over a chat message. A request to pay a reactivation fee through a link, a QR, or someone's personal UPI id deserves caution, because money sent that way leaves your control at once. Ask at the counter or in app chat what your account actually needs.",
      hi: "लंबे समय से निष्क्रिय खातों के लिए बैंक की अपनी प्रक्रिया होती है, और वह शाखा या ऐप में पूरी होती है, चैट संदेश से नहीं। लिंक, QR या किसी के निजी UPI ID पर रीएक्टिवेशन फीस देने की मांग पर सावधानी जरूरी है, क्योंकि भेजा गया पैसा तुरंत आपके नियंत्रण से बाहर चला जाता है। काउंटर पर या ऐप चैट में पूछें कि आपके खाते को सच में क्या चाहिए। पैसे भेजने के बजाय पहचान पत्र लेकर जाएं।",
    },
    steps: {
      en: [
        "Do not pay a reactivation charge to an outside account.",
        "Ask your branch directly what the account needs.",
        "Carry documents and complete it in person or in the app.",
      ],
      hi: [
        "बाहरी खाते में रीएक्टिवेशन शुल्क न भेजें।",
        "सीधे शाखा से पूछें कि खाते को क्या चाहिए।",
        "दस्तावेज लेकर जाएं और खुद या ऐप में पूरा करें।",
      ],
    },
  },
  {
    id: "deposit-maturity-update",
    patterns: [
      /\b(?:FD|fixed deposit|RD|recurring deposit|maturity|matured)\b/i,
      /\b(?:maturity|mature\w*|renew\w*)\b[^.!?\n]{0,34}\b(?:detail|update|bank|claim|process)\b/i,
      /\b(?:deposit|scheme)\b[^.!?\n]{0,30}\b(?:double|bonus|extra interest|higher rate)\b/i,
    ],
    label: {
      en: "Deposit maturity or renewal call",
      hi: "जमा की परिपक्वता या नवीनीकरण का फोन",
    },
    reply: {
      en: "Maturity calls from banks can be genuine, which is why they get imitated, so verify rather than respond. Your own app or passbook shows what is due and where the money lands; that process needs no code, no PIN, and no transfer to an account someone names. Renewal offers with unusually high interest, especially from a chat contact, deserve extra checking.",
      hi: "परिपक्वता को लेकर बैंक का फोन असली हो सकता है, इसी लिए उसकी नकल की जाती है; इसलिए जवाब देने से पहले पुष्टि करें। आपका ऐप या पासबुक बताता है कि क्या देय है और पैसा कहां जाएगा; इस प्रक्रिया में न कोड चाहिए, न PIN, न उनके बताए नए खाते में ट्रांसफर। नवीनीकरण पर असामान्य रूप से ज्यादा ब्याज का प्रस्ताव, खासकर चैट से आए, पर ज्यादा जांच जरूरी है। अनुरोध खुद ऐप के अंदर से करें।",
    },
    steps: {
      en: [
        "Check the maturity amount in your own app or passbook.",
        "Never share a code to complete a deposit renewal.",
        "Raise the renewal request yourself from the app or branch.",
      ],
      hi: [
        "परिपक्वता की रकम अपने ऐप या पासबुक में देखें।",
        "नवीनीकरण पूरी करने के लिए कोड कभी न दें।",
        "अनुरोध खुद ऐप या शाखा से करें।",
      ],
    },
  },
  {
    id: "fake-customer-care-number",
    patterns: [
      /\b(?:customer care|helpline|support|toll free|helpdesk|assistance)\b[^.!?\n]{0,36}\b(?:number|no\.?|contact|idiot|found|search|google)\b/i,
      /\b(?:search|google|listed|ad|browser|directory)\b[^.!?\n]{0,36}\b(?:number|contact|support|care)\b/i,
      /\bfake (?:customer care|support|number|call center|helpline)\b/i,
    ],
    featured: true,
    label: {
      en: "Customer care number from a search or message",
      hi: "सर्च या संदेश से मिला कस्टमर केयर नंबर",
    },
    reply: {
      en: "Numbers in search results, ads, forwarded lists, or comments prove nothing about who answers, and company helplines have been imitated this way. The reliable source is your own card, bill, or an address you type yourself. Call that number, describe what happened, and let the genuine team say what they need; they will not ask for a code or payment to fix a problem.",
      hi: "सर्च रिजल्ट, विज्ञापन, आगे भेजी सूचियों या टिप्पणियों में मिला फोन नंबर इस बात का सबूत नहीं कि आप तक कौन पहुंचेगा, और कंपनियों के हेल्पलाइन इस रीत से बनाए गए हैं। भरोसेमंद स्रोत आपका कार्ड, स्टेटमेंट, या जो वेबसाइट पता आप खुद टाइप करें, वही है। उस नंबर पर बात करें, क्या हुआ बताएं, और असली टीम से पूछें कि उन्हें क्या चाहिए; वे समस्या सुलझाने के लिए कोड या भुगतान नहीं मांगेंगे। शिकायत संदर्भ मांगें और लिख लें।",
    },
    steps: {
      en: [
        "Use only the number printed on your card or bill.",
        "Type the company address yourself instead of tapping a link.",
        "Ask for a complaint reference and write it down.",
      ],
      hi: [
        "सिर्फ कार्ड या बिल पर छपा नंबर इस्तेमाल करें।",
        "लिंक पर टैप न करें, पता खुद टाइप करें।",
        "शिकायत संदर्भ मांगें और लिख लें।",
      ],
    },
  },
  {
    id: "money-recovery-agent",
    patterns: [
      /\brecovery\b[^.!?\n]{0,30}\b(?:agent|team|expert|service|officer|process|fee|charge|before)\b/i,
      /\b(?:recover|get back|retrieve|trace)\b[^.!?\n]{0,34}\b(?:my|the|your)\b[^.!?\n]{0,20}\b(?:money|amount|fund|loss)\b/i,
      /\b(?:pay|fee|advance|charge)\b[^.!?\n]{0,30}\b(?:recover|back|refund)\b/i,
    ],
    featured: true,
    label: {
      en: "Someone offers to recover your money",
      hi: "कोई पैसा वापस दिलाने का वादा करे",
    },
    reply: {
      en: "This is one of the most damaging follow-on traps: people who have lost money are contacted by someone promising to trace or recover it for a fee, and that fee becomes a second loss. No private recovery agent or self-styled expert in a chat has lawful power to move bank money for you. Real routes are your bank's dispute process and an official report, and neither starts with a payment. Pay nothing, delete nothing.",
      hi: "यह सबसे नुकसानदेह दूसरा जाल है: पैसा खो चुके लोगों के पास कोई रिकवरी एजेंट या साइबर एक्सपर्ट बनकर वादा करता है कि फीस लेकर पैसा वापस दिलाएगा, और वह फीस दूसरा नुकसान है। चैट में बैठे किसी निजी एजेंट के पास बैंक का पैसा हिलाने की वैध शक्ति नहीं होती। सही रास्ता बैंक की शिकायत प्रक्रिया और आधिकारिक रिपोर्ट है, दोनों बिना पैसा दिए शुरू होते हैं। पैसा न दें, दस्तावेज न भेजें, और कुछ भी मिटाएं नहीं।",
    },
    steps: {
      en: [
        "Never pay a fee to someone promising recovery.",
        "Send no documents, codes, or remote access to them.",
        "Use your bank's dispute process and file on cybercrime.gov.in.",
      ],
      hi: [
        "वापसी का वादा करने वाले को कभी फीस न दें।",
        "उन्हें दस्तावेज, कोड या दूर से पहुंच न दें।",
        "बैंक की शिकायत प्रक्रिया और cybercrime.gov.in का रास्ता लें।",
      ],
    },
  },
  {
    id: "refund-release-fee",
    patterns: [
      /\b(?:refund|amount|claim|payout|credit)\b[^.!?\n]{0,36}\b(?:processing|security|tax|clearing|release|unlock|verification) (?:fee|charge|amount|charges)\b/i,
      /\b(?:fee|charge|tax|deposit)\b[^.!?\n]{0,30}\b(?:to |before |for )?(?:release|unlock|process|claim|dispatch|disburse)\b/i,
      /\b(?:advance|upfront)\b[^.!?\n]{0,24}\b(?:fee|charge|payment|tax)\b/i,
    ],
    label: {
      en: "Pay a fee to release a refund or amount",
      hi: "रिफंड छोड़ने के लिए फीस",
    },
    reply: {
      en: "Charges on a genuine refund are usually deducted from the amount instead of collected first, so a demand to pay before you are paid deserves caution. This wording appears around refunds, loans, salaries, prizes, and settlements. Ask for the deduction to be shown in your statement or app rather than sending money out. A real claim survives your own verification channel.",
      hi: "असली रिफंड में लागत आमतौर पर रकम से काटकर भुगतान होता है, इसलिए पहले पैसा देने की मांग पर सावधानी जरूरी है। यही भाषा रिफंड, लोन, वेतन, इनाम और समझौता के नाम पर दिखती है। पैसा भेजने के बजाय मांग करें कि कटौती आपके खाते या ऐप में दिखाई जाए। अगर सच में कुछ लंबित है तो कंपनी ऐसा माध्यम बता सकती है जिसकी पुष्टि आप खुद करें।",
    },
    steps: {
      en: [
        "Do not pay to receive money you are owed.",
        "Ask for the charge to be deducted and shown in the app.",
        "Confirm the claim through a channel you found yourself.",
      ],
      hi: [
        "आपका बकाया पाने के लिए पैसा न दें।",
        "मांगें कि शुल्क काटकर रकम ऐप में दिखाई जाए।",
        "खुद खोजे माध्यम से दावे की पुष्टि करें।",
      ],
    },
  },
  {
    id: "report-in-india",
    patterns: [
      /\b(?:how|where|what)\b[^.!?\n]{0,24}\b(?:i )?\b(?:can|do|should|to)\b[^.!?\n]{0,20}\b(?:report|complain|file)\b/i,
      /\b(?:report|complaint|fir|police|cyber cell|helpline|portal)\b[^.!?\n]{0,30}\b(?:india|police|cybercrime|online|where|how)\b/i,
      /\b1930\b/i,
      /\bcybercrime\.gov\.in\b/i,
    ],
    featured: true,
    label: {
      en: "How and where to report in India",
      hi: "भारत में शिकायत कैसे और कहां करें",
    },
    reply: {
      en: "Speed matters more than perfect wording. If money moved, dial 1930 while the transaction is recent, because a quick report gives the bank the best chance of holding the funds, then file the written complaint at cybercrime.gov.in. Contact your bank in parallel through the number printed on your card and ask for a dispute. For a local offence, visit the nearest police station and ask for a written acknowledgement.",
      hi: "शब्दों से ज्यादा जरूरी तेजी है। पैसा गया हो तो लेन-देन के तुरंत बाद 1930 मिलाएं, जल्दी मिली सूचना से बैंक के पास रकम रोकने की सबसे अच्छी संभावना होती है, और फिर cybercrime.gov.in पर लिखित शिकायत दर्ज करें। साथ ही कार्ड पर छपे नंबर से अपने बैंक से संपर्क करें और विवाद दर्ज कराएं। स्थानीय अपराध होने पर नजदीकी थाने जाएं और शिकायत की लिखित पावती मांगें।",
    },
    steps: {
      en: [
        "Dial 1930 now if money moved recently.",
        "File at cybercrime.gov.in with screenshots and references.",
        "Call the bank on the number printed on your card, then get a police acknowledgement.",
      ],
      hi: [
        "पैसा गया हो तो अभी 1930 मिलाएं।",
        "स्क्रीनशॉट और संदर्भ के साथ cybercrime.gov.in पर दर्ज करें।",
        "कार्ड पर छपे नंबर से बैंक को बताएं, फिर थाने से पावती लें।",
      ],
    },
  },
  {
    id: "preserve-evidence",
    patterns: [
      /\bevidence\b/i,
      /\b(?:screen ?shots?|screenshot|screen ?record\w*|printout|call record\w*|chat (?:history|export)|export chat)\b/i,
      /\b(?:save|keep|preserve|take|collect)\b[^.!?\n]{0,28}\b(?:proof|record|chat|message|detail|screenshot|history)\b/i,
    ],
    featured: true,
    label: {
      en: "How to preserve evidence",
      hi: "सबूत कैसे सुरक्षित रखें",
    },
    reply: {
      en: "Save the material before you argue, block, or delete anything. Screenshots of the full chat, the number or profile that contacted you, the message carrying a link, transaction references, and a note of times make a report far easier to file. Keep the originals on the phone plus a copy elsewhere. Do not crop out parts that look harmless; a reviewer needs the whole sequence.",
      hi: "बहस, ब्लॉक या डिलीट करने से पहले सामग्री सुरक्षित कर लें। पूरी चैट के स्क्रीनशॉट, संपर्क करने वाला नंबर या प्रोफाइल, लिंक वाला संदेश, लेन-देन के संदर्भ और समय का नोट मिलकर शिकायत आसान बना देते हैं। मूल संदेश फोन में रखें और एक कॉपी कहीं और भी संभालें। जो हिस्सा बेकार लगता है उसे काटें या बदलें नहीं, क्योंकि शिकायत देखने वाले को पूरा क्रम चाहिए होता है।",
    },
    steps: {
      en: [
        "Screenshot the full chat, the profile, and any link.",
        "Write down dates, times, numbers, and transaction references.",
        "Keep originals untouched plus a backup copy elsewhere.",
      ],
      hi: [
        "पूरी चैट, प्रोफाइल और लिंक का स्क्रीनशॉट लें।",
        "तारीख, समय, नंबर और लेन-देन संदर्भ लिखें।",
        "मूल न बदलें, साथ में दूसरी जगह कॉपी रखें।",
      ],
    },
  },
  {
    id: "verify-caller",
    patterns: [
      /\b(?:verify|confirm|check|authentic\w*|genuine|trustworthy)\b[^.!?\n]{0,30}\b(?:caller|call|person|who|messenger|message|idiot|agency|official|number|profile)\b/i,
      /\bhow (?:do|can|should) i (?:know|check|verify|confirm|trust)\b/i,
      /\b(?:is|was) (?:this|the|that)\b[^.!?\n]{0,22}\b(?:real|genuine|legit|official|fake)\b/i,
    ],
    featured: true,
    label: {
      en: "Safely verifying who called you",
      hi: "फोन करने वाले की सुरक्षित पुष्टि",
    },
    reply: {
      en: "Verification only counts when you choose the route. Look up the organisation yourself, then call a number from your own card, bill, or a site address you typed, and ask about the claim. Caller IDs, profile photos, badges, and documents shared on chat can all be copied, so they are not proof. A real organisation is comfortable with you taking time and calling back; pressure to decide now is itself worth noting.",
      hi: "पुष्टि तभी मायने रखती है जब रास्ता आप चुनें। संगठन की जानकारी खुद देखें, फिर अपने कार्ड, बिल या खुद टाइप किए वेबसाइट पते से मिलाए नंबर पर दावे के बारे में पूछें। कॉलर ID, प्रोफाइल फोटो, बैज और चैट में भेजे कागज सब नकल हो सकते हैं, इसलिए सबूत नहीं। असली संगठन आपके समय लेने और वापस फोन करने पर असहज नहीं होता; अभी तय करने का दबाव ही एक चेतावनी है।",
    },
    steps: {
      en: [
        "Hang up, then call a number from your own card or bill.",
        "Type the website address yourself instead of using their link.",
        "Ask them to state the request in writing through official chat.",
      ],
      hi: [
        "फोन रखकर अपने कार्ड या बिल का नंबर मिलाएं।",
        "उनका लिंक नहीं, पता खुद टाइप करें।",
        "मांग आधिकारिक चैट पर लिखित में भेजने को कहें।",
      ],
    },
  },
  {
    id: "after-paying-checklist",
    patterns: [
      /\b(?:already|just|have|did)\b[^.!?\n]{0,34}\b(?:paid|sent|transferred|shared|clicked|installed|entered|given|scanned)\b/i,
      /\b(?:money|amount|cash)\b[^.!?\n]{0,28}\b(?:gone|went|debited|transferred|sent|stolen)\b/i,
      /\b(?:paid|scam\w*|cheated|looted|defrauded|fraud)\b[^.!?\n]{0,30}\b(?:what|now|help|do)\b/i,
      /\bfirst (?:hour|step|thing)\b/i,
    ],
    featured: true,
    label: {
      en: "First hours after you paid",
      hi: "पैसा देने के बाद पहले घंटे",
    },
    reply: {
      en: "You are not the guilty party here, and acting quickly still helps. Use the number printed on your card or your own app to report the transaction and ask for a dispute or a hold; the sooner the bank hears, the better the chance of stopping funds. Dial 1930 and file at cybercrime.gov.in with the details saved. Pay nothing to anyone promising to recover the amount.",
      hi: "इसमें दोष आपका नहीं है, और जल्दी कार्रवाई अभी भी मदद करती है। कार्ड पर छपे नंबर या अपने ऐप से लेन-देन की सूचना दें और विवाद या रोक की मांग करें; बैंक जल्दी सुने तो रकम रुकने की संभावना बेहतर होती है। 1930 मिलाएं और बचाई गई जानकारी के साथ cybercrime.gov.in पर शिकायत दर्ज करें। असली साइट पर जाकर अपने फोन से पासवर्ड बदलें, और पैसा वापस दिलाने का वादा करने वाले किसी को कुछ न दें।",
    },
    steps: {
      en: [
        "Call the bank on the number printed on your card right away.",
        "Dial 1930, then file at cybercrime.gov.in with screenshots.",
        "Change passwords from your device and refuse any recovery fee.",
      ],
      hi: [
        "तुरंत कार्ड पर छपे नंबर से बैंक को फोन करें।",
        "1930 मिलाएं, फिर स्क्रीनशॉट के साथ cybercrime.gov.in पर दर्ज करें।",
        "अपने फोन से पासवर्ड बदलें, रिकवरी फीस देने से मना करें।",
      ],
    },
  },
  {
    id: "loan-approval-fee",
    patterns: [
      /\bloan\b[^.!?\n]{0,40}\b(?:approved|approve\w*|sanction\w*|confirmed|eligible|pre[- ]?approved)\b/i,
      /\b(?:processing|documentation|stamp|file)\b[^.!?\n]{0,16}\bfee\b/i,
      /\b(?:fee|fees|charge)\b[^.!?\n]{0,28}\b(?:to |before |for )?(?:release|disburse|sanction|approve|open|get|receive)\b/i,
    ],
    featured: true,
    label: {
      en: "Loan approved, pay a fee first",
      hi: "लोन स्वीकृत, पहले फीस दें",
    },
    reply: {
      en: "Lenders that advance real money deduct their charges from the disbursed amount, so a demand to pay first in order to get a loan deserves caution. This wording appears in messages saying your loan is approved and waiting. Send no money, documents, or codes to unlock a sanction. Apply only through the lender's own app or branch, and ask for every charge in writing before you sign anything.",
      hi: "असली रकम देने वाली संस्था अपना शुल्क राशि से काटकर पैसा देती है, इसलिए पहले पैसा भेजने की मांग पर सावधानी जरूरी है। यह भाषा लोन स्वीकृत होने का दावा करने वाले संदेशों में अक्सर दिखती है। स्वीकृति दिलाने के नाम पर पैसा, कागज या कोड न भेजें। आवेदन सिर्फ संस्था के अपने ऐप या शाखा से करें, और हस्ताक्षर से पहले पूरा शुल्क लिखित में मांगें।",
    },
    steps: {
      en: [
        "Do not pay anything to release an approved loan.",
        "Check the sanction in the lender's own app or at a branch.",
        "Ask for all charges in writing before signing.",
      ],
      hi: [
        "लोन छोड़ने के नाम पर कुछ भी न दें।",
        "स्वीकृति संस्था के अपने ऐप या शाखा में जांचें।",
        "हस्ताक्षर से पहले पूरा शुल्क लिखित में लें।",
      ],
    },
  },
  {
    id: "no-cibil-loan",
    patterns: [
      /\bCIBIL\b/i,
      /\bcredit\s*(?:score|history|report|bar)\b/i,
      /\b(?:loan|credit|approval)\b[^.!?\n]{0,34}\b(?:without|no|ignore|despite|even if)\b[^.!?\n]{0,26}\b(?:score|CIBIL|document|collateral|income|check)/i,
    ],
    label: {
      en: "Loan with no credit score check",
      hi: "बिना क्रेडिट स्कोर देखे लोन",
    },
    reply: {
      en: "Anyone advancing real money has to judge your ability to repay, so a loan promised regardless of credit history deserves caution. Some such offers come from unlicensed apps that later press for payment using your contacts or photos. Check whether the lender is regulated before you share documents or install anything. Being turned down is not a reason to pay someone who claims they can force approval.",
      hi: "असली पैसा देने वाला पहले चुका सकने की क्षमता जरूर देखता है, इसलिए बिना स्कोर देखा लोन का वादा सावधानी मांगता है। कई ऐसी पेशकशें बिना लाइसेंस वाले ऐप्स से आती हैं, जो बाद में आपके संपर्कों या फोटो का दबाव बनाने के लिए इस्तेमाल करते हैं। कागज देने या ऐप डालने से पहले देखें कि संस्था विनियमित है या नहीं। मना होना यह कारण नहीं कि किसी को पैसा देकर स्वीकृति दिलवाई जाए।",
    },
    steps: {
      en: [
        "Treat a no-credit-check loan promise as a warning sign.",
        "Confirm the lender is regulated before sharing documents.",
        "Do not pay anyone claiming they can force an approval.",
      ],
      hi: [
        "बिना स्कोर जांचे लोन के वादे पर संदेह रखें।",
        "कागज देने से पहले संस्था का पंजीकरण जांचें।",
        "स्वीकृति दिलाने का दावा करने वाले को पैसा न दें।",
      ],
    },
  },
  {
    id: "instant-loan-apk",
    patterns: [
      /\bloan\s*(?:app|APK)\b/i,
      /\b(?:APK|app|link)\b[^.!?\n]{0,30}\b(?:loan|borrow|cash)\b/i,
      /\b(?:install|download|side.?load)\b[^.!?\n]{0,34}\b(?:app|APK|file)\b/i,
    ],
    label: {
      en: "Loan app or APK sent by link",
      hi: "लिंक से भेजा गया लोन ऐप या APK",
    },
    reply: {
      en: "An app that arrives as a file or a direct link skips the checks an official store applies, so it deserves caution before you install it. Lending apps that are not listed have been reported asking for contact and gallery access and then using that material to press borrowers. Do not grant a random app those permissions. If you want credit, apply through your bank or a lender you can identify properly.",
      hi: "जो ऐप फाइल या सीधे लिंक से आता है, वह आधिकारिक स्टोर की जांच से बच जाता है, इसलिए इंस्टॉल करने से पहले सावधानी जरूरी है। ऐसी लेंडिंग ऐप्स के बारे में बताया गया है कि वे संपर्क और गैलरी की अनुमति मांगती हैं, और बाद में उसी जानकारी से दबाव बनाती हैं। किसी अनजान ऐप को ये अनुमतियां न दें। अगर उधार चाहिए तो अपने बैंक या पहचानी हुई संस्था से आवेदन करें।",
    },
    steps: {
      en: [
        "Do not install apps sent through chat or SMS links.",
        "Delete the file instead of opening it to check.",
        "Apply for credit through your bank or a store download.",
      ],
      hi: [
        "चैट या SMS से आए ऐप इंस्टॉल न करें।",
        "जांचने के नाम पर फाइल न खोलें, हटा दें।",
        "बैंक या आधिकारिक स्टोर से आवेदन करें।",
      ],
    },
  },
  {
    id: "loan-disbursement-charge",
    patterns: [
      /\b(?:insurance|premium|stamp|legal|documentation|file)\b[^.!?\n]{0,20}\b(?:charge|charges|premium|amount)\b/i,
      /\b(?:balance|account)\b[^.!?\n]{0,20}\bproof\b/i,
      /\bdisburs\w+\b/i,
      /\b(?:salary slip|bank statement)\b[^.!?\n]{0,30}\b(?:send|need|require|verify|match)/i,
    ],
    label: {
      en: "Charges to disburse a loan",
      hi: "लोन जारी करने के शुल्क",
    },
    reply: {
      en: "Insurance and paperwork costs on a genuine loan are shown in the sanction terms and settled from the amount released, so a request to pay them separately to a person deserves caution. Asking for a balance proof or a statement to be sent outside the lender's app is another point to verify. Do not transfer to an individual account. Complete formalities in the lender's own app or at its branch.",
      hi: "असली लोन में बीमा और कागजी खर्च स्वीकृति की शर्तों में दिखते हैं और जारी रकम से निपटाए जाते हैं, इसलिए अलग से किसी शख्स को भुगतान करने की मांग पर सावधानी जरूरी है। संतुलन प्रमाण या बैंक स्टेटमेंट ऐप से बाहर भेजने को कहना भी जांच का विषय है। किसी व्यक्तिगत खाते में पैसा न भेजें। कार्रवाई संस्था के अपने ऐप या शाखा में पूरी करें।",
    },
    steps: {
      en: [
        "Never pay disbursement charges to an individual.",
        "Read the sanction letter terms in the lender's own app.",
        "Share documents only through a verified portal.",
      ],
      hi: [
        "किसी व्यक्ति को जारी शुल्क न दें।",
        "स्वीकृति पत्र की शर्तें अपने ऐप में पढ़ें।",
        "दस्तावेज सिर्फ जांचे गए पोर्टल पर भेजें।",
      ],
    },
  },
  {
    id: "emi-due-pressure",
    patterns: [
      /\bEMI\b/i,
      /\b(?:instalment|installment)\b/i,
      /\b(?:due|overdue|pending|unpaid)\b[^.!?\n]{0,34}\b(?:today|immediately|right now|within|else|hours|penalt|late fee)/i,
      /\b(?:loan|payment|due)\b[^.!?\n]{0,34}\b(?:police|legal notice|case|arrest|summons)\b/i,
    ],
    label: { en: "EMI or instalment pressure", hi: "EMI या क़स्त का दबाव" },
    reply: {
      en: "Missed instalments are a real problem worth fixing, but the way a notice pressures you can still deserve caution. Genuine lenders record a late fee and report the delay to credit bureaus; they do not usually open a criminal case over an unpaid EMI. Check the dues in your own app before paying any number sent in a message. If funds are tight, ask the lender in writing about restructuring.",
      hi: "क़स्त चूकना सच में गंभीर बात है, लेकिन सूचना का दबाव बनाने का अंदाज फिर भी जांच मांगता है। असली संस्थाएँ देरी शुल्क दर्ज करती हैं और जानकारी क्रेडिट ब्यूरो तक जाती है; वे आमतौर पर बकाया EMI के लिए आपराधिक मामले की बात नहीं करतीं। संदेश में आए नंबर पर भुगतान से पहले अपने ऐप या स्टेटमेंट में असली बकाया देखें। पैसा कम हो तो लिखित में किस्त बदलने का विकल्प पूछें।",
    },
    steps: {
      en: [
        "Verify the dues in your own loan app first.",
        "Pay only through the lender's official payment channel.",
        "Ask in writing about restructuring if you cannot pay now.",
      ],
      hi: [
        "पहले अपने लोन ऐप में बकाया जांचें।",
        "भुगतान सिर्फ आधिकारिक माध्यम से करें।",
        "अभी न चुका सकें तो लिखित में पुनर्गठन पूछें।",
      ],
    },
  },
  {
    id: "credit-card-bill-offer",
    patterns: [
      /\b(?:credit\s*)?card\b[^.!?\n]{0,34}\b(?:bill|statement|dues|outstanding)\b/i,
      /\b(?:bill|dues|outstanding)\b[^.!?\n]{0,30}\b(?:discount|reduce|lower|settle|clear)\b/i,
      /\b(?:add|top[- ]?up|load)\b[^.!?\n]{0,24}\b(?:money|balance|wallet|amount)\b/i,
    ],
    label: {
      en: "Someone offers to pay your card bill",
      hi: "कार्ड बिल चुकाने की पेशकश",
    },
    reply: {
      en: "Card bills can be paid through your bank's own app or the wallet linked to the card, so an outsider offering to settle them at a discount deserves caution. The usual shape is a transfer to their account first, and then no payment reaches the bank. Ask yourself why a stranger can buy your dues cheaper than the issuer. Pay inside your own app, and treat any chat offer as something to verify.",
      hi: "कार्ड का बिल आपके बैंक के अपने ऐप या सेव वॉलेट से चुकता होता है, इसलिए कोई बाहरी व्यक्ति डिस्काउंट में बिल भरने की पेशकश करे तो सावधानी जरूरी है। आमतौर पर पहले उसके खाते में पैसा भेजवाया जाता है, और बाद में बैंक तक भुगतान नहीं पहुंचता। खुद से पूछें कि अजनबी आपका बकाया जारीकर्ता से सस्ता कैसे भर सकता है। भुगतान अपने ऐप में करें, और चैट की पेशकश को जांचने की चीज मानें।",
    },
    steps: {
      en: [
        "Do not send money to a person offering bill payment.",
        "Pay the bill yourself in the bank's official app.",
        "Check that the payment shows on the card statement.",
      ],
      hi: [
        "बिल भरने का वादा करने वाले व्यक्ति को पैसा न भेजें।",
        "बिल खुद बैंक के आधिकारिक ऐप में चुकाएं।",
        "कार्ड स्टेटमेंट में भुगतान दिखा, यह जांचें।",
      ],
    },
  },
  {
    id: "credit-limit-increase-fee",
    patterns: [
      /\blimit\b[^.!?\n]{0,30}\b(?:increase|increas\w*|enhanc\w*|upgrad\w*|rais\w*|approved|eligible)/i,
      /\b(?:increase|enhanc\w*|upgrad\w*|rais\w+)\b[^.!?\n]{0,26}\blimit\b/i,
      /\b(?:card|credit|account)\b[^.!?\n]{0,38}\b(?:security deposit|fee|charges?|advance)\b/i,
    ],
    label: {
      en: "Pay to increase a card limit",
      hi: "लिमिट बढ़ाने के लिए पैसा",
    },
    reply: {
      en: "Credit limits move after the issuer reviews your usage and income, so a promise to raise a limit in exchange for a deposit or fee deserves caution. Banks do not ask you to park money with an individual to prove you are trustworthy. If a higher limit is genuinely needed, request it from your own app or branch, where the terms will be visible in writing.",
      hi: "लिमिट तब बदलती है जब बैंक आपके उपयोग और आय को देखता है, इसलिए जमा या फीस के बदले लिमिट बढ़ाने के वादे पर सावधानी जरूरी है। भरोसा दिखाने के लिए किसी व्यक्ति के पास पैसा रखने को बैंक नहीं कहते। अगर सच में ज्यादा लिमिट चाहिए तो अपने ऐप या शाखा से अनुरोध करें, जहां शर्तें लिखित में दिखेंगी।",
    },
    steps: {
      en: [
        "Do not transfer a deposit to anyone for a limit change.",
        "Raise the request from your own banking app.",
        "Read the revised terms before you accept them.",
      ],
      hi: [
        "लिमिट बदलने के लिए किसी को जमा न भेजें।",
        "अनुरोध अपने बैंकिंग ऐप से करें।",
        "स्वीकार करने से पहले नई शर्तें पढ़ें।",
      ],
    },
  },
  {
    id: "gold-loan-offer",
    patterns: [
      /\bgold\b[^.!?\n]{0,34}\b(?:loan|pledge|auction|melt|advance|valu\w+|rate)/i,
      /\bjewellery\b[^.!?\n]{0,30}\b(?:loan|auction|valu\w+|advance|pledge)/i,
      /\bauction\b/i,
      /\b(?:hand over|give|deposit|pledge|keep)\b[^.!?\n]{0,26}\b(?:gold|jewellery|ornament)/i,
    ],
    label: {
      en: "Gold loan or jewellery valuation",
      hi: "गोल्ड लोन या जेवर जांच",
    },
    reply: {
      en: "Gold loans are common, which is why offers around them need careful checking. Handing ornaments to a doorstep agent, or paying a valuation or insurance charge before anything is released, deserves caution; a regulated lender weighs the gold in front of you and puts the terms on paper. Compare the rate and the auction rules before pledging. Do all formalities at the branch or in the lender's own app.",
      hi: "गोल्ड लोन आम हैं, इसी लिए इनके आसपास की पेशकशों को ध्यान से जांचना चाहिए। जेवर घर बुलाए एजेंट को दे देना, या रकम जारी होने से पहले वेरिफिकेशन और बीमा शुल्क देना, सावधानी मांगता है; पंजीकृत संस्था सोना आपके सामने तौलती है और शर्तें कागज पर देती है। गिरवी रखने से पहले ब्याज और नीलामी के नियम तुलना करें। सारी कार्रवाई शाखा या संस्था के अपने ऐप में करें।",
    },
    steps: {
      en: [
        "Do not send or hand over gold for checking.",
        "Ask for written weight, rate, and auction terms.",
        "Complete the loan at a branch or in the official app.",
      ],
      hi: [
        "जांच के नाम पर सोना न भेजें, न हाथ में दें।",
        "वजन, ब्याज और नीलामी की शर्तें लिखित में लें।",
        "लोन शाखा या आधिकारिक ऐप में पूरा करें।",
      ],
    },
  },
  {
    id: "loan-recovery-harassment",
    patterns: [
      /\bharass\w*/i,
      /\b(?:threaten\w*|threat|abuse\w*|police case|jail|criminal)\b[^.!?\n]{0,44}\b(?:contact|whatsapp|photo|family|office|boss|colleague|public|send|post)\b/i,
      /\b(?:recovery|collection)\b[^.!?\n]{0,30}\b(?:team|teams?|agents?|staff|people|boys)\b/i,
      /\b(?:send|post|forward|leak|circulat\w+)\b[^.!?\n]{0,30}\b(?:my )?(?:photo|picture|details?|address|name)\b[^.!?\n]{0,28}\b(?:to|group|contacts|everyone|office)\b/i,
    ],
    label: {
      en: "Loan recovery staff harassing you",
      hi: "वसूली टीम से परेशानी",
    },
    reply: {
      en: "Recovering a lawful dues is one thing; frightening you by messaging your office, family, or contacts is another, and that behaviour can be reported. Save every message, recording, and number that threatened you. Do not pay extra amounts to individual accounts to end the pressure, and delete nothing. Complain to the lender's official grievance channel, and if the abuse continues, report it on cybercrime.gov.in.",
      hi: "असली बकाया वसूलना एक बात है, और आपके ऑफिस, परिवार या संपर्कों को संदेश भेजकर डराना दूसरी बात; इस व्यवहार की शिकायत की जा सकती है। धमकी देने वाले हर संदेश, कॉल रिकॉर्डिंग और नंबर सुरक्षित रखें। दबाव खत्म करने के लिए व्यक्तिगत खातों में अतिरिक्त रकम न भेजें, और सबूत भी न मिटाएं। संस्था के आधिकारिक शिकायत माध्यम पर लिखें, और अपशब्द जारी रहें तो cybercrime.gov.in पर शिकायत दर्ज करें।",
    },
    steps: {
      en: [
        "Save the threats, numbers, and recordings as proof.",
        "Pay only the official account shown in your loan terms.",
        "Complain to the lender's grievance desk and report abuse.",
      ],
      hi: [
        "धमकियां, नंबर और रिकॉर्डिंग सबूत के रूप में रखें।",
        "भुगतान सिर्फ लोन शर्तों में दिए आधिकारिक खाते में करें।",
        "शिकायत डेस्क पर लिखें और दुर्व्यवहार की रिपोर्ट करें।",
      ],
    },
  },
  {
    id: "debt-settlement-offer",
    patterns: [
      /\bsettl\w+\b/i,
      /\b(?:one time|one[- ]time|lump ?sum|token|part)\b[^.!?\n]{0,28}\b(?:payment|settlement|offer|amount|advance)\b/i,
      /\b(?:loan|dues|account|outstanding)\b[^.!?\n]{0,26}\bsettl/i,
    ],
    label: {
      en: "Settle your loan for a token amount",
      hi: "लोन समझौता कराने के नाम पर रकम",
    },
    reply: {
      en: "Settlement is a process banks do run, but it is agreed in writing with the lender, not arranged by a contact on a chat app. A request for a token payment to an individual, or a promise to get dues reduced for a commission, deserves caution. Ask the bank for the settled amount and its effect on your record in writing. Keep the settlement paper safely once it is issued.",
      hi: "समझौता बैंक की अपनी प्रक्रिया है, लेकिन वह बैंक के साथ लिखित में तय होता है, चैट ऐप के संपर्क से नहीं। किसी व्यक्ति को मोहर के तौर पर थोड़ी रकम भेजने की मांग, या कमीशन के बदले बकाया घटाने का वादा, सावधानी मांगता है। बैंक से तय रकम और आपके रिकॉर्ड पर इसके प्रभाव की जानकारी लिखित में मांगें। समाधान पत्र जारी होने पर उसे सुरक्षित रखें।",
    },
    steps: {
      en: [
        "Deal only with the lender's official branch or app.",
        "Get the agreed amount and terms in writing first.",
        "Do not pay any commission to a middleman.",
      ],
      hi: [
        "सिर्फ संस्था की शाखा या ऐप से बात करें।",
        "पहले तय रकम और शर्तें लिखित में लें।",
        "किसी दलाल को कमीशन न दें।",
      ],
    },
  },
  {
    id: "deposit-return-scheme",
    patterns: [
      /\b(?:daily|weekly|monthly|fixed|double|assured)\b[^.!?\n]{0,24}\b(?:return|returns|income|interest|profit|passive)\b/i,
      /\b(?:double|doubl\w+|multiply|manifest)\b[^.!?\n]{0,26}\b(?:your |the |my )?(?:money|amount|fund|investment)\b/i,
      /\bchit\s*fund\b/i,
      /\b(?:invest|deposit|keep|park)\b[^.!?\n]{0,30}\b(?:with (?:me|us|him|her|them|his|their|this|that)|in this|in our|in my)\b/i,
    ],
    label: {
      en: "Money given back as regular returns",
      hi: "नियमित रिटर्न के नाम पर पैसा",
    },
    reply: {
      en: "A promise of fixed returns on money you park with someone is a pattern widely reported in collection schemes, where early payouts are made from fresh deposits. That does not prove intent, but it is a reason to verify before you commit. Ask for the entity's registration, written terms, and what happens if it stops paying. Be cautious if you are pushed to bring in family or friends to earn a referral amount.",
      hi: "किसी के पास पैसा रखने पर तय रिटर्न का वादा जमा योजनाओं में बार-बार देखी गई बात है, जहां शुरुआत में नए जमा से पुरानों को चुकाया जाता है। इससे इरादा साबित नहीं होता, लेकिन पैसा लगाने से पहले जांच जरूरी है। संस्था का पंजीकरण, लिखित शर्तें, और रोक होने पर क्या होगा, यह पूछें। अगर रिटर्न के लालच में रिश्तेदारों और दोस्तों को जोड़ने का दबाव बने तो और सावधान रहें।",
    },
    steps: {
      en: [
        "Ask for written registration and terms before depositing.",
        "Treat pressure to refer others as a warning sign.",
        "Compare the promise with regulated options you can check.",
      ],
      hi: [
        "जमा से पहले लिखित पंजीकरण और शर्तें मांगें।",
        "दूसरों को जोड़ने का दबाव चेतावनी है।",
        "वादे की तुलना जांचने योग्य विकल्पों से करें।",
      ],
    },
  },
  {
    id: "pan-aadhaar-link",
    patterns: [
      /\bPAN\b[^.!?\n]{0,30}\bAadhaar\b/i,
      /\bAadhaar\b[^.!?\n]{0,30}\bPAN\b/i,
      /\blink\w*\b[^.!?\n]{0,26}\b(?:PAN|Aadhaar)\b/i,
      /\b(?:PAN|Aadhaar)\b[^.!?\n]{0,34}\b(?:link\w*|penalt\w+|ceas\w+|invalid|deactivat\w+|income tax)\b/i,
    ],
    label: {
      en: "PAN and Aadhaar linking notice",
      hi: "PAN-आधार लिंक करने की सूचना",
    },
    reply: {
      en: "Linking rules do exist, and that is exactly what the messages copy, so the route matters more than the deadline in the text. Never pay a linking fee or enter credentials through a link that arrived by SMS or WhatsApp. Use the official income tax and uidai portals you reach by typing the address yourself, and confirm in your own account whether a step is actually pending.",
      hi: "लिंक करने के नियम सच में होते हैं, और यही बात ये संदेश उठाते हैं; इसलिए पाठ में लिखी समय सीमा से ज्यादा जरूरी रास्ता है। SMS या WhatsApp से आए लिंक पर फीस न दें, लॉगिन जानकारी न भरें। जो पता आप खुद टाइप करके आधिकारिक इनकम टैक्स और आधार पोर्टल पर जाएं, और अपने खाते में खुद पुष्टि करें कि सच में कोई कदम लंबित है या नहीं।",
    },
    steps: {
      en: [
        "Do not use links sent in messages for this.",
        "Type the official portal address yourself.",
        "Check your own PAN and Aadhaar status before paying anything.",
      ],
      hi: [
        "संदेश में आए लिंक इस्तेमाल न करें।",
        "आधिकारिक पोर्टल का पता खुद टाइप करें।",
        "कुछ देने से पहले अपनी स्थिति खुद जांचें।",
      ],
    },
  },
  {
    id: "aadhaar-otp-call",
    patterns: [
      /\bAadhaar\b[^.!?\n]{0,44}\b(?:OTP|code|number)\b/i,
      /\b(?:OTP|code)\b[^.!?\n]{0,44}\bAadhaar\b/i,
      /\b(?:update|correction|biometric|enrol\w+|center|centre|verify)\b[^.!?\n]{0,30}\bAadhaar\b/i,
      /\bAadhaar\b/i,
    ],
    label: {
      en: "Call asking for Aadhaar OTP",
      hi: "आधार का OTP मांगने वाला फोन",
    },
    reply: {
      en: "A code sent against your mobile number can authorise changes linked to your identity documents, so a caller who wants it deserves caution. Aadhaar updates and biometric work are done at a centre or in the official app you open yourself, not over a phone call. Do not read out a code, and do not screen-share. If you are unsure whether anything is pending, check your own Aadhaar account status first.",
      hi: "आपके मोबाइल पर आया कोड आपकी पहचान से जुड़े बदलावों को मंजूरी दे सकता है, इसलिए उसे मांगने वाले फोन पर सावधानी जरूरी है। आधार अपडेट और बायोमेट्रिक काम केंद्र पर या आपके खोले आधिकारिक ऐप में होते हैं, फोन पर नहीं। कोई कोड पढ़कर न सुनाएं, स्क्रीन साझा न करें। शक हो कि कुछ लंबित है तो पहले अपने आधार खाते की स्थिति खुद देखें।",
    },
    steps: {
      en: [
        "Never read an OTP to a caller.",
        "Visit an official centre or use the app you opened.",
        "Ask for the work order number and verify it independently.",
      ],
      hi: [
        "फोन पर OTP कभी न सुनाएं।",
        "आधिकारिक केंद्र जाएं या खुद खोला ऐप इस्तेमाल करें।",
        "अनुरोध संख्या लें और खुद पुष्टि करें।",
      ],
    },
  },
  {
    id: "aadhaar-pan-misuse",
    patterns: [
      /\busing my\b[^.!?\n]{0,22}\b(?:Aadhaar|PAN|ID|detail|document|number)/i,
      /\b(?:Aadhaar|PAN)\b[^.!?\n]{0,34}\b(?:misus\w+|copied|leaked|opened|stolen|wrong|someone)/i,
      /\b(?:misus\w+|copied|leaked)\b[^.!?\n]{0,26}\b(?:Aadhaar|PAN|ID|detail|document)/i,
      /\b(?:Aadhaar|PAN)\b/i,
    ],
    label: {
      en: "Aadhaar or PAN used without you",
      hi: "आधार या PAN बिना बताए इस्तेमाल",
    },
    reply: {
      en: "If you suspect a document was used in your name, act on it rather than ignoring the feeling. Check your own credit report for accounts you did not open, and review mobile and utility connections linked to your number. File a written complaint so there is a dated record that you objected, and keep the acknowledgement. Report the misuse on cybercrime.gov.in and tell the bank or agency that issued the account.",
      hi: "शक हो कि आपका दस्तावेज किसी और ने इस्तेमाल किया, तो महसूस को नजरअंदाज न करें, कार्रवाई करें। अपनी क्रेडिट रिपोर्ट में खुद न खोले खाते देखें, और अपने नंबर से जुड़े मोबाइल व अन्य कनेक्शन जांचें। लिखित शिकायत दर्ज करें ताकि आपकी आपत्ति की तारीख वाली रिकॉर्ड रहे, और पावती संभालें। दुरुपयोग की सूचना cybercrime.gov.in पर दें और संबंधित बैंक या एजेंसी को भी लिखें।",
    },
    steps: {
      en: [
        "Pull your credit report and list unfamiliar accounts.",
        "Complain in writing and keep the acknowledgement.",
        "Report on cybercrime.gov.in and alert each institution.",
      ],
      hi: [
        "क्रेडिट रिपोर्ट निकालें और अनजान खाते लिखें।",
        "लिखित शिकायत करें और पावती रखें।",
        "cybercrime.gov.in पर दर्ज करें और हर संस्था को बताएं।",
      ],
    },
  },
  {
    id: "child-hospital-emergency",
    patterns: [
      /\b(?:son|daughter|child|kid|boy|girl|student|nephew|wife|husband)\b[^.!?\n]{0,44}\b(?:hospital|accident|admitted|surgery|injur|blood|police station|urgent)/i,
      /\b(?:hospital|admitted|surgery|accident|blood bank|doctor)\b[^.!?\n]{0,44}\b(?:money|amount|send|pay|deposit|advance|urgent|cash)/i,
      /\b(?:principal|warden|doctor|nurse|inspector|officer|sir|ma'?am)\b[^.!?\n]{0,40}\b(?:send|urgent|money|cash|amount)/i,
    ],
    featured: true,
    label: {
      en: "Your child is in hospital, send money",
      hi: "बच्चा अस्पताल में है, पैसा भेजें",
    },
    reply: {
      en: "Real emergencies do happen, which is why this script is so painful, and it is also a widely reported fraud pattern. Before money moves, call the person who is supposedly with the child, and call the hospital's own number from your phone rather than one given to you. Ask a family member to reach the location directly. Never transfer on the strength of one call from an unknown number.",
      hi: "सच में भी ऐसी स्थिति आती है, इसी लिए यह तरीका इतना दुख देता है, और साथ ही यह बार-बार देखी गई धोखाधड़ी की रीत है। पैसा भेजने से पहले बच्चे के साथ होने का दावा करने वाले को फोन करें, और अस्पताल का नंबर खुद निकालें, सुनाया गया नहीं। किसी परिचित को वहां भेजें। एक अनजान नंबर की एक कॉल के आधार पर ट्रांसफर न करें।",
    },
    steps: {
      en: [
        "Call the school, hospital, or relative on a number you already have.",
        "Ask someone nearby to physically reach the place.",
        "Do not transfer anything until two people confirm.",
      ],
      hi: [
        "स्कूल, अस्पताल या रिश्तेदार को अपने नंबर से फोन करें।",
        "पास किसी को भौतिक रूप से वहां भेजें।",
        "दो लोगों की पुष्टि तक भुगतान न करें।",
      ],
    },
  },
  {
    id: "relative-emergency-money",
    patterns: [
      /\b(?:grandma|grandmother|grandpa|grandfather|uncle|aunt|cousin|brother|sister|nephew|niece|family|relative|mama|bua|massi)\b[^.!?\n]{0,50}\b(?:money|send|needed|urgent|atm|cash|help|ticket|stuck|abroad|police)/i,
      /\b(?:stuck|stranded|lost (?:my|the) (?:wallet|phone|bag)|police station|airport|bus stand|customs)\b[^.!?\n]{0,44}\b(?:send|money|amount|cash|UPI|book|ticket)/i,
      /\b(?:new|different|other|change\w*d?) (?:number|phone|sim|no\.?)\b/i,
    ],
    label: {
      en: "A relative urgently needs money",
      hi: "रिश्तेदार को जल्दी पैसा चाहिए",
    },
    reply: {
      en: "Someone asking for urgent money from a number you have not saved before is a pattern reported in many families, so verify the person, not the message. Call them on the usual number, or ask someone else in the family to confirm. If the number belongs to a real relative who changed it, you can still ask them to speak with two other family members before money moves. Never pay to an account held in another name.",
      hi: "पहले से सेव न किए नंबर से जल्दी पैसा मांगना कई परिवारों में देखी गई बात है, इसलिए संदेश नहीं, व्यक्ति जांचें। पुराने नंबर पर फोन करें, या परिवार के किसी और से पुष्टि करवाएं। अगर नंबर सच में रिश्तेदार का बदला हुआ है, तब भी पैसा भेजने से पहले दो और परिवारजनों से बात करा लें। किसी और के नाम के खाते में भुगतान कभी न करें।",
    },
    steps: {
      en: [
        "Call the person back on the number you already saved.",
        "Take a second family member's confirmation.",
        "Refuse any transfer to an account in another name.",
      ],
      hi: [
        "सेव किए नंबर पर वापस फोन करें।",
        "परिवार के दूसरे व्यक्ति से पुष्टि लें।",
        "किसी और के नाम के खाते में भेजने से मना करें।",
      ],
    },
  },
  {
    id: "ai-voice-clone",
    patterns: [
      /\bvoice\b[^.!?\n]{0,26}\b(?:clon\w+|matched|identical|same as|similar)/i,
      /\b(?:audio|recording|call|voice)\b[^.!?\n]{0,24}\bclon\w+/i,
      /\bsound\w*\b[^.!?\n]{0,24}\b(?:exactly|just|strangely)\b[^.!?\n]{0,18}\blike\b/i,
      /\bAI\b[^.!?\n]{0,24}\b(?:voice|audio|talk|call|clon)/i,
    ],
    label: {
      en: "A call that used a cloned voice",
      hi: "आवाज़ नकल करके किया गया कॉल",
    },
    reply: {
      en: "A voice on the phone is no longer proof of who is speaking, so a familiar-sounding call that asks for money or codes should be verified on another channel. Call the person back on the number you have saved and ask about it plainly. Agreed family words also help: a question only the real person can answer settles it quickly. If the call asked for money, treat that as something to check before any transfer.",
      hi: "फोन पर आवाज़ अब यह साबित नहीं करती कि बोल कौन रहा है, इसलिए परिचित लगने वाला कॉल भी अगर पैसा या कोड मांगे तो दूसरे माध्यम से पुष्टि करें। सेव किए नंबर पर वापस फोन करें और सीधे पूछें। परिवार में तय किया हुआ शब्द भी काम आता है: ऐसा सवाल जो सिर्फ असली व्यक्ति ही बता सके, बात तय कर देता है। कॉल में पैसा मांगा हो तो भेजने से पहले जांच लें।",
    },
    steps: {
      en: [
        "Hang up and call the saved number back.",
        "Ask something only the real person would know.",
        "Do not transfer money on a voice you cannot verify.",
      ],
      hi: [
        "कॉल काटकर सेव नंबर पर वापस फोन करें।",
        "ऐसा सवाल पूछें जो सिर्फ असली व्यक्ति जानता हो।",
        "बिना पुष्टि आवाज़ पर पैसा न भेजें।",
      ],
    },
  },
  {
    id: "deepfake-video-call",
    patterns: [
      /\bdeep\s?fake\b/i,
      /\bfake (?:video|clip|recording|call)\b/i,
      /\bvideo\b[^.!?\n]{0,34}\b(?:clon\w+|loop\w*|froze|frozen|blur\w+|delayed|not moving|distort\w+)/i,
      /\bAI\b[^.!?\n]{0,28}\b(?:video|face|call|clip)\b/i,
    ],
    label: {
      en: "A video call that looked fake",
      hi: "वीडियो कॉल जो नकली लगा",
    },
    reply: {
      en: "Video calls can be faked with recorded or generated footage, and signs like a frozen face, bad lip sync, or a caller who avoids saying anything specific are commonly reported. That does not prove any one call was false, so verify the person on a channel you chose. Ask for a random action, like holding up a written number, and confirm identity by voice on the saved contact. End the call rather than negotiating on it.",
      hi: "वीडियो कॉल रिकॉर्ड किए या बनाए गए फुटेज से बनाई जा सकती हैं, और ऐसे संकेत आम तौर पर बताए जाते हैं जैसे चेहरा रुक जाना, होठों का मेल न होना, या कॉलर का कोई खास बात टालना। इससे किसी एक कॉल के नकली होने का दावा नहीं होता, इसलिए अपनी चुनी रीत से व्यक्ति की पुष्टि करें। कोई अप्रत्याशित काम मांगें, जैसे हाथ पर लिखा नंबर दिखाना, और सेव संपर्क पर आवाज़ से पहचान तय करें। बात आगे बढ़ाने के बजाय कॉल समाप्त करें।",
    },
    steps: {
      en: [
        "Ask them to hold up a handwritten number on screen.",
        "Confirm identity on the saved contact separately.",
        "End the call and write down what was requested.",
      ],
      hi: [
        "स्क्रीन पर हाथ से लिखा नंबर दिखाने को कहें।",
        "सेव संपर्क पर अलग से पहचान तय करें।",
        "कॉल रखें और क्या मांगा गया लिख लें।",
      ],
    },
  },
  {
    id: "boss-payment-request",
    patterns: [
      /\b(?:boss|manager|ceo|director|chairman|team lead|senior|colleague|partner)\b[^.!?\n]{0,48}\b(?:whatsapp|message|msg|task|urgent|transfer|payment|vendor|fund|arrange|loan me)\b/i,
      /\b(?:are you|can you|please be)\b[^.!?\n]{0,28}\b(?:free|available|at your desk|outside)\b/i,
      /\b(?:keep|please keep|strictly|very)\b[^.!?\n]{0,18}\b(?:confidential|secret|quiet|hush)\b/i,
    ],
    label: {
      en: "Boss asks for a secret payment",
      hi: "अफसर ने गुप्त भुगतान मांगा",
    },
    reply: {
      en: "A message from a profile showing your manager's photo, asking you to arrange a payment quietly, is a widely reported workplace pattern. It does not prove the person is false, so treat it as something to verify in the office, not over the same chat. Speak to the manager in person or on the known office line, and tell a colleague or finance contact before you move anything. Keep the message unaltered.",
      hi: "अफसर की फोटो वाली प्रोफाइल से आया संदेश जो चुपके से भुगतान व्यवस्था करने को कहे, कार्यालयों में बार-बार देखी गई बात है। इससे व्यक्ति के झूठा होने का दावा नहीं होता, इसलिए उसी चैट पर भरोसा करने के बजाय कार्यालय में पुष्टि करें। अफसर से मिलकर या ज्ञात ऑफिस लाइन पर बात करें, और कुछ भेजने से पहले किसी सहकर्मी या फाइनेंस संपर्क को बताएं। संदेश जैसे था वैसा रखें।",
    },
    steps: {
      en: [
        "Do not reply on the same chat thread.",
        "Confirm in person or on the known office number.",
        "Loop in a colleague or the finance desk before acting.",
      ],
      hi: [
        "उसी चैट पर जवाब न दें।",
        "मिलकर या ज्ञात ऑफिस नंबर पर पुष्टि करें।",
        "आगे बढ़ने से पहले सहकर्मी या फाइनेंस डेस्क को बताएं।",
      ],
    },
  },
  {
    id: "school-group-fee",
    patterns: [
      /\b(?:school|college|coaching|tuition|hostel|class group|parents group|pta|principal|admission)\b[^.!?\n]{0,44}\b(?:fee|dues|amount|payment|book|uniform|exam|form)/i,
      /\b(?:fee|dues|amount)\b[^.!?\n]{0,32}\b(?:today|urgently|immediately|last date|before|by evening|expire)/i,
      /\b(?:new|change\w*d?|replacement) (?:id card|admission|uniform|book)\b/i,
    ],
    label: {
      en: "Fee message in a school group",
      hi: "स्कूल ग्रुप में फीस का संदेश",
    },
    reply: {
      en: "Schools do send fee reminders, so the message may be ordinary; the point to check is the payment route. A same-day deadline with an id that is not the school's usual account deserves caution. Confirm on the school's own portal or with the class teacher, and pay only through the channel the school has used before. Screenshots of the group post help if the account turns out to be misused.",
      hi: "स्कूल फीस की याद दिलाते हैं, इसलिए संदेश सामान्य भी हो सकता है; जांचने की चीज भुगतान का रास्ता है। उसी दिन की समय सीमा के साथ स्कूल के आम खाते के अलावा किसी ID पर भुगतान मांगना सावधानी मांगता है। स्कूल के अपने पोर्टल पर या कक्षा शिक्षक से पुष्टि करें, और भुगतान पहले से इस्तेमाल हुए माध्यम से ही करें। ग्रुप पोस्ट का स्क्रीनशॉट काम आता है अगर खाता गलत निकले।",
    },
    steps: {
      en: [
        "Check the fee notice on the school portal.",
        "Ask the class teacher on a known number.",
        "Pay only to the account the school already uses.",
      ],
      hi: [
        "फीस की सूचना स्कूल पोर्टल पर देखें।",
        "कक्षा शिक्षक से ज्ञात नंबर पर पूछें।",
        "भुगतान सिर्फ स्कूल के पुराने खाते में करें।",
      ],
    },
  },
  {
    id: "wedding-card-request",
    patterns: [
      /\b(?:wedding|shaadi|marriage|engagement|reception|blessing|house warming|birthday)\b[^.!?\n]{0,44}\b(?:card|invite|invitation|gift|money|transfer|QR|scan|shagun|blessings)/i,
      /\bshagun\b/i,
      /\b(?:QR|UPI)\b[^.!?\n]{0,30}\b(?:attend|gift|blessing|send|shagun|no need to come)/i,
      /\b(?:unknown|unfamiliar|strange|old|long time)\b[^.!?\n]{0,22}\b(?:guest|relative|invite|invitation|name)\b/i,
    ],
    label: {
      en: "Wedding card asking for a transfer",
      hi: "शादी का कार्ड, भेजें रकम",
    },
    reply: {
      en: "Invitation cards carrying a code to send money have been reported circulating widely, sometimes with copied names. Receiving one is not proof of anything, so confirm the event with someone from the family on a number you already have. Do not scan or pay through an unfamiliar card. If you know the family, a phone call resolves it in a minute; if you do not, ignore it and keep the card as it arrived.",
      hi: "पैसा भेजने का कोड रखते हुए कार्ड बड़ी संख्या में मिले हैं, कभी-कभी नकल किए गए नामों के साथ। कार्ड मिलना किसी बात का सबूत नहीं, इसलिए परिवार के किसी व्यक्ति से, आपके पास मौजूद नंबर पर पुष्टि करें। अनजान कार्ड स्कैन न करें और न भुगतान करें। परिवार जानता हो तो एक फोन से बात तय हो जाती है; नहीं जानते तो अनदेखा करें और कार्ड वैसा ही रखें।",
    },
    steps: {
      en: [
        "Call the family on a number you already have.",
        "Do not scan codes from an unfamiliar card.",
        "Keep the card if it turns out to be misused.",
      ],
      hi: [
        "परिवार को अपने पास मौजूद नंबर पर फोन करें।",
        "अनजान कार्ड का कोड स्कैन न करें।",
        "गलत निकले तो कार्ड वैसा ही संभालकर रखें।",
      ],
    },
  },
  {
    id: "hospital-advance-payment",
    patterns: [
      /\b(?:hospital|doctor|nurse|clinic|ward|emergency room|blood bank)\b[^.!?\n]{0,44}\b(?:advance|deposit|admission|pay|amount|oxygen|bed|transfusion|medicine)\b/i,
      /\b(?:admission|registration|medicine|test)\b[^.!?\n]{0,30}\b(?:advance|deposit|pay first|amount)\b/i,
      /\b(?:shift|transfer)\b[^.!?\n]{0,28}\b(?:another|other|private|big) hospital\b/i,
    ],
    label: {
      en: "Hospital asking for an advance",
      hi: "अस्पताल ने एडवांस मांगा",
    },
    reply: {
      en: "Hospitals genuinely take deposits, so pay the hospital counter and nothing to a personal id or phone number. Ask for a printed receipt with the patient's name, and confirm the amount on the hospital's own landline or billing desk. Anyone pressuring you to pay outside the counter to save time deserves verification. Keep every receipt; insurance claims and complaints need them.",
      hi: "अस्पताल सच में जमा लेते हैं, इसलिए भुगतान अस्पताल के काउंटर पर करें, किसी निजी ID या फोन नंबर पर नहीं। मरीज के नाम वाली छपी रसीद मांगें, और रकम अस्पताल की अपनी लाइन या बिलिंग डेस्क से पुष्टि कराएं। समय बचाने के नाम पर काउंटर से बाहर भुगतान का दबाव बनाने वाला जांच मांगता है। हर रसीद संभालकर रखें; बीमा दावे और शिकायत में काम आती हैं।",
    },
    steps: {
      en: [
        "Pay only at the hospital's own counter.",
        "Take a printed receipt with the patient name.",
        "Verify the amount on the hospital's published number.",
      ],
      hi: [
        "भुगतान सिर्फ अस्पताल के काउंटर पर करें।",
        "मरीज के नाम वाली छपी रसीद लें।",
        "रकम अस्पताल के प्रकाशित नंबर पर जांचें।",
      ],
    },
  },
  {
    id: "sextortion-video-call",
    patterns: [
      /\b(?:MMS|obscene|adult|video call|screen record\w*|clip)\b[^.!?\n]{0,60}\b(?:blackmail|record\w+|saved|morph|demand|leak|forward|extort\w+|money|threat\w*)/i,
      /\b(?:sextortion|blackmail)\b[^.!?\n]{0,36}\b(?:video|clip|recording|call|photo|MMS)/i,
      /\b(?:video|clip|recording|photo)\b[^.!?\n]{0,40}\b(?:to (?:my )?(?:contacts|whatsapp|group|family|friends|social)|circulat\w+|upload\w*)/i,
    ],
    featured: true,
    label: {
      en: "Video call blackmail",
      hi: "वीडियो कॉल से ब्लैकमेल",
    },
    reply: {
      en: "This is a known script: a call is accepted, something private is recorded, and then money is demanded to keep it from spreading. The first move is not to pay, because paying usually brings a bigger demand and deletes nothing. Stop the contact, make your profiles private, and do not carry this alone. File a report on cybercrime.gov.in.",
      hi: "यह एक ज्ञात तरीका है: कॉल स्वीकार किया जाता है, निजी चीज़ रिकॉर्ड की जाती है, और फिर वह फैलने से रोकने के बदले पैसा मांगा जाता है। पहला कदम भुगतान न करना है, क्योंकि देने के बाद मांग बढ़ जाती है और कुछ हटता नहीं। संपर्क रोकें, प्रोफाइल निजी करें, और यह बात अकेले संभालूंगा या संभालूंगी न कहें। इसकी शिकायत cybercrime.gov.in पर दर्ज करें; ऐसी शिकायतों में शिकायतकर्ता की पहचान गोपनीय रखी जाती है।",
    },
    steps: {
      en: [
        "Do not pay, and do not reply to further demands.",
        "Block the number and set every profile to private.",
        "Save the material and report on cybercrime.gov.in.",
      ],
      hi: [
        "पैसा न दें, आगे की मांगों का जवाब भी न दें।",
        "नंबर ब्लॉक करें और सभी प्रोफाइल निजी करें।",
        "सामग्री सुरक्षित रखें और cybercrime.gov.in पर शिकायत करें।",
      ],
    },
  },
  {
    id: "never-pay-blackmail",
    patterns: [
      /\b(?:should i|can i|is it (?:right|ok|wise)|what if i)\b[^.!?\n]{0,24}\b(?:pay|give|send)\b/i,
      /\b(?:pay|paid|amount|money)\b[^.!?\n]{0,36}\b(?:to )?(?:delete|remove|stop|close|cancel|quiet|keep it)\b/i,
      /\b(?:first|small|one|initial)\b[^.!?\n]{0,22}\b(?:amount|payment|installment)\b[^.!?\n]{0,34}\b(?:then|after|later|delete|close|stop)/i,
    ],
    label: {
      en: "Should I pay to make it stop",
      hi: "रुकने के लिए पैसा दूं क्या",
    },
    reply: {
      en: "Paying to make a threat stop is the part that deserves the most caution, because in reported cases it lengthens the list of demands rather than closing it. Money sent to an anonymous id is hard to bring back. Stop replying, secure your accounts, and set your profiles private. Tell one person you trust and file a written complaint; that is how the pressure is actually ended.",
      hi: "धमकी रोकने के लिए पैसा देना सबसे ज्यादा सावधानी मांगता कदम है, क्योंकि मिली-जुली शिकायतों में यह मांगों की सूची बढ़ाता है, खत्म नहीं करता। गुमनाम ID पर भेजा पैसा वापस आना कठिन है। जवाब देना रोकें, खाते सुरक्षित करें, प्रोफाइल निजी रखें। भरोसे के एक व्यक्ति को बताएं और लिखित शिकायत दर्ज करें; दबाव असल में इसी से टूटता है।",
    },
    steps: {
      en: [
        "Do not send the first amount to test it.",
        "Stop all replies for the rest of the day.",
        "Tell one trusted person and file a written complaint.",
      ],
      hi: [
        "आजमाने के नाम पर पहली रकम न भेजें।",
        "आगे किसी मांग का जवाब न दें।",
        "एक भरोसेमंद को बताएं और लिखित शिकायत करें।",
      ],
    },
  },
  {
    id: "contacts-leak-threat",
    patterns: [
      /\b(?:contact\s*list|phone ?book|address book|my contacts|gallery|photo (?:gallery|roll|album))\b/i,
      /\b(?:leak|publish|circulat\w+|forward|send|post|upload)\b[^.!?\n]{0,36}\b(?:my )?(?:contacts|photos|gallery|data|details|documents)\b/i,
      /\b(?:they|they claim|they say)\b[^.!?\n]{0,26}\b(?:have|access|hack\w*|download\w*|taken|stolen)\b[^.!?\n]{0,30}\b(?:my|the)\b[^.!?\n]{0,22}\b(?:data|contact|photo|file|access)/i,
    ],
    label: {
      en: "Threat to leak your contacts",
      hi: "संपर्क सूची लीक करने की धमकी",
    },
    reply: {
      en: "Access to your contacts or gallery is normally obtained through an app you installed or a permission you granted, so this claim is worth taking seriously without paying anything. Remove unfamiliar apps, revoke their permissions, and change passwords on accounts that were logged in recently. Warn close contacts that a message about you may arrive from an unknown number. Keep the threat as evidence.",
      hi: "संपर्कों या गैलरी तक पहुंच आमतौर पर आपके इंस्टॉल किए ऐप या दी गई अनुमति से मिलती है, इसलिए इस दावे को गंभीरता से लें, पर पैसा दिए बिना। अनजान ऐप्स हटाएं, उनकी अनुमतियां रद्द करें, और हाल में लॉगिन हुए खातों के पासवर्ड बदलें। करीबियों को पहले से बताएं कि आपके बारे में अनजान नंबर से संदेश आ सकता है। धमकी वाला संदेश सबूत के रूप में रखें।",
    },
    steps: {
      en: [
        "Uninstall unfamiliar apps and revoke their permissions.",
        "Change passwords and sign out other sessions.",
        "Warn your contacts and save the threat message.",
      ],
      hi: [
        "अनजान ऐप हटाएं और अनुमतियां रद्द करें।",
        "पासवर्ड बदलें, दूसरे सत्र साइन आउट करें।",
        "संपर्कों को चेताएं और धमकी संदेश रखें।",
      ],
    },
  },
  {
    id: "morphed-image-blackmail",
    patterns: [
      /\bmorph\w*/i,
      /\bfake (?:photo|image|picture|poster|newspaper|document)\b/i,
      /\b(?:edited|photoshopped|tampered|generated)\b[^.!?\n]{0,28}\b(?:photo|image|picture|poster|newspaper)\b/i,
    ],
    label: {
      en: "Morphed or fake images of you",
      hi: "आपकी नकली या बदली तस्वीर",
    },
    reply: {
      en: "Images can be edited or generated to look like a real person, and using them to press for money or silence is a reported pattern. The existence of such a picture is not evidence against you, and paying does not make it go away. Save the original message and the shared copies, report the profile or number, and file a complaint on cybercrime.gov.in. Tell a trusted person early; isolation is what the demand depends on.",
      hi: "तस्वीरें बदलकर या बनाकर किसी असली इंसान जैसी दिखाई जा सकती हैं, और उससे पैसा या चुप्पी की मांग करना देखी गई रीत है। ऐसी तस्वीर का होना आपके खिलाफ सबूत नहीं है, और पैसा देने से वह नहीं मिटती। मूल संदेश और फैलाई गई प्रतियां सुरक्षित रखें, प्रोफाइल या नंबर की शिकायत दर्ज करें और cybercrime.gov.in पर रिपोर्ट करें। शुरुआत में ही भरोसेमंद को बताएं; अकेलापन ही इन मांगों का सहारा है।",
    },
    steps: {
      en: [
        "Screenshot the image and where it was sent.",
        "Report the number or profile that shared it.",
        "File at cybercrime.gov.in and involve one trusted person.",
      ],
      hi: [
        "तस्वीर और जहां भेजी गई, का स्क्रीनशॉट लें।",
        "भेजने वाले नंबर या प्रोफाइल की शिकायत करें।",
        "cybercrime.gov.in पर दर्ज करें और एक भरोसेमंद को लें साथ।",
      ],
    },
  },
  {
    id: "circulated-image-support",
    patterns: [
      /\b(?:my|his|her|someone's)\b[^.!?\n]{0,22}\b(?:photo|video|clip|image)\b[^.!?\n]{0,36}\b(?:going around|circulat\w+|shared|forwarded|posted|viral|group|internet|website)\b/i,
      /\b(?:intimate|private|personal|non[- ]consensual)\b[^.!?\n]{0,24}\b(?:image|photo|video|clip)\b/i,
      /\b(?:revenge|morphed)\b[^.!?\n]{0,20}\b(?:image|video|photo|content)\b/i,
    ],
    label: {
      en: "Your image is circulating",
      hi: "आपकी तस्वीर वायरल हो रही",
    },
    reply: {
      en: "If an image of you is shared without consent, know first that you are the person harmed, not the one at fault. Do not delete the messages showing where it travelled; those are your record. Ask the platform to remove it through its reporting option, and file a written complaint for a dated reference. Support from one trusted person matters more than any private settlement.",
      hi: "बिना आपकी मर्जी फैलती तस्वीर में सबसे जरूरी बात यह है कि नुकसान आपको हुआ है, दोष आपका नहीं। यह दिखाने वाले संदेश मिटाएं नहीं कि तस्वीर कहां-कहां गई; वही रिकॉर्ड काम आएगा। प्लेटफॉर्म के रिपोर्ट विकल्प से हटवाने को कहें, और लिखित शिकायत दर्ज कराएं ताकि तारीख वाला संदर्भ रहे। किसी निजी समझौते से ज्यादा जरूरी एक भरोसेमंद का साथ है।",
    },
    steps: {
      en: [
        "Save every copy and the route it travelled.",
        "Report to the platform and ask for removal.",
        "File a written complaint and keep the acknowledgement.",
      ],
      hi: [
        "हर प्रति और उसके जाने का रास्ता सुरक्षित रखें।",
        "प्लेटफॉर्म पर रिपोर्ट करके हटाने को कहें।",
        "लिखित शिकायत करें और पावती रखें।",
      ],
    },
  },
  {
    id: "one-ring-missed-call",
    patterns: [
      /\b(?:missed|miss)\s?calls?\b/i,
      /\b(?:one ring|one-ring|two ring|half ring|one second|cut off)\b/i,
      /\b(?:two|couple|some|random|unknown|foreign|international|multiple)\b[^.!?\n]{0,26}\b(?:calls?|numbers?)\b[^.!?\n]{0,34}\b(?:ring|call|cut|miss)/i,
    ],
    featured: true,
    label: {
      en: "One-ring missed calls",
      hi: "एक रिंग के मिस्ड कॉल",
    },
    reply: {
      en: "Calls that ring once and cut off are usually meant to make you call back, and callback numbers can carry charges that show up on your bill. Not every missed call is harmful, so the safe response is simply not to return calls to numbers you do not recognise. If the same number repeats, block it. Check your bill for unusual charge heads if you did call back, and ask your operator about the entry.",
      hi: "एक बार बजाकर काटने वाले कॉल आमतौर पर आपको वापस फोन कराने के लिए किए जाते हैं, और वापस मिलाने पर बिल में महंगा शुल्क आ सकता है। हर मिस्ड कॉल नुकसानदेह नहीं होता, इसलिए अनजान नंबर पर वापस न करना ही सुरक्षित जवाब है। वही नंबर दोहराए तो ब्लॉक कर दें। वापस फोन किया हो तो बिल में असामान्य शुल्क देखें और ऑपरेटर से उस मद के बारे में पूछें।",
    },
    steps: {
      en: [
        "Do not call back numbers you do not recognise.",
        "Block the number if it repeats.",
        "Check your bill for unusual call charges.",
      ],
      hi: [
        "अनजान नंबर पर वापस फोन न करें।",
        "दोहराने पर नंबर ब्लॉक करें।",
        "बिल में असामान्य शुल्क जांचें।",
      ],
    },
  },
  {
    id: "premium-callback-number",
    patterns: [
      /\b(?:cost|costs|charge|charges|expensive|premium|costly|high rate)\b[^.!?\n]{0,38}\b(?:call|calling|number|callback|back|return)/i,
      /\bcallback\b/i,
      /\b(?:calling|malking|talking)\b[^.!?\n]{0,30}\b(?:that|this|the)\b[^.!?\n]{0,20}\b(?:number|no\.?)\b[^.!?\n]{0,30}\b(?:cost|charge|money|expensive|bill)/i,
    ],
    label: {
      en: "Callback numbers that cost money",
      hi: "पैसा लगाने वाले कॉलबैक नंबर",
    },
    reply: {
      en: "Some numbers charge heavily for the call you place, so worrying about a callback is reasonable and worth checking rather than guessing. Look at your itemised bill or operator app for the call you made and the rate shown against it. If the entry looks wrong, raise it with your operator through their official app and ask for it to be reviewed. Do not call the number again while that check is open.",
      hi: "कुछ नंबरों पर आपके फोन करने का शुल्क बहुत ज्यादा लगता है, इसलिए कॉलबैक की चिंता जायज है और अनुमान नहीं, जांच जरूरी है। अपने विस्तृत बिल या ऑपरेटर ऐप में की गई कॉल और उसपर दिख रहा रेट देखें। गलत लगे तो आधिकारिक ऐप से ऑपरेटर को बताएं और पुनरीक्षण मांगें। जांच पूरी होने तक उस नंबर पर दोबारा फोन न करें।",
    },
    steps: {
      en: [
        "Open your operator app and check the call detail.",
        "Stop calling that number until you know the rate.",
        "Raise a billing dispute through the official app.",
      ],
      hi: [
        "ऑपरेटर ऐप खोलकर कॉल विवरण देखें।",
        "रेट पता होने तक उस नंबर पर फोन बंद रखें।",
        "आधिकारिक ऐप से बिलिंग आपत्ति दर्ज करें।",
      ],
    },
  },
  {
    id: "spam-sms-link",
    patterns: [
      /\b(?:click|tap|open)\b[^.!?\n]{0,26}\b(?:the |this |given |attached )?(?:link|here|url|website)/i,
      /\b(?:link|url)\b[^.!?\n]{0,32}\b(?:received|message|sms|got|sent|came|in it)\b/i,
      /\b(?:sms|message|whatsapp|email)\b[^.!?\n]{0,36}\b(?:link|website|updating|update|confirm|verification)\b/i,
    ],
    label: {
      en: "Link received by SMS or message",
      hi: "SMS या संदेश में मिला लिंक",
    },
    reply: {
      en: "A link inside a message can lead anywhere, and the address shown before you tap is not proof of where it lands. Rather than opening it, work out what is claimed to be pending and check it in the app you already use. If you must visit a site, type the address yourself instead of following the message. If you already tapped it, avoid entering anything and change the password on the real site.",
      hi: "संदेश के अंदर का लिंक कहीं भी ले जा सकता है, और टैप से पहले दिख रहा पता यह सबूत नहीं कि वह कहां खुलेगा। उसे खोलने के बजाय देखें कि क्या लंबित बताया जा रहा है, और अपनी इस्तेमाल वाली ऐप में जांच लें। अगर साइट पर जाना जरूरी हो तो संदेश के पीछे न चलें, पता खुद टाइप करें। पहले ही टैप हो गया हो तो कुछ भरें नहीं, और असली साइट पर जाकर पासवर्ड बदल लें।",
    },
    steps: {
      en: [
        "Do not tap links in unsolicited messages.",
        "Check the claim inside your own official app.",
        "If tapped, enter nothing and change your password.",
      ],
      hi: [
        "अनजान संदेशों के लिंक पर टैप न करें।",
        "दावे की जांच अपने आधिकारिक ऐप में करें।",
        "टैप हो गया हो तो कुछ न भरें, पासवर्ड बदलें।",
      ],
    },
  },
  {
    id: "forwarded-chain-message",
    patterns: [
      /\bforward\b[^.!?\n]{0,44}\b(?:this|it|message|to (?:ten|five|all|your|everyone)|group)/i,
      /\b(?:good ?luck|chain message|blessing (?:message|letter)|share (?:this|it) with)\b/i,
      /\b(?:free|gift|coupon|reward|chance)\b[^.!?\n]{0,34}\b(?:if you (?:forward|share)|on forwarding|by sharing|after sharing)\b/i,
      /\b(?:miss|ignore|delete)\b[^.!?\n]{0,26}\b(?:this|it|message)\b[^.!?\n]{0,30}\b(?:bad luck|lose|unlucky|misfortune)/i,
    ],
    label: {
      en: "Forward this to get a reward",
      hi: "रिहैया पाने के लिए आगे भेजें",
    },
    reply: {
      en: "Messages that promise a reward, luck, or a gift for forwarding, or threaten bad luck for ignoring, are chain messages. Sharing them spreads the same script to your own contacts and gives whoever started it a wider reach. Nothing in your account changes because you ignored a message, so skipping it costs you nothing. If a family group keeps circulating it, it is fine to say you do not forward such messages.",
      hi: "जो संदेश आगे भेजने पर इनाम, शुभ अवसर या उपहार का वादा करते हैं, या अनदेखा करने पर बुरा होने की बात कहते हैं, वे चेन मैसेज हैं। इन्हें आगे भेजने से वही तरीका आपके अपने संपर्कों तक पहुंचता है और शुरू करने वाले को ज्यादा पहुंच मिलती है। संदेश अनदेखा करने से आपके खाते में कुछ नहीं बदलता, इसलिए छोड़ देना सस्ता है। परिवार के ग्रुप में बार-बार चले तो कह देना ठीक है कि आप ऐसे संदेश आगे नहीं भेजते।",
    },
    steps: {
      en: [
        "Do not forward it, even to one person.",
        "Ignore any claim about luck or a promised gift.",
        "Tell the group you will not pass such messages on.",
      ],
      hi: [
        "एक व्यक्ति को भी आगे न भेजें।",
        "भाग्य या उपहार के दावे को अनदेखा करें।",
        "ग्रुप से कह दें कि आप ऐसे संदेश आगे नहीं बढ़ाते।",
      ],
    },
  },
  {
    id: "sim-swap-portout",
    patterns: [
      /\b(?:SIM|sim card|mobile number|my number)\b[^.!?\n]{0,44}\b(?:swap\w*|port\w*|shift\w*|transf\w+|duplicate|clone\w*|block\w*|active|working|dead|stopped)\b/i,
      /\b(?:port|ported|porting|transfer)\b[^.!?\n]{0,28}\b(?:my |the |your )?(?:number|SIM)\b/i,
      /\b(?:no|without|lost|no) (?:network|signal|service)\b/i,
      /\b(?:someone|they)\b[^.!?\n]{0,28}\b(?:my (?:number|SIM))\b/i,
    ],
    label: {
      en: "SIM swapped or number ported",
      hi: "SIM बदल गया या नंबर पोर्ट हुआ",
    },
    reply: {
      en: "A number suddenly losing service can have ordinary causes, but it is also the moment accounts become vulnerable, because codes arrive on that number. Contact your operator through its official store or app the same day and ask whether a port or duplicate request was made. Tell your bank and any account that uses this number for access. Change passwords where the number is your recovery route.",
      hi: "अचानक सेवा बंद होना आम कारणों से भी हो सकता है, लेकिन यही वह घड़ी है जब खाते कमजोर हो जाते हैं, क्योंकि कोड इसी नंबर पर आते हैं। उसी दिन ऑपरेटर के आधिकारिक स्टोर या ऐप से संपर्क करें और पूछें कि पोर्ट या डुप्लिकेट अनुरोध तो नहीं आया। अपने बैंक और उन सभी खातों को बताएं जहां यह नंबर लगे हैं। जहां यह नंबर रिकवरी का रास्ता है, वहां पासवर्ड बदलें।",
    },
    steps: {
      en: [
        "Ask your operator about any port or duplicate request.",
        "Alert your bank and the accounts tied to that number.",
        "Change passwords and move recovery to a second number.",
      ],
      hi: [
        "ऑपरेटर से पोर्ट या डुप्लिकेट अनुरोध पूछें।",
        "बैंक और इस नंबर से जुड़े खातों को सूचित करें।",
        "पासवर्ड बदलें और रिकवरी दूसरे नंबर पर करें।",
      ],
    },
  },
  {
    id: "number-disconnect-threat",
    patterns: [
      /\b(?:number|connection|mobile|SIM|line|telephone)\b[^.!?\n]{0,38}\b(?:disconnect\w*|switch\w* off|deactivat\w+|barred|blocked|stopped|will be cut|cut off)\b/i,
      /\b(?:reconnect|verify|confirm|update|respond|pay)\b[^.!?\n]{0,32}\b(?:your |the )?(?:number|connection|SIM|telephone)\b/i,
      /\b(?:within|in|next|same)\b[^.!?\n]{0,18}\b(?:hours|days)\b[^.!?\n]{0,28}\b(?:disconnect|stop|cut|bar|verify|reconnect|deactivat)/i,
    ],
    label: {
      en: "Threat to disconnect your number",
      hi: "नंबर काटने की धमकी",
    },
    reply: {
      en: "Operators do disconnect unused connections, and that is exactly the wording these messages copy. Check your own account in the operator app before reacting, and never complete such a step through a link or a caller. If service is genuinely at risk, the app will show it and let you act there. Anything that must be done can be done at an official store, so there is no need to hurry.",
      hi: "बिना इस्तेमाल कनेक्शन ऑपरेटर काटते हैं, और यही भाषा ये संदेश उठाते हैं। प्रतिक्रिया से पहले अपने खाते की स्थिति ऑपरेटर ऐप में देखें, और लिंक या फोन करने वाले से यह काम कभी न करवाएं। अगर सेवा सच में जोखिम में है तो ऐप में दिखेगा और वहां कार्रवाई भी हो जाएगी। जो भी करना है आधिकारिक स्टोर पर हो सकता है, इसलिए जल्दबाजी की जरूरत नहीं।",
    },
    steps: {
      en: [
        "Check the status in your operator's own app.",
        "Do not use links or phone numbers given in the message.",
        "Visit an official store if anything really needs doing.",
      ],
      hi: [
        "स्थिति ऑपरेटर के अपने ऐप में देखें।",
        "संदेश में दिए लिंक या नंबर इस्तेमाल न करें।",
        "जरूरत हो तो आधिकारिक स्टोर जाएं।",
      ],
    },
  },
  {
    id: "traffic-challan-sms",
    patterns: [
      /\bchallan\b/i,
      /\b(?:traffic|driving|vehicle|licence|license|registration|fine|violation)\b[^.!?\n]{0,34}\b(?:challan|due|pending|penalt\w+|pay|fine|violation)/i,
      /\b(?:licence|license|RC|vehicle)\b[^.!?\n]{0,30}\b(?:suspend|renew|verify|expire|seal|impound)/i,
    ],
    label: {
      en: "Challan or vehicle fine message",
      hi: "चालान या जुर्माने का संदेश",
    },
    reply: {
      en: "Challans are real, so the message may be genuine, but pay it only where you can see it. Open the traffic police portal or app whose address you type yourself and check the vehicle number there; do not pay through a link, QR, or someone sent to you by chat. If the notice names a person you are not, or a vehicle you do not own, note that detail. Keep the reference of anything you pay.",
      hi: "चालान सच में आते हैं, इसलिए संदेश असली भी हो सकता है, पर भुगतान वहीँ करें जहां बात दिख जाए। अपने टाइप किए पते से यातायात पुलिस के पोर्टल या ऐप पर जाएं और वहां वाहन नंबर जांचें; चैट से भेजे लिंक, QR या किसी के माध्यम से भुगतान न करें। अगर सूचना में आप नहीं, या आपका नहीं कोई वाहन, वह बात लिख लें। जो भी भुगतान करें, उसका संदर्भ संभालें।",
    },
    steps: {
      en: [
        "Look up the challan on the official portal yourself.",
        "Do not pay via a link or code sent in a message.",
        "Save the reference number of any payment you make.",
      ],
      hi: [
        "चालान खुद आधिकारिक पोर्टल पर देखें।",
        "संदेश के लिंक या कोड से भुगतान न करें।",
        "हर भुगतान का संदर्भ नंबर रखें।",
      ],
    },
  },
  {
    id: "utility-overpaid-refund",
    patterns: [
      /\b(?:overpaid|excess|extra|refund|reimburse\w+|credit)\b[^.!?\n]{0,36}\b(?:bill|electricity|water|gas|broadband|recharge|mobile|amount)\b/i,
      /\b(?:electricity|water|gas|broadband|recharge|mobile|meter)\b[^.!?\n]{0,36}\b(?:refund|overpaid|excess|wrongly|credit|extra)\b/i,
      /\b(?:refund|credit|amount)\b[^.!?\n]{0,30}\b(?:link|form|bank detail|account detail|process|settle|fill)/i,
    ],
    label: {
      en: "Bill overpaid, refund offered",
      hi: "बिल ज्यादा भरा, रिफंड का वादा",
    },
    reply: {
      en: "Refunds on overpaid bills are normally credited automatically or shown as an adjustment on the next bill, so an offer to pay you through a link or a chat contact deserves verification. Check the provider's own app or your last two bills for the adjustment before doing anything. Do not fill a form that asks for card or code details. If the credit is real, it will show without you sending any information.",
      hi: "ज्यादा भरे बिल का रिफंड आमतौर पर अपने आप आ जाता है या अगले बिल में समायोजन के रूप में दिखता है, इसलिए लिंक या चैट संपर्क के जरिए पैसा देने की पेशकश पर पुष्टि जरूरी है। कुछ करने से पहले सेवा देने वाली की अपनी ऐप या पिछले दो बिलों में समायोजन देखें। ऐसा फॉर्म न भरें जिसमें कार्ड या कोड की जानकारी मांगी जाए। रकम असली होगी तो जानकारी भेजे बिना भी दिख जाएगी।",
    },
    steps: {
      en: [
        "Check the bill or app for an adjustment entry.",
        "Never fill forms that ask for card or OTP details.",
        "Ask the provider through its own official channel.",
      ],
      hi: [
        "बिल या ऐप में समायोजन की एंट्री देखें।",
        "कार्ड या कोड मांगते फॉर्म कभी न भरें।",
        "सेवा देने वाली से उसी के आधिकारिक माध्यम से पूछें।",
      ],
    },
  },
  {
    id: "free-recharge-coupon",
    patterns: [
      /\bfree (?:recharge|balance|talktime|talk time|data|coupon)\b/i,
      /\brecharge\b[^.!?\n]{0,36}\b(?:coupon|voucher|offer|cashback|lottery|winner|claim|code)/i,
      /\b(?:coupon|voucher)\b[^.!?\n]{0,32}\b(?:claim|send|share|allow|attached|inside|image|pdf)/i,
    ],
    label: {
      en: "Free recharge coupon claim",
      hi: "मुफ्त रिचार्ज कूपन का दावा",
    },
    reply: {
      en: "Recharge offers attached as an image or file, and coupons released only after you forward, pay, or share a code, are a long-reported pattern. The usual outcome is that a code is collected from you, or you are asked for a small fee that unlocks nothing. Do not open the attachment or pass the code along. Check recharge offers inside your own operator or payment app, where real offers are listed.",
      hi: "छवि या फाइल के रूप में भेजा रिचार्ज ऑफर, और कोड आगे भेजने या छोटी फीस देने पर खुलने वाला कूपन, पुरानी और बार-बार देखी गई बात है। आमतौर पर नतीजा यह होता है कि आपसे कोई कोड लिया जाता है, या एक छोटी रकम मांगी जाती है जिससे कुछ खुलता नहीं। संलग्न फाइल न खोलें, कोड आगे न बढ़ाएं। अपने ऑपरेटर या भुगतान ऐप में ऑफर देखें, जहां असली पेशकश रहती हैं।",
    },
    steps: {
      en: [
        "Do not open attachments offering free recharge.",
        "Never share or forward a code you were sent.",
        "Trust only offers visible in your own app.",
      ],
      hi: [
        "मुफ्त रिचार्ज के नाम पर भेजी फाइल न खोलें।",
        "मिला कोड न बताएं, न आगे भेजें।",
        "सिर्फ अपनी ऐप में दिखने वाले ऑफर पर भरोसा करें।",
      ],
    },
  },
  {
    id: "lottery-prize-fee",
    patterns: [
      /\b(?:lottery|lucky draw|draw|raffle|jackpot|prize|winner|won|selected)\b[^.!?\n]{0,52}\b(?:fee|tax|charge|charges|customs|clearing|release|claim|processing|advance|register)/i,
      /\b(?:you have won|congratulat\w+,? you|selected as (?:a |the )?(?:winner|lucky|finalist)|your (?:name|number|ticket) (?:came|picked|drawn|selected))/i,
      /\b(?:claim|collect|receive|book)\b[^.!?\n]{0,30}\b(?:prize|reward|amount|gift|hampers?|award|trophy)\b/i,
      /\b(?:prize|gift|reward)\b[^.!?\n]{0,30}\b(?:pay|advance|fee|charge|before)\b/i,
    ],
    label: {
      en: "Prize won, pay a fee to claim",
      hi: "इनाम मिला, लेने के लिए फीस",
    },
    reply: {
      en: "Prizes you never entered a draw for, followed by a request for tax, courier, or release charges, are the classic advance-fee script. Receiving the message proves nothing about winning. Ask how the prize was awarded, then stop; do not pay, and do not send identity documents to unlock anything. Genuine promotions deliver without collecting money first, so treat any charge as something to verify independently.",
      hi: "जिस ड्रॉ में आप हिस्सा नहीं लिए, उसके इनाम का दावा और फिर टैक्स, कूरियर या रिलीज चार्ज की मांग, पुरानी एडवांस फीस वाली रीत है। संदेश मिलना इनाम कने का सबूत नहीं। पूछें कि इनाम कैसे मिला, और बात वहीं रोक दें; न पैसा दें, न कुछ खोलने के नाम पर पहचान पत्र भेजें। असली प्रतियोगिता पहले पैसा लिए बिना इनाम पहुंचाती हैं, इसलिए हर चार्ज पर स्वतंत्र जांच करें।",
    },
    steps: {
      en: [
        "Do not pay any tax or fee to collect a prize.",
        "Send no documents or codes to unlock it.",
        "Verify the promotion only on the organiser's own site.",
      ],
      hi: [
        "इनाम पाने के लिए टैक्स या फीस न दें।",
        "कुछ खोलने के नाम पर कागज या कोड न भेजें।",
        "आयोजक की अपनी साइट पर ही पुष्टि करें।",
      ],
    },
  },
  {
    id: "celebrity-giveaway",
    patterns: [
      /\b(?:celebrity|actor|actress|cricketer|player|influencer|youtuber|singer|brand|company|channel|show|doctor|anchor)\b[^.!?\n]{0,52}\b(?:giveaway|lucky draw|grant|donat\w+|distribut\w+|free (?:money|cash|gift|laptop|phone|cycle)|offering)/i,
      /\bgiveaway\b/i,
      /\b(?:randomly (?:selected|picked|chosen)|comment (?:below|to enter|and win)|share (?:this|the) (?:post|reel|video|photo))\b/i,
      /\b(?:distribution|grant|sponsorship)\b[^.!?\n]{0,32}\b(?:money|cash|amount|study|fees)\b/i,
    ],
    label: {
      en: "Celebrity or brand giveaway",
      hi: "सेलिब्रिटी या ब्रांड गिवअवे",
    },
    reply: {
      en: "Giveaway pages copy well-known faces and brand names, and the request that follows is usually a fee, a code, or your documents. Nothing about a copied video proves that the person or brand is involved. Do not pay to receive a gift, and do not forward the post. If you believe the offer is real, check the account you already follow for the same announcement, and treat silence there as your answer.",
      hi: "गिवअवे पेज मशहूर चेहरों और ब्रांडों की नकल करते हैं, और उसके बाद आमतौर पर फीस, कोड या कागज मांगे जाते हैं। नकल की गई वीडियो से यह साबित नहीं होता कि वह व्यक्ति या ब्रांड इससे जुड़ा है। उपहार पाने के लिए पैसा न दें, पोस्ट आगे न भेजें। अगर पेशकश सच में लगे, तो अपने फॉलो किए खाते में वही घोषणा खोजें, और वहां न दिखने को ही जवाब मानें।",
    },
    steps: {
      en: [
        "Do not pay anything to receive a giveaway.",
        "Check the official account you already follow.",
        "Do not forward the post to your contacts.",
      ],
      hi: [
        "उपहार पाने के लिए कुछ भी न दें।",
        "अपने फॉलो किए आधिकारिक खाते में देखें।",
        "पोस्ट अपने संपर्कों को आगे न भेजें।",
      ],
    },
  },
  {
    id: "police-video-call-investigation",
    patterns: [
      /\b(?:police|crime branch|cyber (?:cell|crime|police)|CBI|NARC|ED|station|investigating officer|ACP|DCP|inspector)\b[^.!?\n]{0,56}\b(?:video call|call|whatsapp|meet|zoom|record|question|investigat\w+|summons|notice|case|statement)/i,
      /\b(?:video call|meet\w*|google meet|zoom)\b[^.!?\n]{0,48}\b(?:police|officer|investigat\w+|case|question|statement|verify)/i,
      /\b(?:investigat\w+|question\w*|statement|record\w*|verification)\b[^.!?\n]{0,40}\b(?:your|you)\b[^.!?\n]{0,28}\b(?:name|role|part|mobile|account|aadhaar|PAN|bank)/i,
      /\b(?:crime branch|CBI|NARC)\b/i,
    ],
    featured: true,
    label: {
      en: "Police or CBI video call investigation",
      hi: "पुलिस या CBI का वीडियो कॉल जांच",
    },
    reply: {
      en: "Agencies do call people, but being questioned over a video call, on a chat app, with a demand for money or codes, is a widely reported impersonation script. That does not prove any single call is false, so verify it yourself: ask for the station or office name, end the call, and contact that office in person or through its published number. Never transfer money, share a screen, or read a code on such a call.",
      hi: "एजेंसियाँ लोगों को फोन करती हैं, लेकिन चैट ऐप पर वीडियो कॉल से पूछताछ, साथ में पैसा या कोड की मांग, बार-बार देखी गई नकली पहचान की रीत है। इससे किसी एक कॉल के झूठे होने का दावा नहीं होता, इसलिए खुद जांचें: थाने या कार्यालय का नाम पूछें, कॉल रखें, और उस कार्यालय से मिलकर या उसके प्रकाशित नंबर पर संपर्क करें। ऐसी कॉल पर पैसा, स्क्रीन या कोड कभी न दें।",
    },
    steps: {
      en: [
        "Ask for the office name and reference, then hang up.",
        "Reach that office in person or on a published number.",
        "Send no money, screen access, or codes.",
      ],
      hi: [
        "कार्यालय का नाम और संदर्भ पूछें, फिर कॉल रखें।",
        "मिलकर या प्रकाशित नंबर पर कार्यालय से संपर्क करें।",
        "पैसा, स्क्रीन या कोड कुछ भी न भेजें।",
      ],
    },
  },
  {
    id: "money-laundering-case",
    patterns: [
      /\b(?:money launder\w*|hawala|drug case|narcotics|kuriyer|courier (?:bag|parcel)|your name (?:came|appears|found|is involved)|you are (?:involved|named)|account (?:is|was) (?:used|involved))/i,
      /\b(?:case|FIR|notice|summons|complaint)\b[^.!?\n]{0,44}\b(?:against you|against my|filed against|your name|registered|opened|found)/i,
      /\b(?:freeze|frozen|seal\w*|attach\w*|block\w*)\b[^.!?\n]{0,34}\b(?:your|the)\b(?:account|balance|money|deposit)/i,
      /\b(?:cyber|crime)\s?(?:cell|crime|police)\b/i,
    ],
    label: {
      en: "Your name is in a case",
      hi: "आपका नाम मामले में है",
    },
    reply: {
      en: "Being told your name appears in a case, or that your account was used to move money, is designed to make you act before you check. Some such calls are false, and the usual next step is a payment, a code, or a screen share, none of which a real investigator needs. Ask for the written notice, end the call, and verify at the named office through a number you find yourself. Keep a note of what was claimed.",
      hi: "यह बताना कि आपका नाम किसी मामले में है, या आपके खाते से पैसा गया, आपको जांच से पहले कार्रवाई कराने के लिए ही कहा जाता है। कई ऐसे फोन झूठे होते हैं, और अगला कदम हमेशा पैसा, कोड या स्क्रीन शेयर का होता है, जो किसी सच्चे जांच अधिकारी को नहीं चाहिए। लिखित सूचना मांगें, कॉल रखें, और बताए कार्यालय से अपना खोजा नंबर मिलाकर बात करें। क्या दावा किया गया, वह लिख लें।",
    },
    steps: {
      en: [
        "Ask for the notice in writing and note the reference.",
        "Hang up, then contact the named office yourself.",
        "Pay nothing and share no screen or code.",
      ],
      hi: [
        "सूचना लिखित में मांगें और संदर्भ लिखें।",
        "कॉल रखकर खुद बताए कार्यालय से संपर्क करें।",
        "कुछ न दें, स्क्रीन या कोड शेयर न करें।",
      ],
    },
  },
  {
    id: "arrest-warrant-threat",
    patterns: [
      /\b(?:arrest\w*|warrant|jail|custody|handcuff\w*|detain\w*|police case|criminal case)\b/i,
      /\b(?:coming to|reaching|pick you up|come to your|bust\w* (?:you|your))\b[^.!?\n]{0,34}\b(?:tonight|today|evening|your (?:home|house|address)|station)/i,
      /\b(?:bail|surety|fine|penalt\w+|compromise)\b[^.!?\n]{0,32}\b(?:pay|amount|arrange|send|deposit|cash)/i,
      /\b(?:don'?t (?:tell|inform)|keep (?:it )?(?:quiet|secret)|no one should know)\b[^.!?\n]{0,26}\b(?:family|case|matter|police|about)/i,
    ],
    label: {
      en: "Threat of arrest or a warrant",
      hi: "गिरफ्तारी या वारंट की धमकी",
    },
    reply: {
      en: "Threats of arrest are used to shut down reasoning, so treat the claim as something to verify rather than obey. Genuine arrest or summons is served on paper by an identifiable office, not settled by a payment sent to an individual. Do not arrange money for bail over a call. End the conversation, note what was claimed, and if you remain concerned, speak to a lawyer or visit the station yourself.",
      hi: "गिरफ्तारी की धमकी सोचने की शक्ति छीनने के लिए दी जाती है, इसलिए दावे को मानने से पहले जांचना ठीक है। असली गिरफ्तारी या समन पहचाने योग्य कार्यालय द्वारा कागज पर दिया जाता है, किसी व्यक्ति को भेजे भुगतान से तय नहीं होता। फोन पर जमानत की रकम का प्रबंध न करें। बात समाप्त करें, क्या दावा हुआ लिख लें, और चिंता रहे तो वकील से बात करें या स्वयं थाने जाएं।",
    },
    steps: {
      en: [
        "Do not send money for bail, fine, or compromise.",
        "Ask which office issued it and get the reference in writing.",
        "End the call and consult a lawyer or visit the station.",
      ],
      hi: [
        "जमानत, जुर्माने या समझौते के लिए पैसा न भेजें।",
        "पूछें किस कार्यालय ने जारी किया, संदर्भ लिखित में लें।",
        "कॉल रखें और वकील से या थाने जाकर बात करें।",
      ],
    },
  },
  {
    id: "income-tax-refund-call",
    patterns: [
      /\bincome[\s-]?tax\b/i,
      /\brefund\b[^.!?\n]{0,40}\b(?:processed|approved|issued|sanctioned|pending|map|reprocess\w*|initiated|on its way|will be|released)/i,
      /\b(?:ITR|assessment year|return (?:filed|processed|accepted)|e-?verify|reprocess\w*|refund map\w*)\b/i,
      /\b(?:confirm|update|verify|re[- ]?verify|submit)\b[^.!?\n]{0,30}\b(?:bank|account)\b[^.!?\n]{0,26}\b(?:detail|number|passbook|validate|seeded|link)/i,
    ],
    label: {
      en: "Income tax refund call",
      hi: "इनकम टैक्स रिफंड का फोन",
    },
    reply: {
      en: "Refunds are issued to the bank account already validated in your return, so a caller offering to release one deserves caution. The department does not process refunds through WhatsApp forms, video calls, or a link that asks for card or code details. Sign in to the e-filing account you use yourself and check the status there. If a message says your bank details must be confirmed, do it only inside that account.",
      hi: "रिफंड उसी बैंक खाते में जाता है जो आपकी रिटर्न में पहले से सत्यापित है, इसलिए उसे छोड़ने का वादा करने वाले फोन पर सावधानी जरूरी है। विभाग WhatsApp फॉर्म, वीडियो कॉल, या कार्ड और कोड मांगते लिंक से रिफंड नहीं भेजता। जिस ई-फाइलिंग खाते का आप स्वयं उपयोग करते हैं, उसमें जाकर स्थिति देखें। अगर संदेश कहे कि बैंक विवरण सत्यापित करना है, तो वह उसी खाते के अंदर से करें।",
    },
    steps: {
      en: [
        "Check the refund status in your own e-filing account.",
        "Do not fill forms sent by chat or email.",
        "Ignore anyone asking for a code to release a refund.",
      ],
      hi: [
        "अपने ई-फाइलिंग खाते में रिफंड की स्थिति देखें।",
        "चैट या ईमेल से भेजे फॉर्म न भरें।",
        "रिफंड छोड़ने के लिए कोड मांगने वाले पर ध्यान न दें।",
      ],
    },
  },
  {
    id: "income-tax-demand-notice",
    patterns: [
      /\b(?:tax demand|demand notice|dues payable|arrears|outstanding tax|penalt\w+ under)\b/i,
      /\bincome[\s-]?tax\b[^.!?\n]{0,44}\b(?:demand|dues|penalt\w+|recover\w+|notice|proceedings|attach\w*|order)\b/i,
      /\b(?:order|notice|summons|proceedings|attachment)\b[^.!?\n]{0,38}\b(?:tax|income|assessment|section|department)/i,
      /\b(?:pay|deposit|remit)\b[^.!?\n]{0,30}\b(?:the )?(?:tax|dues|demand|penalt\w+|arrear)/i,
    ],
    label: {
      en: "Tax demand or recovery notice",
      hi: "टैक्स मांग या वसूली सूचना",
    },
    reply: {
      en: "Tax demands do exist, so check the notice instead of ignoring it or obeying it blindly. The safe route is your own e-filing account, where the demand, its order reference, and the payment channel are visible. Pay only through the options shown there, never to a person, a QR, or an id sent in chat. If the numbers look wrong, ask a professional you choose yourself to read the order.",
      hi: "टैक्स की मांग सच में हो सकती है, इसलिए सूचना को नजरअंदाज करने या आँख बंद कर मानने के बजाय जांचें। सुरक्षित रास्ता आपका अपना ई-फाइलिंग खाता है, जहां मांग, उसके आदेश का संदर्भ और भुगतान का तरीका दिखता है। भुगतान सिर्फ वहां दिखते विकल्प से करें, किसी व्यक्ति, QR या चैट में भेजी ID पर नहीं। आंकड़े गलत लगें तो अपने चुने हुए विशेषज्ञ से आदेश पढ़वाएं।",
    },
    steps: {
      en: [
        "Log in to your own e-filing account and read the order.",
        "Pay only through the channels shown there.",
        "Take professional advice before agreeing to anything.",
      ],
      hi: [
        "अपने ई-फाइलिंग खाते में आदेश पढ़ें।",
        "भुगतान सिर्फ वहां दिखते माध्यम से करें।",
        "कुछ स्वीकार करने से पहले विशेषज्ञ सलाह लें।",
      ],
    },
  },
  {
    id: "gst-notice-fee",
    patterns: [
      /\bGST\b/i,
      /\bgst\b[^.!?\n]{0,44}\b(?:notice|due|demand|return|registration|renew\w*|suspend\w*|cancel\w*|penalt\w+|order|show cause|inactive)/i,
      /\b(?:registration|return|renewal|filing)\b[^.!?\n]{0,30}\b(?:fee|charge|due|pending|suspend\w*|late fee|expired)/i,
    ],
    label: { en: "GST notice or filing fee", hi: "GST सूचना या फाइलिंग फीस" },
    reply: {
      en: "Notices for unfiled returns are real, so verify the one you received rather than reacting to it. Open the GST portal you reach by typing the address yourself, or ask the accountant you already work with, and check the notice and its due date there. Payment happens only through the portal's own challan, never to an agent's personal id. A fee charged to file something on your behalf should be quoted in writing.",
      hi: "न भरी रिटर्न के लिए सूचनाएं सच में आती हैं, इसलिए मिली सूचना पर प्रतिक्रिया देने से पहले उसे जांचें। खुद टाइप किए पते से GST पोर्टल खोलें, या अपने जान-पहचाने अकाउंटेंट से पूछें, और सूचना तथा उसकी तारीख वहीं देखें। भुगतान सिर्फ पोर्टल के अपने चालान से होता है, एजेंट के निजी ID पर कभी नहीं। आपकी ओर से फाइल करने का शुल्क लिखित में बताया जाना चाहिए।",
    },
    steps: {
      en: [
        "Check the notice on the portal yourself.",
        "Pay only through the official challan.",
        "Ask your own accountant before you act.",
      ],
      hi: [
        "सूचना खुद पोर्टल पर जांचें।",
        "भुगतान सिर्फ आधिकारिक चालान से करें।",
        "अपने अकाउंटेंट से पूछकर आगे बढ़ें।",
      ],
    },
  },
  {
    id: "epf-claim-fee",
    patterns: [
      /\b(?:EPF|PF|provident fund|pension|gratuity|uan|member id)\b/i,
      /\b(?:claim|withdraw\w*|settlement|pension|fund)\b[^.!?\n]{0,38}\b(?:fee|advance|processing|form|OTP|verify|verif\w*|update|KYC|pending|approved|rejected|released|clear)/i,
      /\b(?:fund|pension)\b[^.!?\n]{0,30}\b(?:office|portal|trust|withdraw\w*|transfer)\b/i,
    ],
    label: {
      en: "PF or pension claim help",
      hi: "PF या पेंशन दावे में मदद",
    },
    reply: {
      en: "Fund claims are settled through the member account, so a helper who wants a fee, a code, or your login to speed one up deserves caution. Claims are not cleared by paying anyone in advance. Sign in yourself, or visit the office with your documents, and check the actual reason for the delay. If your UAN or bank details need correcting, do it in the portal, not through a chat contact.",
      hi: "कोष का दावा सदस्य खाते से ही निपटता है, इसलिए जो मददगार रफ्तार के नाम पर फीस, कोड या आपका लॉगिन मांगे, उस पर सावधानी जरूरी है। पहले पैसा देकर दावे नहीं चुकाए जाते। खुद लॉगिन करें, या दस्तावेज लेकर कार्यालय जाएं, और देरी का असली कारण जानें। UAN या बैंक विवरण सुधारना हो तो पोर्टल पर करें, चैट संपर्क से नहीं।",
    },
    steps: {
      en: [
        "Check the claim status in the member portal yourself.",
        "Never pay an advance to speed a claim up.",
        "Keep your login and OTP private from helpers.",
      ],
      hi: [
        "दावे की स्थिति खुद सदस्य पोर्टल पर देखें।",
        "रफ्तार के लिए किसी को अग्रिम न दें।",
        "लॉगिन और OTP मददगार को न बताएं।",
      ],
    },
  },
  {
    id: "govt-scheme-credit",
    patterns: [
      /\b(?:scheme|subsidy|benefit|grant|assistance|welfare|allowance|pension scheme|kisan|labhar)\b[^.!?\n]{0,48}\b(?:amount|money|credit|credited|transfer|deposit|released|pending|approved|due|installment)/i,
      /\b(?:government|govt|state|central|ministry|district|panchayat|municipal)\b[^.!?\n]{0,44}\b(?:money|amount|help|scheme|benefit|subsidy|credited|release)/i,
      /\b(?:share|send|confirm|update|verify|provide)\b[^.!?\n]{0,32}\b(?:bank|account|passbook)\b[^.!?\n]{0,28}\b(?:detail|number|verify|seeded|update|correct|link)/i,
      /\b(?:direct (?:benefit|transfer)|DBT)\b/i,
    ],
    label: {
      en: "Government scheme money due",
      hi: "सरकारी योजना की राशि",
    },
    reply: {
      en: "Scheme payments are made to verified accounts, so someone offering to release one for a fee, or asking for your bank details on a call, deserves verification. Do not hand over a code or your passbook number to a chat contact. Check the scheme status on the portal you reach yourself, or at the local office counter, and ask which step is pending. Official money does not require paying an agent first.",
      hi: "योजना की राशि सत्यापित खातों में जाती है, इसलिए फीस लेने वाली पेशकश, या फोन पर बैंक विवरण मांगने वाले फोन पर पुष्टि जरूरी है। चैट संपर्क को कोड या पासबुक नंबर न दें। योजना की स्थिति अपने खोजे पोर्टल पर या स्थानीय कार्यालय के काउंटर पर देखें, और पूछें कौन सा कदम लंबित है। सरकारी पैसा पाने के लिए पहले दलाल को देने की जरूरत नहीं होती।",
    },
    steps: {
      en: [
        "Check eligibility and status on the official portal yourself.",
        "Do not pay an agent to release a benefit.",
        "Never give a code or passbook details over the phone.",
      ],
      hi: [
        "पात्रता और स्थिति खुद आधिकारिक पोर्टल पर देखें।",
        "लाभ छुड़ाने के लिए दलाल को पैसा न दें।",
        "फोन पर कोड या पासबुक विवरण न बताएं।",
      ],
    },
  },
  {
    id: "court-notice-whatsapp",
    patterns: [
      /\b(?:legal notice|court notice|summons|advocate|lawyer|judge|court|consumer case|cheque case)\b/i,
      /\b(?:case|matter|hearing|judgement|decree|complaint)\b[^.!?\n]{0,40}\b(?:filed|opened|against|your name|tomorrow|adjourn\w+|settled|closed|hearing)/i,
      /\b(?:settle|close|withdraw|compromise)\b[^.!?\n]{0,28}\b(?:the )?(?:case|matter|notice|complaint|suit)\b/i,
      /\b(?:court fee|stamp|fine|penalt\w+|process fee)\b[^.!?\n]{0,32}\b(?:pay|send|deposit|avoid|urgent)/i,
    ],
    label: {
      en: "Court or legal notice by message",
      hi: "संदेश से आया कोर्ट या कानूनी नोटिस",
    },
    reply: {
      en: "A notice arriving on WhatsApp may be genuine correspondence copied there, or a script meant to frighten you into a settlement, so verify before responding. Court communication is traceable through the case number on the official portal you reach yourself, and payments go through documented channels. Do not pay a person to close a case. Read the paper carefully, note the date, and take it to a lawyer you select.",
      hi: "WhatsApp पर आया नोटिस असली पत्र का प्रति हो सकता है, या समझौते के लिए डराने वाली रीत; इसलिए जवाब देने से पहले पुष्टि करें। कोर्ट का संचार आधिकारिक पोर्टल पर केस नंबर से खोजा जा सकता है, और भुगतान दस्तावेजी माध्यमों से होते हैं। केस बंद करने के लिए किसी व्यक्ति को पैसा न दें। कागज ध्यान से पढ़ें, तारीख लिखें, और अपने चुने वकील को दिखाएं।",
    },
    steps: {
      en: [
        "Look up the case number on the official court portal.",
        "Do not pay anyone to withdraw or settle a case.",
        "Show the notice to a lawyer of your own choosing.",
      ],
      hi: [
        "केस नंबर आधिकारिक कोर्ट पोर्टल पर देखें।",
        "केस वापस लेने के लिए किसी को पैसा न दें।",
        "नोटिस अपने चुने वकील को दिखाएं।",
      ],
    },
  },
  {
    id: "passport-rto-agent-fee",
    patterns: [
      /\b(?:passport|driving licence|driving license|learner|RTO|registration certificate|fitness certificate|police verification|slot)\b/i,
      /\b(?:agent|broker|middleman|typist|consultant|facilitator|babu)\b[^.!?\n]{0,38}\b(?:fee|charge|money|cash|pay|extra|early|speed|slot|verification|police)/i,
      /\b(?:appointment|slot|verification|document collection|centre)\b[^.!?\n]{0,34}\b(?:fee|charge|pay|advance|book|delay|missed|changed)/i,
    ],
    label: {
      en: "Agent fee for passport or licence",
      hi: "पासपोर्ट या लाइसेंस एजेंट फीस",
    },
    reply: {
      en: "Genuine fees for these services are paid on the official portal or at the counter, and you get a receipt with an application number. An agent who wants cash outside that process, promises to skip police verification, or sells an appointment slot deserves caution. Complete the application yourself, or accompany it at the counter, and keep the acknowledgement. Documents and money should always leave a paper trail.",
      hi: "इन सेवाओं की असली फीस आधिकारिक पोर्टल या काउंटर पर दी जाती है, और आवेदन संख्या वाला रसीद मिलता है। जो एजेंट उस प्रक्रिया से बाहर नकद मांगे, पुलिस सत्यापन टालने का भरोसा दे, या अपॉइंटमेंट स्लॉट बेचे, उस पर सावधानी जरूरी है। आवेदन खुद करें, या काउंटर पर साथ रहें, और पावती संभालें। कागज और पैसा हमेशा लिखित रिकॉर्ड छोड़ें।",
    },
    steps: {
      en: [
        "Pay only on the portal or at the counter.",
        "Ask for the application number and receipt.",
        "Never pay to skip verification steps.",
      ],
      hi: [
        "भुगतान सिर्फ पोर्टल या काउंटर पर करें।",
        "आवेदन संख्या और रसीद मांगें।",
        "सत्यापन टालने के लिए कभी पैसा न दें।",
      ],
    },
  },
  {
    id: "land-registry-official",
    patterns: [
      /\b(?:land|plot|property|registry|registration|khata|khewat|mutation|sale deed|encumbrance|revenue|tehsil|sub-registrar|building plan|flat file)\b/i,
      /\b(?:registry|registration|mutation|transfer|stamp duty|encumbrance|khata)\b[^.!?\n]{0,38}\b(?:fee|charge|due|pending|seal|verify|notice|case|fraud|done|complete|stuck|hold)/i,
      /\b(?:official|officer|agent|broker|patwari|middleman)\b[^.!?\n]{0,34}\b(?:pay|charge|cash|advance|file|paper|kaagaz|speed|settle)/i,
    ],
    label: {
      en: "Land registry or property papers",
      hi: "ज़मीन रजिस्ट्री या प्रॉपर्टी कागज",
    },
    reply: {
      en: "Property work involves offices and fees, so a demand for cash outside the counter, or a promise that a file will move faster, deserves caution. Ask for the official challan and the file number, and verify the status where records are kept rather than through the person collecting money. Never sign blank papers. If a document is being held back for a payment, note who said so and when.",
      hi: "प्रॉपर्टी के काम में कार्यालय और फीस होती हैं, इसलिए काउंटर से बाहर नकद की मांग, या फाइल तेज चलाने का वादा, सावधानी मांगता है। आधिकारिक चालान और फाइल नंबर मांगें, स्थिति रिकॉर्ड रखे जाने वाली जगह पर जांचें, पैसा वसूलने वाले से नहीं। खाली कागज पर कभी हस्ताक्षर न करें। अगर कोई कागज पैसे के लिए रोका जा रहा है, तो लिख लें कि ऐसा किसने और कब कहा।",
    },
    steps: {
      en: [
        "Ask for the official challan and file number.",
        "Verify the status at the records office yourself.",
        "Never sign blank papers or pay outside the counter.",
      ],
      hi: [
        "आधिकारिक चालान और फाइल नंबर मांगें।",
        "स्थिति खुद रिकॉर्ड कार्यालय में जांचें।",
        "खाली कागज पर हस्ताक्षर न करें, काउंटर से बाहर पैसा न दें।",
      ],
    },
  },
  {
    id: "crypto-double-money",
    patterns: [
      /\b(?:doubl\w*|multipl\w+|multiply)\b[^.!?\n]{0,34}\b(?:money|amount|crypto|bitcoin|investment|deposit|it|your)\b/i,
      /\b(?:bitcoin|crypto|token|coin|NFT|mining|staking|wallet address|exchange)\b[^.!?\n]{0,44}\b(?:return|profit|plan|daily|income|grow\w*|double|bonus|free|guarantee[ds]?)/i,
      /\b(?:send|transfer|deposit|top[- ]?up)\b[^.!?\n]{0,30}\b(?:crypto|bitcoin|USDT|TRX|token|to the wallet|wallet address)\b/i,
      /\b(?:daily|fixed|assured|sure|guaranteed|double)\b[^.!?\n]{0,26}\b(?:return|profit|income|interest|growth)\b/i,
    ],
    label: {
      en: "Crypto or money doubling plan",
      hi: "क्रिप्टो या पैसा दोगुना करने की योजना",
    },
    reply: {
      en: "No plan can promise a fixed doubling of money, and a structure that pays older members from new deposits stops the day joining slows. That does not prove every offer is false, but being asked to send crypto first is how most of these end. Do not transfer to a wallet address typed into a chat. If you want this kind of exposure, open your own account on a registered exchange and decide the amount alone.",
      hi: "कोई भी योजना तय समय में पैसा दोगुना करने का भरोसा नहीं दे सकती, और नए लोगों की जमा से पुरानों को देने वाला ढाँचा जुड़ना रुकते ही ठहर जाता है। इससे हर प्रस्ताव झूठा नहीं होता, पर पहले क्रिप्टो भेजने को कहना इनका आम अंत है। चैट में लिखे वॉलेट पते पर ट्रांसफर न करें। अगर ऐसा जोखिम लेना है तो पंजीकृत एक्सचेंज पर अपना खाता खोलें और रकम खुद तय करें।",
    },
    steps: {
      en: [
        "Do not send crypto to an address given in chat.",
        "Ask exactly what the money is invested in and where.",
        "If some is already sent, add nothing and save the proof.",
      ],
      hi: [
        "चैट में बताए पते पर क्रिप्टो न भेजें।",
        "पूछें पैसा असल में किसमें और कहाँ लगा है।",
        "भेज दिया हो तो और न डालें, पूरा सबूत रखें।",
      ],
    },
  },
  {
    id: "crypto-withdrawal-fee",
    patterns: [
      /\b(?:withdraw\w*|cash ?out|cashout|release|unlock)\b[^.!?\n]{0,36}\b(?:crypto|bitcoin|token|wallet|balance|earning|profit|fund|amount)/i,
      /\b(?:crypto|bitcoin|token|wallet|exchange|platform|app)\b[^.!?\n]{0,40}\b(?:fee|charge|tax|deposit|slab|verification|limit|amount)\b[^.!?\n]{0,28}\b(?:pay|send|before|first|required|to release|for)/i,
      /\b(?:gas fee|network fee|TRX|USDT|wallet connect|recovery phrase|seed phrase)\b/i,
      /\b(?:send|deposit|transfer)\b[^.!?\n]{0,28}\b(?:USDT|TRX|ETH|BTC|a small amount|some crypto)\b/i,
    ],
    label: {
      en: "Crypto withdrawal needs a payment",
      hi: "क्रिप्टो निकासी के लिए पैसा मांगना",
    },
    reply: {
      en: "Exchange withdrawals normally settle after a network fee is deducted from the balance, not after you send more money in. A platform that freezes your earnings until you top up is following a pattern that keeps taking deposits. Stop sending and screenshot the balance, the chats, and the addresses. Withdraw what you can through your own account, and if it fails, report it on the national cyber helpline number 1930.",
      hi: "एक्सचेंज की निकासी आमतौर पर नेटवर्क शुल्क काटने के बाद पूरी होती है, अलग से पैसा डालने पर नहीं। जो प्लेटफॉर्म ऊपर रकम डालने तक आपकी कमाई रोक ले, वह उसी रीत पर चलता है जो जमा बटोरती रहती है। भेजना रोकें, बैलेंस और चैट और पते का स्क्रीनशॉट लें। अपने खाते से जितना निकल सके निकालें, असफल रहे तो 1930 पर सूचना दें।",
    },
    steps: {
      en: [
        "Send no further deposit to unlock a withdrawal.",
        "Save screenshots of balance, chats, and addresses.",
        "Report the platform on 1930 and cybercrime.gov.in.",
      ],
      hi: [
        "निकासी खुलवाने के लिए आगे जमा न करें।",
        "बैलेंस, चैट और पते के स्क्रीनशॉट संभालें।",
        "1930 और cybercrime.gov.in पर शिकायत दर्ज करें।",
      ],
    },
  },
  {
    id: "trading-tips-telegram",
    patterns: [
      /\b(?:stock|share|market|option|future|intraday|index|commodity|forex)\b[^.!?\n]{0,36}\b(?:tip|call|trade|signal|group|channel|expert|advisor|master|class|course|belt)\b/i,
      /\b(?:telegram|whatsapp)\b[^.!?\n]{0,32}\b(?:tip|signal|group|channel|trade|market|profit|course|advisor)/i,
      /\b(?:profit|return|gain|target|growth)\b[^.!?\n]{0,28}\b(?:fixed|assured|confirmed|daily|per day|no loss|risk ?free|guarantee[ds]?)\b/i,
      /\b(?:SEBI|registered advisor|portfolio management|sub broker|PMS|deal operator)\b/i,
    ],
    label: {
      en: "Trading tips and market courses",
      hi: "ट्रेडिंग टिप्स और मार्केट कोर्स",
    },
    reply: {
      en: "Tip channels and trading courses sell confidence, so judge them on what they ask you to do next. A person who cannot show a registration, but asks you to fund an account on their app, is the case to be careful about. Real market outcomes are never fixed, so treat assured profit as a claim to question. If you invest, do it through your own broker account, on your own research.",
      hi: "टिप चैनल और कोर्स भरोसा बेचते हैं, इसलिए आगे वे क्या करवा रहे हैं, उस पर फैसला करें। जो व्यक्ति पंजीकरण नहीं दिखा पाता, पर आपको उनके ऐप में पैसा रखने को कहता है, उस पर सावधानी जरूरी है। बाजार का नतीजा कभी तय नहीं होता, इसलिए पक्का मुनाफा दावा है, जिसे सवाल बनाना है। निवेश करना हो तो अपने ब्रोकर खाते में, अपनी समझ पर करें।",
    },
    steps: {
      en: [
        "Ask for the registration number and verify it.",
        "Do not put money into an app someone else links you to.",
        "Leave the group if profit is presented as assured.",
      ],
      hi: [
        "पंजीकरण संख्या मांगें और उसकी पुष्टि करें।",
        "दूसरे का बताया ऐप में पैसा न रखें।",
        "मुनाफा पक्का बताया जाए तो ग्रुप छोड़ें।",
      ],
    },
  },
  {
    id: "task-scam-telegram",
    patterns: [
      /\b(?:like|subscribe|follow|rating|vote|review|boost|view|share|comment)\b[^.!?\n]{0,32}\b(?:task|work|earn\w*|payment|commission|bonus|payout|for it|per day|kaam)\b/i,
      /\b(?:task|mission|level|combo|negative balance|prepaid order|package)\b[^.!?\n]{0,36}\b(?:complete|finish|advance|pay|deposit|unlock|upgrade|withdraw|higher|release|top up|top-up)/i,
      /\b(?:daily|part[- ]time|online|simple|easy)\b[^.!?\n]{0,28}\b(?:earn\w*|income|payout|commission|salary|work)\b/i,
      /\b(?:telegram|whatsapp)\b[^.!?\n]{0,28}\b(?:task|earn\w*|payout|commission|deposit|job|work|training|mentor)/i,
    ],
    featured: true,
    label: {
      en: "Paid like and rating tasks",
      hi: "पैसों वाले लाइक और रेटिंग काम",
    },
    reply: {
      en: "Getting paid to like videos sounds harmless until the app needs a deposit to unlock a bigger task, which is where the money leaves. A negative balance or a combo order that must be prepaid is a strong reason to stop. Take screenshots of the tasks, chats, and payment ids. Report it to 1930 quickly; a refund cannot be bought with another payment, whatever the mentor promises.",
      hi: "वीडियो लाइक करने का भुगतान सुनने में सहज लगता है, तब तक जब तक ऐप बड़े काम के लिए डेपोजिट न मांग ले, और वहीं पैसा जाता है। नेगेटिव बैलेंस या पहले से भरना जरूरी कॉम्बो ऑर्डर रोकने के लिए पर्याप्त कारण है। काम, चैट और भुगतान ID के स्क्रीनशॉट लें। जल्दी 1930 पर सूचना दें; अगला भुगतान करके रिफंड नहीं खरीदा जाता, मेंटर जो भी कहे।",
    },
    steps: {
      en: [
        "Stop at the first request to deposit money.",
        "Screenshot tasks, chats, and every payment id.",
        "Report on 1930 and cybercrime.gov.in the same day.",
      ],
      hi: [
        "पहली बार पैसा डालने को कहे तो रुक जाएं।",
        "काम, चैट और हर भुगतान ID का स्क्रीनशॉट लें।",
        "उसी दिन 1930 और cybercrime.gov.in पर दें।",
      ],
    },
  },
  {
    id: "gold-coin-scheme",
    patterns: [
      /\b(?:gold|silver|coin|biscuit|bar|jewellery|jewelry|metal)\b[^.!?\n]{0,44}\b(?:scheme|plan|monthly|income|return|discount|rate|offer|exchange|maturity|buy ?back|weight|booking)/i,
      /\b(?:below|less than|fixed|locked|guarantee[ds]?|assured|special)\b[^.!?\n]{0,28}\b(?:rate|price|gold|return|income|offer)\b/i,
      /\b(?:jeweller|jeweler|showroom|exporter|refinery|builder|agent)\b[^.!?\n]{0,36}\b(?:offer|scheme|advance|deposit|deliver|book|order|exchange|customs|GST|hallmark|BIS)\b/i,
      /\b(?:exchange|buy ?back|melt|refine|sell)\b[^.!?\n]{0,30}\b(?:old|used|broken|your)\b(?:gold|silver|jewellery|jewelry)/i,
    ],
    label: {
      en: "Gold coin or jewellery offer",
      hi: "सोना कॉइन या गहनों का प्रस्ताव",
    },
    reply: {
      en: "Metal schemes and doorstep gold offers can be legitimate business or a way to take money without delivering, so check the track record before paying. Ask for the invoice, the hallmark or purity certificate, and the refund terms in writing. Pay at the counter of a shop you can locate, not to a rider or an agent. If weight, purity, or delivery is being promised unusually cheap, that gap is the question to ask.",
      hi: "धातु योजनाएं और घर बैठे सोने के प्रस्ताव सच्चे व्यापार भी हो सकते हैं और पैसा लेकर न दे देने की तरकीब भी, इसलिए देने से पहले रिकॉर्ड जांचें। कागज, शुद्धता या हॉलमार्क प्रमाण-पत्र, और वापसी की शर्तें लिखित में मांगें। दुकान के काउंटर पर दें, घर लाए व्यक्ति या एजेंट को नहीं। वजन, शुद्धता या डिलीवरी असामान्य सस्ते में तय हो, यही सवाल पूछना है।",
    },
    steps: {
      en: [
        "Ask for a written invoice with purity and weight.",
        "Pay only at a shop you can locate yourself.",
        "Treat unusually cheap delivery as a question to answer.",
      ],
      hi: [
        "शुद्धता और वजन वाला कागज लिखित में मांगें।",
        "भुगतान पहचानी दुकान के काउंटर पर ही करें।",
        "असामान्य सस्ती डिलीवरी पर सवाल पूछें।",
      ],
    },
  },
  {
    id: "chit-fund-scheme",
    patterns: [
      /\b(?:chit|scheme|plan|matrix|pyramid|MLM|network marketing|referral|investment group)\b[^.!?\n]{0,42}\b(?:double|returns?|income|bonus|commission|money|payout|withdraw|running|years|members|months)/i,
      /\b(?:monthly|quarterly|every month|fixed deposit|jama)\b[^.!?\n]{0,32}\b(?:deposit|installment|income|payout|returns|dividend|interest)\b/i,
      /\b(?:committee|down ?line|upline|recruit|bring\w* (?:two|three|members)|members join\w*|group meeting)\b/i,
      /\b(?:maturity|dividend|bonus|pension)\b[^.!?\n]{0,32}\b(?:amount|pay\w*|release|due|after|date)\b/i,
    ],
    label: {
      en: "Monthly returns or referral scheme",
      hi: "मासिक रिटर्न या रेफरल योजना",
    },
    reply: {
      en: "Schemes that pay for bringing in relatives usually run on fresh deposits, so the risk arrives with the slowdown, not the pitch. Ask what the money earns from, who audits it, and what happens to your deposit if the group stops. Written terms and a registered name matter more than a running track record of payouts. If you are already in, take out what you can and recruit nobody to protect your position.",
      hi: "रिश्तेदारों को जोड़ने पर भुगतान देने वाली योजनाएं नई जमा पर चलती हैं, इसलिए जोखिम पेशकश पर नहीं, जुड़ना रुकने पर आता है। पूछें पैसा कमाई कहाँ से करता है, उसकी जांच कौन करता है, और समूह रुकने पर आपकी जमा का क्या होगा। चलते भुगतान से ज्यादा जरूरी लिखित शर्तें और पंजीकृत नाम है। पहले से जुड़े हैं तो निकालने का प्रयास करें, स्थिति बचाने के लिए किसी को न जोड़ें।",
    },
    steps: {
      en: [
        "Ask where the returns are actually generated.",
        "Get the terms and the registered name in writing.",
        "Do not recruit others to recover your own money.",
      ],
      hi: [
        "पूछें रिटर्न असल में कहाँ से बनते हैं।",
        "शर्तें और पंजीकृत नाम लिखित में लें।",
        "अपना पैसा निकालने के लिए और न जोड़ें।",
      ],
    },
  },
  {
    id: "insurance-policy-stop",
    patterns: [
      /\b(?:policy|premium|ULIP|money ?back|endowment|term|claim|bonus|annuity)\b[^.!?\n]{0,40}\b(?:stop|discontinu\w+|surrender|lapse|refund|cancel|switch|convert|withdraw|penalt|free ?look|maturity|lost)\b/i,
      /\b(?:insurance|agent|advisor|broker|LIC|company)\b[^.!?\n]{0,36}\b(?:call\w*|visit|home|doorstep|form|KYC|bank detail|sign|premium|policy|claim)\b/i,
      /\b(?:surrender|free[- ]look|lapsed?|discontinu\w+|nominee|annuity|maturity)\b/i,
      /\b(?:extra|wrong|excess|double|more)\b[^.!?\n]{0,28}\b(?:premium|instalment|amount)\b[^.!?\n]{0,28}\b(?:refund|return|claim|recover|back)/i,
    ],
    label: {
      en: "Policy stopped or premium refund",
      hi: "पॉलिसी बंद या प्रीमियम वापसी",
    },
    reply: {
      en: "A caller who says your policy will lapse, or that extra premium is waiting to be refunded, is worth checking before you act on it. Nothing on these calls should be signed or paid at the doorstep. Open the insurer's own app or office address you already know and look at the policy status there. Ask in writing for the reason, the amount, and what you lose if the policy is discontinued.",
      hi: "जो फोन कहे कि पॉलिसी रद्द हो जाएगी, या अतिरिक्त प्रीमियम वापस मिलने वाला है, उसे मानने से पहले पुष्टि कर लें। ऐसी कॉल पर घर बैठे कुछ भी साइन या भुगतान न करें। जिस ऐप या कार्यालय पते को आप पहले से जानते हैं, वहां जाकर पॉलिसी की स्थिति देखें। कारण, रकम और बंद करने पर क्या घटेगा, लिखित में पूछें।",
    },
    steps: {
      en: [
        "Check the policy in the insurer's own app.",
        "Sign or pay nothing at the doorstep.",
        "Ask in writing what you lose by stopping it.",
      ],
      hi: [
        "पॉलिसी बीमा कंपनी के ऐप में देखें।",
        "घर पर कुछ भी साइन या भुगतान न करें।",
        "बंद करने पर क्या घटेगा, लिखित में पूछें।",
      ],
    },
  },
  {
    id: "work-from-home-fee",
    patterns: [
      /\b(?:work from home|wfh|home[- ]based|packaging|packing|typing|envelope|assembly|online work|part[- ]time|data ?entry)\b[^.!?\n]{0,44}\b(?:fee|charge|register|registration|advance|deposit|security|ID card|kit|material|salary|earn\w*|daily|form|join|order)\b/i,
      /\b(?:registration|joining|security|refundable|nominal|one[- ]time|processing)\b[^.!?\n]{0,28}\b(?:fee|charge|amount|deposit|advance|tax)/i,
      /\b(?:salary|stipend|earnings?|payout|income)\b[^.!?\n]{0,30}\b(?:after|once|from (?:day one|tomorrow)|advance|bond|agreement|deduct|first)/i,
      /\b(?:packaging|assembling|typing|manual|work)\b[^.!?\n]{0,32}\b(?:material|kit|courier|dispatch|send\w*|home)\b/i,
    ],
    label: {
      en: "Work from home registration fee",
      hi: "वर्क फ्रॉम होम रजिस्ट्रेशन फीस",
    },
    reply: {
      en: "Legitimate employers pay you; a job that begins by asking you to pay for registration, a kit, or material is the common shape of this loss. So the fee itself is the thing to question, not just the amount. Ask for the contract, the company address, and who you report to, and check them independently. Do not send money or your documents before something is signed by both sides.",
      hi: "सच्चे नियोक्ता आपको देते हैं; फीस, किट या सामग्री के नाम पर वसूली से शुरू होने वाली नौकरी इस नुकसान की आम शक्ल है। इसलिए रकम नहीं, वसूली सवाल है। अनुबंध, कंपनी का पता और रिपोर्ट किसे करना है, पूछें और खुद अलग से जांचें। दोनों पक्षों के हस्ताक्षर से पहले पैसा या दस्तावेज न भेजें।",
    },
    steps: {
      en: [
        "Do not pay to be given work.",
        "Ask for the agreement and the office address.",
        "Verify the company on your own before sending documents.",
      ],
      hi: [
        "काम पाने के लिए पैसा न दें।",
        "अनुबंध और कार्यालय पता मांगें।",
        "दस्तावेज भेजने से पहले कंपनी खुद जांचें।",
      ],
    },
  },
  {
    id: "data-entry-job-advance",
    patterns: [
      /\b(?:data ?entry|form filling|captcha|typing (?:job|work)|per (?:page|word|task)|work per page|copy[- ]typing)\b/i,
      /\b(?:buy|purchase|order|activate|renew)\b[^.!?\n]{0,30}\b(?:software|package|tool|license|subscription|plan|portal login)\b/i,
      /\b(?:rate|salary|payment|earning)\b[^.!?\n]{0,30}\b(?:per (?:day|page|word|task)|rupees|rs|INR|for a day)\b/i,
      /\b(?:contract|agreement|assignment|task sheet)\b[^.!?\n]{0,28}\b(?:send|email|sign|pay|fee|advance|before)/i,
    ],
    label: {
      en: "Data entry job needing software",
      hi: "सॉफ्टवेयर वाला डेटा एंट्री काम",
    },
    reply: {
      en: "Data entry jobs that start by asking you to buy software or a package are a familiar script, since the sale is the actual business. A genuine assignment does not need you to spend before the first payment. Ask who the client is and check the company independently. If a payment has gone, keep the invoice and the chats, stop further purchases, and report it on 1930.",
      hi: "सॉफ्टवेयर या पैकेज खरीदने से शुरू होने वाला डेटा एंट्री काम परिचित रीत है, क्योंकि असली कारोबार बिक्री से बनता है। सच्चे काम में पहली अदायगी से पहले खर्च करने की जरूरत नहीं पड़ती। पूछें ग्राहक कौन है, और कंपनी अलग से जांचें। भुगतान हो चुका हो तो कागज और चैट रखें, आगे खरीद रोकें, और 1930 पर सूचना दें।",
    },
    steps: {
      en: [
        "Do not buy software to get work.",
        "Ask for the client name and verify it yourself.",
        "Keep the invoice and report it on 1930.",
      ],
      hi: [
        "काम के लिए सॉफ्टवेयर न खरीदें।",
        "ग्राहक का नाम पूछें और खुद जांचें।",
        "कागज संभालें और 1930 पर सूचना दें।",
      ],
    },
  },
  {
    id: "fake-offer-letter-fee",
    patterns: [
      /\b(?:offer letter|appointment letter|joining letter|job offer|interview (?:cleared|selected)|selected (?:for|to)|welcome (?:aboard|to the team))\b/i,
      /\b(?:training|documents?|document|background verification|laptop|uniform|ID card|registration|stamp|visa|medical|security deposit)\b[^.!?\n]{0,30}\b(?:fee|charge|cost|amount|deposit|advance|pay)/i,
      /\b(?:joining|reporting|orientation|induction|batch|date of joining)\b[^.!?\n]{0,32}\b(?:confirm|charge|fee|advance|pay|letter|notice|urgent)/i,
      /\b(?:HR|human resource|recruiter|staffing|placement|consultant)\b[^.!?\n]{0,36}\b(?:email|letter|offer|fee|form|advance|register|whatsapp|message|call)/i,
    ],
    label: {
      en: "Offer letter with a fee",
      hi: "फीस वाला ऑफर लेटर",
    },
    reply: {
      en: "An offer can be real and the fee attached to it still be wrong, so check the letter rather than the excitement. Companies that verify you do not usually collect money for training, a laptop, or a uniform before joining. Look up the company at its published address, call a number you found yourself, and ask for the offer on official letterhead. Never pay to be employed.",
      hi: "ऑफर सच्चा हो सकता है और उसके साथ मांगी फीस फिर भी गलत, इसलिए उत्साह नहीं, कागज जांचें। पक्की कंपनियां आम तौर पर जॉइनिंग से पहले ट्रेनिंग, लैपटॉप या वर्दी के लिए पैसा नहीं लेतीं। कंपनी का प्रकाशित पता देखें, खुद खोजा नंबर मिलाएं, और ऑफर आधिकारिक लेटरहेड पर मांगें। नौकरी के लिए कभी भुगतान न करें।",
    },
    steps: {
      en: [
        "Verify the company on a number you find yourself.",
        "Ask for the offer on official letterhead in writing.",
        "Refuse any training, laptop, or document fee.",
      ],
      hi: [
        "खुद खोजे नंबर पर कंपनी की पुष्टि करें।",
        "ऑफर आधिकारिक लेटरहेड पर लिखित में लें।",
        "ट्रेनिंग, लैपटॉप या कागज की फीस से इनकार करें।",
      ],
    },
  },
  {
    id: "mystery-shopping-job",
    patterns: [
      /\b(?:mystery shopper|mystery shopping|shop audit|store audit|quality check|app test|rating (?:task|job)|review (?:task|job|assignment))\b/i,
      /\b(?:gift ?card|amazon card|google card|voucher|pay card)\b[^.!?\n]{0,38}\b(?:buy|purchase|send|scan|rate|review|photo|code|audit|before|number)/i,
      /\b(?:reimburse\w*|refund\w*|pay you back|advance the payment|from your own)\b[^.!?\n]{0,32}\b(?:first|amount|money|for it|purchase|shop|card)/i,
      /\b(?:task|job|work|assignment)\b[^.!?\n]{0,28}\b(?:rate|review|scan|photograph|visit|purchase|buy)\b/i,
    ],
    label: {
      en: "Mystery shopper or audit task",
      hi: "मिस्ट्री शॉपर या ऑडिट काम",
    },
    reply: {
      en: "Audit and shopper tasks often begin by asking you to spend, then promise reimbursement that never fully arrives. Buying a card and sharing its numbers leaves no bank to reverse, so treat that step as the point to stop. Ask for the contract and the company registration in writing. If money is already out, keep the card receipt, save the chats, and report on 1930 the same day.",
      hi: "ऑडिट और शॉपर काम अक्सर आपसे खर्च करवाकर शुरू होते हैं, और बाद में मिलने वाला रिम्बर्समेंट पूरा नहीं आता। कार्ड खरीदकर उसके नंबर देने पर बैंक से वापसी का रास्ता नहीं बचता, इसलिए यहीं रुकें। अनुबंध और कंपनी पंजीकरण लिखित में मांगें। पैसा गया हो तो कार्ड का बिल और चैट रखें, उसी दिन 1930 पर सूचना दें।",
    },
    steps: {
      en: [
        "Do not buy cards or pay to prove a purchase.",
        "Ask for the contract and registration details.",
        "Keep receipts and report losses on 1930.",
      ],
      hi: [
        "खरीद साबित करने के लिए कार्ड न लें, पैसा न दें।",
        "अनुबंध और पंजीकरण विवरण मांगें।",
        "बिल संभालें और 1930 पर सूचना दें।",
      ],
    },
  },
  {
    id: "remote-access-screen-share",
    patterns: [
      /\b(?:AnyDesk|TeamViewer|QuickSupport|UltraViewer|screen ?share|screen sharing|remote access|remote desktop|screen mirroring|share my screen|see my screen|mirroring app)\b/i,
      /\b(?:install|download|allow|enable|let me|give (?:you|me)|paste)\b[^.!?\n]{0,32}\b(?:the app|access|permission|remote|screen|the ID|anydesk|quick ?support|software)\b/i,
      /\b(?:OTP|PIN|CVV|password|netbanking|balance|limit|amount)\b[^.!?\n]{0,32}\b(?:share|read|enter|type|tell|visible|screen|on the call)/i,
      /\b(?:transfer|amount|money|payment|transaction|refund|failed|hold|blocked)\b[^.!?\n]{0,36}\b(?:while|on the call|screen|remote|access|talking)\b/i,
    ],
    label: {
      en: "Screen sharing or remote access",
      hi: "स्क्रीन शेयर या रिमोट एक्सेस",
    },
    reply: {
      en: "Once a stranger controls your screen, everything on it is theirs to read, including codes that arrive while you talk. Banks and insurers do not fix failed payments by installing a remote tool on your phone. Close the app, switch the phone off the network if the session is live, then check your accounts from your own app. Tell the bank what was visible, and change the passwords you use there.",
      hi: "अनजान व्यक्ति स्क्रीन का नियंत्रण ले ले तो बातचीत के दौरान आने वाले कोड समेत दिखने वाला सब कुछ उसका हो जाता है। बैंक या बीमा कंपनी फेल भुगतान ठीक करने के लिए आपके फोन पर दूर से चलने वाला टूल नहीं लगवाती। ऐप बंद करें, सत्र चल रहा हो तो फोन नेटवर्क से हटाएं, फिर अपने ऐप से खाता देखें। बैंक को बताएं क्या दिख रहा था, और वहां की पासवर्ड बदलें।",
    },
    steps: {
      en: [
        "End the session and close the remote app.",
        "Check balances and recent transactions in your own app.",
        "Report what was visible to the bank and change passwords.",
      ],
      hi: [
        "सत्र समाप्त करें और रिमोट ऐप बंद करें।",
        "अपने ऐप में बैलेंस और लेनदेन देखें।",
        "बैंक को बताएं, पासवर्ड बदलें।",
      ],
    },
  },
  {
    id: "gift-card-payment",
    patterns: [
      /\b(?:gift ?card|apple card|itunes card|google play card|play store card|steam card|game card|voucher|e[- ]card)\b/i,
      /\b(?:pay|payment|request|demand|ask\w*|want|need|insist|only)\b[^.!?\n]{0,36}\b(?:in|through|by|via|using|with)\b[^.!?\n]{0,22}\b(?:gift ?card|apple card|play card|voucher|card)/i,
      /\b(?:read|send|share|photo|scratch|give|type|tell)\b[^.!?\n]{0,30}\b(?:the )?(?:numbers?|code|PIN|serial|receipt|back)\b[^.!?\n]{0,26}\b(?:card|voucher|of it|on it)?/i,
      /\b(?:fine|tax|fee|bail|customs|release|penalt\w+|unlock|clear|settle|bribe)\b[^.!?\n]{0,32}\b(?:gift ?card|card|voucher)\b/i,
    ],
    featured: true,
    label: {
      en: "Payment demanded in gift cards",
      hi: "गिफ्ट कार्ड में मांग",
    },
    reply: {
      en: "Gift cards are meant as presents precisely because they behave like cash once the numbers are read out, and no company, court, or office demands payment that way. Once the code is shared, the money is gone and no bank can pull it back. Do not buy a card for anyone on a call. If you already have, keep the card, the receipt, and the chats, and report it on 1930 the same day.",
      hi: "गिफ्ट कार्ड उपहार के लिए बनाए जाते हैं, क्योंकि नंबर पढ़ते ही ये नकद जैसे हो जाते हैं; कोई कंपनी, अदालत या कार्यालय भुगतान इस तरीके से नहीं मांगता। कोड देते ही पैसा चला जाता है और बैंक वापस नहीं ला सकता। फोन पर किसी के लिए कार्ड न खरीदें। ले चुके हों तो कार्ड, बिल और चैट संभालें, और उसी दिन 1930 पर सूचना दें।",
    },
    steps: {
      en: [
        "Do not buy or read out a card for anyone.",
        "Keep the card, the bill, and the chats together.",
        "Call 1930 the same day if a code was shared.",
      ],
      hi: [
        "किसी के लिए कार्ड न लें, नंबर न पढ़ें।",
        "कार्ड, बिल और चैट एक साथ रखें।",
        "कोड दे दिया हो तो उसी दिन 1930 पर सूचना दें।",
      ],
    },
  },
  {
    id: "ecommerce-refund-offer",
    patterns: [
      /\b(?:amazon|flipkart|myntra|meesho|snapdeal|ajio|ebay|shopclues|shopping app|e[- ]?commerce)\b[^.!?\n]{0,46}\b(?:refund|compensation|offer|gift|cashback|prize|return|delivery|custom|lost|cancel|support|customer care|verify|code|link|form|bank detail|survey)/i,
      /\b(?:order|parcel|shipment|delivery)\b[^.!?\n]{0,32}\b(?:lost|damaged|delayed|cancel\w*|held|refund|compensat\w+|missing|stuck)/i,
      /\b(?:customer care|support|executive|agent|team)\b[^.!?\n]{0,36}\b(?:call\w*|whatsapp|number|refund|form|code|link|verif\w+|ask|OTP)/i,
      /\b(?:refund|compensation|cashback|coupon)\b[^.!?\n]{0,32}\b(?:processed|approved|double|credit\w*|to your|link|form|bank detail|survey)/i,
    ],
    label: {
      en: "Shopping site refund or gift",
      hi: "शॉपिंग साइट का रिफंड या उपहार",
    },
    reply: {
      en: "Marketplaces refund to the original payment method inside your own account, so a call offering double compensation through a form or a code deserves checking. The refund itself may be real while the person asking is not. Open the app you ordered from and look at the order status there. Do not share a code, install an app, or fill a link sent on chat for any refund.",
      hi: "मार्केटप्लेस अपना रिफंड आपके खाते में, उसी भुगतान माध्यम पर लौटाते हैं; इसलिए दोगुना मुआवजा देने वाले फोन को फॉर्म या कोड से जोड़कर जांचना जरूरी है। रिफंड सच्चा हो सकता है, पर मांगने वाला नहीं। जिस ऐप से ऑर्डर किया, उसमें जाकर स्थिति देखें। चैट पर भेजे लिंक पर कोई कोड, ऐप या फॉर्म नहीं देना है।",
    },
    steps: {
      en: [
        "Check the order status in the app you bought from.",
        "Never give a code to a refund caller.",
        "Do not fill forms or install apps they send.",
      ],
      hi: [
        "खरीदे ऐप में ऑर्डर की स्थिति देखें।",
        "रिफंड वाले फोन पर कोड न बताएं।",
        "भेजे फॉर्म न भरें, ऐप न लगाएं।",
      ],
    },
  },
  {
    id: "courier-customs-fee",
    patterns: [
      /\b(?:customs?|import|export|duty|clearance|port|airport|cargo|courier|parcel|shipment|speed ?post|consignment)\b[^.!?\n]{0,44}\b(?:fee|charge|duty|tax|holding|held|stuck|clear\w*|release|pay|pending|unlock|fine|GST|agent)/i,
      /\b(?:parcel|shipment|package|consignment|box|document|trunk|bag)\b[^.!?\n]{0,36}\b(?:held|stuck|detain\w*|seiz\w*|not cleared|pending|returned|destroy\w*|airport|customs)/i,
      /\b(?:pay|deposit|send|transfer|arrange)\b[^.!?\n]{0,30}\b(?:the )?(?:customs?|duty|clearance|tax|handling|storage)\b[^.!?\n]{0,28}\b(?:amount|charge|fee|to release|first|now|today)/i,
      /\b(?:cargo|courier|logistics|import|export|clearing)\b[^.!?\n]{0,34}\b(?:agent|company|officer|staff|official|contact)/i,
    ],
    label: {
      en: "Parcel held, pay customs",
      hi: "पार्सल रुका, कस्टम भरें",
    },
    reply: {
      en: "Duties exist on genuine imports, which is exactly why this script works, so confirm the shipment instead of paying the caller. Legitimate agencies give an awb or tracking number and collect through a bank channel you can verify, not a personal id or a gift card. Check the tracking on the carrier site you reach yourself. If you did not receive any parcel, do not pay at all; report it on 1930.",
      hi: "असली आयात पर शुल्क लगता है, इसी पर यह रीत चलती है; इसलिए फोन करने वाले को देने से पहले खेप की पुष्टि करें। सच्ची एजेंसी ट्रैकिंग नंबर देती है और बैंक माध्यम से वसूलती है, निजी ID या गिफ्ट कार्ड पर नहीं, जिसे जांचा जा सके। कैरियर की साइट पर जाकर खुद ट्रैक देखें। पार्सल आया ही नहीं तो दें ही नहीं, 1930 पर सूचना दें।",
    },
    steps: {
      en: [
        "Get the tracking number and check it yourself.",
        "Pay only through the carrier's verified channel.",
        "Report the demand on 1930 if you expected no parcel.",
      ],
      hi: [
        "ट्रैकिंग नंबर लें और खुद जांचें।",
        "भुगतान सिर्फ कैरियर के पुष्ट माध्यम से करें।",
        "पार्सल की अपेक्षा नहीं थी तो 1930 पर दें।",
      ],
    },
  },
  {
    id: "cod-unordered-parcel",
    patterns: [
      /\b(?:cash on delivery|COD|on delivery|pay at the door|pay on delivery|delivery charge)\b/i,
      /\b(?:parcel|package|box|order|shipment|book|earphone|watch|combo)\b[^.!?\n]{0,36}\b(?:arrived|delivered|received|without|never|not ordered|unopened|unknown|random|at my (?:door|house)|came)\b/i,
      /\b(?:never|not|didn'?t|haven'?t|no)\b[^.!?\n]{0,22}\b(?:order\w*|book\w*|buy\w*|purchas\w*|order kar\w*)\b/i,
      /\b(?:delivery boy|rider|delivery agent|postman|courier boy|delivery person)\b[^.!?\n]{0,32}\b(?:amount|pay|cash|code|OTP|collect|QR|scan|mobile|number)/i,
    ],
    label: {
      en: "Cash-on-delivery parcel you did not order",
      hi: "न मंगवाया हुआ COD पार्सल",
    },
    reply: {
      en: "Unordered cash-on-delivery parcels are a common way to collect small amounts from many people, since most pay just to get rid of the rider. You are not obliged to accept or pay for something you did not order. Refuse the parcel at the door, or return it unopened. If you already paid, contact the delivery company through its own app or website number and raise it in writing, and keep the box as proof.",
      hi: "न मंगवाया हुआ COD पार्सल कई लोगों से छोटी रकम वसूलने की आम तरकीब है, क्योंकि अधिकतर लोग राइडर भगाने के लिए दे देते हैं। न मंगवाया सामान लेने या उसके पैसे देने के लिए आप बाध्य नहीं हैं। दरवाजे पर इनकार करें, या बिना खोले लौटा दें। पैसा दे चुके हों तो डििलवरी कंपनी के अपने ऐप या वेबसाइट नंबर पर लिखित में बात करें, और डिब्बा सबूत रखें।",
    },
    steps: {
      en: [
        "Refuse or return the parcel unopened.",
        "Do not pay cash to the rider for it.",
        "If paid, complain with the delivery company and keep proof.",
      ],
      hi: [
        "पार्सल बिना खोले लौटा दें या इनकार करें।",
        "राइडर को नकद न दें।",
        "दे चुके हों तो कंपनी से लिखित शिकायत, सबूत रखें।",
      ],
    },
  },
  {
    id: "qr-code-tampering",
    patterns: [
      /\b(?:QR|qr code|UPI ID|scanner|machine|device|sound ?box|POS|payment device)\b[^.!?\n]{0,44}\b(?:sticker|pasted|over|another|tamper\w*|changed|replac\w*|swap\w*|fake|different|duplicate|loose|hidden|second|loose|cut)/i,
      /\b(?:scan\w*|scanning)\b[^.!?\n]{0,34}\b(?:reward|gift|prize|cashback|offer|win|and get|to get|free|coupon|scratch)/i,
      /\b(?:payment|amount|money|transaction)\b[^.!?\n]{0,34}\b(?:went to|credited to|other|someone else|wrong|different|unknown|dispute|reflect|shown)/i,
      /\b(?:sound ?box|device|machine|QR)\b[^.!?\n]{0,32}\b(?:not working|mute|silent|switched off|says|reading|shows|broken|off|missing)/i,
    ],
    label: {
      en: "QR code at the counter looks wrong",
      hi: "काउंटर का QR संदिग्ध दिखे",
    },
    reply: {
      en: "Pasting a second sticker over a printed code is a reported way to divert a payment, so a QR that looks added on deserves a second look before you scan. Check the merchant name that appears in your app before confirming, and match it to the shop. Scan rewards are usually bait for a fee or a code. If money went to the wrong name, screenshot the receipt and raise it with your bank immediately.",
      hi: "छपे कोड पर दूसरा स्टिकर चिपकाना भुगतान मोड़ने की बताई गई तरकीब है, इसलिए ऊपर से चिपका दिखा QR स्कैन करने से पहले जांच मांगता है। ऐप में दिखे व्यापारी का नाम दुकान से मिलाएं, फिर पुष्टि करें। स्कैन का इनाम प्रायः फीस या कोड के लिए चारा होता है। रकम गलत नाम पर गई हो तो रसीद का स्क्रीनशॉट लेकर तुरंत बैंक से संपर्क करें।",
    },
    steps: {
      en: [
        "Look at the merchant name before you confirm.",
        "Skip scratch cards and scan rewards that ask for details.",
        "Screenshot the receipt and report a wrong credit fast.",
      ],
      hi: [
        "पुष्टि से पहले व्यापारी का नाम देखें।",
        "विवरण मांगने वाले स्कैन इनाम पर ध्यान न दें।",
        "गलत जमा पर रसीद का स्क्रीनशॉट लेकर तुरंत बताएं।",
      ],
    },
  },
  {
    id: "gaming-skins-uc",
    patterns: [
      /\b(?:free ?fire|PUBG|BGMI|Valorant|Fortnite|game|gaming|player|esports|streamer|guild)\b[^.!?\n]{0,36}\b(?:UC|UC code|diamond|skin|voucher|reward|item|account|level|rank|tournament|top ?up|recharge|raffle)\b/i,
      /\b(?:UC|diamond|skin|weapon|character|loot ?box|voucher)\b[^.!?\n]{0,32}\b(?:free|win\w*|giveaway|redeem|lottery|send|earn|claim|transfer|trade|top ?up)\b/i,
      /\b(?:free|win\w*|giveaway|lucky|selected|winner)\b[^.!?\n]{0,26}\b(?:UC|diamond|skin|voucher|item|game)\b/i,
      /\b(?:login|password|OTP|verification code|account detail)\b[^.!?\n]{0,30}\b(?:game|UC|skin|account|trade|for it|send|share)\b/i,
    ],
    label: {
      en: "Free game currency or skins",
      hi: "मुफ्त गेम कॉइन या स्किन",
    },
    reply: {
      en: "Free currency offers for games are usually there to collect your login, a verification code, or a small activation payment. Official events announce rewards inside the game itself, not through a chat group asking for access. Never hand over a code that arrives on your phone, and never pay to receive a reward. If the account is already exposed, change the password and remove the linked phone number.",
      hi: "गेम के मुफ्त कॉइन के प्रस्ताव प्रायः आपका लॉगिन, सत्यापन कोड, या छोटी सक्रियण फीस लेने के लिए होते हैं। असली आयोजन इनाम खेल के अंदर ही घोषित करता है, पहुँच मांगते चैट ग्रुप पर नहीं। फोन पर आए कोड किसी न दें, इनाम पाने के लिए पैसा भी नहीं। लॉगिन खुल गया हो तो पासवर्ड बदलें और जुड़ा नंबर हटाएं।",
    },
    steps: {
      en: [
        "Do not share a login or a code for a reward.",
        "Check the event inside the game itself.",
        "Change the password if you already gave access.",
      ],
      hi: [
        "इनाम के लिए लॉगिन या कोड न दें।",
        "खेल के अंदर ही आयोजन जांचें।",
        "पहुँच दे चुके हों तो पासवर्ड बदलें।",
      ],
    },
  },
  {
    id: "discord-nitro-offer",
    patterns: [
      /\bDiscord\b/i,
      /\b(?:nitro|boost|premium|server|moderator|admin|bot|token)\b[^.!?\n]{0,34}\b(?:free|gift|giveaway|link|claim|win\w*|activated|upgrade|code|expired|verify|check)\b/i,
      /\b(?:free|gift|win\w*|giveaway|lucky|selected)\b[^.!?\n]{0,24}\b(?:nitro|boost|premium|skin|membership)\b/i,
      /\b(?:token|bot check|anti[- ]?capture|are you a (?:bot|human)|verify (?:you|your|that you|you are)|log ?in (?:through|via|on|to)|captcha)\b/i,
    ],
    label: {
      en: "Free Nitro or server giveaway",
      hi: "मुफ्त Nitro या सर्वर उपहार",
    },
    reply: {
      en: "A free membership link that asks you to log in and prove you are not a bot is a well-known way to take over gaming and chat accounts. Nothing genuine is lost by closing the link and checking the announcement inside the app yourself. If you already signed in through it, change the password, sign out of all sessions, and turn on two step verification. Tell the server owners what happened.",
      hi: "मुफ्त सदस्यता का लिंक जो लॉगिन और यह साबित करने को कहे कि आप बॉट नहीं हैं, गेम और चैट खाता हथियाने की परिचित तरकीब है। लिंक बंद करके ऐप के अंदर घोषणा खुद देखने से कुछ नहीं छूटता। पहले से साइन इन किया हो तो पासवर्ड बदलें, सभी सत्र से लॉग आउट करें, और दो चरण पुष्टि चालू करें। सर्वर मालिकों को भी बता दें।",
    },
    steps: {
      en: [
        "Do not log in through a gifted link.",
        "Change the password and end all sessions.",
        "Enable two step verification on the account.",
      ],
      hi: [
        "भेजे लिंक से लॉगिन न करें।",
        "पासवर्ड बदलें, सभी सत्र बंद करें।",
        "खाते पर दो चरण पुष्टि चालू करें।",
      ],
    },
  },
  {
    id: "social-account-hacked",
    patterns: [
      /\b(?:account|profile|page|ID|handle)\b[^.!?\n]{0,36}\b(?:hack\w*|stolen|hijack\w*|compromis\w+|blocked|restricted|disabled|suspended|deleted|reported|taken over|breach\w*|froze)/i,
      /\b(?:blue tick|verified badge|badge|verification)\b[^.!?\n]{0,32}\b(?:buy|sell|get|apply|agent|fee|charge\w*|service|send|recover|restore|available)\b/i,
      /\b(?:recover\w*|restore|get back|retrieve|unlock|regain|appeal|reactivat\w+)\b[^.!?\n]{0,32}\b(?:account|profile|page|ID|access|password|handle)\b/i,
      /\b(?:report\w*|complain\w*|mass report|spam)\b[^.!?\n]{0,30}\b(?:account|page|profile|channel|to get|for money|charge)\b/i,
    ],
    label: {
      en: "Account hacked or badge sold",
      hi: "खाता हैक या ब्लू टिक बिक्री",
    },
    reply: {
      en: "Recovering an account is done through the app's own help flow, so a paid helper on chat who asks for a code or a login is taking a risk on your behalf, and often takes the account. Anyone selling a verification badge is not offering what the platform gives. Use the official recovery form inside the app, and warn your contacts not to act on messages from your profile. Keep the evidence before you delete anything.",
      hi: "खाता वापस पाने का रास्ता ऐप की अपनी सहायता प्रक्रिया है, इसलिए चैट पर पैसा लेने वाला मददगार कोड या लॉगिन मांगे तो वह जोखिम आपका, और अक्सर खाता भी, ले जाता है। सत्यापन बैज बेचने वाला वही नहीं देता जो प्लेटफॉर्म देता है। ऐप के अंदर आधिकारिक रिकवरी फॉर्म भरें, और संपर्कों को आपके प्रोफाइल के संदेश पर भरोका न लगाने को कहें। कुछ हटाने से पहले सबूत संभाल लें।",
    },
    steps: {
      en: [
        "Use the recovery form inside the official app.",
        "Do not pay anyone who asks for a code or login.",
        "Warn contacts and keep the messages as evidence.",
      ],
      hi: [
        "आधिकारिक ऐप का रिकवरी फॉर्म भरें।",
        "कोड या लॉगिन मांगने वाले को पैसा न दें।",
        "संपर्कों को सूचित करें, संदेश सबूत रखें।",
      ],
    },
  },
  {
    id: "matrimonial-money",
    patterns: [
      /\b(?:matrimony|matrimonial|biodata|shaadi|rishta|alliance|match|proposal|bride|groom|in[- ]law|prospective)\b/i,
      /\b(?:relationship|dating|girlfriend|boyfriend|match|biodata|proposal|online (?:friend|girl|boy)|met (?:him|her|someone)|talking to (?:him|her))\b[^.!?\n]{0,42}\b(?:money|loan|send|amount|investment|gift|parcel|ticket|business|medical|hospital|account|fee|needs)\b/i,
      /\b(?:dowry|gold|expense|function|temple|ritual|ceremony|engagement|gift)\b[^.!?\n]{0,32}\b(?:send|pay|buy|need|arrange|transfer|amount|for it|urgent)/i,
      /\b(?:investment|business|trading|profit|rate|convert|exchange|duty free|customs)\b[^.!?\n]{0,34}\b(?:with me|my help|through me|my contact|my channel|my app|my uncle|my office)/i,
    ],
    label: {
      en: "Match asking for money",
      hi: "रिश्ते में पैसा मांगना",
    },
    reply: {
      en: "Feelings move faster than verification, which is why a request for money from someone you have only met online deserves a slow answer. Meeting in person through family, and checking the details independently, is the ordinary next step; a payment is not. Do not fund a ticket, a hospital bill, or an investment for a match you have not verified. Talk to your family about what was asked.",
      hi: "जांच से तेज भावना चलती है, इसलिए सिर्फ ऑनलाइन मिले व्यक्ति की पैसों की मांग पर धीमा जवाब देना ठीक है। परिवार के साथ आमना-सामना और जानकारी अलग से जांचना ही आगे का आम कदम है, भुगतान नहीं। न जांचे रिश्ते के लिए टिकट, अस्पताल का बिल, या निवेश में पैसा न दें। क्या मांगा गया, परिवार से बात करें।",
    },
    steps: {
      en: [
        "Meet through family before any money talk.",
        "Verify the person independently, not through them.",
        "Send no tickets, bills, or investment money.",
      ],
      hi: [
        "पैसों से पहले परिवार से मिलवाएं।",
        "जांच खुद करें, उनके माध्यम से नहीं।",
        "टिकट, बिल या निवेश के लिए पैसा न भेजें।",
      ],
    },
  },
  {
    id: "military-romance-parcel",
    patterns: [
      /\b(?:army|navy|air force|soldier|sailor|jawan|military|peacekeeping|UN mission|deployment|deployed|base camp|ex[- ]serviceman|camp)\b/i,
      /\b(?:parcel|box|trunk|consignment|valuables|cash|dollars|baggage|documents)\b[^.!?\n]{0,38}\b(?:customs?|clear\w*|airport|held|fee|charge|agent|release|delivery|courier|pay|forward)|\b(?:customs?|duty|clearance|airport|cargo)\b[^.!?\n]{0,34}\b(?:parcel|box|trunk|consignment|baggage|valuables|money|dollars)/i,
      /\b(?:retiring|retirement|pension|posting|posted|deputed|deployed|conflict zone|serving|abroad with (?:the )?(?:army|forces)|leave)\b[^.!?\n]{0,34}\b(?:money|fund|transfer|need\w*|send|amount|box|parcel|fee|agent|clear)/i,
      /\b(?:for you|our (?:future|marriage|life)|trust me|send you|book you|bring you|my savings)\b[^.!?\n]{0,32}\b(?:money|amount|USD|dollars|packing|fee|agent|parcel)/i,
    ],
    label: {
      en: "Soldier abroad with a parcel",
      hi: "बाहर तैनात सैनिक और पार्सल",
    },
    reply: {
      en: "A romantic contact in uniform who needs your money to clear a parcel of cash or valuables is following a familiar script, whatever documents are shown. Defence departments do not ask a partner to pay an agent for a soldier's baggage. Do not send money to the named clearing agent. Meet through family, or verify the person independently, before anything of yours goes abroad.",
      hi: "वर्दी में भावुक संपर्क जो नकद या कीमती सामान के पार्सल के लिए आपसे पैसा मांगे, दिखाए कागज कुछ भी हों, परिचित रीत पर चल रहा है। रक्षा विभाग सैनिक के सामान के लिए एजेंट को भुगतान करने को साथी से नहीं कहते। बताए क्लियरिंग एजेंट को पैसा न भेजें। आपकी चीज बाहर जाने से पहले परिवार से मिलवाएं या व्यक्ति की अपनी तरह से पुष्टि करें।",
    },
    steps: {
      en: [
        "Do not pay an agent to release a parcel.",
        "Verify the person through family, not in chat.",
        "Keep the letters and payment requests as evidence.",
      ],
      hi: [
        "पार्सल छुड़ाने को एजेंट को पैसा न दें।",
        "परिवार से बात कर पुष्टि करें, चैट पर नहीं।",
        "चिट्ठियां और मांगें सबूत के रूप में रखें।",
      ],
    },
  },
  {
    id: "olx-off-platform-payment",
    patterns: [
      /\b(?:OLX|Quikr|Facebook marketplace|marketplace|classifieds|listing|advertisement|seller|buyer)\b/i,
      /\b(?:advance|token|booking amount|full payment|part payment|delivery charge|security amount|registration fee)\b[^.!?\n]{0,32}\b(?:pay|send|transfer|deposit|UPI|QR|link|bank|account|form|scan)/i,
      /\b(?:pay (?:him|her|them|outside|directly|separate|first)|outside the app|direct (?:deal|transfer|payment)|deal (?:outside|direct)|without the app|not through the app)\b/i,
      /\b(?:buyer|seller|customer|agent|transporter)\b[^.!?\n]{0,36}\b(?:QR|OTP|code|link|form|bank detail|UPI ID|verif\w+|deposit|screenshot|scan)/i,
    ],
    label: {
      en: "Marketplace deal paid outside the app",
      hi: "ऐप से बाहर सौदे की अदायगी",
    },
    reply: {
      en: "Classified sites are real, and so are the losses when a deal moves off the platform to a QR, a link, or an advance. Protection ends where the app ends, so a buyer insisting on paying separately deserves caution. Keep the chat on the platform, meet in a public place, and exchange money and goods at the same time. Never pay an advance to receive something, and never scan a code sent by a buyer.",
      hi: "क्लासीफाइड साइटें सच्ची हैं, और सौदा ऐप से बाहर QR या लिंक या एडवांस पर जाने पर नुकसान भी उतने ही सच्चे हैं। सुरक्षा ऐप के खत्म होने पर खत्म हो जाती है, इसलिए अलग से भुगतान करने वाले खरीदार पर सावधानी ठीक है। चैट प्लेटफॉर्म पर रखें, भीड़ वाले स्थान पर मिलें, पैसा और सामान साथ-साथ दें। लेने के लिए एडवांस कभी न दें, खरीदार का भेजा कोड स्कैन न करें।",
    },
    steps: {
      en: [
        "Keep the deal and chat inside the app.",
        "Meet publicly and exchange money and goods together.",
        "Do not scan a buyer code or pay an advance.",
      ],
      hi: [
        "सौदा और चैत ऐप के अंदर रखें।",
        "भीड़ में मिलें, पैसा और सामान साथ दें।",
        "खरीदार का कोड स्कैन न करें, एडवांस न दें।",
      ],
    },
  },
  {
    id: "stock-tip-groups",
    patterns: [
      /\b(?:telegram|whatsapp)\b[^.!?\n]{0,30}\b(?:group|channel|tips?|trade|market)\b/i,
      /\b(?:stock|shares?|option|market)\b[^.!?\n]{0,34}\b(?:tips?|sure|guaranteed|profit|multibagger|jackpot)\b/i,
      /\b(?:tips?|tipster|mentor|operator|insider)\b[^.!?\n]{0,30}\b(?:giv\w+|provid\w+| shar\w+|sell|offer)\b/i,
      /\bsubscrib\w+\b[^.!?\n]{0,30}\b(?:vip|premium|pro|paid)\b[^.!?\n]{0,24}\b(?:tips?|trade|market|plan|group)\b/i,
    ],
    label: {
      en: "Paid stock tips in a group",
      hi: "ग्रुप में पैसे वाले स्टॉक टिप्स",
    },
    reply: {
      en: "Groups promising sure-shot market gains are a widely reported pattern, and the pitch itself says something: no honest trader can promise results, and a group whose tips really worked would not need to sell them to strangers. The usual flow lets a member see small paper profits, then pushes a VIP plan, a bigger deposit, or a private trading platform where the money sits.",
      hi: "पक्के मुनाफे का वादा करने वाले ट्रेडिंग ग्रुप बार-बार देखी गई बात है, और खुद भाषा ही बताती है कि असली सौदेबाज़ कभी गारंटी नहीं देता, और जिसकी टिप्स सच में काम करतीं उसे उन्हें अजनबियों को बेचने की जरूरत नहीं पड़ती। आम तरीका यह है कि पहले छोटा कथित मुनाफा दिखया जाता है, फिर VIP प्लान, बड़ी जमा या किसी निजी प्लेटफॉर्म पर पैसा डालने का दबाव बनता है।",
    },
    steps: {
      en: [
        "Stop deposits until registration is checked.",
        "Verify the advisor on the regulator's own website.",
        "Test a small withdrawal before trusting the platform.",
      ],
      hi: [
        "पंजीकरण जांचने तक पैसा जमा करना रोकें।",
        "सलाहकार को नियामक की वेबसाइट पर खुद जांचें।",
        "भरोसे से पहले छोटी निकासी आज़माएं।",
      ],
    },
  },
  {
    id: "crypto-withdraw-fee",
    patterns: [
      /\b(?:crypto|bitcoin|coin|token|exchange|wallet)\b[^.!?\n]{0,40}\b(?:withdraw\w*|cash out|release|unlock|tax|fee|charge)\b/i,
      /\b(?:withdrawal|payout)\b[^.!?\n]{0,34}\b(?:fee|tax|charge|pending|blocked|held|verify)\b/i,
      /\b(?:profit|gains?|balance)\b[^.!?\n]{0,34}\b(?:withdraw|release|unlock|send out)\b/i,
    ],
    featured: true,
    label: {
      en: "Pay more to withdraw crypto profits",
      hi: "क्रिप्टो मुनाफा निकालने के लिए पैसा देना",
    },
    reply: {
      en: "A platform that holds shown profits until you send fresh money follows a widely reported shape: the balance on the screen may be only a picture, not funds you control, and each new demand for tax, gas fee, or verification deposit moves the goalpost again. Genuine exchanges deduct charges from the amount being withdrawn rather than asking for separate payments to a personal id.",
      hi: "जो प्लेटफॉर्म दिखाया गया मुनाफा तब तक रोकता है जब तक आप नया पैसा नहीं डालते, वह बार-बार देखे गए ढांचे जैसा लगता है: स्क्रीन पर दिखने वाली रकम सिर्फ तस्वीर हो सकती है, आपके नियंत्रण में धन नहीं, और हर नई मांग — टैक्स, गैस फीस या सत्यापन जमा — गोलदाया ही बदलती रहती है। असली एक्सचेंज खर्च निकासी की रकम से काटते हैं, निजी ID पर अलग भुगतान नहीं मांगते।",
    },
    steps: {
      en: [
        "Send no extra money to unlock a withdrawal.",
        "Try a small withdrawal yourself inside the app.",
        "Screenshot every demand, then report the platform.",
      ],
      hi: [
        "निकासी खुलवाने के लिए अतिरिक्त पैसा न भेजें।",
        "ऐप के अंदर खुद छोटी निकासी आज़माएं।",
        "हर मांग का स्क्रीनशॉट रखकर शिकायत करें।",
      ],
    },
  },
  {
    id: "atm-swallowed-card",
    patterns: [
      /\b(?:atm|machine)\b[^.!?\n]{0,34}\b(?:swallow\w*|ate|stole|captur\w+|jam\w*|trapp?ed|retained)\b/i,
      /\bcard\b[^.!?\n]{0,30}\b(?:swallow\w*|stuck|jam\w*|not (?:coming )?out|retained|captured)\b/i,
      /\b(?:retrieve|recover|collect|get back|unlock)\b[^.!?\n]{0,26}\b(?:my|the|ur|debit|atm)\b[^.!?\n]{0,14}\bcard\b/i,
    ],
    label: {
      en: "ATM kept your card, pay to get it back",
      hi: "ATM ने कार्ड रोक लिया, वापसी की फीस",
    },
    reply: {
      en: "Machines do swallow cards sometimes, so the event itself needs no panic, but the offer of a quick recovery does. A helper, a notice on the machine, or a call claiming the card can be released for a fee, a deposit, or an OTP follows a widely reported pattern; banks retrieve swallowed cards through branch process, not through payments made on the spot.",
      hi: "मशीनें कभी-कभी कार्ड अंदर ले लेती हैं, इसलिए इस घटना पर घबराने की जरूरत नहीं, लेकिन तुरंत कार्ड वापस दिलाने का प्रस्ताव जांच मांगता है। मशीन के पास खड़ा मददगार, उस पर चिपका नोटिस, या फीस, जमा या OTP से कार्ड छुड़ाने का दावा — यह बार-बार देखी गई बात है। बैंक निगले हुए कार्ड की वापसी शाखा की प्रक्रिया से करते हैं, मौके पर भुगतान से नहीं।",
    },
    steps: {
      en: [
        "Block the card in your own banking app now.",
        "Ignore helpers or notices offering instant release.",
        "Raise the issue at the branch or app, not on the spot.",
      ],
      hi: [
        "कार्ड अभी अपने बैंकिंग ऐप से ब्लॉक करें।",
        "तुरंत छुड़ाने वाले मददगार या नोटिस पर ध्यान न दें।",
        "बात शाखा या ऐप में करें, मौके पर पैसा न दें।",
      ],
    },
  },
  {
    id: "travel-cancellation-refund",
    patterns: [
      /\b(?:flight|ticket|booking|hotel|fare|itinerary|PNR|trip|visa)\b[^.!?\n]{0,40}\b(?:cancel\w*|refund|reschedul\w*|credit|penalty|hold|due)\b/i,
      /\b(?:refund|credit|compensation|voucher)\b[^.!?\n]{0,34}\b(?:flight|ticket|booking|travel|hotel)\b/i,
      /\b(?:call|agent|customer care|message)\b[^.!?\n]{0,30}\b(?:from|of|for)\b[^.!?\n]{0,24}\b(?:airline|airport|travel|booking|hotel)\b/i,
    ],
    featured: true,
    label: {
      en: "Flight or hotel cancellation refund call",
      hi: "फ्लाइट या होटल रद्द करने के रिफंड का फोन",
    },
    reply: {
      en: "Cancellation and refund calls sound believable because travel plans genuinely do change, and that is why the pattern is reported so often. A real refund goes back to the card or account you paid from, on its own schedule; it does not need your PIN, a code read out on call, a screen-share app, or a payment for a refund form.",
      hi: "रद्दीकरण और रिफंड के फोन विश्वसनीय लगते हैं क्योंकि यात्रा की योजनाएं सच में बदलती हैं, इसी लिए यह तरीका बार-बार देखने में आता है। असली रिफंड उसी कार्ड या खाते में वापस जाता है जिससे आपने भुगतान किया था, अपनी समय-सीमा में; उसे पूरा करने के लिए न PIN चाहिए, न फोन पर पढ़ा गया कोड, न स्क्रीन शेयर ऐप, न रिफंड फॉर्म की फीस।",
    },
    steps: {
      en: [
        "Never share codes or screens on a refund call.",
        "Check the booking in the app or mail you used.",
        "Ask the travel company through its own helpline in writing.",
      ],
      hi: [
        "रिफंड की कॉल पर कोड या स्क्रीन शेयर कभी न करें।",
        "बुकिंग उसी ऐप या मेल में जांचें जो खरीदते समय था।",
        "कंपनी की अपनी हेल्पलाइन से लिखित में पूछें।",
      ],
    },
  },
  {
    id: "tatkal-agent-fee",
    patterns: [
      /\b(?:tatkal|waiting list|confirmation|train|berth|rac|panel)\b[^.!?\n]{0,36}\b(?:agent|broker|middleman|guarantee\w*|sure|full amount|advance|extra|commission|cash)\b/i,
      /\b(?:ticket|berth|seat)\b[^.!?\n]{0,30}\b(?:confirm|guarantee|block|hold)\w*\b/i,
      /\bagent\b[^.!?\n]{0,34}\b(?:charge|fee|cash|deposit|id and|pay)\b/i,
    ],
    label: {
      en: "Train ticket agent promising a berth",
      hi: "पक्की टिकट का दावा करने वाला एजेंट",
    },
    reply: {
      en: "Agents exist for genuine reasons, and tickets do get stuck, so a claim about a confirmed berth deserves checking rather than an instant transfer. Asking for your ID, the full fare, and an extra charge before showing any booking reference is a widely reported pattern; so is a refund promise if the ticket fails, because recovered money rarely arrives.",
      hi: "एजेंट असली वजहों से काम करते हैं और टिकट अटकना भी सच है, इसलिए पक्की सिट का दावा तुरंत भेजने से पहले जांच मांगता है। बुकिंग का कोई संदर्भ दिखाए बिना ID, पूरा किराया और अतिरिक्त चार्ज मांगना बार-बार देखी गई बात है; टिकट न मिलने पर पैसा लौटाने का वादा भी, क्योंकि लौटाया गया पैसा कम ही आता है। ID या पासवर्ड न दें, और ऐसी रकम न भेजें जिसका बुकिंग से कोई जोड़ न दिखे। वही ट्रेन और तारीख आधिकारिक ऐप में खुद देखें।",
    },
    steps: {
      en: [
        "Send no ID or full fare before seeing a booking reference.",
        "Check availability yourself in the official app.",
        "Keep the chat and report if money already went.",
      ],
      hi: [
        "बुकिंग संदर्भ देखे बिना ID या पूरा किराया न भेजें।",
        "खाली सीट आधिकारिक ऐप में खुद जांचें।",
        "पैसा गया हो तो चैट रखकर शिकायत करें।",
      ],
    },
  },
  {
    id: "parcel-customs-duty",
    patterns: [
      /\b(?:parcel|package|shipment|consignment|courier|import)\b[^.!?\n]{0,40}\b(?:customs|duty|clearance|tax|fine|held|stuck|seiz\w+)\b/i,
      /\b(?:customs|clearance|duty)\b[^.!?\n]{0,34}\b(?:pay|due|pending|immediately|else|advance)\b/i,
      /\b(?:held|stopped|seized|detained)\b[^.!?\n]{0,30}\b(?:parcel|package|shipment|courier|item)\b/i,
    ],
    featured: true,
    label: {
      en: "Parcel held, pay customs now",
      hi: "पार्सल रोका, अभी कस्टम ड्यूटी दें",
    },
    reply: {
      en: "Messages saying a parcel is stuck at customs until you pay a duty, fine, or clearance charge are widely reported, and they usually arrive with a phone number or link chosen by the sender, not by you. Genuine import duties are handled through the carrier's official tracking or the customs portal you reach yourself, with a receipt in your name, not a personal UPI id.",
      hi: "यह संदेश कि टैक्स, जुर्माना या क्लियरेंस चार्ज देने तक पार्सल कस्टम में अटका रहेगा, बार-बार देखे गए हैं, और इनमें फोन नंबर या लिंक भेजने वाला खुद चुनकर देता है, आप नहीं। असली आयात शुल्क कूरियर की आधिकारिक ट्रैकिंग या आपकी खुद खोली गई कस्टम वेबसाइट से भरता है, और रसीद आपके नाम पर मिलती है, किसी निजी UPI ID पर पैसा नहीं जाता। अगर आपने विदेश से कुछ मंगाया ही नहीं, तो मांग पर संदेह जायज़ है।",
    },
    steps: {
      en: [
        "Do not pay duty to a link or personal id.",
        "Track the parcel on the carrier site you open yourself.",
        "Report threats and keep the message as evidence.",
      ],
      hi: [
        "लिंक या निजी ID पर शुल्क न भेजें।",
        "पार्सल खुद खोली कूरियर वेबसाइट पर ट्रैक करें।",
        "धमकी पर शिकायत करें, संदेश सबूत के लिए रखें।",
      ],
    },
  },
  {
    id: "courier-delivery-otp",
    patterns: [
      /\b(?:courier|delivery|parcel|postman|package|rider|agency|shipping|logistics)\b[^.!?\n]{0,44}\b(?:OTP|code|PIN|number)\b/i,
      /\bOTP\b[^.!?\n]{0,36}\b(?:deliver|courier|parcel|receive|pickup|consign\w+)\b/i,
      /\b(?:read|share|tell|confirm|generate|asked)\b[^.!?\n]{0,30}\b(?:the (?:code|OTP|number)|that code|the OTP)\b[^.!?\n]{0,34}\b(?:deliver|courier|parcel|boy|agency|pickup|rider)\b/i,
    ],
    label: {
      en: "Courier wants an OTP to deliver",
      hi: "डिलवरी के लिए कोड मांगने वाला कूरियर",
    },
    reply: {
      en: "Delivery riders sometimes do call, which is why this one confuses people: a genuine delivery confirmation happens on the rider's device against your order, not by you reading out a code. If the call asks for the OTP that just arrived, stop; a code arriving unasked often belongs to a payment or account change, not a parcel.",
      hi: "डिलवरी वाले कभी-कभी सच में फोन करते हैं, इसी बात में उलझन है: असली डिलवरी की पुष्टि राइडर के अपने उपकरण पर आपके ऑर्डर से मिलती है, आपको कोड पढ़कर देने से नहीं। अगर अभी आया OTP पढ़ने को कहा जाए तो रुकें; बिना मांगे आया कोड अक्सर डिलवरी का नहीं, भुगतान या खाते में बदलाव का होता है। जिस खरीदी ऐप या कूरियर ऐप का इस्तेमाल आपने किया, उसमें ऑर्डर की स्थिति देखें, और राइडर को सच में जरूरत हो तो ऑर्डर या पिकअप नंबर दें।",
    },
    steps: {
      en: [
        "Never read a fresh OTP to a delivery caller.",
        "Confirm the order in the app you bought from.",
        "If a code was shared, call the number on your card.",
      ],
      hi: [
        "नया कोड डिलवरी वाले को कभी न सुनाएं।",
        "ऑर्डर खरीदे वाले ऐप में खुद पुष्टि करें।",
        "कोड दे दिया हो तो कार्ड पर छपा नंबर मिलाएं।",
      ],
    },
  },
  {
    id: "job-registration-deposit",
    patterns: [
      /\b(?:job|joining|offer|interview|recruit\w+|employment)\b[^.!?\n]{0,40}\b(?:registration|security|laptop|uniform|training|refunding|refundable)\b[^.!?\n]{0,20}\b(?:fee|deposit|charge|amount)\b/i,
      /\b(?:fee|deposit|charge)\b[^.!?\n]{0,30}\b(?:before|at|for|your)\b[^.!?\n]{0,24}\b(?:joining|job|offer|interview|training)\b/i,
      /\b(?:laptop|equipment|kit)\b[^.!?\n]{0,30}\b(?:deposit|advance|pay|refund\w*)\b/i,
      /\b(?:ask\w*|charg\w+|demand\w*|want|requir\w+)\b[^.!?\n]{0,26}\b(?:registration|security|laptop|training|refundable)\b[^.!?\n]{0,18}\bfee\b/i,
      /\b(?:job|offer|joining|interview)\b[^.!?\n]{0,44}\b(?:fee|deposit|charge|amount)\b/i,
    ],
    label: {
      en: "Job offer asking for a deposit",
      hi: "नौकरी के लिए जमा मांगना",
    },
    reply: {
      en: "Offers that need your money before the first working day deserve a hard look. Registration fees, refundable deposits, and laptop or uniform charges paid to a person on a chat are widely reported shapes of job fraud, and the refund promise usually stays on paper. Genuine employers pay you; when a company does ask for anything, it happens on letterhead through payroll, after joining.",
      hi: "जिस ऑफर में पहली ड्यूटी से पहले आपका पैसा चाहिए, उस पर गहरी नजर डालना ठीक है। रजिस्ट्रेशन फीस, वापस मिलने वाली जमा, या चैट पर मिले इंसान को देने वाला लैपटॉप या वर्दी का चार्ज — नौकरी की धोखाधड़ी में ये तरीके बार-बार देखे गए हैं, और लौटाने का वादा अक्सर कागजों तक सीमित रहता है। असली नियोक्ता आपको पैसा देता है; कोई चीज मांगी भी जाए तो नियुक्ति के बाद, कंपनी के पत्र और पेरोल के जरिए मांगी जाती है।",
    },
    steps: {
      en: [
        "Pay nothing to accept a job offer.",
        "Verify the employer through its own listed contact.",
        "Keep all chats and apply through the company site.",
      ],
      hi: [
        "ऑफर स्वीकार करने के लिए पैसा न दें।",
        "नियोक्ता को उसकी खुद दी जानकारी से जांचें।",
        "सारी चैट सुरक्षित रखें, कंपनी की साइट से आवेदन करें।",
      ],
    },
  },
  {
    id: "malicious-apk-install",
    patterns: [
      /\bAPK\b/i,
      /\b(?:install|download|sent|received|opened|forwarded|clicked)\b[^.!?\n]{0,30}\b(?:the app|app|file|APK|unknown app|the file|setup)\b/i,
      /\b(?:not (?:on|in|available (?:on|in)) the (?:play store|app store)|outside the (?:play store|app store)|unknown source|sideload\w*|direct link)\b/i,
      /\b(?:virus|malware|trojan|spyware|stealer|keylogger|data thief|hacked|infected)\b/i,
    ],
    label: {
      en: "App installed from a link",
      hi: "लिंक से लगाया ऐप",
    },
    reply: {
      en: "Apps sent as files on chat bypass the store checks that usually catch a bad one, and a loan, KYC, or delivery app is a common cover. That does not mean every such file is harmful, but it means the risk is yours to manage. Uninstall it, and if you typed anything into it, change that password from another device. Watch for messages you did not send and for transactions you did not make.",
      hi: "चैट पर फाइल की तरह भेजा ऐप उन जांचों को छोड़ देता है जो आमतौर पर खराब ऐप रोकती हैं, और लोन, KYC या डिलीवरी का बहाना आम है। इसका मतलब हर फाइल हानिकारक नहीं, पर जोखिम आपका है और उसे संभालना आपको है। उसे हटाएं, और कुछ टाइप किया था तो दूसरे डिवाइस से पासवर्ड बदलें। ऐसे संदेश और लेनदेन पर नजर रखें जो आपने नहीं किए।",
    },
    steps: {
      en: [
        "Uninstall the app and block unknown sources.",
        "Change passwords you typed into it from another device.",
        "Review statements for transactions you did not do.",
      ],
      hi: [
        "ऐप हटाएं और अज्ञात स्रोत बंद करें।",
        "दूसरे डिवाइस से पासवर्ड बदलें।",
        "स्टेटमेंट में अनजान लेनदेन देखें।",
      ],
    },
  },
  {
    id: "app-permission-abuse",
    patterns: [
      /\b(?:permission|accessibility|overlay|draw over other apps|screen capture|device admin|contacts access|camera and mic|SMS access)\b/i,
      /\b(?:app|game|torcha|torch|calculator|scanner|keyboard|cleaner)\b[^.!?\n]{0,34}\b(?:ask\w*|want|need|permission|access|read|running|screen|allow)\b/i,
      /\b(?:SMS|messages|calls|contacts|gallery|location|OTP)\b[^.!?\n]{0,30}\b(?:read|access|permission|allow|steal|monitor|watch|send)\b/i,
      /\b(?:screen ?record|screen ?share|mirror|keylogger|auto[- ]?read|reads my)\b/i,
    ],
    label: {
      en: "App asking for too many permissions",
      hi: "ऐप ज्यादा अनुमति मांगे",
    },
    reply: {
      en: "A torch or keyboard app that wants to read messages can see the one time codes that arrive on your phone, which is why banks warn about this. Ask what the app genuinely needs, and switch off what it does not. Remove apps you no longer use, and keep screen recording off for visitors. If a code arrives you did not ask for, treat the phone as exposed and change your banking password.",
      hi: "टॉर्च या कीबोर्ड ऐप अगर संदेश पढ़ने की अनुमति ले, तो फोन पर आने वाले एक बार के कोड उसे दिख सकते हैं; इसी से बैंक सावधान करते हैं। पूछें ऐप को सच में क्या चाहिए, और जो जरूरी नहीं, वह बंद करें। बिना उपयोग वाले ऐप हटाएं, और मेहमानों के सामने स्क्रीन रिकॉर्डिंग रखें। न मांगा कोड आए तो फोन को जोखिम में मानकर बैंक पासवर्ड बदलें।",
    },
    steps: {
      en: [
        "Revoke SMS, contacts, and accessibility access.",
        "Remove apps you do not use any more.",
        "Change the banking password if a code arrived unasked.",
      ],
      hi: [
        "SMS, संपर्क और ऐक्सेसिबिलिटी अनुमति हटाएं।",
        "बेकार के ऐप हटा दें।",
        "बिना मांगे कोड आए तो बैंक पासवर्ड बदलें।",
      ],
    },
  },
  {
    id: "device-ransomware-lock",
    patterns: [
      /\b(?:ransom\w*|encrypt\w*|cipher|files? (?:are|been|got) (?:locked|hidden|gone)|locked your|screen lock|locked out)\b/i,
      /\b(?:bitcoin|crypto|wallet|gift ?card|pay\w*|unblock|unlock|decrypt|release your|key)\b[^.!?\n]{0,36}\b(?:files|device|phone|laptop|data|photos|amount|to unlock|for the key|access)/i,
      /\b(?:police|cyber|CBI|court|virus|warning|illegal (?:content|files|site)|child|ARREST|fine|FIR)\b[^.!?\n]{0,36}\b(?:locked|found|on your (?:phone|device|laptop)|detected|deleted|pay|fine|arrest)/i,
      /\b(?:recovery tool|format|factory reset|data recovery|restore|technician|service center)\b[^.!?\n]{0,30}\b(?:fee|charge|pay|can|will|need|before|files)/i,
    ],
    label: {
      en: "Files locked for payment",
      hi: "पैसों के लिए बंद हुए फाइल",
    },
    reply: {
      en: "A screen that locks your files and names a payment to release them is a known extortion method, and paying rarely restores access. Do not pay and do not wipe the device yet, since a specialist may still be able to read it. Disconnect it from the network, note the message word for word, and take it to a repair shop you choose. Report the demand on 1930 so the number used is on record.",
      hi: "स्क्रीन फाइलें बंद करके छोड़ने की कीमत बताए, यह ज्ञात वसूली तरीका है, और देने से पहुँच कम ही लौटती है। न पैसा दें, न अभी डिव्हाइस मिटाएं, विशेषक कुछ पढ़ सक सकता है। उसे नेटवर्क से अलग करें, संदेश शब्दशः लिख लें, और अपने चुने सर्विस सेंटर पर लें जाएं। मांग 1930 पर दर्ज कराएं ताकि इस्तेमाल नंबर रिकॉर्ड में रहे।",
    },
    steps: {
      en: [
        "Do not pay and do not reset the device yet.",
        "Disconnect it and write down the message.",
        "Show it to a repair shop and report on 1930.",
      ],
      hi: [
        "पैसा न दें, अभी रीसेट भी न करें।",
        "नेटवर्क से अलग करें, संदेश लिख लें।",
        "अपने सर्विस सेंटर पर जाएं, 1930 पर दें।",
      ],
    },
  },
  {
    id: "antivirus-popup-renewal",
    patterns: [
      /\b(?:popup|pop[- ]?up|notification|alert|warning|browser|screen|message)\b[^.!?\n]{0,34}\b(?:virus|infected|threat|malware|danger|security|blocked|locked|risk)\b/i,
      /\b(?:windows|microsoft|apple|google|antivirus|security|defender|Norton|mcafee|laptop)\b[^.!?\n]{0,36}\b(?:alert|virus|detect\w*|infected|blocked|call|update|renew\w*|scan|subscription|license)\b/i,
      /\b(?:call|toll ?free|helpline|support|number)\b[^.!?\n]{0,30}\b(?:immediately|now|to fix|to activate|number|to renew|before|urgent)/i,
      /\b(?:renew\w*|subscription|extended warranty|antivirus|licence|license)\b[^.!?\n]{0,32}\b(?:expired|due|about to|ending|lapsed|pay|charge|auto[- ]?debit|renewal|amount)\b/i,
    ],
    label: {
      en: "Virus warning or renewal popup",
      hi: "वायरस चेतावनी या रिन्यूअल पॉपअप",
    },
    reply: {
      en: "Popups inside a browser cannot see your real files, so an urgent virus warning with a support number is worth doubting. Genuine security software works from the program you installed yourself, and a renewal is not announced by a full screen alert. Close the tab, check the subscription in the app itself, and never let anyone connect to your machine from such a call.",
      hi: "ब्राउजर का पॉपअप आपकी असली फाइलें नहीं देख सकता, इसलिए फरत चेतावनी और सहायता नंबर पर शक ठीक है। सच्चा सिक्योरिटी सॉफ्टवेयर आपके लगाए प्रोग्राम से चलता है, और रिन्यूअल पूरी स्क्रीन की चेतावनी से नहीं बताया जाता। टैब बंद करें, खुद ऐप में सब्सक्रिप्शन देखें, और ऐसे फोन पर मशीन कनेक्ट न होने दें।",
    },
    steps: {
      en: [
        "Close the tab instead of calling the number.",
        "Check the licence inside the installed program.",
        "Never allow remote access from a popup warning.",
      ],
      hi: [
        "नंबर मिलाने के बजाय टैब बंद करें।",
        "लगे प्रोग्राम में लाइसेंस देखें।",
        "पॉपअप से रिमोट पहुँच कभी न दें।",
      ],
    },
  },
  {
    id: "account-suspended-message",
    patterns: [
      /\b(?:account|ID|subscription|email|password|device|licence|license|storage)\b[^.!?\n]{0,38}\b(?:suspend\w*|block\w*|delet\w*|expir\w*|locked|restricted|paused|closed|cancelled|terminated)\b/i,
      /\b(?:unusual|new|someone|recent|attempted|suspicious|unknown|failed)\b[^.!?\n]{0,30}\b(?:login|sign ?in|activity|access|device|attempt|transaction)/i,
      /\b(?:voice ?message|voicemail|recharge|invoice|payment (?:failed|declined)|billed|transaction (?:declined|failed)|verify your identity|confirm your (?:account|password|identity)|update your payment)\b/i,
      /\b(?:iCloud|Apple ID|Google (?:account|storage|drive)|Microsoft (?:account|365)|outlook|gmail|storage (?:full|almost|limit)|OneDrive|Play Store)\b/i,
    ],
    label: {
      en: "Account suspended or invoice notice",
      hi: "खाता निलंबित या बिल सूचना",
    },
    reply: {
      en: "Providers do send these notices, so read what is asked rather than the warning colour. Nothing genuine needs you to confirm a password or a card through a link in a message. Open the account by typing the address you know and look at the alerts there. If the sign in attempt was real, change the password and switch on two step verification, and check active sessions.",
      hi: "ऐसी सूचनाएं वाकई आती हैं, इसलिए रंग देखने से पहले मांग पढ़ें। असली काम में संदेश के लिंक पर पासवर्ड या कार्ड की पुष्टि नहीं करवाई जाती। जाना-पहचाना पता टाइप कर खाता खोलें और वहां की चेतावनी देखें। साइन इन का प्रयास सच्चा रहा हो तो पासवर्ड बदलें, दो चरण पुष्टि चालू करें, और चलते सत्र जांचें।",
    },
    steps: {
      en: [
        "Sign in by typing the address yourself.",
        "Do not confirm a password through a message link.",
        "Change the password and check active sessions.",
      ],
      hi: [
        "खुद पता टाइप करके साइन इन करें।",
        "संदेश के लिंक पर पासवर्ड न दें।",
        "पासवर्ड बदलें और सक्रिय सत्र जांचें।",
      ],
    },
  },
  {
    id: "invoice-bank-change",
    patterns: [
      /\b(?:invoice|bill|proforma|quotation|estimate|challan|receipt|payment advice|due date|credit note)\b/i,
      /\b(?:bank (?:detail|account)|account (?:detail|number)|new account|changed (?:our )?(?:bank|account)|updated (?:bank|account|detail)|revised|UPI ID|pay via|NEFT|IMPS|RTGS|virtual account)\b[^.!?\n]{0,38}\b(?:changed|new|updated|different|verify|confirm|note|revised|now|use|please)/i,
      /\b(?:kindly|please|urgent|immediate|overdue|pending|reminder|attention|resend)\b[^.!?\n]{0,32}\b(?:payment|transfer|settle|remit|clear|advance|due)/i,
      /\b(?:attachment|attached|PDF|link|file|notice)\b[^.!?\n]{0,30}\b(?:invoice|payment|details|notice|dear (?:sir|madam)|click|open|scan|verify)/i,
    ],
    label: {
      en: "Invoice with changed bank details",
      hi: "बदले बैंक विवरण वाला बिल",
    },
    reply: {
      en: "A supplier changing bank details by email is one of the better known ways money goes somewhere else, so the new number needs confirming on a channel you already had. Call the office on the older contact, not the one in the mail. Tell your bank what happened quickly if a payment went out, and keep the mail unaltered as evidence. One call usually settles whether the change is real.",
      hi: "ईमेल से बैंक विवरण बदलकर बताना जानी-मानी तरकीब है कि पैसा कहीं और चला जाए, इसलिए नया नंबर अपने पुराने माध्यम से पुष्टि करना जरूरी है। भेजे संपर्क पर नहीं, पहले वाले नंबर पर दफ्तर को फोन करें। भुगतान गया हो तो तुरंत बैंक को बताएं, और ईमेल ज्यों का त्यों सबूत रखें। एक फोन से ही तय हो जाता है कि बदलाव सच्चा है या नहीं।",
    },
    steps: {
      en: [
        "Call the supplier on the contact you already had.",
        "Hold the payment until the number is confirmed.",
        "If paid, tell the bank at once and keep the mail.",
      ],
      hi: [
        "पुराने संपर्क पर आपूर्तिकर्ता को फोन करें।",
        "नंबर पुष्टि तक भुगतान रोकें।",
        "भुगतान हुआ तो तुरंत बैंक को बताएं, ईमेल रखें।",
      ],
    },
  },
  {
    id: "lost-phone-return-fee",
    patterns: [
      /\b(?:phone|mobile|handset|device|laptop|tab)\b[^.!?\n]{0,38}\b(?:lost|stolen|miss\w*|found|pick\w*ed up|recovered|tracked|trace\w*|located|switched off|switched on)\b/i,
      /\b(?:found|picked up|trace\w*|track\w*|recover\w*|locate|have your)\b[^.!?\n]{0,30}\b(?:your|the|my)\b(?:phone|mobile|device|handset|IMEI|laptop)\b/i,
      /\b(?:delivery|courier|send\w*|return\w*|handover|post\w*|shipped|bhaiya|boy)\b[^.!?\n]{0,32}\b(?:charge|fee|advance|COD|amount|pay|parcel|before|ticket)/i,
      /\b(?:IMEI|blocking|unblock\w*|police complaint|FIR|complaint number|unlock\w*)\b[^.!?\n]{0,32}\b(?:phone|mobile|need|pay|charge|verified|register|file|fee)/i,
    ],
    label: {
      en: "Lost phone found, pay to get it",
      hi: "खोया फोन मिला, देकर लें",
    },
    reply: {
      en: "People do hand back lost phones, so do not assume bad intent at once; a demand for a fee before the device is returned is the part to question. Genuine finders usually want a thank you, not an advance for courier or unlocking. Arrange to meet in a public place, or send someone with you. Report the loss to your network operator and block the IMEI through them.",
      hi: "लोग खोया फोन वापस भी करते हैं, इसलिए तुरंत बुरा न समझें; पर डिवाइस लौटने से पहले फीस की मांग सवाल मांगती है। सच्चा खोजता आमतौर पर शुक्रिया चाहता है, कूरियर या अनलॉक का एडवांस नहीं। सार्वजनिक जगह पर मिलने की व्यवस्था करें, या किसी को साथ भेजें। खोने की सूचना ऑपरेटर को दें और IMEI ब्लॉक कराएं।",
    },
    steps: {
      en: [
        "Do not pay an advance to receive your own phone.",
        "Meet in a public place, with someone along.",
        "Block the IMEI through your operator.",
      ],
      hi: [
        "अपना फोन पाने के लिए एडवांस न दें।",
        "सार्वजनिक जगह, किसी को साथ लेकर मिलें।",
        "ऑपरेटर से IMEI ब्लॉक कराएं।",
      ],
    },
  },
  {
    id: "travel-package-advance",
    patterns: [
      /\b(?:holiday|tour|package|trip|pilgrimage|yatra|group tour|picnic|cruise|booking|tour operator)\b[^.!?\n]{0,40}\b(?:advance|pay|deposit|full payment|discount|offer|fake|cancel\w*|refund|agent|token|deal|scheme|charge)/i,
      /\b(?:travel|tour|holiday|pilgrimage|package|yatra)\b[^.!?\n]{0,34}\b(?:agent|operator|company|agency|office|deal|offer|scheme|scheme|booking)/i,
      /\b(?:hotel|resort|flight|itinerary|visa|guide|accommodation|bus)\b[^.!?\n]{0,32}\b(?:book\w*|confirm\w*|paid|advance|refund|cancel|token|offer|available|included)/i,
      /\b(?:lottery|winner|free trip|won a|gift voucher|coupon|lucky draw)\b[^.!?\n]{0,30}\b(?:holiday|trip|package|travel|vacation|yatra|ticket|tour)/i,
    ],
    label: {
      en: "Travel package advance payment",
      hi: "ट्रैवल पैकेज की अग्रिम रकम",
    },
    reply: {
      en: "Travel agencies take advances too, so the question is what backs the booking. Ask for a registered firm name, a GST invoice, and the ticket or hotel confirmation in your own name, and check the operator independently before paying. A rate far below the usual is a reason for paperwork, not haste. Keep every payment receipt, since that is what you will need if the trip collapses.",
      hi: "ट्रैवल एजेंसियां भी एडवांस लेती हैं, सवाल यह है कि बुकिंग क्या सहारा देती है। पंजीकृत संस्था का नाम, GST बिल, और आपके नाम की टिकट या होटल पुष्टि मांगें, देने से पहले संस्था अलग से जांचें। आम से बहुत सस्ती दर जल्दबाजी नहीं, कागज मांगने की वजह है। हर रसीद संभालें, क्योंकि सफर टूटे तो यही काम आएगी।",
    },
    steps: {
      en: [
        "Ask for a GST invoice in your own name.",
        "Verify the firm before any transfer.",
        "Keep receipts for every payment you make.",
      ],
      hi: [
        "अपने नाम का GST बिल मांगें।",
        "किसी भी भेज से पहले संस्था जांचें।",
        "हर भुगतान की रसीद संभालकर रखें।",
      ],
    },
  },
  {
    id: "flight-refund-voucher",
    patterns: [
      /\b(?:flight|airport|airline|boarding|PNR|departure|web check[- ]?in|air ticket)\b/i,
      /\b(?:cancel\w*|reschedul\w*|delayed|diverted|overbooked|missed|grounded)\b[^.!?\n]{0,34}\b(?:flight|ticket|refund|voucher|compensation|credit|rebooking|segment|journey)|\b(?:flight|ticket|booking)\b[^.!?\n]{0,28}\b(?:cancel\w*|reschedul\w*|held|changed)/i,
      /\b(?:refund|voucher|credit|compensation|travel credit|wallet)\b[^.!?\n]{0,34}\b(?:link|form|fill|verify|OTP|bank|processing|amount|confirm|issued|claim|expiry)/i,
      /\b(?:airline|airport|DGCA|security|gate|seat allotment|web check ?in)\b[^.!?\n]{0,30}\b(?:link|message|OTP|verify|call|number|notice|fine|due)/i,
    ],
    label: {
      en: "Flight cancelled, claim refund link",
      hi: "फ्लाइट रद्द, रिफंड का लिंक",
    },
    reply: {
      en: "Cancellations happen and refunds are real, so confirm the message through the airline account you booked with instead of the link that arrived. Airline refunds go to the original payment or to a credit visible in that booking; they are not collected by filling a form sent on chat. Do not enter card or bank details there. If you booked through an agent, ask the agent, then verify on the airline side.",
      hi: "रद्द होना भी सच है और रिफंड भी, इसलिए भेजे लिंक पर नहीं, जिस खाते से बुकिंग की, वहीं से सूचना जांचें। एयरलाइन रिफंड मूल भुगतान पर या बुकिंग में दिखने वाले क्रेडिट में जाता है; चैट पर भेजे फॉर्म से नहीं लिया जाता। वहां कार्ड या बैंक विवरण न भरें। एजेंट से बुकिंग रही हो तो एजेंट से पूछें, फिर एयरलाइन पर जांचें।",
    },
    steps: {
      en: [
        "Check the status in your booking account.",
        "Do not fill refund forms sent on chat.",
        "Verify with the airline, not only the agent.",
      ],
      hi: [
        "अपनी बुकिंग में स्थिति देखें।",
        "चैट पर भेजे फॉर्म न भरें।",
        "सिर्फ एजेंट पर नहीं, एयरलाइन से जांचें।",
      ],
    },
  },
  {
    id: "train-ticket-agent",
    patterns: [
      /\b(?:IRCTC|train|railway|tatkal|waiting list|charting|berth|PNR|premium ticket|TQ|RAC|e[- ]?ticket)\b/i,
      /\b(?:agent|travel agent|counter|typist|web agent|middleman|someone)\b[^.!?\n]{0,34}\b(?:confirm\w*|guarantee\w*|sure|berth|waiting|tatkal|refund|PNR|cancel\w*|late|book\w*|charge|commission|cleared)/i,
      /\b(?:tatkal|waiting list|charting|prediction|confirmed berth|premium|cleared|cancellation)\b[^.!?\n]{0,32}\b(?:charge|fee|amount|pay|advance|guarantee\w*|sure|book|commission)/i,
      /\b(?:refund|PNR|waiting|cancelled|ticket)\b[^.!?\n]{0,32}\b(?:link|form|OTP|bank|verify|auto[- ]?debit|agent|pay|scan|UPI)/i,
    ],
    label: {
      en: "Train ticket agent promises a berth",
      hi: "टिकट एजेंट पक्की सीट कहे",
    },
    reply: {
      en: "Waiting lists do clear, so the promise is not the odd part; the extra charge outside the official channel is. Tickets, cancellations, and refunds run through your own account, and the refund goes to the linked bank account automatically. Ask for the counter receipt if you must use an agent, and check the PNR yourself in the official app. Nobody can sell a confirmed berth before charting.",
      hi: "वेटिंग लिस्ट हटती भी है, इसलिए वादा अजीब नहीं, उसके नाम पर आधिकारिक माध्यम से बाहर वसूली अजीब है। टिकट, रद्दीकरण और रिफंड आपके अपने खाते से चलते हैं, और पैसा जुड़े बैंक खाते में अपने आप आता है। एजेंट से लेना हो तो काउंटर रसीद मांगें, और PNR खुद आधिकारिक ऐप में देखें। चार्टिंग से पहले पक्की सीट कोई नहीं बेच सकता।",
    },
    steps: {
      en: [
        "Book and cancel through your own account.",
        "Ask for the counter receipt from an agent.",
        "Check the PNR in the official app yourself.",
      ],
      hi: [
        "बुकिंग और रद्दी अपने खाते से करें।",
        "एजेंट से काउंटर रसीद मांगें।",
        "PNR खुद आधिकारिक ऐप में देखें।",
      ],
    },
  },
  {
    id: "visa-processing-fee",
    patterns: [
      /\b(?:visa|embassy|consulate|VFS|TLS|visa fee|stamping|interview slot|appointment|high commission)\b/i,
      /\b(?:visa|embassy|consulate|application|file|approval|refusal|stamp|slot)\b[^.!?\n]{0,36}\b(?:fee|charge|advance|pay|express|speed|guarantee\w*|sure|approved|rejected|urgent|agent|money|cash|bribe|liaison)/i,
      /\b(?:guarantee\w*|sure|confirmed|early|fast)\b[^.!?\n]{0,28}\b(?:visa|approval|stamp|refusal|slot|appointment|interview|file)\b/i,
      /\b(?:embassy|consulate|VFS|high commission|visa (?:center|centre)|appointment)\b[^.!?\n]{0,32}\b(?:call|message|email|link|form|OTP|payment|agent|charge|refund|advance)/i,
    ],
    label: {
      en: "Visa fee or assured approval",
      hi: "वीजा फीस या पक्का मंजूरी",
    },
    reply: {
      en: "Visa fees are genuine and non refundable, which is why agents ask for them; the official portal, however, shows the exact amount and the payment channel. A promise of assured approval or a skip-the-queue slot deserves caution, since the decision is not the agent's to sell. Pay on the portal you reach yourself, keep the reference, and never pay to a personal account.",
      hi: "वीजा की फीस सच्ची और गैर-वापसी होती है, इसी लिए एजेंट उसे लेकर आते हैं; पर आधिकारिक पोर्टल पर रकम और भुगतान का माध्यम स्पष्ट दिखता है। पक्की मंजूरी या कतार टालने वाले स्लॉट का वादा सावधानी मांगता है, क्योंकि फैसला एजेंट का बिकने वाला नहीं है। भुगतान अपने खोजे पोर्टल पर करें, संदर्भ रखें, निजी खाते में कभी न डालें।",
    },
    steps: {
      en: [
        "Check the fee on the official portal yourself.",
        "Keep the payment reference and application number.",
        "Do not pay a personal account for a slot.",
      ],
      hi: [
        "फीस खुद आधिकारिक पोर्टल पर देखें।",
        "भुगतान संदर्भ और आवेदन संख्या रखें।",
        "स्लॉट के लिए निजी खाते में न डालें।",
      ],
    },
  },
  {
    id: "study-abroad-agent",
    patterns: [
      /\b(?:abroad|overseas|foreign (?:university|college|course|studies|institute)|student visa|university|college|degree|diploma|scholarship|IELTS|TOEFL|entrance exam|campus|admission letter|overseas study)\b/i,
      /\b(?:admission|university|college|course|degree|diploma|scholarship|agent|consultant|counselor|seat)\b[^.!?\n]{0,38}\b(?:fee|advance|deposit|pay|seat|guarantee\w*|sure|offer|letter|approval|quota|capitation|donation|block account|security)/i,
      /\b(?:NAAC|UGC|accredit\w+|recognis\w*|recogniz\w*|approval|WES|equivalence|deemed|distance course|fake degree|bonafide|transcript|marksheet)\b/i,
      /\b(?:seat|admission|offer letter|degree|transcript|marksheet|bonafide)\b[^.!?\n]{0,32}\b(?:agent|consultant|fee|charge|advance|guarantee\w*|send|courier|verify|attest|stamp)/i,
    ],
    label: {
      en: "Admission seat bought through an agent",
      hi: "एजेंट से खरीदी सीट",
    },
    reply: {
      en: "Agents handle admission work legitimately, so judge the deal on paperwork: a written offer from the university, a fee payable to the institution, not a person. Seats sold for a donation, degrees issued without attendance, and quick attestations usually surface later as problems in jobs or visas. Check the university recognition on the official list you find yourself.",
      hi: "एजेंट प्रवेश का काम देखते हैं, इसलिए सौदा कागज पर जांचें: विश्वविद्यालय का लिखित प्रस्ताव, और संस्था को जाने वाली फीस, व्यक्ति को नहीं। दान पर मिली सीट, बिना उपस्थिति दिया डिग्री, और जल्दी सत्यपन बाद में नौकरी या वीजा में दिक्कत बनते हैं। मान्यता की सूची खुद खोजकर देखें, देने से पहले संस्था से सीधे पूछें।",
    },
    steps: {
      en: [
        "Get the offer in writing from the university.",
        "Verify recognition on the official list.",
        "Pay the institution, never an individual.",
      ],
      hi: [
        "विश्वविद्यालय से लिखित प्रस्ताव लें।",
        "मान्यता आधिकारिक सूची पर जांचें।",
        "भुगतान संस्था को करें, व्यक्ति को नहीं।",
      ],
    },
  },
  {
    id: "wedding-vendor-advance",
    patterns: [
      /\b(?:wedding|shaadi|reception|engagement|mandap|venue|caterer|catering|decorator|photographer|DJ|band|makeup|hall|tent|invitation|card printer|florist|dhol)\b/i,
      /\b(?:advance|full payment|booking amount|part payment|balance|token|half)\b[^.!?\n]{0,32}\b(?:vendor|hall|caterer|photographer|decorator|before|for the|date|booking|pay|send|transfer|hold|lock)\b/i,
      /\b(?:date|slot|booking|package|quotation|estimate|rate|function)\b[^.!?\n]{0,30}\b(?:advance|lock|hold|pay|amount|half|full|last minute|discount|offer|gone|filled)/i,
      /\b(?:vendor|hall|caterer|photographer|decorator|agent|booker|owner)\b[^.!?\n]{0,34}\b(?:not respond\w*|disappear\w*|miss\w*|running|fraud|cheat|refuse\w*|denied|no show|cancel\w*|extra charge|demand|more money)/i,
    ],
    label: {
      en: "Wedding vendor advance trouble",
      hi: "शादी के वेंडर की एडवांस दिक्कत",
    },
    reply: {
      en: "Vendors hold dates for advances, so the risk is in how the deal is written. Get a quotation on a letterhead with the items, timings, total, and refund terms, and pay against a receipt through a traceable channel. Someone who refuses paper, or asks for a second payment close to the date, deserves caution. If the vendor has gone quiet, send a written notice and keep the chats and receipts together.",
      hi: "वेंडर तारीख पक्की करने के लिए एडवांस लेते हैं, जोखिम लिखावट में है। लेटरहेड पर सामान, समय, कुल रकम और वापसी की शर्त वाला अनुबंध लें, और रसीद पर, पहचानने योग्य माध्यम से दें। कागज देने से इनकार करें, या तारीख के पास दूसरी कিস्त मांगे, उस पर सावधानी जरूरी है। वेंडर चुप हो जाए तो लिखित सूचना भेजें, चैट और रसीद साथ रखें।",
    },
    steps: {
      en: [
        "Take a written quote with refund terms.",
        "Pay by a traceable channel against a receipt.",
        "Send a written notice if the vendor goes quiet.",
      ],
      hi: [
        "वापसी शर्त के साथ लिखित अनुबंध लें।",
        "रसीद पर, पहचानने योग्य माध्यम से दें।",
        "चुप हुए वेंडर को लिखित सूचना भेजें।",
      ],
    },
  },
  {
    id: "typing-job-deposit",
    patterns: [
      /\b(?:typing|data[- ]entry|copy[- ]paste|captcha|form fill\w*|content)\b[^.!?\n]{0,36}\b(?:work|job|task|income|Earn|per ?day|daily|work from home)\b/i,
      /\b(?:work from home|wfh|part[- ]?time|online work|side hustle)\b[^.!?\n]{0,36}\b(?:earn|income|₹|rs|daily|payout|join)\b/i,
      /\b(?:security|refundable|registration|membership|activation)\b[^.!?\n]{0,24}\b(?:deposit|amount|fee)\b/i,
    ],
    featured: true,
    label: {
      en: "Work-from-home typing jobs",
      hi: "घर बैठे टाइपिंग का काम",
    },
    reply: {
      en: "Typing and data-entry work advertised in chats is a widely reported starting point for a task-rig scheme. The shape is familiar: easy daily earnings are shown, small payouts arrive on time, then a security deposit, a training charge, or a bonus task appears, and larger money gets locked until you recruit or pay more.",
      hi: "चैट में मिलने वाला टाइपिंग या डेटा-एंट्री का काम, टास्क वाले जाल की शुरुआत की बार-बार देखी गई शक्ल है। ढर्रा पहचाना जाता है: रोज़ के आसान कमाई के नतीजे दिखए जाते हैं, छोटे भुगतान समय पर आते हैं, फिर सिक्योरिटी डिपॉज़िट, ट्रेनिंग चार्ज या बोनस टास्क की एंट्री होती है, और पैसा तब तक फंसा रहता है जब तक और पैसा या लोगों की भरती न हो।",
    },
    steps: {
      en: [
        "Never pay a deposit to keep online work.",
        "Check the company on its own hiring page.",
        "Stop top-ups and report with screenshots saved.",
      ],
      hi: [
        "काम बचाने के लिए कभी डिपॉज़िट न दें।",
        "कंपनी की भर्ती पेज पर खुद जांचें।",
        "और पैसा डालना रोकें, स्क्रीनशॉट के साथ शिकायत करें।",
      ],
    },
  },
  {
    id: "money-mule-job",
    patterns: [
      /\b(?:receive|received|got)\b[^.!?\n]{0,30}\b(?:money|amount|fund\w*)\b[^.!?\n]{0,34}\b(?:transfer|send|forward|convert|withdraw)\b/i,
      /\b(?:transfer|forward|send)\b[^.!?\n]{0,30}\b(?:the|that|this)\b[^.!?\n]{0,24}\b(?:keep|retain|commission|cut|%|percent)\b/i,
      /\b(?:commission|cut|profit share)\b[^.!?\n]{0,30}\b(?:bank|account|upi|your)\b/i,
    ],
    featured: true,
    label: {
      en: "Use your account to move money for a cut",
      hi: "कमीशन के लिए खाता उधार देना",
    },
    reply: {
      en: "Being paid to let money pass through your account is a pattern worth taking seriously even when it is dressed as a job. Funds that arrive and leave quickly through personal accounts are widely associated with laundering and fraud proceeds, and the account holder becomes the first name police or the bank see, not the person who arranged it. A genuine payment business uses licensed companies, not private UPI ids.",
      hi: "अपने खाते से पैसा गुज़ारने के लिए मिलने वाला भुगतान, नौकरी का भेष पहने हुए हो तो भी, जांचने लायक बात है। निजी खातों में तेज़ी से आना-जाना वाला पैसा, अवैध लेन-देन और धोखाधड़ी की रकम से जोड़कर देखा जाता है, और पुलिस या बैंक को सबसे पहले खाताधारक का ही नाम दिखता है, व्यवस्था करने वाला नहीं। असली भुगतान का कारोबार लाइसेंस वाली कंपनियों से चलता है, निजी UPI ID से नहीं।",
    },
    steps: {
      en: [
        "Decline any offer to route money through your account.",
        "Do not accept unexplained credits or cash from strangers.",
        "If used already, tell your bank and keep the chats.",
      ],
      hi: [
        "खाते से पैसा गुज़ारने का प्रस्ताव सीधे मना करें।",
        "अनजान क्रेडिट या अजनबी से नकद न लें।",
        "बन गया हो तो बैंक को बताएं, चैट सुरक्षित रखें।",
      ],
    },
  },
  {
    id: "electricity-duplicate-bill",
    patterns: [
      /\b(?:electricity|bijli|power|grid|meter|meters?|department|board)\b[^.!?\n]{0,40}\b(?:inspect|reading|duplicate|again|penalty|arrears|complain|deposit|pay)\b/i,
      /\bmeter\b[^.!?\n]{0,34}\b(?:inspect|check|seal|replace|tamper|fine|reading)\b/i,
      /\bbill\b[^.!?\n]{0,30}\b(?:double|again|pending|untouched|default\w*|notice)\b/i,
    ],
    label: {
      en: "Electricity bill or meter inspection visit",
      hi: "बिजली बिल या मीटर जांच की कॉल",
    },
    reply: {
      en: "Board staff do visit and read meters, so a knock or call about one sounds ordinary, which is exactly why the pattern works. Demands to pay a duplicate bill, a tampering fine, or an inspection deposit on the spot, through a QR or a personal id, are widely reported; the board's own bill in your app shows the true dues, and genuine penalties come as written notices.",
      hi: "बोर्ड के लोग पड़ताल और मीटर रीडिंग के लिए आते हैं, इसलिए ऐसी कॉल या दस्तक सामान्य लगना स्वाभाविक है, और इसी कारण यह तरीका चल जाता है। दुबारा बिल, तोड़-फोड़ का जुर्माना या जांच की जमा मौके पर, QR या निजी ID पर देने की मांग बार-बार देखी गई है; आपके ऐप में बोर्ड का बिल सच में देय राशि दिखाता है, और असली जुर्माना लिखित नोटिस से आता है। कर्मचारी का परिचय मांगें, समय लिख लें, और उपभोक्ता संख्या की स्थिति खुद जांचें।",
    },
    steps: {
      en: [
        "Check dues against your own bill in the app.",
        "Ask for written identity proof from any visitor.",
        "Pay only through the channel printed on your bill.",
      ],
      hi: [
        "देय राशि अपने ऐप के बिल से मिलाकर देखें।",
        "हर आने वाले से लिखित परिचय मांगें।",
        "भुगतान सिर्फ बिल पर छपी रीत से करें।",
      ],
    },
  },
  {
    id: "gas-cylinder-offer",
    patterns: [
      /\b(?:gas|cylinder|lpg|subsid\w+|connection)\b[^.!?\n]{0,40}\b(?:free|offer|transfer|verif\w+|due|fee|subscription|renew\w+|block|bonus)\b/i,
      /\b(?:cylinder|gas)\b[^.!?\n]{0,30}\b(?:booking|delivery|agency|operator|officer)\b/i,
      /\bsubscri\w+\b[^.!?\n]{0,30}\b(?:gas|cylinder|connection)\b/i,
    ],
    label: {
      en: "Gas agency offers and verification calls",
      hi: "गैस एजेंसी के लालच और सत्यापन के फोन",
    },
    reply: {
      en: "Calls about free cylinders, subscription transfer, or urgent KYC for a gas connection are widely reported, and they often ask for an OTP, a small deposit, or an app that will speed things up. Gas bookings and subsidy status live in the distributor's own app or website that you reach yourself, and agency staff confirm bookings rather than demanding money before delivery.",
      hi: "मुफ्त सिलेंडर, सब्सक्रिप्शन ट्रांसफर, या गैस कनेक्शन के ज़रूरी KYC के नाम पर आने वाले फोन बार-बार देखे गए हैं, और इनमें अक्सर OTP, छोटी जमा, या काम तेज़ करने वाले ऐप की बात होती है। गैस बुकिंग और सब्सिडी की स्थिति वितरक के अपने ऐप या वेबसाइट में होती है, जहां आप खुद जाते हैं, और एजेंसी का स्टाफ बुकिंग की पुष्टि करता है, डिलवरी से पहले पैसा मांगता नहीं।",
    },
    steps: {
      en: [
        "Check bookings and subsidy in the distributor's app.",
        "Never hand an OTP or deposit to a doorstep caller.",
        "Match any cash payment against your booking record.",
      ],
      hi: [
        "बुकिंग और सब्सिडी वितरक के ऐप में जांचें।",
        "घर आने वाले को OTP या जमा राशि न दें।",
        "नकद देते समय बुकिंग रिकॉर्ड से मिलान करें।",
      ],
    },
  },
  {
    id: "doorstep-utility-collection",
    patterns: [
      /\b(?:water|property tax|municipal|ward|collector|billing|assessment)\b[^.!?\n]{0,40}\b(?:visit|came|collect\w+|pay|due|cash|receipt|seal|penalty)\b/i,
      /\bcollector\b[^.!?\n]{0,30}\b(?:cash|payment|receipt|token|today|door)\b/i,
      /\b(?:door[- ]to[- ]door|home visit|came to (?:my|our) (?:house|door))\b/i,
    ],
    label: {
      en: "Door-to-door utility or tax collection",
      hi: "घर-घर पानी बिल या टैक्स की वसूली",
    },
    reply: {
      en: "Municipal collectors do exist, so a visit about water bills or property tax needs checking, not automatic doubt or automatic payment. Widely reported trouble starts when the amount must be paid in cash today, the receipt is handwritten, or a token or QR is scanned on your phone to settle it.",
      hi: "नगर निकाय के वसूली कर्मी सच में होते हैं, इसलिए पानी बिल या संपत्ति कर की विजिट पर अंधा भरोसा भी नहीं और अविश्वास भी नहीं, जांच चाहिए। दिक्कत तब शुरू होती है, जैसा बार-बार रिपोर्ट हुआ है, जब रकम आज नकद देनी हो, पावती हाथ से लिखी हो, या आपके फोन से टोकन या QR स्कैन करवाकर भुगतान लिया जाए। असेसमेंट नंबर मांगें, परिचय पत्र की फोटो लें, और किसी नगर पोर्टल या वार्ड कार्यालय से देय राशि जांचे बिना पैसा न दें।",
    },
    steps: {
      en: [
        "Note the assessment number and identity card.",
        "Verify dues on the municipal portal or ward office.",
        "Pay at the counter if the visit cannot wait.",
      ],
      hi: [
        "असेसमेंट नंबर और परिचय पत्र का नोट लें।",
        "देय राशि नगर पोर्टल या वार्ड कार्यालय से जांचें।",
        "विजिट रुक न सके तो काउंटर पर जमा करें।",
      ],
    },
  },
  {
    id: "insurance-renewal-call",
    patterns: [
      /\b(?:insurance|policy|premium|renewal|renew|claims?|licence|license|rc|vehicle|two[- ]wheeler|car)\b[^.!?\n]{0,40}\b(?:expir\w+|due|lapsed|renew|penalty|quote|immediately|today|cancel\w*)\b/i,
      /\b(?:policy|premium)\b[^.!?\n]{0,30}\b(?:payment|pay|link|whatsapp|offer|discount)\b/i,
      /\b(?:third party|comprehensive)\b[^.!?\n]{0,30}\b(?:due|over|must|pay)\b/i,
    ],
    featured: true,
    label: {
      en: "Insurance renewal or lapse pressure",
      hi: "बीमा नवीनीकरण या समाप्ति का दबाव",
    },
    reply: {
      en: "Renewal reminders are real, so the caller's urgency about a lapsing policy or a fine needs one careful step: confirm the policy exists where you bought it. A payment link or QR sent in a chat, a premium demanded for cash pickup, or an agent asking for your card details to finish the renewal quickly are all widely reported weak points.",
      hi: "नवीनीकरण की याद पत्र सच में आते हैं, इसलिए समाप्ति या जुर्माने की जल्दी दिलाने वाले फोन पर एक सावधानी का कदम जरूरी है: पहले यह पुष्टि करें कि बीमा-पॉलिसी उसी जगह दर्ज है जहां से आपने खरीदी थी। चैट में भेजा गया पेमेंट लिंक या QR, नकद देकर प्रीमियम लेना, या तुरंत नवीनीकरण के बहाने कार्ड की जानकारी मांगना — ये सब बार-बार देखी गई कमजोर कड़ियां हैं।",
    },
    steps: {
      en: [
        "Check the expiry in your own policy document.",
        "Pay renewal only through the insurer's own app.",
        "Ask for a receipt with the policy number first.",
      ],
      hi: [
        "समाप्ति की तारीख अपने पॉलिसी दस्तावेज़ में देखें।",
        "नवीनीकरण सिर्फ बीमा कंपनी के ऐप से करें।",
        "पहले पॉलिसी नंबर वाली रसीद मांगें।",
      ],
    },
  },
  {
    id: "coaching-fee-refund",
    patterns: [
      /\b(?:coaching|institute|classes|tuition|course|academy|university|college)\b[^.!?\n]{0,40}\b(?:refund\w*|return\w*|reimburs\w+|fees? back)\b/i,
      /\brefund\w*\b[^.!?\n]{0,34}\b(?:fee|fees|tuition|admission|scholarship|exam)\b/i,
      /\b(?:education|student|loan)\b[^.!?\n]{0,34}\b(?:waiver|exemption|refund\w*|relief|due|claim)\b/i,
    ],
    label: {
      en: "Coaching or education fee refund",
      hi: "कोचिंग या पढ़ाई की फीस का रिफंड",
    },
    reply: {
      en: "Refund drives for old coaching fees, exam payments, or scholarship dues are a widely reported pattern, often starting with a form, a group invite, and a small processing charge that turns out not to be small. Real institutional refunds follow the institute's own notice, use the original payment route, and never need your PIN or a deposit for releasing them.",
      hi: "पुरानी कोचिंग फीस, परीक्षा शुल्क या स्कॉलरशिप बकाया के रिफंड के नाम पर चलने वाले अभियान बार-बार देखे गए हैं; शुरुआत फॉर्म, ग्रुप में जोड़ने और मामूली प्रोसेसिंग चार्ज से होती है, जो आगे मामूली नहीं रहता। असली संस्था का रिफंड संस्था की अपनी सूचना के अनुसार चलता है, उसी भुगतान माध्यम से वापस आता है, और उसे जारी करने के लिए न PIN चाहिए न जमा।",
    },
    steps: {
      en: [
        "Check the refund notice on the institute's own site.",
        "Pay no processing charge to receive a refund.",
        "Ask your bank to trace the original payment route.",
      ],
      hi: [
        "रिफंड की सूचना संस्था की अपनी साइट पर देखें।",
        "रिफंड पाने के लिए प्रोसेसिंग शुल्क न दें।",
        "मूल भुगतान का रास्ता बैंक से पूछें।",
      ],
    },
  },
  {
    id: "romance-investment-lure",
    patterns: [
      /\b(?:met (?:him|her|someone|you)|online (?:friend|girlfriend|boyfriend|match)|dating|girlfriend|boyfriend|partner|relationship|proposing|marriage|love)\b[^.!?\n]{0,44}\b(?:invest\w*|trading|profit|platform|money|earn\w*|returns?|scheme|crypto|business|app|rate)\b/i,
      /\b(?:invest\w*|trading|platform|exchange|group|mentor|tips|profit)\b[^.!?\n]{0,38}\b(?:guided|taught|showed|screen|demo|my (?:profit|balance|earnings)|locked|margin)\b/i,
      /\b(?:margin|tax|unlock fee|slab|verification deposit|security deposit)\b[^.!?\n]{0,32}\b(?:to (?:withdraw|release|cash out)|before (?:the )?(?:withdrawal|payout|release)|for withdrawal|required)\b/i,
      /\b(?:profit|gain|return|growth|earning)\b[^.!?\n]{0,30}\b(?:screen|screenshot|shown|daily|confirmed|see my|my)\b/i,
    ],
    label: {
      en: "Romance that turns into investing",
      hi: "मोहब्बत से निवेश तक",
    },
    reply: {
      en: "A bond built online can be genuine, so the caution belongs on the investing part, not on the person you like. A platform that shows your profit but needs fresh money to release it is the shape reported in romance-linked investment losses. Stop adding money. Ask for the exchange name and registration, screenshot everything, and talk to someone who can look at it with you.",
      hi: "ऑनलाइन बना बंधन सच्चा हो सकता है, इसलिए सावधानी निवेश वाले हिस्से पर चाहिए, पसंद किए व्यक्ति पर नहीं। जहां आपका मुनाफा दिखाया जाए पर छोड़ने के लिए नया पैसा मांगा जाए, वह भाव-भरोसे से जुड़े निवेश नुकसान की बताई गई शक्ल है। आगे पैसा न डालें। एक्सचेंज का नाम और पंजीकरण पूछें, सबका स्क्रीनशॉट लें, और किसी भरोसे वाले के साथ बैठकर देखें।",
    },
    steps: {
      en: [
        "Send no more money to release a profit.",
        "Note the platform name and check its registration.",
        "Keep chats and receipts and show them to someone you trust.",
      ],
      hi: [
        "मुनाफा छोड़ने के लिए आगे पैसा न भेजें।",
        "प्लेटफॉर्म का नाम लें, पंजीकरण जांचें।",
        "चैट और रसीद संभालकर भरोसे वाले को दिखाएं।",
      ],
    },
  },
  {
    id: "nri-remittance-pressure",
    patterns: [
      /\b(?:NRI|abroad|from (?:Dubai|UAE|US|USA|UK|Canada|Australia|Gulf|Saudi|Qatar|Singapore|Kuwait|Oman)|outside India|remittance|foreign (?:exchange|account|transfer))\b/i,
      /\b(?:rate|exchange|remittance|transfer|send|wire|Western Union|MoneyGram|Ria|SWIFT|account|dollars|dirham)\b[^.!?\n]{0,38}\b(?:better|higher|special|urgent|today|now|discount|bonus|below|faster|same day|cash|personal|my friend|my contact)/i,
      /\b(?:Western Union|MoneyGram|Ria|wire|transfer|USD|AED|GBP|EUR|dollar)\b[^.!?\n]{0,34}\b(?:urgent|emergency|send\w*|need|must|right now|immediately|today|tonight|fastest)/i,
      /\b(?:customs?|duty|clearance|tax|fee|charge)\b[^.!?\n]{0,30}\b(?:on the (?:transfer|amount|remit)|before release|to receive|to get|to collect|first|before it)/i,
    ],
    label: {
      en: "Urgent money transfer abroad",
      hi: "बाहर भेजने के लिए फुरती रकम",
    },
    reply: {
      en: "Urgency is the pressure that makes an unusual transfer route look acceptable, so slow the request down. A better rate through a personal contact, or money to collect a remittance, is how transfers go missing without any bank to complain to. Ask for the reason in writing and confirm it with the person on a number you already have. Genuine emergencies survive a day of checking.",
      hi: "फुर्ती उस दबाव का नाम है जिसमें असामान्य रास्ता भी ठीक लगने लगता है, इसलिए मांग की रफ्तार धीमी करें। निजी संपर्क से बेहतर रेट, या भेजी रकम पाने के लिए पहले देने वाली बात, ऐसे ही ट्रांसफर गायब होते हैं जिस पर शिकायत का बैंक नहीं बचता। कारण लिखित में मांगें, और पहले से जाने नंबर पर व्यक्ति से पुष्टि करें। सच्ची मजबूरी एक दिन की जांच झेल जाती है।",
    },
    steps: {
      en: [
        "Confirm the request on a contact you already had.",
        "Use banks or licensed channels, not a personal contact.",
        "Ask what changes if the transfer waits one day.",
      ],
      hi: [
        "अपने पुराने संपर्क पर मांग की पुष्टि करें।",
        "बैंक या लाइसेंस वाले माध्यम से भेजें, निजी संपर्क से नहीं।",
        "पूछें एक दिन रुकने से क्या बदलता है।",
      ],
    },
  },
  {
    id: "rental-deposit-loss",
    patterns: [
      /\b(?:flat|apartment|house|PG|paying guest|room|broker|landlord|owner|society|tenant|lease|rent agreement|notice period)\b/i,
      /\b(?:deposit|security amount|advance|token|rent for (?:one|two|three)|first month)\b[^.!?\n]{0,36}\b(?:send|pay|transfer|UPI|before|urgent|refund|refus\w*|took|lost|to the owner|to the broker)/i,
      /\b(?:visit|see the (?:flat|room|property|site)|lock in|hold|shortlist|allot\w*)\b[^.!?\n]{0,32}\b(?:deposit|advance|money|pay|token|amount|charges)/i,
      /\b(?:broker|agent|owner|landlord|builder|middleman|pager wala)\b[^.!?\n]{0,36}\b(?:not answering|disappear\w*|took|refuse\w*|denied|another|different account|no agreement|without (?:an )?agreement|running away|gone)/i,
    ],
    label: {
      en: "Flat or PG deposit demand",
      hi: "फ्लैट या PG की जमा मांग",
    },
    reply: {
      en: "Deposits are normal in rentals, so protect yours with paper rather than refusing to pay at all. Do not send an advance before seeing the place, and never to an account that does not match the owner. Take an agreement, photographs of the meter and the room, and a receipt for every amount. If a broker is pushing for speed, that is the point at which checking pays.",
      hi: "किराए में जमा आम बात है, इसलिए कागज से सुरक्षित करें, देने से इनकार करके नहीं। जगह देखे बिना एडवांस न भेजें, और ऐसे खाते में कभी नहीं जो मकान मालिक का न मिले। अनुबंध, बिजली मीटर और कमरे की तस्वीर, और हर रकम की रसीद लें। दलाल जल्दबाजी कराए तो समझ लें कि जांच वहीं काम आएगी।",
    },
    steps: {
      en: [
        "See the property before any money moves.",
        "Get the agreement, a receipt, and photographs.",
        "Match the account name to the owner before paying.",
      ],
      hi: [
        "पैसा जाने से पहले जगह देख लें।",
        "अनुबंध, रसीद और तस्वीरें संभालें।",
        "खाते का नाम मकान मालिक से मिलाएं।",
      ],
    },
  },
  {
    id: "elder-targeted-calls",
    patterns: [
      /\b(?:father|mother|parents|papa|mummy|grandfather|grandmother|dadi|dadaji|uncle|aunty|senior citizen|elderly|old age|my (?:mother|father|grandparent))\b[^.!?\n]{0,44}\b(?:call\w*|scared|worried|paid|transferred|confused|alone|panicked|withdrew|taken|did not (?:tell|know)|signed)\b/i,
      /\b(?:home alone|alone at (?:home|the house)|no one (?:is )?(?:home|around|with)|children (?:are )?(?:away|abroad|outside|busy))\b/i,
      /\b(?:went to|at|reached|standing at)\b[^.!?\n]{0,18}\b(?:the )?ATM\b|\b(?:withdraw\w*|collected|deposited|handed|paid|transferred)\b[^.!?\n]{0,30}\b(?:cash|money|amount|note|fee|limit)\b/i,
      /\b(?:power of attorney|locker|nominee|will|property|pension|bank office|medical|hospital)\b[^.!?\n]{0,34}\b(?:sign|paper|fee|advance|urgent|need|transfer|send|collect|come)\b/i,
    ],
    label: {
      en: "Elder parent pressured on a call",
      hi: "फोन से घबराए बुजुर्ग",
    },
    reply: {
      en: "Callers pick people who are alone and who answer politely, so an elder parent's frightened account deserves patience rather than blame. Ask what was said, what was sent, and when, and check the accounts together. Tell them a bank, a court, and the police do not collect money or codes over a call, and that calling you first is always allowed. Set up one number they keep.",
      hi: "फोन करने वाले अकेले और विनम्र लोगों को चुनते हैं, इसलिए बुजुर्ग माता-पिता का डरा हुआ बयान झिड़की नहीं, धैर्य मांगता है। पूछें क्या कहा, क्या भेजा, कब; और खाते साथ बैठकर देखें। बताएं कि बैंक, अदालत या पुलिस फोन पर पैसा या कोड लेने नहीं आते, और पहले आपको फोन करना हमेशा ठीक है। एक अपना नंबर उनके पास रखवा लें।",
    },
    steps: {
      en: [
        "Check accounts and recent withdrawals together.",
        "Repeat that no office collects cash on a call.",
        "Keep one family number saved for such calls.",
      ],
      hi: [
        "खाते और निकासी साथ बैठकर देखें।",
        "दोहराएं कि फोन पर पैसा कोई कार्यालय नहीं लेता।",
        "ऐसे समय के लिए एक पारिवारिक नंबर सहेजें।",
      ],
    },
  },
  {
    id: "teen-online-stranger",
    patterns: [
      /\b(?:child|kids|kid|son|daughter|teen|student|minor|school|class|boys?|girls?)\b[^.!?\n]{0,40}\b(?:online|chat|Insta|Instagram|snap|Snapchat|Telegram|Discord|game|DM|message|stranger|someone|profile|video|photos|added|follow|calls)\b/i,
      /\b(?:send\w*|share\w*|ask\w*|request\w*|demand\w*|want|forcing)\b[^.!?\n]{0,32}\b(?:photo|picture|video|selfie|private|unclothed|my (?:photo|body)|nude)\b/i,
      /\b(?:older (?:boy|boyfriend|man|person|friend)|someone (?:met|talking|chatting)|online friend|stranger|fake profile|fake id|catfish|age (?:shown|is different))\b/i,
      /\b(?:secret|do not tell|don'?t tell|delete (?:the )?(?:chat|messages|history)|block (?:me|him|her)|tell no one|no one should know)\b[^.!?\n]{0,32}\b(?:your|about|it|chat|them|anyone|us|family)?/i,
    ],
    label: {
      en: "Stranger messaging your child",
      hi: "बच्चे को अनजान का संदेश",
    },
    reply: {
      en: "Grooming usually starts with attention and secrecy, not with a demand, so a request for photos or a rule about not telling family is the signal to act on. Stay calm and listen before you take the phone away; the child needs to be able to talk again. Keep the chats as they are, do not delete them, and report to the platform. For help in India, call 1930 and keep the evidence for the police.",
      hi: "बच्चों को फंसाना प्रायः ध्यान और छिपाहट से शुरू होता है, मांग से नहीं; इसलिए फोटो की बात या परिवार को न बताने की शर्त संकेत है कि अब कार्रवाई चाहिए। फोन छीनने से पहले शांत रहकर सुनें, बच्चे को दोबारा बात करने का मौका चाहिए। चैट वैसी ही रखें, न मिटाएं, और प्लेटफॉर्म पर रिपोर्ट करें। भारत में 1930 पर सूचना दें, और पुलिस के लिए सबूत संभालें।",
    },
    steps: {
      en: [
        "Listen without blaming before you take any device.",
        "Keep the chats as evidence and report the profile.",
        "Call 1930 and file a police complaint with proof.",
      ],
      hi: [
        "डिवाइस लेने से पहले बिना दोष दिए सुनें।",
        "चैट सबूत रखें, प्रोफाइल रिपोर्ट करें।",
        "1930 पर सूचना दें, पुलिस में सबूत के साथ दें।",
      ],
    },
  },
  {
    id: "kids-game-spending",
    patterns: [
      /\b(?:game|play store|UC|diamond|skin|top ?up|recharge|subscription|in[- ]app|app store|wallet|credits?)\b[^.!?\n]{0,38}\b(?:spent|deduct\w*|charged|purchas\w*|bought|transactions?|unauthoriz\w*|without (?:my )?(?:know|asking)|linked card|money)/i,
      /\b(?:child|kid|son|daughter|minor|school going|teen)\b[^.!?\n]{0,36}\b(?:spent|paid|buy\w*|game|UC|money|card|recharge|purchases?|top ?up|install|clicked)\b/i,
      /\b(?:refund|charge ?back|dispute|reversal|get back|unauthoriz\w+|complaint)\b[^.!?\n]{0,34}\b(?:transaction|purchase|charge|amount|Play Store|App Store|game|bank|card)\b/i,
      /\b(?:linked card|saved card|auto[- ]?debit|family plan|spend limit|PIN (?:set|shared|saved)|password saved|credit card)\b/i,
    ],
    label: {
      en: "Child spent money in a game",
      hi: "बच्चे ने गेम में पैसा लगा",
    },
    reply: {
      en: "Game purchases go through the saved payment method, so the first fix is practical: remove the card, set a password on the store, and switch off one tap payments. Then dispute what you did not authorise with the store and the bank in writing, with the dates and the amounts, since each has its own refund process. Keep the tone factual; small amounts are refunded more often than arguments.",
      hi: "गेम की खरीद जुड़े भुगतान माध्यम से ही जाती है, इसलिए पहला काम व्यावहारिक है: कार्ड हटाएं, स्टोर पर पासवर्ड लगाएं, और वन टैप भुगतान बंद करें। फिर बिना आपकी अनुमति की खरीद स्टोर और बैंक को तारीख और रकम लिखकर लिखित में बताएं, दोनों की अपनी वापसी प्रक्रिया है। शैली तथ्य रखें; बहस से ज्यादा छोटी रकम वापस आती है।",
    },
    steps: {
      en: [
        "Remove the saved card and set a store password.",
        "Raise a written dispute with dates and amounts.",
        "Ask the bank about reversal for unauthorised charges.",
      ],
      hi: [
        "जुड़ा कार्ड हटाएं, स्टोर पर पासवर्ड लगाएं।",
        "तारीख और रकम लिखकर आपत्ति दर्ज करें।",
        "बिना अनुमति के खर्च पर बैंक से रिवर्सल पूछें।",
      ],
    },
  },
  {
    id: "viral-challenge-risk",
    patterns: [
      /\b(?:challenge|dare|trend|reel|video|task)\b[^.!?\n]{0,36}\b(?:viral|trend\w*|do it|must|compulsory|dare|win|prize|share|tag|for (?:views|followers|likes)|or (?:your|account)|posting)\b/i,
      /\b(?:swallow|eat|drink|hold\w* (?:my )?breath|breath|climb|cross (?:the|a) (?:road|rail|track)|knock|cut|hurt|pain|chemical|medicine|tablet|sleep)\b[^.!?\n]{0,32}\b(?:game|challenge|dare|task|video|trend|trendy)/i,
      /\b(?:accident|injur\w+|death|died|hospital|brain|risk to (?:life|health)|passed away)\b[^.!?\n]{0,32}\b(?:child|teen|student|son|daughter|boy|girl|video|trend|challenge)/i,
      /\b(?:status|group|forward\w*|tag (?:three|five|ten|friends|everyone)|if you (?:do not|don'?t) (?:share|forward|post))\b/i,
    ],
    label: {
      en: "Risky challenge trend among children",
      hi: "बच्चों का खतरनाक चैलेंज",
    },
    reply: {
      en: "These trends spread in class groups faster than anyone can react, and some of them can hurt a child within a single try. The useful step is naming the specific video and asking what the child has seen, not lecturing on the internet in general. Tell the school or the parents of the group, and keep the message as evidence. Report the video to the platform so it stops being recommended.",
      hi: "ये ट्रेंड कक्षा के ग्रुप पर इतनी तेजी से फैलते हैं कि रोकने का मौका नहीं मिलता, और कुछ एक ही कोशिश में नुकसान कर सकते हैं। वीडियो का नाम लेकर बच्चे से पूछें उसने क्या देखा, सामान्य तौर पर इंटरनेट पर समझाने की बजाय। स्कूल या ग्रुप के अभिभावकों को बताएं, और संदेश सबूत रखें। वीडियो प्लेटफॉर्म पर रिपोर्ट करें ताकि वह आगे न दिखाई दे।",
    },
    steps: {
      en: [
        "Ask what exactly the child saw, by name.",
        "Inform the school or the group parents today.",
        "Report the video and keep the forward as proof.",
      ],
      hi: [
        "पूछें बच्चे ने ठीक क्या देखा, नाम से।",
        "आज ही स्कूल या ग्रुप के अभिभावकों को बताएं।",
        "वीडियो रिपोर्ट करें, फॉरवर्ड सबूत रखें।",
      ],
    },
  },
  {
    id: "neighbour-warning-note",
    patterns: [
      /\b(?:neighbour|neighbor|society|building|residents|colony|apartment (?:association|block|office)|RWA|gate|watchman|security guard)\b/i,
      /\b(?:warn\w*|inform\w*|tell\w*|post|message|notice|circular|note|say)\b[^.!?\n]{0,32}\b(?:society|building|neighbour|group|about (?:the|this|it)|residents|colony|gate|all)\b/i,
      /\b(?:what (?:should|do|can|do to) (?:i|we) (?:write|say|tell|post)|how (?:do|should|can) (?:i|we) (?:write|tell|warn|inform|post))\b/i,
      /\b(?:fraud|scam|fake|complaint|incident|case|attempt|theft|robbery)\b[^.!?\n]{0,36}\b(?:in (?:our|the) (?:society|building|area|colony|lane)|nearby|gate|flat|to all|notice|circular|inform|warn)/i,
    ],
    label: {
      en: "Warning the society or neighbours",
      hi: "सोसाइटी या पड़ोसियों को सूचना",
    },
    reply: {
      en: "A warning to neighbours works best when it states what happened, not who to suspect. Say what was attempted, when, and at which gate, and what you want people to do, such as refusing doorstep requests and not scanning a code. Avoid naming anyone unless the police have, since an accusation in a group can turn into a problem of its own. Add the number for reporting, which is 1930.",
      hi: "पड़ोसियों को सूचना तब काम करती है जब वह बताए क्या हुआ, किसे संदेह है, यह नहीं। क्या मांगा गया, कब, किस गेट पर, और लोगों से क्या करना है, जैसे घर बैठे मांग पर इनकार और कोड स्कैन न करना, इतना लिखें। नाम तब तक न लें जब तक पुलिस ने न लिया हो, ग्रुप में आरोप अलग दिक्कत बना देता है। सूचना के लिए 1930 नंबर भी दें।",
    },
    steps: {
      en: [
        "Write the facts: what, when, and where.",
        "Give one clear instruction everyone can follow.",
        "Skip names and add the number 1930.",
      ],
      hi: [
        "तथ्य लिखें: क्या, कब, कहाँ।",
        "एक स्पष्ट निर्देश दें जो सब पालें।",
        "नाम न लें, 1930 जोड़ें।",
      ],
    },
  },
  {
    id: "donation-appeal-check",
    patterns: [
      /\b(?:donation\w*|donate|charity|fund ?raising|crowdfund\w*|medical fund|sponsor|help (?:the|this|a) (?:family|child|patient|girl|boy)|go fund|dana|punya)\b/i,
      /\b(?:share|forward|urgent|critical|ICU|operation|treatment|orphan|disaster|relief|accident)\b[^.!?\n]{0,36}\b(?:amount|money|need\w*|fund|help|send|pay|donate|request|for it)\b/i,
      /\b(?:UPI|QR|personal account|bank account|mobile number|my account|transfer to|send to)\b[^.!?\n]{0,30}\b(?:for|to|instead|of|the|direct|please|kindly|only)/i,
      /\b(?:receipt|registered|trust|society|NGO|campaign|verified|hospital letter|doctor note|application number)\b/i,
    ],
    label: {
      en: "Donation appeal in a group",
      hi: "ग्रुप में दान की अपील",
    },
    reply: {
      en: "Most appeals in a group are sincere, and a few are invented, so the check costs little and helps either way. Ask who is collecting, which hospital case number it refers to, and whether the money goes to an institution rather than a personal id. Give through the campaign page you can open yourself, or hand it at the counter. Keep the receipt, and share what you verified rather than only the appeal.",
      hi: "ग्रुप की अपीलें प्रायः सच्ची होती हैं, कुछ गढ़ी भी; इसलिए जांच सस्ती पड़ती है और हर तरह काम आती है। पूछें कौन जुटा रहा है, अस्पताल का कौन सा संदर्भ है, और पैसा संस्था के खाते में जा रहा है या निजी ID पर। जुटाए पन्ने से, जिसे आप खोल सकें, दें, या काउंटर पर दें। रसीद रखें, और जो जांचा वह साझा करें, सिर्फ अपील नहीं।",
    },
    steps: {
      en: [
        "Ask for the case reference and the collector name.",
        "Give to an institution account, not a personal id.",
        "Keep the receipt and share what you verified.",
      ],
      hi: [
        "संदर्भ और जुटाने वाले का नाम पूछें।",
        "पैसा संस्था के खाते में दें, निजी ID पर नहीं।",
        "रसीद रखें, जांची बात साझा करें।",
      ],
    },
  },
  {
    id: "voter-id-update-message",
    patterns: [
      /\b(?:voter|voting|electoral|EPIC|poll|election|booth|BLO|voter list|name in (?:the )?list)\b/i,
      /\b(?:voter|EPIC|name|photo|identity|details)\b[^.!?\n]{0,36}\b(?:update|delete|removed|correct|verify|confirm|link|OTP|fee|form|expired|suspend\w*|cancelled)\b/i,
      /\b(?:election|voting|voter|booth|BLO|officer|admission)\b[^.!?\n]{0,34}\b(?:call\w*|message|whatsapp|form|link|fee|visit|office|pay|verify|OTP|photo|upload)/i,
      /\b(?:nomination|ballot|symbol|polling (?:booth|station)|results? (?:declared|today|out))\b/i,
    ],
    label: {
      en: "Voter ID update by message",
      hi: "संदेश से वोटर ID सुधार",
    },
    reply: {
      en: "Names are edited when applications move, so a deletion warning is not automatically false; the payment and the link are what to question. Nothing on the electoral side needs a fee sent to an individual, and codes are not collected on a call. Check the entry on the official portal you reach yourself, and visit the booth office if a correction is asked for. Keep the message either way.",
      hi: "आवेदन चलते समय नामों में सुधार होता है, इसलिए हटाने की चेतावनी अपने आप गलत नहीं है; सवाल फीस और लिंक पर हैं। निर्वाचन संबंधी काम के लिए किसी व्यक्ति को भेजी फीस या फोन पर लिया कोड जरूरी नहीं होता। अपने खोजे पोर्टल पर विवरण देखें, और सुधार को कहें तो बूथ कार्यालय जाएं। संदेश कोई भी हो, संभालकर रखें।",
    },
    steps: {
      en: [
        "Check your entry on the official portal yourself.",
        "Do not pay a fee sent to any individual.",
        "Go to the booth office for corrections in person.",
      ],
      hi: [
        "विवरण खुद आधिकारिक पोर्टल पर देखें।",
        "किसी व्यक्ति को फीस न भेजें।",
        "सुधार के लिए बूथ कार्यालय स्वयं जाएं।",
      ],
    },
  },
  {
    id: "accident-claim-agent",
    patterns: [
      /\b(?:accident|claim|compensation|insurance (?:claim|company|policy)|third party|motor|vehicle|policy (?:holder|nominee)|kotwali|FIR)\b/i,
      /\b(?:agent|broker|middleman|advocate|consultant|helper|bhaiya|claim specialist)\b[^.!?\n]{0,36}\b(?:claim|compensation|policy|amount|fee|commission|percent|cut|advance|paper|police|settle)/i,
      /\b(?:percent|commission|cut|charges|fee|percentage)\b[^.!?\n]{0,30}\b(?:on the claim|of the (?:claim|amount)|before|advance|pay|deduct|after|only)\b/i,
      /\b(?:settle|close|early|faster|quick|same day)\b[^.!?\n]{0,28}\b(?:claim|compensation|case|amount|police|court|FIR|report)\b/i,
    ],
    label: {
      en: "Claim agent taking a cut",
      hi: "मुआवजा एजेंट की कमीशन",
    },
    reply: {
      en: "Claim help is legal business, so judge it on paper: whose engagement, what percentage, when it is payable, and what the person can actually do that you cannot. Do not hand over originals, a signed blank form, or the policy number to someone who arrived on a call. Deal with the insurer through your own claim number, and take the paperwork to a lawyer you choose before signing anything.",
      hi: "दावे में मदद वैध काम है, इसलिए कागज पर जांचें: किसकी नियुक्ति, कितने प्रतिशत, कब देय, और वह व्यक्ति ऐसा क्या कर सकता है जो आप नहीं कर सकते। मूल कागज, हस्ताक्षरित खाली फॉर्म, या पॉलिसी नंबर फोन पर आए व्यक्ति को न दें। अपने दावा नंबर से बीमा कंपनी से बात करें, और हस्ताक्षर से पहले कागज अपने चुने वकील को दिखाएं।",
    },
    steps: {
      en: [
        "Get the terms and the fee in writing.",
        "Keep originals and signed blank forms with you.",
        "Track the claim with your own claim number.",
      ],
      hi: [
        "शर्तें और शुल्क लिखित में लें।",
        "मूल कागज और खाली फॉर्म अपने पास रखें।",
        "अपने दावा नंबर से स्थिति देखें।",
      ],
    },
  },
  {
    id: "fastag-recharge-link",
    patterns: [
      /\bFASTag\b/i,
      /\bfast\s?-?\s?ag\b[^.!?\n]{0,36}\b(?:recharge|balance|blacklist|invalid|suspend|expire|due|low)\b/i,
      /\b(?:toll|plaza|highway)\b[^.!?\n]{0,34}\b(?:recharge|pay|link|fine|ban|blacklist)\b/i,
    ],
    label: {
      en: "FASTag recharge or blacklist warning",
      hi: "FASTag रिचार्ज या ब्लैकलिस्ट की चेतावनी",
    },
    reply: {
      en: "Tag balances do run low, so a warning about a FASTag feels routine, and that is what makes the version with a payment link worth checking. A recharge demanded through an SMS link, a WhatsApp attachment, or a call from an unknown number, often with a blacklist deadline, is a widely reported pattern.",
      hi: "टैग का बैलेंस सच में खत्म हो सकता है, इसलिए FASTag की चेतावनी मामूली लगती है, और इसीलिए भुगतान लिंक वाला संदेश जांच मांगता है। SMS के लिंक, WhatsApp पर भेजी फाइल, या अनजान नंबर से आती कॉल से रिचार्ज की मांग, अक्सर ब्लैकलिस्ट की समय-सीमा जोड़कर — यह बार-बार देखी गई शक्ल है। असली स्थिति और रिचार्ज का रास्ता जारीकर्ता के अपने ऐप या उस पोर्टल में है, जो आप खुद खोलते हैं और जहां आपका टैग और वाहन पहले से जुड़े हैं।",
    },
    steps: {
      en: [
        "Recharge only inside the issuer app you open.",
        "Check tag status before reacting to any SMS link.",
        "Treat a called-in fine as a claim to verify.",
      ],
      hi: [
        "रिचार्ज सिर्फ जारीकर्ता के अपने ऐप से करें।",
        "SMS लिंक पर प्रतिक्रिया से पहले टैग की स्थिति देखें।",
        "फोन पर बताया जुर्माना जांचने लायक दावा है।",
      ],
    },
  },
  {
    id: "subscription-renewal-sms",
    patterns: [
      /\b(?:subscription|plan|membership|renewal|auto[- ]?renew\w*)\b[^.!?\n]{0,36}\b(?:cut|deduct\w+|charge\w*|refund|expired|will be|cancel\w*|due)\b/i,
      /\b(?:OTT|streaming|music|newspaper|magazine|subscription|membership|plan)\b[^.!?\n]{0,34}\b(?:refund|renew\w*|cancel\w*|pay|verify|charge\w*|deduct\w*)\b/i,
      /\brefund\b[^.!?\n]{0,30}\b(?:subscription|monthly|auto[- ]?renew\w*)\b/i,
    ],
    label: {
      en: "Subscription renewal or refund message",
      hi: "सब्सक्रिप्शन नवीनीकरण या रिफंड का संदेश",
    },
    reply: {
      en: "Auto-renewal refund offers are widely reported because they sound generous: the message says a recurring charge will be returned if you act now, and the process asks for a code, a card detail, or a screen-share app. Genuine cancellations and refunds happen inside the account you manage on the service's own app, and no refund needs your card's CVV or an OTP read to a caller.",
      hi: "ऑटो-रिन्यूअल के रिफंड के प्रस्ताव बार-बार देखे गए हैं, क्योंकि वे उदार दिखते हैं: संदेश कहता है कि अभी कार्रवाई करें तो चलता शुल्क लौटाया जाएगा, और प्रक्रिया में कोड, कार्ड की जानकारी या स्क्रीन-शेयर ऐप चाहिए होता है। असली रद्दीकरण और रिफंड सेवा के उसी ऐप के अंदर आपके खाते से होते हैं, और वापसी के लिए न CVV चाहिए, न फोन पर पढ़ा गया OTP। नवीनीकरण का कटान चौंकाए तो पहले ऐप के सब्सक्रिप्शन सेक्शन में देखें।",
    },
    steps: {
      en: [
        "Open the service app to see real renewal status.",
        "Never give CVV or codes for a promised refund.",
        "Check your own statement before replying to any offer.",
      ],
      hi: [
        "सब्सक्रिप्शन की सच्ची स्थिति सेवा के ऐप में देखें।",
        "रिफंड के वादे पर CVV या कोड कभी न दें।",
        "किसी प्रस्ताव का जवाब देने से पहले स्टेटमेंट जांचें।",
      ],
    },
  },
  {
    id: "dth-disconnect-call",
    patterns: [
      /\b(?:DTH|dish|cable|connection|channel|set[- ]?top)\b[^.!?\n]{0,36}\b(?:cut|disconnect\w*|stop|shift|suspend|renew|due|verif\w+|pack|upgrade)\b/i,
      /\b(?:recharge|payment|installment|amount|bill)\b[^.!?\n]{0,30}\b(?:DTH|connection|channel|serial|pack)\b|\b(?:DTH|connection|channel)\b[^.!?\n]{0,34}\b(?:recharge|payment|installment|amount|due)\b/i,
      /\bcoupon\b[^.!?\n]{0,26}\b(?:serial|set[- ]?top|DTH|expiry|free)\b/i,
    ],
    label: {
      en: "DTH or cable disconnect threat",
      hi: "DTH या कैबल कटने की धमकी",
    },
    reply: {
      en: "Calls warning that your television connection stops today, or offering a free pack upgrade, follow a widely reported shape, since the service is familiar and the deadline sounds small. Genuine dues show in the operator's own app or on your bill. No real activation needs an OTP, a coupon serial, or a payment to a personal id.",
      hi: "आज आपका टीवी कनेक्शन बंद होगा, या मुफ्त पैक अपग्रेड मिलेगा — इस तरह के फोन बार-बार देखे गए हैं, क्योंकि सेवा रोज़मर्रा की है और समय-सीमा मामूली लगती है। असली बकाया ऑपरेटर के अपने ऐप, आपके बिल, या आपके खुद खोजे नंबर पर मिलती पुष्टि में दिखता है; जो कॉलकर्ता OTP, कूपन सीरियल या निजी ID पर भुगतान मांगे, वह वही चीज़ें मांग रहा है जो किसी असली एक्टिवेशन को नहीं चाहिए।",
    },
    steps: {
      en: [
        "Check dues in the operator's own app.",
        "Never share serial numbers or codes on such calls.",
        "Report any payment made to a personal id.",
      ],
      hi: [
        "बकाया ऑपरेटर के अपने ऐप में जांचें।",
        "ऐसी कॉल पर सीरियल या कोड न सुनाएं।",
        "निजी ID पर गया भुगतान तुरंत रिपोर्ट करें।",
      ],
    },
  },
  {
    id: "cyber-cell-charges",
    patterns: [
      /\b(?:cyber cell|cyber crime|cyber-crime|police station|crime branch)\b[^.!?\n]{0,36}\b(?:charge|fee|cost|pay|amount|advance|rate|expert)\b/i,
      /\b(?:file|register|expedite|speed up|track)\b[^.!?\n]{0,30}\b(?:complaint|FIR|case|report)\b[^.!?\n]{0,28}\b(?:fee|charge|money|pay|through)\b/i,
      /\b(?:paid|charge|fee)\b[^.!?\n]{0,26}\b(?:for|to|of)\b[^.!?\n]{0,24}\b(?:filing|complaint|report|case)\b/i,
    ],
    label: {
      en: "Charges to file or fast-track a complaint",
      hi: "शिकायत दर्ज कराने के नाम पर पैसा",
    },
    reply: {
      en: "Filing a cyber complaint does not begin with a payment, so anyone quoting a fee to register, track, or speed up a case deserves caution, no matter how official the profile looks. The national portal and the police helpline are the routes a genuine helper points you to, and you can complete both yourself from your own device.",
      hi: "साइबर शिकायत दर्ज करने की शुरुआत भुगतान से नहीं होती, इसलिए दर्ज, ट्रैकिंग या केस तेज कराने का फीस बताने वाला हर व्यक्ति सावधानी मांगता है, चाहे उसकी प्रोफाइल कितनी भी सरकारी जैसी लगे। राष्ट्रीय पोर्टल और पुलिस हेल्पलाइन वही रास्ता हैं, जिनकी ओर मददगार भेजता है, और दोनों काम आपके अपने फोन से हो सकते हैं। चैट में बैठे साइबर एक्सपर्ट अक्सर स्क्रीनशॉट और बैंक जानकारी जुटा लेते हैं, जो बाद में दूसरी दिक्कत बनती है।",
    },
    steps: {
      en: [
        "File yourself on cybercrime.gov.in or dial 1930.",
        "Share no documents or bank details with paid helpers.",
        "Keep the acknowledgement number for follow-up.",
      ],
      hi: [
        "खुद cybercrime.gov.in पर दर्ज करें या 1930 मिलाएं।",
        "पैसे लेने वाले मददगार को कागज-खाता जानकारी न दें।",
        "आगे पीछ के लिए स्वीकृति संख्या सुरक्षित रखें।",
      ],
    },
  },
  {
    id: "verify-by-deposit",
    patterns: [
      /\b(?:verify|verification|activation|activate|validate)\b[^.!?\n]{0,36}\b(?:account|KYC|UPI|wallet|id|profile)\b[^.!?\n]{0,30}\b(?:deposit|transfer|send|credit|small amount|test)\b/i,
      /\b(?:deposit|transfer|send|test)\b[^.!?\n]{0,30}\b(?:small|least|minimum)?\b[^.!?\n]{0,20}\b(?:amount|rupees|money)\b[^.!?\n]{0,30}\b(?:verif|activat|confirm|return|refund)\b/i,
      /\b(?:account|UPI id|wallet)\b[^.!?\n]{0,30}\b(?:check|test|verif\w*|activat\w*)\b[^.!?\n]{0,26}\b(?:by|with|through|using|before)?\b[^.!?\n]{0,20}\b(?:transfer|deposit|payment|amount)\b|\b(?:small|test|minimum|refundable)\b[^.!?\n]{0,22}\b(?:amount|deposit|transfer)\b[^.!?\n]{0,34}\b(?:verif\w*|activat\w*|confirm|KYC)\b/i,
    ],
    label: {
      en: "Deposit money to verify an account",
      hi: "खाता सत्यापित करने के लिए जमा",
    },
    reply: {
      en: "The idea that you must send money first to prove an account works shows up in many reported complaints, across job offers, seller refunds, and account activations. It is worth holding onto one simple fact: incoming checks, refunds, and verifications do not require your money to leave first.",
      hi: "खाते की पुष्टि के लिए पहले पैसा भेजने की बात, नौकरी के ऑफर, विक्रेता के रिफंड और खाता सक्रियण जैसे तमाम देखे गए शिकायती तरीकों में आती है। एक सीधी बात पकड़ में रखें: आने वाली जांच, रिफंड या सत्यापन के लिए आपके पैसे का बाहर जाना जरूरी नहीं होता। परीक्षण, टोकन या वापस मिलने वाली जमा के नाम पर भेजी गई हर रकम भुगतान की मांग ही है, और उसकी वापसी दूसरे पक्ष की मर्जी पर टिकी रहती है।",
    },
    steps: {
      en: [
        "Never send money to prove an account works.",
        "Ask them to verify using your receiving details.",
        "Confirm the requirement through your own branch or app.",
      ],
      hi: [
        "खाते की पुष्टि के लिए पैसा कभी न भेजें।",
        "पुष्टि आपके पाने वाली जानकारी से करवाने को कहें।",
        "जरूरत अपनी शाखा या ऐप से खुद जांचें।",
      ],
    },
  },
  {
    id: "temple-donation-call",
    patterns: [
      /\b(?:temple|mandir|trust|hundi|aarti|darshan|puja|ganesh|devotional)\b[^.!?\n]{0,38}\b(?:online|book|pay|donat\w+|offer|share|special|live|savings|lottery)\b/i,
      /\b(?:donation|donate|daan|hundi)\b[^.!?\n]{0,34}\b(?:blessing|return|double|prasad|lucky|reward|receipt)\b/i,
      /\b(?:sponsor\w*|book)\b[^.!?\n]{0,26}\b(?:aarti|puja|seva|darshan|hundi)\b/i,
    ],
    label: {
      en: "Temple donation or online aarti appeal",
      hi: "मंदिर दान या ऑनलाइन आरती का संदेश",
    },
    reply: {
      en: "Faith makes giving easy, and reported appeals exploit that by mixing a blessing with a deadline: a special aarti booking, a hundi that doubles your money, or a trust notice forwarded in a group. Before sending anything, check that the contact actually belongs to the temple you know, using its own office number or notice board rather than the number printed in the message.",
      hi: "आस्था मेंदान देने का मन जल्दी मान जाता है, और देखे गए संदेश इसी को आगे बढ़ाते हैं: विशेष आरती की बुकिंग, दान को दोगुना करने वाली कथित हुंडी, या ग्रुप में आगे भेजी ट्रस्ट की सूचना, जिसमें आशीर्वाद के साथ समय-सीमा जोड़ी होती है। कुछ भेजने से पहले यह जांचें कि संपर्क आपके जाने वाले मंदिर का ही है — संदेश में छपे नंबर से नहीं, मंदिर के अपने कार्यालय के नंबर या सूचना पट्ट से।",
    },
    steps: {
      en: [
        "Verify the appeal with the temple office directly.",
        "Take a counter receipt for any amount you give.",
        "Ignore offers that promise money back on donation.",
      ],
      hi: [
        "संदेश की पुष्टि सीधे मंदिर कार्यालय से करें।",
        "दान पर काउंटर से रसीद जरूर लें।",
        "दान लौटने का वादा करने वाले प्रस्ताव छोड़ दें।",
      ],
    },
  },
  {
    id: "property-booking-token",
    patterns: [
      /\b(?:flat|plot|apartment|site|project|possession|booking|token|booking amount|registry|allotment)\b[^.!?\n]{0,38}\b(?:today|hold|block|book|token|urgent|offer ends|last|cancel)\b/i,
      /\b(?:token|holding|booking)\b[^.!?\n]{0,26}\b(?:amount|money|cash|transfer|pay)\b/i,
      /\b(?:builder|developer|dealer|agent|site manager)\b[^.!?\n]{0,32}\b(?:pay|transfer|urgent|cash|registry|today)\b/i,
    ],
    label: {
      en: "Token money to hold a property",
      hi: "प्रॉपर्टी रुकवाने की टोकन रकम",
    },
    reply: {
      en: "A unit will slip away today unless you transfer a token amount now is a pressure shape widely reported around flats, plots, and resale deals. Real builders and sellers give time to read papers, and the money goes against a written receipt, to an account matching the developer's registered name, not to a personal id or cash handed at a site visit.",
      hi: "आज टोकन रकम भेजें, वरना फ्लैट या प्लॉट चला जाएगा — फ्लैट, प्लॉट और रीसेल सौदों में यह जल्दबाजी बार-बार देखी गई है। असली बिल्डर और विक्रेता कागज पढ़ने का समय देते हैं, और पैसा लिखित रसीद के विरुद्ध, डेवलपर के पंजीकृत नाम से मेल खाते खाते में जाता है, निजी ID या साइट पर सौंपी गई नकद में नहीं।",
    },
    steps: {
      en: [
        "Pay token money only against a written receipt.",
        "Match the receiver account with the registered builder.",
        "Verify approvals before any same-day registry claim.",
      ],
      hi: [
        "टोकन रकम सिर्फ लिखित रसीद के विरुद्ध दें।",
        "लेने वाले खाते का पंजीकृत बिल्डर से मिलान करें।",
        "आज की रजिस्ट्री से पहले स्वीकृतियां जांचें।",
      ],
    },
  },
  {
    id: "blood-urgency-deposit",
    patterns: [
      /\b(?:blood|platelet|donor|donation camp|bank)\b[^.!?\n]{0,38}\b(?:urgent|needed|require\w*|deposit|advance|pay|arrange|available)\b/i,
      /\b(?:urgent|emergency)\b[^.!?\n]{0,30}\b(?:arrange|send|transfer)\b[^.!?\n]{0,26}\b(?:money|amount|fund)\b/i,
      /\b(?:deposit|advance|charge)\b[^.!?\n]{0,30}\b(?:donor|blood|platelet|camp|test|procedure)\b/i,
    ],
    label: {
      en: "Urgent blood request with a payment",
      hi: "जमा मांगने वाली तत्काल ब्लड की विनती",
    },
    reply: {
      en: "Blood appeals spread fast, and scammers count on that: a group message about an urgent patient, a paid donor, or a deposit to reserve units follows a widely reported pattern, usually with a personal number to transfer to. Hospitals and donor services arrange blood through their own counters and licensed banks, not through advances sent to a stranger's id.",
      hi: "रक्त की विनतियां तेजी से आगे बढ़ती हैं, और इसका फायदा उठाने वाले भरोसा रखते हैं: ग्रुप में जरूरतमंद मरीज़, पैसों वाला दाता या यूनिट आरक्षित करने की जमा की बात, भेजने वाले के निजी नंबर पर ट्रांसफर करने को कहना — यह बार-बार देखी गई शक्ल है। अस्पताल और दाता सेवाएं रक्त की व्यवस्था अपने काउंटर और लाइसेंस प्राप्त बैंकों से करती हैं, अजनबी की ID पर अग्रिम भेजने से नहीं।",
    },
    steps: {
      en: [
        "Contact the named hospital or blood bank yourself.",
        "Never transfer deposits for donors on group appeals.",
        "Help at the counter; keep the message as evidence.",
      ],
      hi: [
        "नाम लिए अस्पताल या ब्लड बैंक से खुद संपर्क करें।",
        "ग्रुप संदेश पर दाता की जमा कभी न भेजें।",
        "मदद काउंटर पर करें, संदेश सबूत के लिए रखें।",
      ],
    },
  },
  // --- APPEND-MARKER ---
];

const FALLBACK_ID = "general-pause";

// Ranked by pattern count, then by array order. Entries are listed specific to
// general so that a narrow guide wins over a broad one on a tie.
export function matchGuide({ message, context, language, topic } = {}) {
  const safe = (value) => (typeof value === "string" ? value : "");
  const text = `${safe(message)}\n${safe(context)}`;
  // A tapped follow-up chip already names its topic, so honour that rather than
  // re-guessing it from the label's wording.
  let chosen = GUIDE_TOPICS.find((item) => item.id === safe(topic));
  if (!chosen) {
    let bestScore = 0;
    for (const candidate of GUIDE_TOPICS) {
      const score = scoreTopic(text, candidate.patterns);
      if (score > bestScore) {
        bestScore = score;
        chosen = candidate;
      }
    }
  }
  const fallback = GUIDE_TOPICS.find((topic) => topic.id === FALLBACK_ID);
  const guide = chosen || fallback;
  const lang = language === "hi" ? "hi" : "en";
  const reply = guide?.reply?.[lang] ?? guide?.reply?.en ?? fallback.reply.en;
  const steps = guide?.steps?.[lang] ?? guide?.steps?.en ?? fallback.steps.en;
  return {
    topicId: guide?.id ?? FALLBACK_ID,
    language: lang,
    reply,
    steps: [...steps],
  };
}

const FEATURED_IDS = [
  "upi-pin-receive",
  "wrong-credit-return",
  "one-ring-missed-call",
  "fake-customer-care-number",
  "child-hospital-emergency",
  "loan-approval-fee",
  "task-scam-telegram",
  "sextortion-video-call",
  "gift-card-payment",
  "money-recovery-agent",
  "report-in-india",
  "after-paying-checklist",
];

export const FEATURED_TOPICS = FEATURED_IDS.flatMap((id) => {
  const topic = GUIDE_TOPICS.find((item) => item.id === id && item.featured);
  return topic
    ? [{ id, label: { en: topic.label.en, hi: topic.label.hi } }]
    : [];
});
