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
    account: string;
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
  fpoNav: {
    dashboard: string;
    members: string;
    pledges: string;
    lots: string;
    buyerOffers: string;
    ordersDispatch: string;
    weighmentPayouts: string;
    reportsAnalytics: string;
  };
  buyerNav: {
    dashboard: string;
    browseProduce: string;
    purchaseRequirements: string;
    myOffers: string;
    myOrders: string;
    deliveriesTracking: string;
    marketInsights: string;
    businessProfile: string;
  };
  commonNav: {
    settings: string;
    helpSupport: string;
    logout: string;
    approvalStatus: string;
    adminApprovals: string;
    pending: string;
    live: string;
    reconnecting: string;
    offline: string;
    demo: string;
    liveNotifications: string;
    markAllRead: string;
  };
  authUi: {
    loginTitle: string;
    signUpTitle: string;
    continueGoogle: string;
    signUpGoogle: string;
    orUseEmail: string;
    selectRole: string;
    fullNameOrg: string;
    district: string;
    email: string;
    password: string;
    confirmPassword: string;
    forgotPassword: string;
    signInBtn: string;
    signUpBtn: string;
    welcomeBack: string;
    welcomeDesc: string;
    helloThere: string;
    helloDesc: string;
    roleFooter: string;
  };
  fpoDash: {
    title: string;
    subtitle: string;
    membersKpi: string;
    totalPledgedKpi: string;
    activeLotsKpi: string;
    buyerOffersKpi: string;
    totalPayoutsKpi: string;
    createLot: string;
    postToBuyers: string;
    recordWeighment: string;
    processPayouts: string;
    reportsTitle: string;
  };
  buyerDash: {
    welcomePrefix: string;
    notificationsLabel: string;
    browseProduceBtn: string;
    createRequirementBtn: string;
    trackOrdersBtn: string;
    activeReqsKpi: string;
    pendingOffersKpi: string;
    activeOrdersKpi: string;
    committedValueKpi: string;
    recommendedProduce: string;
    procurementActivity: string;
    orderProgress: string;
    recentActivity: string;
    viewAll: string;
    manageReqs: string;
    openOrders: string;
    viewOffers: string;
  };
  advisorUi: {
    directAnswer: string;
    nextSteps: string;
    geminiProvider: string;
    fallbackProvider: string;
    missingTitle: string;
    sourcesCited: string;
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
    account: "Account",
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
  fpoNav: {
    dashboard: "Dashboard",
    members: "Members",
    pledges: "Farmer Pledges",
    lots: "Collective Lots",
    buyerOffers: "Buyer Offers",
    ordersDispatch: "Orders & Dispatch",
    weighmentPayouts: "Weighment & Payouts",
    reportsAnalytics: "Reports & Analytics",
  },
  buyerNav: {
    dashboard: "Dashboard",
    browseProduce: "Browse Produce",
    purchaseRequirements: "Purchase Requirements",
    myOffers: "My Offers",
    myOrders: "My Orders",
    deliveriesTracking: "Deliveries & Tracking",
    marketInsights: "Market Insights",
    businessProfile: "Business Profile",
  },
  commonNav: {
    settings: "Settings",
    helpSupport: "Help & Support",
    logout: "Logout",
    approvalStatus: "Approval Status",
    adminApprovals: "Admin Approvals",
    pending: "Pending",
    live: "Live",
    reconnecting: "Reconnecting",
    offline: "Offline",
    demo: "Demo",
    liveNotifications: "Live Notifications",
    markAllRead: "Mark all read",
  },
  authUi: {
    loginTitle: "Login",
    signUpTitle: "Create Account",
    continueGoogle: "Continue with Google",
    signUpGoogle: "Sign Up with Google",
    orUseEmail: "or use your email address",
    selectRole: "Select Role",
    fullNameOrg: "Full Name / Organization",
    district: "District",
    email: "Email",
    password: "Password",
    confirmPassword: "Confirm password",
    forgotPassword: "Forgot password?",
    signInBtn: "Sign In",
    signUpBtn: "Sign Up",
    welcomeBack: "Welcome back",
    welcomeDesc: "Login to compare net payouts, pool FPO collective lots, and track buyer settlements.",
    helloThere: "Hello there",
    helloDesc: "Begin your transparent collective selling journey with MandiSetu today.",
    roleFooter: "1 · Farmer (net payout) → 2 · FPO Manager (collective bulk lots) → 3 · Buyer (transparent offers & settlement)",
  },
  fpoDash: {
    title: "FPO Operational Control Centre",
    subtitle: "Review farmer pledges, build compatible collective lots, compare buyer offers, record weighments, and reconcile payouts.",
    membersKpi: "FPO Members",
    totalPledgedKpi: "Total Pledged",
    activeLotsKpi: "Active Lots",
    buyerOffersKpi: "Buyer Offers",
    totalPayoutsKpi: "Total Payouts",
    createLot: "Create Lot",
    postToBuyers: "Post to Buyers",
    recordWeighment: "Record Weighment",
    processPayouts: "Process Payouts",
    reportsTitle: "FPO Reports & Analytics",
  },
  buyerDash: {
    welcomePrefix: "Welcome",
    notificationsLabel: "Notifications",
    browseProduceBtn: "Browse Produce",
    createRequirementBtn: "Create Requirement",
    trackOrdersBtn: "Track Orders",
    activeReqsKpi: "Active Requirements",
    pendingOffersKpi: "Pending Offers",
    activeOrdersKpi: "Active Orders",
    committedValueKpi: "Committed Procurement Value",
    recommendedProduce: "Recommended Produce",
    procurementActivity: "Procurement Activity",
    orderProgress: "Order Progress",
    recentActivity: "Recent Activity",
    viewAll: "View all →",
    manageReqs: "Manage requirements →",
    openOrders: "Open orders →",
    viewOffers: "View offers →",
  },
  advisorUi: {
    directAnswer: "Direct Answer",
    nextSteps: "Practical Next Steps",
    geminiProvider: "Gemini",
    fallbackProvider: "Deterministic Fallback Explainer",
    missingTitle: "Missing Information & Assumptions",
    sourcesCited: "Data Sources Cited:",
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
    account: "माझे खाते",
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
  fpoNav: {
    dashboard: "डॅशबोर्ड",
    members: "सदस्य",
    pledges: "शेतकरी नोंदणी",
    lots: "सामूहिक लॉट",
    buyerOffers: "खरेदीदार ऑफर्स",
    ordersDispatch: "ऑर्डर्स आणि डिस्पॅच",
    weighmentPayouts: "वजन आणि पेमेंट",
    reportsAnalytics: "अहवाल आणि विश्लेषण",
  },
  buyerNav: {
    dashboard: "डॅशबोर्ड",
    browseProduce: "माल पहा",
    purchaseRequirements: "खरेदी आवश्यकता",
    myOffers: "माझ्या ऑफर्स",
    myOrders: "माझ्या ऑर्डर्स",
    deliveriesTracking: "डिलिव्हरी व ट्रॅकिंग",
    marketInsights: "बाजार माहिती",
    businessProfile: "व्यवसाय प्रोफाइल",
  },
  commonNav: {
    settings: "सेटिंग्ज",
    helpSupport: "मदत व सहाय्य",
    logout: "लॉग आउट",
    approvalStatus: "मंजुरी स्थिती",
    adminApprovals: "प्रशासक मंजुरी",
    pending: "प्रलंबित",
    live: "लाइव्ह",
    reconnecting: "पुन्हा जोडत आहे",
    offline: "ऑफलाइन",
    demo: "डेमो",
    liveNotifications: "लाइव्ह सूचना",
    markAllRead: "सर्व वाचले म्हणून चिन्हांकित करा",
  },
  authUi: {
    loginTitle: "लॉगिन",
    signUpTitle: "नवीन खाते तयार करा",
    continueGoogle: "Google सह पुढे जा",
    signUpGoogle: "Google सह नोंदणी करा",
    orUseEmail: "किंवा तुमचा ईमेल पत्ता वापरा",
    selectRole: "भूमिका निवडा",
    fullNameOrg: "पूर्ण नाव / संस्था",
    district: "जिल्हा",
    email: "ईमेल",
    password: "पासवर्ड",
    confirmPassword: "पासवर्डची पुष्टी करा",
    forgotPassword: "पासवर्ड विसरलात?",
    signInBtn: "साइन इन करा",
    signUpBtn: "साइन अप करा",
    welcomeBack: "पुन्हा स्वागत आहे",
    welcomeDesc: "निव्वळ परतावा तुलना, FPO सामूहिक लॉट आणि खरेदीदार सेटलमेंट पाहण्यासाठी लॉगिन करा.",
    helloThere: "नमस्कार",
    helloDesc: "आजच MandiSetu सोबत पारदर्शक सामूहिक विक्रीचा प्रवास सुरू करा.",
    roleFooter: "१ · शेतकरी (निव्वळ परतावा) → २ · FPO व्यवस्थापक (सामूहिक लॉट) → ३ · खरेदीदार (पारदर्शक ऑफर्स व पेमेंट)",
  },
  fpoDash: {
    title: "FPO नियंत्रण केंद्र",
    subtitle: "शेतकरी नोंदणी तपासा, सुसंगत सामूहिक लॉट तयार करा, खरेदीदार ऑफर्सची तुलना करा आणि पेमेंट जुळवा.",
    membersKpi: "FPO सदस्य",
    totalPledgedKpi: "एकूण नोंदणी",
    activeLotsKpi: "सक्रिय लॉट",
    buyerOffersKpi: "खरेदीदार ऑफर्स",
    totalPayoutsKpi: "एकूण पेमेंट",
    createLot: "लॉट तयार करा",
    postToBuyers: "खरेदीदारांना पाठवा",
    recordWeighment: "वजन नोंदवा",
    processPayouts: "पेमेंट करा",
    reportsTitle: "FPO अहवाल आणि विश्लेषण",
  },
  buyerDash: {
    welcomePrefix: "स्वागत आहे",
    notificationsLabel: "सूचना",
    browseProduceBtn: "माल पहा",
    createRequirementBtn: "आवश्यकता नोंदवा",
    trackOrdersBtn: "ऑर्डर ट्रॅक करा",
    activeReqsKpi: "सक्रिय आवश्यकता",
    pendingOffersKpi: "प्रलंबित ऑफर्स",
    activeOrdersKpi: "सक्रिय ऑर्डर्स",
    committedValueKpi: "एकूण खरेदी मूल्य",
    recommendedProduce: "शिफारस केलेला माल",
    procurementActivity: "खरेदी आवश्यकता स्थिती",
    orderProgress: "ऑर्डर प्रगती",
    recentActivity: "अलीकडील घडामोडी",
    viewAll: "सर्व पहा →",
    manageReqs: "आवश्यकता व्यवस्थापित करा →",
    openOrders: "ऑर्डर्स पहा →",
    viewOffers: "ऑफर्स पहा →",
  },
  advisorUi: {
    directAnswer: "थेट उत्तर",
    nextSteps: "पुढील व्यावहारिक पावले",
    geminiProvider: "Gemini",
    fallbackProvider: "नियोजित आधारभूत विश्लेषण",
    missingTitle: "अपूर्ण माहिती आणि गृहीतके",
    sourcesCited: "संदर्भित डेटा स्रोत:",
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
    account: "मेरा खाता",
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
  fpoNav: {
    dashboard: "डैशबोर्ड",
    members: "सदस्य",
    pledges: "किसान पंजीकरण",
    lots: "सामूहिक लॉट",
    buyerOffers: "खरीदार ऑफ़र",
    ordersDispatch: "ऑर्डर और डिस्पैच",
    weighmentPayouts: "तौल और भुगतान",
    reportsAnalytics: "रिपोर्ट और विश्लेषण",
  },
  buyerNav: {
    dashboard: "डैशबोर्ड",
    browseProduce: "उपज देखें",
    purchaseRequirements: "खरीद आवश्यकताएं",
    myOffers: "मेरे ऑफ़र",
    myOrders: "मेरे ऑर्डर",
    deliveriesTracking: "डिलीवरी और ट्रैकिंग",
    marketInsights: "मंडी जानकारी",
    businessProfile: "व्यापार प्रोफ़ाइल",
  },
  commonNav: {
    settings: "सेटिंग्स",
    helpSupport: "सहायता और समर्थन",
    logout: "लॉग आउट",
    approvalStatus: "स्वीकृति स्थिति",
    adminApprovals: "प्रशासक स्वीकृति",
    pending: "लंबित",
    live: "लाइव",
    reconnecting: "पुनः जुड़ रहा है",
    offline: "ऑफ़लाइन",
    demo: "डेमो",
    liveNotifications: "लाइव सूचनाएं",
    markAllRead: "सभी को पढ़ा हुआ चिह्नित करें",
  },
  authUi: {
    loginTitle: "लॉगिन",
    signUpTitle: "नया खाता बनाएं",
    continueGoogle: "Google के साथ जारी रखें",
    signUpGoogle: "Google के साथ साइन अप करें",
    orUseEmail: "या अपना ईमेल पता उपयोग करें",
    selectRole: "भूमिका चुनें",
    fullNameOrg: "पूरा नाम / संगठन",
    district: "जिला",
    email: "ईमेल",
    password: "पासवर्ड",
    confirmPassword: "पासवर्ड की पुष्टि करें",
    forgotPassword: "पासवर्ड भूल गए?",
    signInBtn: "साइन इन करें",
    signUpBtn: "साइन अप करें",
    welcomeBack: "वापसी पर स्वागत है",
    welcomeDesc: "शुद्ध आय तुलना, FPO सामूहिक लॉट और खरीदार भुगतान देखने के लिए लॉगिन करें।",
    helloThere: "नमस्ते",
    helloDesc: "आज ही MandiSetu के साथ पारदर्शी सामूहिक बिक्री शुरू करें।",
    roleFooter: "1 · किसान (शुद्ध आय) → 2 · FPO प्रबंधक (सामूहिक लॉट) → 3 · खरीदार (पारदर्शी ऑफ़र और भुगतान)",
  },
  fpoDash: {
    title: "FPO संचालन नियंत्रण केंद्र",
    subtitle: "किसान उपज की समीक्षा करें, संगत सामूहिक लॉट बनाएं, खरीदार ऑफ़र की तुलना करें और भुगतान का मिलान करें।",
    membersKpi: "FPO सदस्य",
    totalPledgedKpi: "कुल पंजीकृत उपज",
    activeLotsKpi: "सक्रिय लॉट",
    buyerOffersKpi: "खरीदार ऑफ़र",
    totalPayoutsKpi: "कुल भुगतान",
    createLot: "लॉट बनाएं",
    postToBuyers: "खरीदारों को भेजें",
    recordWeighment: "तौल दर्ज करें",
    processPayouts: "भुगतान करें",
    reportsTitle: "FPO रिपोर्ट और विश्लेषण",
  },
  buyerDash: {
    welcomePrefix: "स्वागत है",
    notificationsLabel: "सूचनाएं",
    browseProduceBtn: "उपज देखें",
    createRequirementBtn: "आवश्यकता बनाएं",
    trackOrdersBtn: "ऑर्डर ट्रैक करें",
    activeReqsKpi: "सक्रिय आवश्यकताएं",
    pendingOffersKpi: "लंबित ऑफ़र",
    activeOrdersKpi: "सक्रिय ऑर्डर",
    committedValueKpi: "कुल खरीद मूल्य",
    recommendedProduce: "अनुशंसित उपज",
    procurementActivity: "खरीद आवश्यकता स्थिति",
    orderProgress: "ऑर्डर प्रगति",
    recentActivity: "हाल की गतिविधि",
    viewAll: "सभी देखें →",
    manageReqs: "आवश्यकताएं प्रबंधित करें →",
    openOrders: "ऑर्डर देखें →",
    viewOffers: "ऑफ़र देखें →",
  },
  advisorUi: {
    directAnswer: "सीधा उत्तर",
    nextSteps: "अगले व्यावहारिक कदम",
    geminiProvider: "Gemini",
    fallbackProvider: "नियोजित आधारभूत विश्लेषण",
    missingTitle: "अधूरी जानकारी और अनुमान",
    sourcesCited: "उद्धृत डेटा स्रोत:",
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
  overrides: Omit<Partial<UIStrings>, NestedPartialKeys | "banners" | "stats"> & {
    nav?: Partial<UIStrings["nav"]>;
    greeting?: Partial<UIStrings["greeting"]>;
    hero?: Partial<UIStrings["hero"]>;
    support?: Partial<UIStrings["support"]>;
    forms?: Partial<UIStrings["forms"]>;
    fpoCard?: Partial<UIStrings["fpoCard"]>;
    marketTable?: Partial<UIStrings["marketTable"]>;
    advisorCard?: Partial<UIStrings["advisorCard"]>;
    banners?: Partial<UIStrings["banners"]>;
    stats?: Partial<UIStrings["stats"]>;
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
    banners,
    stats,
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
    banners: { ...EN_STRINGS.banners, ...banners },
    stats: { ...EN_STRINGS.stats, ...stats },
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
    hero: { aiTag: "AI ભલામણ", headlinePrefix: "તમારી ડુંગળી માટે સૌથી વધુ અંદાજિત ચોખ્ખો નફો પુણે મંડીમાં મળી શકે છે.", netRateLabel: "અંદાજિત ચોખ્ખો દર", totalNetLabel: "કુલ અંદાજિત ચોખ્ખી આવક", perQuintal: "/ ક્વિન્ટલ", viewDetails: "વિગતો જુઓ" },
    marketTable: { title: "બજાર તુલના (ડુંગળી)", market: "બજાર", marketRate: "બજાર ભાવ", estCost: "અંદાજિત ખર્ચ", netRate: "ચોખ્ખો દર", bestOption: "શ્રેષ્ઠ વિકલ્પ" },
    stats: { todaysPrice: "આજનો ભાવ", myStock: "મારો સ્ટોક", activeLots: "સક્રિય લોટ", recentTransactions: "મારા વ્યવહારો" },
    support: { needHelp: "મદદ જોઈએ છે?", speakBtn: "બોલો" },
    fpoCard: { title: "સામૂહિક વેચાણ (FPO)", joinLot: "લોટમાં જોડાઓ" },
    forms: { calculateNetback: "ચોખ્ખી આવક તપાસો", tapToSpeak: "અવાજથી લખો", listening: "સાંભળી રહ્યા છીએ..." },
  }),
  pa: makeRegionalStrings({
    brandTagline: "ਮੰਡੀ ਤੋਂ ਤੁਹਾਡੇ ਖੇਤ ਤੱਕ",
    nav: { dashboard: "ਮੁੱਖ ਪੰਨਾ", markets: "ਮੰਡੀ ਭਾਅ", netback: "ਵਿਕਰੀ ਵਿਕਲਪ", fpo: "ਸਮੂਹਿਕ ਵਿਕਰੀ (FPO)", buyers: "ਖਰੀਦਦਾਰ", orders: "ਮੇਰੇ ਸੌਦੇ", advisor: "AI ਸਲਾਹਕਾਰ" },
    greeting: { helloFarmer: "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ, ਕਿਸਾਨ ਵੀਰੋ", subtitle: "ਅੱਜ ਦਾ ਮੰਡੀ ਭਾਅ, ਸਹੀ ਵਿਕਲਪ ਅਤੇ ਸ਼ੁੱਧ ਕਮਾਈ — ਇੱਕੋ ਥਾਂ।" },
    hero: { aiTag: "AI ਸਿਫਾਰਸ਼", headlinePrefix: "ਤੁਹਾਡੇ ਪਿਆਜ਼ ਲਈ ਸਭ ਤੋਂ ਵੱਧ ਅਨੁਮਾਨਿਤ ਸ਼ੁੱਧ ਕਮਾਈ ਪੁਣੇ ਮੰਡੀ ਵਿੱਚ ਮਿਲ ਸਕਦੀ ਹੈ।", netRateLabel: "ਅਨੁਮਾਨਿਤ ਸ਼ੁੱਧ ਦਰ", totalNetLabel: "ਕੁੱਲ ਅਨੁਮਾਨਿਤ ਸ਼ੁੱਧ", perQuintal: "/ ਕੁਇੰਟਲ", viewDetails: "ਵੇਰਵਾ ਵੇਖੋ" },
    marketTable: { title: "ਮੰਡੀ ਤੁਲਨਾ (ਪਿਆਜ਼)", market: "ਮੰਡੀ", marketRate: "ਮੰਡੀ ਭਾਅ", estCost: "ਅਨੁਮਾਨਿਤ ਖਰਚ", netRate: "ਸ਼ੁੱਧ ਦਰ", bestOption: "ਸਭ ਤੋਂ ਵਧੀਆ ਵਿਕਲਪ" },
    stats: { todaysPrice: "ਅੱਜ ਦਾ ਭਾਅ", myStock: "ਮੇਰਾ ਸਟਾਕ", activeLots: "ਸਰਗਰਮ ਲੌਟ", recentTransactions: "ਮੇਰੇ ਸੌਦੇ" },
    support: { needHelp: "ਮਦਦ ਚਾਹੀਦੀ ਹੈ?", speakBtn: "ਬੋਲੋ" },
    fpoCard: { title: "ਸਮੂਹਿਕ ਵਿਕਰੀ (FPO)", joinLot: "ਲੌਟ ਵਿੱਚ ਸ਼ਾਮਲ ਹੋਵੋ" },
    forms: { calculateNetback: "ਸ਼ੁੱਧ ਕਮਾਈ ਦੀ ਤੁਲਨਾ ਕਰੋ", tapToSpeak: "ਬੋਲ ਕੇ ਲਿਖੋ", listening: "ਸੁਣ ਰਹੇ ਹਾਂ..." },
  }),
  ta: makeRegionalStrings({
    brandTagline: "சந்தையிலிருந்து உங்கள் வயலுக்கு",
    nav: { dashboard: "முகப்பு", markets: "சந்தை விலை", netback: "விற்பனை வாய்ப்புகள்", fpo: "கூட்டு விற்பனை (FPO)", buyers: "வாங்குபவர்கள்", orders: "என் பரிவர்த்தனைகள்", advisor: "AI ஆலோசகர்" },
    greeting: { helloFarmer: "வணக்கம், விவசாய நண்பரே", subtitle: "இன்றைய சந்தை விலை மற்றும் நிகர லாபம் — ஒரே இடத்தில்." },
    hero: { aiTag: "AI பரிந்துரை", headlinePrefix: "உங்கள் வெங்காயத்திற்கு அதிகபட்ச நிகர வருமானம் புனே சந்தையில் கிடைக்கலாம்.", netRateLabel: "நிகர விலை (மதிப்பீடு)", totalNetLabel: "மொத்த நிகர வருமானம்", perQuintal: "/ குவிண்டால்", viewDetails: "விவரம் பார்க்க" },
    marketTable: { title: "சந்தை ஒப்பீடு (வெங்காயம்)", market: "சந்தை", marketRate: "சந்தை விலை", estCost: "செலவு மதிப்பீடு", netRate: "நிகர விலை", bestOption: "சிறந்த வாய்ப்பு" },
    stats: { todaysPrice: "இன்றைய விலை", myStock: "என் இருப்பு", activeLots: "செயலில் உள்ள லாட்", recentTransactions: "என் பரிவர்த்தனைகள்" },
    support: { needHelp: "உதவி தேவையா?", speakBtn: "பேசுங்கள்" },
    fpoCard: { title: "கூட்டு விற்பனை (FPO)", joinLot: "லாட்டில் சேரவும்" },
    forms: { calculateNetback: "நிகர வருமானத்தை ஒப்பிடுக", tapToSpeak: "குரல் தட்டச்சு", listening: "கேட்கிறது..." },
  }),
  te: makeRegionalStrings({
    brandTagline: "మార్కెట్ నుండి మీ పొలం వరకు",
    nav: { dashboard: "హోమ్", markets: "మార్కెట్ ధరలు", netback: "అమ్మకపు అవకాశాలు", fpo: "సమిష్టి అమ్మకం (FPO)", buyers: "కొనుగోలుదారులు", orders: "నా ఆర్డర్లు", advisor: "AI సలహాదారు" },
    greeting: { helloFarmer: "నమస్కారం, రైతు మిత్రమా", subtitle: "నేటి మార్కెట్ ధర మరియు నికర ఆదాయం — ఒకే చోట." },
    hero: { aiTag: "AI సిఫార్సు", headlinePrefix: "మీ ఉల్లిపాయలకు అత్యధిక అంచనా నికర ఆదాయం పుణె మార్కెట్లో లభించవచ్చు.", netRateLabel: "అంచనా నికర ధర", totalNetLabel: "మొత్తం నికర ఆదాయం", perQuintal: "/ క్వింటాల్", viewDetails: "వివరాలు చూడండి" },
    marketTable: { title: "మార్కెట్ పోలిక (ఉల్లి)", market: "మార్కెట్", marketRate: "మార్కెట్ ధర", estCost: "అంచనా ఖర్చు", netRate: "నికర ధర", bestOption: "ఉత్తమ ఎంపిక" },
    stats: { todaysPrice: "నేటి ధర", myStock: "నా స్టాక్", activeLots: "యాక్టివ్ లాట్లు", recentTransactions: "నా లావాదేవీలు" },
    support: { needHelp: "సహాయం కావాలా?", speakBtn: "మాట్లాడండి" },
    fpoCard: { title: "సమిష్టి అమ్మకం (FPO)", joinLot: "లాట్‌లో చేరండి" },
    forms: { calculateNetback: "నికర ఆదాయం పోల్చండి", tapToSpeak: "వాయిస్ టైపింగ్", listening: "వింటోంది..." },
  }),
  kn: makeRegionalStrings({
    brandTagline: "ಮಾರುಕಟ್ಟೆಯಿಂದ ನಿಮ್ಮ ಹೊಲಕ್ಕೆ",
    nav: { dashboard: "ಮುಖಪುಟ", markets: "ಮಾರುಕಟ್ಟೆ ದರ", netback: "ಮಾರಾಟ ಆಯ್ಕೆಗಳು", fpo: "ಸಾಮೂಹಿಕ ಮಾರಾಟ (FPO)", buyers: "ಖರೀದಿದಾರರು", orders: "ನನ್ನ ವಹಿವಾಟು", advisor: "AI ಸಲಹೆಗಾರ" },
    greeting: { helloFarmer: "ನಮಸ್ಕಾರ, ರೈತ ಮಿತ್ರ", subtitle: "ಇಂದಿನ ಮಾರುಕಟ್ಟೆ ದರ ಮತ್ತು ನಿವ್ವಳ ಆದಾಯ — ಒಂದೇ ಕಡೆ." },
    hero: { aiTag: "AI ಶಿಫಾರಸು", headlinePrefix: "ನಿಮ್ಮ ಈರುಳ್ಳಿಗೆ ಹೆಚ್ಚಿನ ಅಂದಾಜು ನಿವ್ವಳ ಆದಾಯ ಪುಣೆ ಮಂಡಿಯಲ್ಲಿ ಸಿಗಬಹುದು.", netRateLabel: "ಅಂದಾಜು ನಿವ್ವಳ ದರ", totalNetLabel: "ಒಟ್ಟು ನಿವ್ವಳ ಆದಾಯ", perQuintal: "/ ಕ್ವಿಂಟಾಲ್", viewDetails: "ವಿವರ ನೋಡಿ" },
    marketTable: { title: "ಮಾರುಕಟ್ಟೆ ಹೋಲಿಕೆ", market: "ಮಾರುಕಟ್ಟೆ", marketRate: "ಮಾರುಕಟ್ಟೆ ದರ", estCost: "ಅಂದಾಜು ವೆಚ್ಚ", netRate: "ನಿವ್ವಳ ದರ", bestOption: "ಉತ್ತಮ ಆಯ್ಕೆ" },
    stats: { todaysPrice: "ಇಂದಿನ ದರ", myStock: "ನನ್ನ ದಾಸ್ತಾನು", activeLots: "ಸಕ್ರಿಯ ಲಾಟ್", recentTransactions: "ನನ್ನ ವಹಿವಾಟು" },
    support: { needHelp: "ಸಹಾಯ ಬೇಕೇ?", speakBtn: "ಮಾತನಾಡಿ" },
    fpoCard: { title: "ಸಾಮೂಹಿಕ ಮಾರಾಟ (FPO)", joinLot: "ಲಾಟ್ ಸೇರಿ" },
    forms: { calculateNetback: "ನಿವ್ವಳ ಆದಾಯ ಹೋಲಿಸಿ", tapToSpeak: "ಧ್ವನಿ ಟೈಪಿಂಗ್", listening: "ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ..." },
  }),
  bn: makeRegionalStrings({
    brandTagline: "বাজার থেকে আপনার খামারে",
    nav: { dashboard: "হোম", markets: "বাজার দর", netback: "বিক্রয়ের বিকল্প", fpo: "যৌথ বিক্রয় (FPO)", buyers: "ক্রেতা বাজার", orders: "আমার লেনদেন", advisor: "AI পরামর্শদাতা" },
    greeting: { helloFarmer: "নমস্কার, কৃষক বন্ধু", subtitle: "আজকের বাজার দর ও নিট মুনাফা — সব এক জায়গায়।" },
    hero: { aiTag: "AI সুপারিশ", headlinePrefix: "আপনার পেঁয়াজের জন্য সর্বোচ্চ আনুমানিক নিট আয় পুনে বাজারে হতে পারে।", netRateLabel: "আনুমানিক নিট দর", totalNetLabel: "মোট আনুমানিক নিট", perQuintal: "/ কুইন্টাল", viewDetails: "বিস্তারিত দেখুন" },
    marketTable: { title: "বাজার তুলনা (পেঁয়াজ)", market: "বাজার", marketRate: "বাজার দর", estCost: "আনুমানিক খরচ", netRate: "নিট দর", bestOption: "সেরা বিকল্প" },
    stats: { todaysPrice: "আজকের দর", myStock: "আমার মজুদ", activeLots: "সক্রিয় লট", recentTransactions: "আমার লেনদেন" },
    support: { needHelp: "সাহায্য চাই?", speakBtn: "বলুন" },
    fpoCard: { title: "যৌথ বিক্রয় (FPO)", joinLot: "লটে যোগ দিন" },
    forms: { calculateNetback: "নিট আয় তুলনা করুন", tapToSpeak: "ভয়েস টাইপিং", listening: "শুনছি..." },
  }),
  or: makeRegionalStrings({
    brandTagline: "ବଜାରରୁ ଆପଣଙ୍କ କ୍ଷେତକୁ",
    nav: { dashboard: "ମୁଖ୍ୟ ପୃଷ୍ଠା", markets: "ବଜାର ଦର", netback: "ବିକ୍ରୟ ବିକଳ୍ପ", fpo: "ମିଳିତ ବିକ୍ରୟ (FPO)", buyers: "କ୍ରେତା ବଜାର", orders: "ମୋର କାରବାର", advisor: "AI ପରାମର୍ଶଦାତା" },
    greeting: { helloFarmer: "ନମସ୍କାର, ଚାଷୀ ବନ୍ଧୁ", subtitle: "ଆଜିର ବଜାର ଦର ଏବଂ ନିଟ୍ ଆୟ — ଗୋଟିଏ ସ୍ଥାନରେ।" },
    hero: { aiTag: "AI ସୁପାରିଶ", headlinePrefix: "ଆପଣଙ୍କ ପିଆଜ ପାଇଁ ସର୍ବାଧିକ ଆନୁମାନିକ ନିଟ୍ ଆୟ ପୁଣେ ବଜାରରେ ମିଳିପାରେ।", netRateLabel: "ଆନୁମାନିକ ନିଟ୍ ଦର", totalNetLabel: "ମୋଟ ଆନୁମାନିକ ନିଟ୍", perQuintal: "/ କ୍ୱିଣ୍ଟାଲ୍", viewDetails: "ବିବରଣୀ ଦେଖନ୍ତୁ" },
    marketTable: { title: "ବଜାର ତୁଳନା", market: "ବଜାର", marketRate: "ବଜାର ଦର", estCost: "ଆନୁମାନିକ ଖର୍ଚ୍ଚ", netRate: "ନିଟ୍ ଦର", bestOption: "ସର୍ବୋତ୍ତମ ବିକଳ୍ପ" },
    stats: { todaysPrice: "ଆଜିର ଦର", myStock: "ମୋର ଷ୍ଟକ୍", activeLots: "ସକ୍ରିୟ ଲଟ୍", recentTransactions: "ମୋର କାରବାର" },
    support: { needHelp: "ସାହାଯ୍ୟ ଦରକାର କି?", speakBtn: "କୁହନ୍ତୁ" },
    fpoCard: { title: "ମିଳିତ ବିକ୍ରୟ (FPO)", joinLot: "ଲଟରେ ଯୋଗ ଦିଅନ୍ତୁ" },
    forms: { calculateNetback: "ନିଟ୍ ଆୟ ତୁଳନା କରନ୍ତୁ", tapToSpeak: "ଭଏସ୍ ଟାଇପିଂ", listening: "ଶୁଣୁଛି..." },
  }),
  ml: makeRegionalStrings({
    brandTagline: "വിപണിയിൽ നിന്ന് നിങ്ങളുടെ കൃഷിയിടത്തിലേക്ക്",
    nav: { dashboard: "ഹോം", markets: "വിപണി വില", netback: "വിൽപ്പന അവസരങ്ങൾ", fpo: "കൂട്ടായ വിൽപ്പന (FPO)", buyers: "വാങ്ങുന്നവർ", orders: "എന്റെ ഇടപാടുകൾ", advisor: "AI ഉപദേശകൻ" },
    greeting: { helloFarmer: "നമസ്കാരം, കർഷക സുഹൃത്തേ", subtitle: "ഇന്നത്തെ വിപണി വിലയും അറ്റ ​​ലാഭവും — ഒരിടത്ത്." },
    hero: { aiTag: "AI ശുപാർശ", headlinePrefix: "നിങ്ങളുടെ ഉള്ളിക്ക് ഏറ്റവും ഉയർന്ന അറ്റ ​​വരുമാനം പൂനെ വിപണിയിൽ ലഭിച്ചേക്കാം.", netRateLabel: "അറ്റ നിരക്ക് (അനുമാനം)", totalNetLabel: "ആകെ അറ്റ ​​വരുമാനം", perQuintal: "/ ക്വിന്റൽ", viewDetails: "വിശദാംശങ്ങൾ കാണുക" },
    marketTable: { title: "വിപണി താരതമ്യം", market: "വിപണി", marketRate: "വിപണി വില", estCost: "ചെലവ്", netRate: "അറ്റ നിരക്ക്", bestOption: "മികച്ച ഓപ്ഷൻ" },
    stats: { todaysPrice: "ഇന്നത്തെ വില", myStock: "എന്റെ ശേഖരം", activeLots: "സജീവ ലോട്ടുകൾ", recentTransactions: "എന്റെ ഇടപാടുകൾ" },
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
