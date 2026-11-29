import type { ComplaintCategory, Language } from "./types";

export const CATEGORY_LABELS: Record<
  Language,
  Record<ComplaintCategory, string>
> = {
  en: {
    road_pothole: "Roads & Potholes",
    garbage: "Garbage & Waste",
    water_supply: "Water Supply",
    drainage: "Drainage & Flooding",
    streetlight: "Streetlights",
    electricity: "Electricity",
    other: "Other Civic Issue",
  },
  hi: {
    road_pothole: "सड़क और गड्ढे",
    garbage: "कचरा और सफ़ाई",
    water_supply: "पानी की सप्लाई",
    drainage: "नाली और जलभराव",
    streetlight: "स्ट्रीटलाइट",
    electricity: "बिजली",
    other: "अन्य नागरिक समस्या",
  },
};

export interface CopySet {
  brand: string;
  offlineBanner: string;
  soundOn: string;
  soundOff: string;
  changeLang: string;
  noVoiceNotice: string;
  languageTitle: string;
  languageSubtitle: string;
  languageHighlights: string[];
  greetingSpoken: string;
  speakHeading: string;
  speakSubheading: string;
  micStart: string;
  micStop: string;
  micListening: string;
  micUnsupported: string;
  micDenied: string;
  micNoDevice: string;
  micNetwork: string;
  speechUnsupportedTitle: string;
  speechUnsupportedBody: string;
  speechUnsupportedAction: string;
  dismissLabel: string;
  maxTimeNotice: string;
  textareaPlaceholder: string;
  doneButton: string;
  minWordsHint: string;
  readyToSubmit: string;
  tryExamplesLabel: string;
  examples: Array<{ label: string; text: string }>;
  silenceError: string;
  youCanTypeNotice: string;
  understandingText: string;
  understandingSub: string;
  clarifyHeading: string;
  clarifyHint: string;
  clarifySubmit: string;
  clarifySkip: string;
  replayAudio: string;
  confirmHeading: string;
  confirmSpokenPrefix: string;
  lowConfidenceWarning: string;
  notProvidedHint: string;
  fieldProblem: string;
  fieldDepartment: string;
  fieldLocation: string;
  fieldSinceWhen: string;
  fieldAffected: string;
  fieldWanted: string;
  yesCorrect: string;
  changeSomething: string;
  correctionHeading: string;
  correctionPlaceholder: string;
  correctionSubmit: string;
  correctionCancel: string;
  letterHeading: string;
  letterSubheading: string;
  letterHeaderBadge: string;
  nameLabel: string;
  nameRequiredHint: string;
  namePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  addressLabel: string;
  addressPlaceholder: string;
  downloadPdf: string;
  copyText: string;
  copiedText: string;
  startNew: string;
  emergencyHeading: string;
  emergencyText: string;
  call112: string;
  offTopicHeading: string;
  offTopicText: string;
  tryAgain: string;
  apiErrorText: string;
  retry: string;
  backToSpeak: string;
}

export const COPY: Record<Language, CopySet> = {
  en: {
    brand: "VoiceVent",
    offlineBanner:
      "You are offline. Reconnect to the internet to process your complaint.",
    soundOn: "Voice On",
    soundOff: "Muted",
    changeLang: "हिन्दी",
    noVoiceNotice:
      "Read-aloud voice for this language is unavailable in your browser. All prompts are shown on screen.",
    languageTitle: "Speak your civic problem. Get an official letter.",
    languageSubtitle:
      "Speak in English, Hindi, or Hinglish. We turn your words into a ready-to-submit municipal complaint PDF.",
    languageHighlights: [
      "Voice-first input",
      "English & हिन्दी",
      "Instant PDF letter",
    ],
    greetingSpoken:
      "Welcome to VoiceVent. Please tell me what civic problem you are facing.",
    speakHeading: "Tell me what's wrong. Take your time.",
    speakSubheading:
      "Tap the microphone to speak, use Wispr Flow dictation, or type directly below.",
    micStart: "Tap to Speak",
    micStop: "Stop Recording",
    micListening: "Listening — speak naturally",
    micUnsupported:
      "Voice recording is not supported in this browser. Please type or use Wispr Flow dictation in the box below.",
    micDenied:
      "Microphone access was blocked. Allow microphone permission in your browser settings, or type in the box below.",
    micNoDevice:
      "No microphone was detected on this device. Please type or dictate into the box below.",
    micNetwork:
      "Browser voice recognition could not connect. Please type or use Wispr Flow dictation below.",
    speechUnsupportedTitle: "Live speech recognition unavailable",
    speechUnsupportedBody:
      "Your browser doesn't support SpeechRecognition. Use the text input area to type your complaint instead.",
    speechUnsupportedAction: "Use text box",
    dismissLabel: "Dismiss banner",
    maxTimeNotice:
      "2-minute recording limit reached. Review your words below or tap Done.",
    textareaPlaceholder:
      "Speak or type here... Example: There is a big pothole near MG Road bus stop for 2 weeks.",
    doneButton: "Done — Create Letter",
    minWordsHint: "Add at least 5 words to continue",
    readyToSubmit: "Ready to process",
    tryExamplesLabel: "Or try a sample complaint:",
    examples: [
      {
        label: "Pothole in Bengaluru",
        text: "There is a huge pothole outside Gate 2 of Indiranagar Metro Station in Bengaluru for three weeks. Two-wheelers keep slipping every morning.",
      },
      {
        label: "Garbage in Shastri Nagar",
        text: "Hamare colony Shastri Nagar Sector 4 mein pichle 10 din se kachra gaadi nahi aayi hai, main gate ke paas kachra jama ho gaya hai.",
      },
    ],
    silenceError:
      "I couldn't hear you clearly. Please move somewhere quieter and try again.",
    youCanTypeNotice: "You can also type.",
    understandingText: "Understanding...",
    understandingSub: "Reading your complaint and finding the right municipal department.",
    clarifyHeading: "One quick question",
    clarifyHint:
      "Answer by voice or type below. You can also skip and continue.",
    clarifySubmit: "Continue",
    clarifySkip: "Skip",
    replayAudio: "Listen again",
    confirmHeading: "Please check these details",
    confirmSpokenPrefix: "Here is what I understood:",
    lowConfidenceWarning: "I'm not sure I understood. Is this right?",
    notProvidedHint:
      "Highlighted items marked [not provided] can be added with Change something.",
    fieldProblem: "Problem",
    fieldDepartment: "Department",
    fieldLocation: "Location",
    fieldSinceWhen: "Since when",
    fieldAffected: "Who is affected",
    fieldWanted: "What you want",
    yesCorrect: "Yes, correct",
    changeSomething: "Change something",
    correctionHeading: "What should I change?",
    correctionPlaceholder:
      "Speak or type the correction... Example: The road name is 12th Main, not 10th Main.",
    correctionSubmit: "Update Details",
    correctionCancel: "Cancel",
    letterHeading: "Your complaint letter is ready",
    letterSubheading:
      "Enter your name to download the PDF, or copy the text below.",
    letterHeaderBadge: "CITIZEN GRIEVANCE LETTER",
    nameLabel: "Your Full Name (required for PDF)",
    nameRequiredHint: "Please enter your name before downloading the PDF.",
    namePlaceholder: "e.g. Rajesh Kumar",
    phoneLabel: "Phone Number (optional)",
    phonePlaceholder: "e.g. 9876543210",
    addressLabel: "Address (optional)",
    addressPlaceholder: "e.g. House 14, Sector 5",
    downloadPdf: "Download PDF",
    copyText: "Copy text",
    copiedText: "Copied!",
    startNew: "Start new complaint",
    emergencyHeading: "Emergency — Call 112",
    emergencyText: "This looks like an emergency. Please call 112.",
    call112: "Call 112 Now",
    offTopicHeading: "Civic complaint needed",
    offTopicText:
      "This doesn't sound like a civic complaint. Tell me about a problem like a road, water or garbage issue.",
    tryAgain: "Record or Edit Again",
    apiErrorText: "Something went wrong. Your words are saved.",
    retry: "Retry",
    backToSpeak: "Edit Transcript",
  },
  hi: {
    brand: "VoiceVent",
    offlineBanner:
      "आप ऑफ़लाइन हैं। शिकायत आगे बढ़ाने के लिए इंटरनेट से जुड़ें।",
    soundOn: "आवाज़ चालू",
    soundOff: "आवाज़ बंद",
    changeLang: "English",
    noVoiceNotice:
      "आपके ब्राउज़र में इस भाषा की बोलने वाली आवाज़ उपलब्ध नहीं है। सभी निर्देश स्क्रीन पर दिखेंगे।",
    languageTitle: "अपनी समस्या बोलें। औपचारिक पत्र पाएँ।",
    languageSubtitle:
      "हिंदी, इंग्लिश या हिंग्लिश में बोलिए। हम आपकी बात से नगर निगम के लिए तैयार PDF शिकायत पत्र बना देंगे।",
    languageHighlights: [
      "बोलकर शिकायत दर्ज करें",
      "English और हिन्दी",
      "तुरंत PDF पत्र",
    ],
    greetingSpoken:
      "वॉइसवेंट में आपका स्वागत है। कृपया बताइए कि आपको क्या समस्या है।",
    speakHeading: "बताइए क्या समस्या है। आराम से बोलिए।",
    speakSubheading:
      "माइक बटन दबाकर बोलिए, डिक्टेशन चलाएँ, या नीचे बॉक्स में लिखिए।",
    micStart: "बोलने के लिए दबाएँ",
    micStop: "रोकें",
    micListening: "सुन रहे हैं — आराम से बोलिए",
    micUnsupported:
      "इस ब्राउज़र में माइक रिकॉर्डिंग उपलब्ध नहीं है। कृपया नीचे बॉक्स में टाइप करें या डिक्टेशन का उपयोग करें।",
    micDenied:
      "माइक की अनुमति बंद है। ब्राउज़र सेटिंग से माइक चालू करें, या नीचे बॉक्स में टाइप करें।",
    micNoDevice:
      "इस डिवाइस पर कोई माइक्रोफ़ोन नहीं मिला। कृपया नीचे बॉक्स में टाइप करें।",
    micNetwork:
      "ब्राउज़र की आवाज़ सेवा अभी उपलब्ध नहीं है। कृपया नीचे बॉक्स में लिखें या डिक्टेशन इस्तेमाल करें।",
    speechUnsupportedTitle: "लाइव वॉइस पहचान उपलब्ध नहीं है",
    speechUnsupportedBody:
      "आपका ब्राउज़र SpeechRecognition सपोर्ट नहीं करता। कृपया अपनी शिकायत लिखने के लिए टेक्स्ट बॉक्स का उपयोग करें।",
    speechUnsupportedAction: "टेक्स्ट बॉक्स चुनें",
    dismissLabel: "सूचना बंद करें",
    maxTimeNotice:
      "2 मिनट का समय पूरा हो गया। नीचे लिखे शब्द जाँचें या 'हो गया' दबाएँ।",
    textareaPlaceholder:
      "यहाँ बोलें या लिखें... उदाहरण: एमजी रोड बस स्टॉप के पास 2 हफ्ते से बड़ा गड्ढा है।",
    doneButton: "हो गया — पत्र बनाएँ",
    minWordsHint: "आगे बढ़ने के लिए कम से कम 5 शब्द बताइए",
    readyToSubmit: "आगे बढ़ने के लिए तैयार",
    tryExamplesLabel: "या एक उदाहरण आज़माएँ:",
    examples: [
      {
        label: "दादर में पानी की समस्या",
        text: "दादर वेस्ट में कबूतरखाना के पास पीने की पानी की पाइपलाइन से गंदा पानी आ रहा है। पूरी बिल्डिंग के लोगों को परेशानी हो रही है।",
      },
      {
        label: "शास्त्री नगर में कचरा",
        text: "हमारे सेक्टर 4 शास्त्री नगर में पिछले 10 दिन से कचरा गाड़ी नहीं आई है और मेन गेट के पास गंदगी फैल गई है।",
      },
    ],
    silenceError:
      "आवाज़ साफ़ नहीं आई। कृपया किसी शांत जगह जाकर दोबारा बोलें।",
    youCanTypeNotice: "आप टाइप भी कर सकते हैं।",
    understandingText: "समझ रहे हैं...",
    understandingSub: "आपकी बात समझकर सही नगर निगम विभाग चुना जा रहा है।",
    clarifyHeading: "एक छोटा सवाल",
    clarifyHint: "बोलकर या लिखकर जवाब दें, या आगे बढ़ें।",
    clarifySubmit: "आगे बढ़ें",
    clarifySkip: "छोड़ें",
    replayAudio: "दोबारा सुनें",
    confirmHeading: "कृपया जानकारी जाँच लें",
    confirmSpokenPrefix: "मैंने यह समझा:",
    lowConfidenceWarning: "मुझे पूरी तरह समझ नहीं आया। क्या यह सही है?",
    notProvidedHint:
      "पीले रंग में [not provided] वाले हिस्से 'कुछ बदलना है' दबाकर जोड़ सकते हैं।",
    fieldProblem: "समस्या",
    fieldDepartment: "विभाग",
    fieldLocation: "स्थान",
    fieldSinceWhen: "कब से",
    fieldAffected: "कौन प्रभावित है",
    fieldWanted: "आप क्या चाहते हैं",
    yesCorrect: "हाँ, सही है",
    changeSomething: "कुछ बदलना है",
    correctionHeading: "क्या बदलना है?",
    correctionPlaceholder:
      "सही जानकारी बोलें या लिखें... उदाहरण: सड़क का नाम 12वीं मेन रोड है।",
    correctionSubmit: "जानकारी अपडेट करें",
    correctionCancel: "रद्द करें",
    letterHeading: "आपका शिकायत पत्र तैयार है",
    letterSubheading:
      "PDF डाउनलोड करने के लिए अपना नाम लिखें, या नीचे से टेक्स्ट कॉपी करें।",
    letterHeaderBadge: "नागरिक शिकायत पत्र",
    nameLabel: "आपका पूरा नाम (PDF के लिए ज़रूरी)",
    nameRequiredHint: "PDF डाउनलोड करने से पहले कृपया अपना नाम लिखें।",
    namePlaceholder: "जैसे: राजेश कुमार",
    phoneLabel: "फ़ोन नंबर (वैकल्पिक)",
    phonePlaceholder: "जैसे: 9876543210",
    addressLabel: "पता (वैकल्पिक)",
    addressPlaceholder: "जैसे: मकान 14, सेक्टर 5",
    downloadPdf: "PDF डाउनलोड करें",
    copyText: "टेक्स्ट कॉपी करें",
    copiedText: "कॉपी हो गया!",
    startNew: "नई शिकायत शुरू करें",
    emergencyHeading: "आपातकाल — 112 पर कॉल करें",
    emergencyText: "यह आपातकालीन स्थिति लगती है। कृपया 112 पर कॉल करें।",
    call112: "अभी 112 पर कॉल करें",
    offTopicHeading: "नागरिक समस्या बताइए",
    offTopicText:
      "यह नागरिक शिकायत नहीं लग रही। सड़क, पानी, कचरा, नाली या बिजली जैसी समस्या बताइए।",
    tryAgain: "दोबारा बोलें या सुधारें",
    apiErrorText: "कुछ गड़बड़ हो गई। आपकी बात सुरक्षित है।",
    retry: "दोबारा कोशिश करें",
    backToSpeak: "लिखा हुआ सुधारें",
  },
};
