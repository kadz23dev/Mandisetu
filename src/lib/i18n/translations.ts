import type {
  BuyerReviewStatus,
  CostType,
  LocaleCode,
  OrderStatus,
} from "@/domain/types";

export interface LanguageMeta {
  code: LocaleCode;
  nativeName: string;
  englishName: string;
  speechLang: string;
}

export const LANGUAGES: LanguageMeta[] = [
  { code: "mr", nativeName: "मराठी", englishName: "Marathi", speechLang: "mr-IN" },
  { code: "hi", nativeName: "हिन्दी", englishName: "Hindi", speechLang: "hi-IN" },
  { code: "en", nativeName: "English", englishName: "English", speechLang: "en-IN" },
  { code: "gu", nativeName: "ગુજરાતી", englishName: "Gujarati", speechLang: "gu-IN" },
  { code: "pa", nativeName: "ਪੰਜਾਬੀ", englishName: "Punjabi", speechLang: "pa-IN" },
  { code: "ta", nativeName: "தமிழ்", englishName: "Tamil", speechLang: "ta-IN" },
  { code: "te", nativeName: "తెలుగు", englishName: "Telugu", speechLang: "te-IN" },
  { code: "kn", nativeName: "ಕನ್ನಡ", englishName: "Kannada", speechLang: "kn-IN" },
  { code: "bn", nativeName: "বাংলা", englishName: "Bengali", speechLang: "bn-IN" },
  { code: "or", nativeName: "ଓଡ଼ିଆ", englishName: "Odia", speechLang: "or-IN" },
  { code: "ml", nativeName: "മലയാളം", englishName: "Malayalam", speechLang: "ml-IN" },
];

export interface UIStrings {
  brandName: string;
  brandTagline: string;
  nav: {
    dashboard: string;
    markets: string;
    netback: string;
    fpo: string;
    buyers: string;
    orders: string;
    advisor: string;
  };
  support: {
    needHelp: string;
    desc: string;
    speakBtn: string;
  };
  greeting: {
    helloFarmer: string;
    subtitle: string;
  };
  banners: {
    demoMode: string;
    estimateDisclaimer: string;
  };
  hero: {
    aiTag: string;
    headlinePrefix: string;
    netRateLabel: string;
    totalNetLabel: string;
    perQuintal: string;
    onQuantity: string;
    viewDetails: string;
  };
  advisorCard: {
    title: string;
    viewDetailed: string;
    askPlaceholder: string;
    askButton: string;
    readAloud: string;
    stopReading: string;
  };
  marketTable: {
    title: string;
    viewAll: string;
    market: string;
    marketRate: string;
    estCost: string;
    netRate: string;
    bestOption: string;
  };
  fpoCard: {
    title: string;
    lotDetails: string;
    participants: string;
    closingDate: string;
    joinLot: string;
    pooledProgress: string;
  };
  stats: {
    todaysPrice: string;
    myStock: string;
    activeLots: string;
    recentTransactions: string;
    viewAllTx: string;
  };
  forms: {
    commodity: string;
    variety: string;
    grade: string;
    quantity: string;
    unit: string;
    pickupArea: string;
    harvestFrom: string;
    harvestTo: string;
    calculateNetback: string;
    submitPledge: string;
    cancel: string;
    loading: string;
    voiceTip: string;
    listening: string;
    tapToSpeak: string;
    voiceUnsupported: string;
  };
  costs: Record<CostType, string>;
  reviewStatus: Record<BuyerReviewStatus, string>;
  orderStatus: Record<OrderStatus, string>;
  roles: {
    farmer: string;
    fpo_manager: string;
    buyer: string;
    admin: string;
    switchRole: string;
    signInFirebase: string;
    signOut: string;
  };
}

const EN_STRINGS: UIStrings = {
  brandName: "MandiSetu",
  brandTagline: "From Market to Your Farm",
  nav: {
    dashboard: "Home",
    markets: "Market Prices",
    netback: "Net Selling Options",
    fpo: "Collective Selling (FPO)",
    buyers: "Reviewed Buyers",
    orders: "My Orders & Payouts",
    advisor: "AI Advisor",
  },
  support: {
    needHelp: "Need Help?",
    desc: "Speak with MandiSetu AI or use voice typing in your language.",
    speakBtn: "Speak",
  },
  greeting: {
    helloFarmer: "Namaskar, Farmer Friend",
    subtitle: "Today's market, best net payout & collective selling — all in one place.",
  },
  banners: {
    demoMode:
      "DEMO SANDBOX — Illustrative synthetic market prices, FPO lots & buyers (not live AGMARKNET or government verification).",
    estimateDisclaimer:
      "Estimated net payout is calculated from entered/sample costs and reference rates — never a guaranteed profit.",
  },
  hero: {
    aiTag: "AI Recommendation",
    headlinePrefix: "Highest estimated net payout for your produce is in Pune Market.",
    netRateLabel: "Estimated Net Rate",
    totalNetLabel: "Total Estimated Net",
    perQuintal: "/ quintal",
    onQuantity: "on 12 quintals",
    viewDetails: "View Breakdown",
  },
  advisorCard: {
    title: "AI Krishi Advisor",
    viewDetailed: "View Detailed Analysis",
    askPlaceholder: "Ask about market costs, net payout or FPO lot...",
    askButton: "Ask AI Advisor",
    readAloud: "Read Aloud",
    stopReading: "Stop Voice",
  },
  marketTable: {
    title: "Market Comparison (Onion)",
    viewAll: "See All Markets",
    market: "Market",
    marketRate: "Mandi Rate (₹/qtl)",
    estCost: "Est. Costs",
    netRate: "Net Rate",
    bestOption: "Best Option",
  },
  fpoCard: {
    title: "Collective Selling (FPO)",
    lotDetails: "Lot Details",
    participants: "12 participating farmers",
    closingDate: "Closing date: 18 Dec",
    joinLot: "Join Collective Lot",
    pooledProgress: "75 / 100 quintals",
  },
  stats: {
    todaysPrice: "Today's Reference Price",
    myStock: "My Pledged Stock",
    activeLots: "Active Lots",
    recentTransactions: "My Transactions",
    viewAllTx: "All Orders",
  },
  forms: {
    commodity: "Commodity",
    variety: "Variety",
    grade: "Grade",
    quantity: "Quantity",
    unit: "Unit",
    pickupArea: "Village / Pickup Area",
    harvestFrom: "Harvest From",
    harvestTo: "Harvest To",
    calculateNetback: "Compare Net Realisation",
    submitPledge: "Submit FPO Pledge",
    cancel: "Cancel",
    loading: "Loading...",
    voiceTip: "Tap microphone to speak in your language",
    listening: "Listening... speak now",
    tapToSpeak: "Voice Type",
    voiceUnsupported: "Voice recognition is not supported in this browser; please type instead.",
  },
  costs: {
    transport: "Transport",
    loading: "Loading",
    unloading: "Unloading",
    packaging: "Packaging",
    handling: "Handling & Weighing",
    commission: "Commission & Mandi Cess",
    quality_deduction: "Quality Deduction",
    other: "Other Expenses",
  },
  reviewStatus: {
    unreviewed: "Unreviewed",
    documents_submitted: "Documents Submitted",
    platform_reviewed: "Platform Reviewed (Not Govt Verified)",
    rejected: "Rejected",
    suspended: "Suspended",
  },
  orderStatus: {
    draft: "Draft",
    open_for_offers: "Open for Offers",
    offer_received: "Offer Received",
    offer_accepted: "Offer Accepted",
    collection_scheduled: "Collection Scheduled",
    collected: "Collected",
    weighed: "Weighed",
    dispatched: "Dispatched",
    delivered: "Delivered",
    settlement_pending: "Settlement Pending",
    partially_settled: "Partially Settled",
    settled: "Settled (Recorded)",
    cancelled: "Cancelled",
    disputed: "Disputed",
  },
  roles: {
    farmer: "Farmer",
    fpo_manager: "FPO Manager",
    buyer: "Buyer",
    admin: "Admin",
    switchRole: "Active Role",
    signInFirebase: "Firebase Sign In",
    signOut: "Sign Out",
  },
};

const MR_STRINGS: UIStrings = {
  brandName: "MandiSetu",
  brandTagline: "बाजार ते तुमच्या शेतापर्यंत",
  nav: {
    dashboard: "मुख्य पान",
    markets: "बाजार भाव",
    netback: "विक्री संधी",
    fpo: "सामूहिक विक्री (FPO)",
    buyers: "खरेदीदार बाजार",
    orders: "माझे व्यवहार",
    advisor: "AI सल्लागार",
  },
  support: {
    needHelp: "मदत हवी आहे?",
    desc: "AI सह बोला किंवा आपल्या भाषेत व्हॉइस टायपिंग वापरा.",
    speakBtn: "बोलवा",
  },
  greeting: {
    helloFarmer: "नमस्कार, शेतकरी मित्रा",
    subtitle: "आजचा बाजार, उत्तम विक्री आणि अधिक निव्वळ नफा — सगळं एका ठिकाणी.",
  },
  banners: {
    demoMode:
      "डेमो सँडबॉक्स — हे नमुना बाजारभाव, FPO लॉट व खरेदीदार आहेत (प्रत्यक्ष AGMARKNET किंवा सरकारी पडताळणी नाही).",
    estimateDisclaimer:
      "अंदाजित निव्वळ परतावा हा खर्च आणि संदर्भ दरांवर आधारित अंदाज आहे — ही पक्की हमी नाही.",
  },
  hero: {
    aiTag: "AI शिफारस",
    headlinePrefix: "तुमच्या कांद्याला सर्वाधिक अंदाजित निव्वळ नफा पुणे मंडईत मिळू शकतो.",
    netRateLabel: "अंदाजित निव्वळ दर",
    totalNetLabel: "एकूण अंदाजित निव्वळ",
    perQuintal: "/ क्विंटल",
    onQuantity: "(12 क्विंटलवर)",
    viewDetails: "तपशील पहा",
  },
  advisorCard: {
    title: "AI कृषी सल्लागार",
    viewDetailed: "सविस्तर विश्लेषण पहा",
    askPlaceholder: "बाजार खर्च, निव्वळ दर किंवा FPO लॉटबद्दल विचारा...",
    askButton: "AI सल्ला घ्या",
    readAloud: "ऐका (आवाज)",
    stopReading: "आवाज थांबवा",
  },
  marketTable: {
    title: "बाजार तुलना (कांदा)",
    viewAll: "सर्व बाजार पहा",
    market: "बाजार",
    marketRate: "बाजार दर (₹/क्विंटल)",
    estCost: "अंदाजित खर्च",
    netRate: "निव्वळ दर",
    bestOption: "सर्वोत्तम पर्याय",
  },
  fpoCard: {
    title: "सामूहिक विक्री (FPO)",
    lotDetails: "लॉट तपशील",
    participants: "12 सहभागी शेतकरी",
    closingDate: "लॉट बंद होण्याची तारीख: 18 डिसेंबर",
    joinLot: "लॉटमध्ये सहभागी व्हा",
    pooledProgress: "75 / 100 क्विंटल",
  },
  stats: {
    todaysPrice: "आजचा बाजार भाव",
    myStock: "माझा साठा",
    activeLots: "सक्रिय लॉट्स",
    recentTransactions: "माझे व्यवहार",
    viewAllTx: "सर्व व्यवहार",
  },
  forms: {
    commodity: "शेतमाल (पीक)",
    variety: "जात (प्रत)",
    grade: "दर्जा (ग्रेड)",
    quantity: "प्रमाण",
    unit: "एकक",
    pickupArea: "गाव / पिकअप ठिकाण",
    harvestFrom: "कापणी सुरुवात",
    harvestTo: "कापणी शेवट",
    calculateNetback: "निव्वळ परतावा तुलना करा",
    submitPledge: "FPO लॉटसाठी नोंदणी करा",
    cancel: "रद्द करा",
    loading: "लोड होत आहे...",
    voiceTip: "तुमच्या भाषेत बोलण्यासाठी माइक दाबा",
    listening: "ऐकत आहे... आता बोला",
    tapToSpeak: "आवाजाने लिहा",
    voiceUnsupported: "या ब्राउझरमध्ये व्हॉइस टायपिंग उपलब्ध नाही; कृपया टाइप करा.",
  },
  costs: {
    transport: "वाहतूक खर्च",
    loading: "लोडिंग (हमाली)",
    unloading: "अनलोडिंग",
    packaging: "पॅकेजिंग / पोती",
    handling: "हाताळणी व वजन",
    commission: "कमिशन व बाजार सेस",
    quality_deduction: "दर्जा कपात",
    other: "इतर खर्च",
  },
  reviewStatus: {
    unreviewed: "तपासणी बाकी",
    documents_submitted: "कागदपत्रे सादर",
    platform_reviewed: "प्लॅटफॉर्म तपासणी पूर्ण (सरकारी नव्हे)",
    rejected: "नाकारलेले",
    suspended: "निलंबित",
  },
  orderStatus: {
    draft: "मसुदा",
    open_for_offers: "ऑफरसाठी खुले",
    offer_received: "ऑफर प्राप्त",
    offer_accepted: "ऑफर मंजूर",
    collection_scheduled: "संकलन नियोजित",
    collected: "माल गोळा झाला",
    weighed: "काटा वजन पूर्ण",
    dispatched: "रवाना",
    delivered: "पोहोचले",
    settlement_pending: "हिशेब बाकी",
    partially_settled: "अंशतः पूर्ण",
    settled: "पूर्ण झाले (नोंद)",
    cancelled: "रद्द",
    disputed: "तक्रार",
  },
  roles: {
    farmer: "शेतकरी",
    fpo_manager: "FPO व्यवस्थापक",
    buyer: "खरेदीदार",
    admin: "प्रशासक",
    switchRole: "सक्रिय भूमिका",
    signInFirebase: "Firebase लॉगिन",
    signOut: "बाहेर पडा",
  },
};

const HI_STRINGS: UIStrings = {
  brandName: "MandiSetu",
  brandTagline: "बाज़ार से आपके खेत तक",
  nav: {
    dashboard: "मुख्य पृष्ठ",
    markets: "मंडी भाव",
    netback: "बिक्री विकल्प",
    fpo: "सामूहिक बिक्री (FPO)",
    buyers: "खरीदार बाज़ार",
    orders: "मेरे सौदे और भुगतान",
    advisor: "AI सलाहकार",
  },
  support: {
    needHelp: "मदद चाहिए?",
    desc: "MandiSetu AI से बात करें या अपनी भाषा में बोलकर लिखें।",
    speakBtn: "बोलें",
  },
  greeting: {
    helloFarmer: "नमस्कार, किसान मित्र",
    subtitle: "आज का मंडी भाव, बेहतर बिक्री और अधिक शुद्ध आय — सब एक जगह।",
  },
  banners: {
    demoMode:
      "डेमो सैंडबॉक्स — ये उदाहरण के लिए मंडी भाव, FPO लॉट व खरीदार हैं (लाइव AGMARKNET या सरकारी सत्यापन नहीं)।",
    estimateDisclaimer:
      "अनुमानित शुद्ध आय दर्ज खर्च और संदर्भ भाव पर आधारित है — यह निश्चित लाभ की गारंटी नहीं है।",
  },
  hero: {
    aiTag: "AI सिफारिश",
    headlinePrefix: "आपके प्याज के लिए सबसे अधिक अनुमानित शुद्ध आय पुणे मंडी में मिल सकती है।",
    netRateLabel: "अनुमानित शुद्ध दर",
    totalNetLabel: "कुल अनुमानित शुद्ध आय",
    perQuintal: "/ क्विंटल",
    onQuantity: "(12 क्विंटल पर)",
    viewDetails: "विवरण देखें",
  },
  advisorCard: {
    title: "AI कृषि सलाहकार",
    viewDetailed: "विस्तृत विश्लेषण देखें",
    askPlaceholder: "मंडी खर्च, शुद्ध आय या FPO लॉट के बारे में पूछें...",
    askButton: "AI से पूछें",
    readAloud: "सुनें (आवाज़)",
    stopReading: "आवाज़ रोकें",
  },
  marketTable: {
    title: "मंडी तुलना (प्याज)",
    viewAll: "सभी मंडियां देखें",
    market: "मंडी",
    marketRate: "मंडी भाव (₹/क्विंटल)",
    estCost: "अनुमानित खर्च",
    netRate: "शुद्ध दर",
    bestOption: "सर्वोत्तम विकल्प",
  },
  fpoCard: {
    title: "सामूहिक बिक्री (FPO)",
    lotDetails: "लॉट विवरण",
    participants: "12 सहभागी किसान",
    closingDate: "अंतिम तिथि: 18 दिसंबर",
    joinLot: "लॉट में शामिल हों",
    pooledProgress: "75 / 100 क्विंटल",
  },
  stats: {
    todaysPrice: "आज का मंडी भाव",
    myStock: "मेरा स्टॉक",
    activeLots: "सक्रिय लॉट",
    recentTransactions: "मेरे सौदे",
    viewAllTx: "सभी सौदे",
  },
  forms: {
    commodity: "फसल",
    variety: "किस्म",
    grade: "ग्रेड (गुणवत्ता)",
    quantity: "मात्रा",
    unit: "इकाई",
    pickupArea: "गांव / पिकअप स्थान",
    harvestFrom: "कटाई प्रारंभ",
    harvestTo: "कटाई समाप्त",
    calculateNetback: "शुद्ध आय तुलना करें",
    submitPledge: "FPO लॉट में जोड़ें",
    cancel: "रद्द करें",
    loading: "लोड हो रहा है...",
    voiceTip: "अपनी भाषा में बोलने के लिए माइक दबाएं",
    listening: "सुन रहे हैं... अभी बोलें",
    tapToSpeak: "बोलकर लिखें",
    voiceUnsupported: "इस ब्राउज़र में वॉइस टाइपिंग उपलब्ध नहीं है; कृपया टाइप करें।",
  },
  costs: {
    transport: "परिवहन भाड़ा",
    loading: "लोडिंग (हमाली)",
    unloading: "अनलोडिंग",
    packaging: "पैकेजिंग / बोरे",
    handling: "तौल और संभाल",
    commission: "कमीशन और मंडी शुल्क",
    quality_deduction: "गुणवत्ता कटौती",
    other: "अन्य खर्च",
  },
  reviewStatus: {
    unreviewed: "समीक्षा बाकी",
    documents_submitted: "दस्तावेज़ जमा",
    platform_reviewed: "प्लेटफ़ॉर्म द्वारा समीक्षित (सरकारी नहीं)",
    rejected: "अस्वीकृत",
    suspended: "निलंबित",
  },
  orderStatus: {
    draft: "ड्राफ्ट",
    open_for_offers: "प्रस्ताव के लिए खुला",
    offer_received: "प्रस्ताव प्राप्त",
    offer_accepted: "प्रस्ताव स्वीकृत",
    collection_scheduled: "संग्रहण तय",
    collected: "एकत्रित",
    weighed: "धर्मकांटा तौल पूर्ण",
    dispatched: "रवाना",
    delivered: "पहुंचाया गया",
    settlement_pending: "निपटान बाकी",
    partially_settled: "आंशिक निपटान",
    settled: "पूर्ण निपटान (दर्ज)",
    cancelled: "रद्द",
    disputed: "विवादित",
  },
  roles: {
    farmer: "किसान",
    fpo_manager: "FPO प्रबंधक",
    buyer: "खरीदार",
    admin: "प्रशासक",
    switchRole: "सक्रिय भूमिका",
    signInFirebase: "Firebase लॉगिन",
    signOut: "लॉग आउट",
  },
};

type NestedPartialKeys =
  | "nav"
  | "greeting"
  | "hero"
  | "support"
  | "forms"
  | "fpoCard"
  | "marketTable"
  | "advisorCard";

function makeRegionalStrings(
  overrides: Omit<Partial<UIStrings>, NestedPartialKeys> & {
    nav?: Partial<UIStrings["nav"]>;
    greeting?: Partial<UIStrings["greeting"]>;
    hero?: Partial<UIStrings["hero"]>;
    support?: Partial<UIStrings["support"]>;
    forms?: Partial<UIStrings["forms"]>;
    fpoCard?: Partial<UIStrings["fpoCard"]>;
    marketTable?: Partial<UIStrings["marketTable"]>;
    advisorCard?: Partial<UIStrings["advisorCard"]>;
  }
): UIStrings {
  const {
    nav,
    greeting,
    hero,
    support,
    forms,
    fpoCard,
    marketTable,
    advisorCard,
    ...rest
  } = overrides;
  return {
    ...EN_STRINGS,
    ...rest,
    nav: { ...EN_STRINGS.nav, ...nav },
    greeting: { ...EN_STRINGS.greeting, ...greeting },
    hero: { ...EN_STRINGS.hero, ...hero },
    support: { ...EN_STRINGS.support, ...support },
    forms: { ...EN_STRINGS.forms, ...forms },
    fpoCard: { ...EN_STRINGS.fpoCard, ...fpoCard },
    marketTable: { ...EN_STRINGS.marketTable, ...marketTable },
    advisorCard: { ...EN_STRINGS.advisorCard, ...advisorCard },
  };
}

export const TRANSLATIONS: Record<LocaleCode, UIStrings> = {
  mr: MR_STRINGS,
  hi: HI_STRINGS,
  en: EN_STRINGS,
  gu: makeRegionalStrings({
    brandTagline: "બજારથી તમારા ખેતર સુધી",
    nav: { dashboard: "મુખ્ય પૃષ્ઠ", markets: "બજાર ભાવ", netback: "વેચાણ વિકલ્પો", fpo: "સામૂહિક વેચાણ (FPO)", buyers: "ખરીદદારો", orders: "મારા વ્યવહારો", advisor: "AI સલાહકાર" },
    greeting: { helloFarmer: "નમસ્કાર, ખેડૂત મિત્ર", subtitle: "આજનો બજાર ભાવ, શ્રેષ્ઠ વિકલ્પ અને શુદ્ધ નફો — એક જ જગ્યાએ." },
    hero: { aiTag: "AI ભલામણ", headlinePrefix: "તમારી ડુંગળી માટે સૌથી વધુ અંદાજિત ચોખ્ખો નફો પુણે મંડીમાં મળી શકે છે.", viewDetails: "વિગતો જુઓ" },
    support: { needHelp: "મદદ જોઈએ છે?", speakBtn: "બોલો" },
    fpoCard: { title: "સામૂહિક વેચાણ (FPO)", joinLot: "લોટમાં જોડાઓ" },
    forms: { calculateNetback: "ચોખ્ખી આવક તપાસો", tapToSpeak: "અવાજથી લખો", listening: "સાંભળી રહ્યા છીએ..." },
  }),
  pa: makeRegionalStrings({
    brandTagline: "ਮੰਡੀ ਤੋਂ ਤੁਹਾਡੇ ਖੇਤ ਤੱਕ",
    nav: { dashboard: "ਮੁੱਖ ਪੰਨਾ", markets: "ਮੰਡੀ ਭਾਅ", netback: "ਵਿਕਰੀ ਵਿਕਲਪ", fpo: "ਸਮੂਹਿਕ ਵਿਕਰੀ (FPO)", buyers: "ਖਰੀਦਦਾਰ", orders: "ਮੇਰੇ ਸੌਦੇ", advisor: "AI ਸਲਾਹਕਾਰ" },
    greeting: { helloFarmer: "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ, ਕਿਸਾਨ ਵੀਰੋ", subtitle: "ਅੱਜ ਦਾ ਮੰਡੀ ਭਾਅ, ਸਹੀ ਵਿਕਲਪ ਅਤੇ ਸ਼ੁੱਧ ਕਮਾਈ — ਇੱਕੋ ਥਾਂ।" },
    hero: { aiTag: "AI ਸਿਫਾਰਸ਼", headlinePrefix: "ਤੁਹਾਡੇ ਪਿਆਜ਼ ਲਈ ਸਭ ਤੋਂ ਵੱਧ ਅਨੁਮਾਨਿਤ ਸ਼ੁੱਧ ਕਮਾਈ ਪੁਣੇ ਮੰਡੀ ਵਿੱਚ ਮਿਲ ਸਕਦੀ ਹੈ।", viewDetails: "ਵੇਰਵਾ ਵੇਖੋ" },
    support: { needHelp: "ਮਦਦ ਚਾਹੀਦੀ ਹੈ?", speakBtn: "ਬੋਲੋ" },
    fpoCard: { title: "ਸਮੂਹਿਕ ਵਿਕਰੀ (FPO)", joinLot: "ਲੌਟ ਵਿੱਚ ਸ਼ਾਮਲ ਹੋਵੋ" },
    forms: { calculateNetback: "ਸ਼ੁੱਧ ਕਮਾਈ ਦੀ ਤੁਲਨਾ ਕਰੋ", tapToSpeak: "ਬੋਲ ਕੇ ਲਿਖੋ", listening: "ਸੁਣ ਰਹੇ ਹਾਂ..." },
  }),
  ta: makeRegionalStrings({
    brandTagline: "சந்தையிலிருந்து உங்கள் வயலுக்கு",
    nav: { dashboard: "முகப்பு", markets: "சந்தை விலை", netback: "விற்பனை வாய்ப்புகள்", fpo: "கூட்டு விற்பனை (FPO)", buyers: "வாங்குபவர்கள்", orders: "என் பரிவர்த்தனைகள்", advisor: "AI ஆலோசகர்" },
    greeting: { helloFarmer: "வணக்கம், விவசாய நண்பரே", subtitle: "இன்றைய சந்தை விலை மற்றும் நிகர லாபம் — ஒரே இடத்தில்." },
    hero: { aiTag: "AI பரிந்துரை", headlinePrefix: "உங்கள் வெங்காயத்திற்கு அதிகபட்ச நிகர வருமானம் புனே சந்தையில் கிடைக்கலாம்.", viewDetails: "விவரம் பார்க்க" },
    support: { needHelp: "உதவி தேவையா?", speakBtn: "பேசுங்கள்" },
    fpoCard: { title: "கூட்டு விற்பனை (FPO)", joinLot: "லாட்டில் சேரவும்" },
    forms: { calculateNetback: "நிகர வருமானத்தை ஒப்பிடுக", tapToSpeak: "குரல் தட்டச்சு", listening: "கேட்கிறது..." },
  }),
  te: makeRegionalStrings({
    brandTagline: "మార్కెట్ నుండి మీ పొలం వరకు",
    nav: { dashboard: "హోమ్", markets: "మార్కెట్ ధరలు", netback: "అమ్మకపు అవకాశాలు", fpo: "సమిష్టి అమ్మకం (FPO)", buyers: "కొనుగోలుదారులు", orders: "నా ఆర్డర్లు", advisor: "AI సలహాదారు" },
    greeting: { helloFarmer: "నమస్కారం, రైతు మిత్రమా", subtitle: "నేటి మార్కెట్ ధర మరియు నికర ఆదాయం — ఒకే చోట." },
    hero: { aiTag: "AI సిఫార్సు", headlinePrefix: "మీ ఉల్లిపాయలకు అత్యధిక అంచనా నికర ఆదాయం పుణె మార్కెట్లో లభించవచ్చు.", viewDetails: "వివరాలు చూడండి" },
    support: { needHelp: "సహాయం కావాలా?", speakBtn: "మాట్లాడండి" },
    fpoCard: { title: "సమిష్టి అమ్మకం (FPO)", joinLot: "లాట్‌లో చేరండి" },
    forms: { calculateNetback: "నికర ఆదాయం పోల్చండి", tapToSpeak: "వాయిస్ టైపింగ్", listening: "వింటోంది..." },
  }),
  kn: makeRegionalStrings({
    brandTagline: "ಮಾರುಕಟ್ಟೆಯಿಂದ ನಿಮ್ಮ ಹೊಲಕ್ಕೆ",
    nav: { dashboard: "ಮುಖಪುಟ", markets: "ಮಾರುಕಟ್ಟೆ ದರ", netback: "ಮಾರಾಟ ಆಯ್ಕೆಗಳು", fpo: "ಸಾಮೂಹಿಕ ಮಾರಾಟ (FPO)", buyers: "ಖರೀದಿದಾರರು", orders: "ನನ್ನ ವಹಿವಾಟು", advisor: "AI ಸಲಹೆಗಾರ" },
    greeting: { helloFarmer: "ನಮಸ್ಕಾರ, ರೈತ ಮಿತ್ರ", subtitle: "ಇಂದಿನ ಮಾರುಕಟ್ಟೆ ದರ ಮತ್ತು ನಿವ್ವಳ ಆದಾಯ — ಒಂದೇ ಕಡೆ." },
    hero: { aiTag: "AI ಶಿಫಾರಸು", headlinePrefix: "ನಿಮ್ಮ ಈರುಳ್ಳಿಗೆ ಹೆಚ್ಚಿನ ಅಂದಾಜು ನಿವ್ವಳ ಆದಾಯ ಪುಣೆ ಮಂಡಿಯಲ್ಲಿ ಸಿಗಬಹುದು.", viewDetails: "ವಿವರ ನೋಡಿ" },
    support: { needHelp: "ಸಹಾಯ ಬೇಕೇ?", speakBtn: "ಮಾತನಾಡಿ" },
    fpoCard: { title: "ಸಾಮೂಹಿಕ ಮಾರಾಟ (FPO)", joinLot: "ಲಾಟ್ ಸೇರಿ" },
    forms: { calculateNetback: "ನಿವ್ವಳ ಆದಾಯ ಹೋಲಿಸಿ", tapToSpeak: "ಧ್ವನಿ ಟೈಪಿಂಗ್", listening: "ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ..." },
  }),
  bn: makeRegionalStrings({
    brandTagline: "বাজার থেকে আপনার খামারে",
    nav: { dashboard: "হোম", markets: "বাজার দর", netback: "বিক্রয়ের বিকল্প", fpo: "যৌথ বিক্রয় (FPO)", buyers: "ক্রেতা বাজার", orders: "আমার লেনদেন", advisor: "AI পরামর্শদাতা" },
    greeting: { helloFarmer: "নমস্কার, কৃষক বন্ধু", subtitle: "আজকের বাজার দর ও নিট মুনাফা — সব এক জায়গায়।" },
    hero: { aiTag: "AI সুপারিশ", headlinePrefix: "আপনার পেঁয়াজের জন্য সর্বোচ্চ আনুমানিক নিট আয় পুনে বাজারে হতে পারে।", viewDetails: "বিস্তারিত দেখুন" },
    support: { needHelp: "সাহায্য চাই?", speakBtn: "বলুন" },
    fpoCard: { title: "যৌথ বিক্রয় (FPO)", joinLot: "লটে যোগ দিন" },
    forms: { calculateNetback: "নিট আয় তুলনা করুন", tapToSpeak: "ভয়েস টাইপিং", listening: "শুনছি..." },
  }),
  or: makeRegionalStrings({
    brandTagline: "ବଜାରରୁ ଆପଣଙ୍କ କ୍ଷେତକୁ",
    nav: { dashboard: "ମୁଖ୍ୟ ପୃଷ୍ଠା", markets: "ବଜାର ଦର", netback: "ବିକ୍ରୟ ବିକଳ୍ପ", fpo: "ମିଳିତ ବିକ୍ରୟ (FPO)", buyers: "କ୍ରେତା ବଜାର", orders: "ମୋର କାରବାର", advisor: "AI ପରାମର୍ଶଦାତା" },
    greeting: { helloFarmer: "ନମସ୍କାର, ଚାଷୀ ବନ୍ଧୁ", subtitle: "ଆଜିର ବଜାର ଦର ଏବଂ ନିଟ୍ ଆୟ — ଗୋଟିଏ ସ୍ଥାନରେ।" },
    hero: { aiTag: "AI ସୁପାରିଶ", headlinePrefix: "ଆପଣଙ୍କ ପିଆଜ ପାଇଁ ସର୍ବାଧିକ ଆନୁମାନିକ ନିଟ୍ ଆୟ ପୁଣେ ବଜାରରେ ମିଳିପାରେ।", viewDetails: "ବିବରଣୀ ଦେଖନ୍ତୁ" },
    support: { needHelp: "ସାହାଯ୍ୟ ଦରକାର କି?", speakBtn: "କୁହନ୍ତୁ" },
    fpoCard: { title: "ମିଳିତ ବିକ୍ରୟ (FPO)", joinLot: "ଲଟରେ ଯୋଗ ଦିଅନ୍ତୁ" },
    forms: { calculateNetback: "ନିଟ୍ ଆୟ ତୁଳନା କରନ୍ତୁ", tapToSpeak: "ଭଏସ୍ ଟାଇପିଂ", listening: "ଶୁଣୁଛି..." },
  }),
  ml: makeRegionalStrings({
    brandTagline: "വിപണിയിൽ നിന്ന് നിങ്ങളുടെ കൃഷിയിടത്തിലേക്ക്",
    nav: { dashboard: "ഹോം", markets: "വിപണി വില", netback: "വിൽപ്പന അവസരങ്ങൾ", fpo: "കൂട്ടായ വിൽപ്പന (FPO)", buyers: "വാങ്ങുന്നവർ", orders: "എന്റെ ഇടപാടുകൾ", advisor: "AI ഉപദേശകൻ" },
    greeting: { helloFarmer: "നമസ്കാരം, കർഷക സുഹൃത്തേ", subtitle: "ഇന്നത്തെ വിപണി വിലയും അറ്റ ​​ലാഭവും — ഒരിടത്ത്." },
    hero: { aiTag: "AI ശുപാർശ", headlinePrefix: "നിങ്ങളുടെ ഉള്ളിക്ക് ഏറ്റവും ഉയർന്ന അറ്റ ​​വരുമാനം പൂനെ വിപണിയിൽ ലഭിച്ചേക്കാം.", viewDetails: "വിശദാംശങ്ങൾ കാണുക" },
    support: { needHelp: "സഹായം വേണോ?", speakBtn: "സംസാരിക്കുക" },
    fpoCard: { title: "കൂട്ടായ വിൽപ്പന (FPO)", joinLot: "ലോട്ടിൽ ചേരുക" },
    forms: { calculateNetback: "അറ്റ ​​വരുമാനം താരതമ്യം ചെയ്യുക", tapToSpeak: "വോയ്സ് ടൈപ്പിംഗ്", listening: "കേൾക്കുന്നു..." },
  }),
};

export function getTranslations(locale: LocaleCode): UIStrings {
  return TRANSLATIONS[locale] ?? TRANSLATIONS.mr;
}

export function getLanguageMeta(locale: LocaleCode): LanguageMeta {
  return LANGUAGES.find((l) => l.code === locale) ?? LANGUAGES[0]!;
}
