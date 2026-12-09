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
  | "advisorCard"
  | "roles"
  | "fpoNav"
  | "buyerNav"
  | "commonNav"
  | "authUi"
  | "fpoDash"
  | "buyerDash"
  | "advisorUi";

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
    roles?: Partial<UIStrings["roles"]>;
    fpoNav?: Partial<UIStrings["fpoNav"]>;
    buyerNav?: Partial<UIStrings["buyerNav"]>;
    commonNav?: Partial<UIStrings["commonNav"]>;
    authUi?: Partial<UIStrings["authUi"]>;
    fpoDash?: Partial<UIStrings["fpoDash"]>;
    buyerDash?: Partial<UIStrings["buyerDash"]>;
    advisorUi?: Partial<UIStrings["advisorUi"]>;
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
    roles,
    fpoNav,
    buyerNav,
    commonNav,
    authUi,
    fpoDash,
    buyerDash,
    advisorUi,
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
    roles: { ...EN_STRINGS.roles, ...roles },
    fpoNav: { ...EN_STRINGS.fpoNav, ...fpoNav },
    buyerNav: { ...EN_STRINGS.buyerNav, ...buyerNav },
    commonNav: { ...EN_STRINGS.commonNav, ...commonNav },
    authUi: { ...EN_STRINGS.authUi, ...authUi },
    fpoDash: { ...EN_STRINGS.fpoDash, ...fpoDash },
    buyerDash: { ...EN_STRINGS.buyerDash, ...buyerDash },
    advisorUi: { ...EN_STRINGS.advisorUi, ...advisorUi },
  };
}

export const TRANSLATIONS: Record<LocaleCode, UIStrings> = {
  mr: MR_STRINGS,
  hi: HI_STRINGS,
  en: EN_STRINGS,
  gu: makeRegionalStrings({
    brandTagline: "બજારથી તમારા ખેતર સુધી",
    nav: { dashboard: "મુખ્ય પૃષ્ઠ", markets: "બજાર ભાવ", netback: "વેચાણ વિકલ્પો", fpo: "સામૂહિક વેચાણ (FPO)", buyers: "ખરીદદારો", orders: "મારા વ્યવહારો", advisor: "AI સલાહકાર", account: "ખાતું" },
    greeting: { helloFarmer: "નમસ્કાર, ખેડૂત મિત્ર", subtitle: "આજનો બજાર ભાવ, શ્રેષ્ઠ વિકલ્પ અને શુદ્ધ નફો — એક જ જગ્યાએ." },
    hero: { aiTag: "AI ભલામણ", headlinePrefix: "તમારી ડુંગળી માટે સૌથી વધુ અંદાજિત ચોખ્ખો નફો પુણે મંડીમાં મળી શકે છે.", netRateLabel: "અંદાજિત ચોખ્ખો દર", totalNetLabel: "કુલ અંદાજિત ચોખ્ખી આવક", perQuintal: "/ ક્વિન્ટલ", viewDetails: "વિગતો જુઓ" },
    marketTable: { title: "બજાર તુલના (ડુંગળી)", market: "બજાર", marketRate: "બજાર ભાવ", estCost: "અંદાજિત ખર્ચ", netRate: "ચોખ્ખો દર", bestOption: "શ્રેષ્ઠ વિકલ્પ" },
    stats: { todaysPrice: "આજનો ભાવ", myStock: "મારો સ્ટોક", activeLots: "સક્રિય લોટ", recentTransactions: "મારા વ્યવહારો" },
    support: { needHelp: "મદદ જોઈએ છે?", speakBtn: "બોલો" },
    fpoCard: { title: "સામૂહિક વેચાણ (FPO)", joinLot: "લોટમાં જોડાઓ" },
    forms: { calculateNetback: "ચોખ્ખી આવક તપાસો", submitPledge: "FPO લોટમાં જોડો", cancel: "રદ કરો", loading: "લોડ થઈ રહ્યું છે...", tapToSpeak: "અવાજથી લખો", listening: "સાંભળી રહ્યા છીએ..." },
    roles: { farmer: "ખેડૂત", fpo_manager: "FPO મેનેજર", buyer: "ખરીદદાર", admin: "એડમિન" },
    commonNav: { settings: "સેટિંગ્સ", helpSupport: "મદદ અને સપોર્ટ", logout: "લોગ આઉટ", approvalStatus: "મંજૂરી સ્થિતિ", pending: "બાકી", live: "લાઇવ", demo: "ડેમો" },
    authUi: { loginTitle: "લોગિન", signUpTitle: "નવું ખાતું બનાવો", continueGoogle: "Google સાથે ચાલુ રાખો", signUpGoogle: "Google સાથે સાઇન અપ કરો", orUseEmail: "અથવા તમારું ઇમેઇલ વાપરો", fullNameOrg: "પૂરું નામ / સંસ્થા", district: "જિલ્લો", email: "ઇમેઇલ", password: "પાસવર્ડ", confirmPassword: "પાસવર્ડની પુષ્ટિ કરો", forgotPassword: "પાસવર્ડ ભૂલી ગયા?", signInBtn: "સાઇન ઇન", signUpBtn: "સાઇન અપ", welcomeBack: "ફરી સ્વાગત છે", helloThere: "નમસ્કાર" },
    fpoNav: { dashboard: "ડેશબોર્ડ", members: "સભ્યો", pledges: "ખેડૂત નોંધણી", lots: "સામૂહિક લોટ", buyerOffers: "ખરીદદાર ઓફર્સ", ordersDispatch: "ઓર્ડર અને ડિસ્પેચ", weighmentPayouts: "વજન અને ચુકવણી", reportsAnalytics: "રિપોર્ટ અને વિશ્લેષણ" },
    buyerNav: { dashboard: "ડેશબોર્ડ", browseProduce: "ઉપજ જુઓ", purchaseRequirements: "ખરીદ જરૂરિયાતો", myOffers: "મારી ઓફર્સ", myOrders: "મારા ઓર્ડર", deliveriesTracking: "ડિલિવરી અને ટ્રેકિંગ", marketInsights: "બજાર માહિતી", businessProfile: "વ્યવસાય પ્રોફાઇલ" },
    fpoDash: { title: "FPO કંટ્રોલ સેન્ટર", membersKpi: "FPO સભ્યો", totalPledgedKpi: "કુલ નોંધાયેલ", activeLotsKpi: "સક્રિય લોટ", buyerOffersKpi: "ખરીદદાર ઓફર્સ", totalPayoutsKpi: "કુલ ચુકવણી", createLot: "લોટ બનાવો", postToBuyers: "ખરીદદારોને મોકલો", recordWeighment: "વજન નોંધો", processPayouts: "ચુકવણી કરો" },
    buyerDash: { welcomePrefix: "સ્વાગત છે", notificationsLabel: "સૂચનાઓ", browseProduceBtn: "ઉપજ જુઓ", createRequirementBtn: "જરૂરિયાત નોંધો", trackOrdersBtn: "ઓર્ડર ટ્રેક કરો", activeReqsKpi: "સક્રિય જરૂરિયાતો", pendingOffersKpi: "બાકી ઓફર્સ", activeOrdersKpi: "સક્રિય ઓર્ડર", committedValueKpi: "કુલ ખરીદ મૂલ્ય" },
    advisorUi: { directAnswer: "સીધો જવાબ", nextSteps: "આગળના પગલાં", missingTitle: "બાકી માહિતી", sourcesCited: "ડેટા સ્ત્રોત:" },
  }),
  pa: makeRegionalStrings({
    brandTagline: "ਮੰਡੀ ਤੋਂ ਤੁਹਾਡੇ ਖੇਤ ਤੱਕ",
    nav: { dashboard: "ਮੁੱਖ ਪੰਨਾ", markets: "ਮੰਡੀ ਭਾਅ", netback: "ਵਿਕਰੀ ਵਿਕਲਪ", fpo: "ਸਮੂਹਿਕ ਵਿਕਰੀ (FPO)", buyers: "ਖਰੀਦਦਾਰ", orders: "ਮੇਰੇ ਸੌਦੇ", advisor: "AI ਸਲਾਹਕਾਰ", account: "ਖਾਤਾ" },
    greeting: { helloFarmer: "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ, ਕਿਸਾਨ ਵੀਰੋ", subtitle: "ਅੱਜ ਦਾ ਮੰਡੀ ਭਾਅ, ਸਹੀ ਵਿਕਲਪ ਅਤੇ ਸ਼ੁੱਧ ਕਮਾਈ — ਇੱਕੋ ਥਾਂ।" },
    hero: { aiTag: "AI ਸਿਫਾਰਸ਼", headlinePrefix: "ਤੁਹਾਡੇ ਪਿਆਜ਼ ਲਈ ਸਭ ਤੋਂ ਵੱਧ ਅਨੁਮਾਨਿਤ ਸ਼ੁੱਧ ਕਮਾਈ ਪੁਣੇ ਮੰਡੀ ਵਿੱਚ ਮਿਲ ਸਕਦੀ ਹੈ।", netRateLabel: "ਅਨੁਮਾਨਿਤ ਸ਼ੁੱਧ ਦਰ", totalNetLabel: "ਕੁੱਲ ਅਨੁਮਾਨਿਤ ਸ਼ੁੱਧ", perQuintal: "/ ਕੁਇੰਟਲ", viewDetails: "ਵੇਰਵਾ ਵੇਖੋ" },
    marketTable: { title: "ਮੰਡੀ ਤੁਲਨਾ (ਪਿਆਜ਼)", market: "ਮੰਡੀ", marketRate: "ਮੰਡੀ ਭਾਅ", estCost: "ਅਨੁਮਾਨਿਤ ਖਰਚ", netRate: "ਸ਼ੁੱਧ ਦਰ", bestOption: "ਸਭ ਤੋਂ ਵਧੀਆ ਵਿਕਲਪ" },
    stats: { todaysPrice: "ਅੱਜ ਦਾ ਭਾਅ", myStock: "ਮੇਰਾ ਸਟਾਕ", activeLots: "ਸਰਗਰਮ ਲੌਟ", recentTransactions: "ਮੇਰੇ ਸੌਦੇ" },
    support: { needHelp: "ਮਦਦ ਚਾਹੀਦੀ ਹੈ?", speakBtn: "ਬੋਲੋ" },
    fpoCard: { title: "ਸਮੂਹਿਕ ਵਿਕਰੀ (FPO)", joinLot: "ਲੌਟ ਵਿੱਚ ਸ਼ਾਮਲ ਹੋਵੋ" },
    forms: { calculateNetback: "ਸ਼ੁੱਧ ਕਮਾਈ ਦੀ ਤੁਲਨਾ ਕਰੋ", submitPledge: "FPO ਲੌਟ ਵਿੱਚ ਸ਼ਾਮਲ ਕਰੋ", cancel: "ਰੱਦ ਕਰੋ", loading: "ਲੋਡ ਹੋ ਰਿਹਾ ਹੈ...", tapToSpeak: "ਬੋਲ ਕੇ ਲਿਖੋ", listening: "ਸੁਣ ਰਹੇ ਹਾਂ..." },
    roles: { farmer: "ਕਿਸਾਨ", fpo_manager: "FPO ਮੈਨੇਜਰ", buyer: "ਖਰੀਦਦਾਰ", admin: "ਐਡਮਿਨ" },
    commonNav: { settings: "ਸੈਟਿੰਗਾਂ", helpSupport: "ਮਦਦ ਅਤੇ ਸਹਾਇਤਾ", logout: "ਲੌਗ ਆਉਟ", approvalStatus: "ਮਨਜ਼ੂਰੀ ਸਥਿਤੀ", pending: "ਬਾਕੀ", live: "ਲਾਈਵ", demo: "ਡੈਮੋ" },
    authUi: { loginTitle: "ਲੌਗਇਨ", signUpTitle: "ਨਵਾਂ ਖਾਤਾ ਬਣਾਓ", continueGoogle: "Google ਨਾਲ ਜਾਰੀ ਰੱਖੋ", signUpGoogle: "Google ਨਾਲ ਸਾਈਨ ਅੱਪ ਕਰੋ", orUseEmail: "ਜਾਂ ਆਪਣਾ ਈਮੇਲ ਵਰਤੋ", fullNameOrg: "ਪੂਰਾ ਨਾਮ / ਸੰਸਥਾ", district: "ਜ਼ਿਲ੍ਹਾ", email: "ਈਮੇਲ", password: "ਪਾਸਵਰਡ", confirmPassword: "ਪਾਸਵਰਡ ਦੀ ਪੁਸ਼ਟੀ", forgotPassword: "ਪਾਸਵਰਡ ਭੁੱਲ ਗਏ?", signInBtn: "ਸਾਈਨ ਇਨ", signUpBtn: "ਸਾਈਨ ਅੱਪ", welcomeBack: "ਜੀ ਆਇਆਂ ਨੂੰ", helloThere: "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ" },
    fpoNav: { dashboard: "ਡੈਸ਼ਬੋਰਡ", members: "ਮੈਂਬਰ", pledges: "ਕਿਸਾਨ ਰਜਿਸਟ੍ਰੇਸ਼ਨ", lots: "ਸਮੂਹਿਕ ਲੌਟ", buyerOffers: "ਖਰੀਦਦਾਰ ਪੇਸ਼ਕਸ਼ਾਂ", ordersDispatch: "ਆਰਡਰ ਅਤੇ ਡਿਸਪੈਚ", weighmentPayouts: "ਤੋਲ ਅਤੇ ਭੁਗਤਾਨ", reportsAnalytics: "ਰਿਪੋਰਟਾਂ ਅਤੇ ਵਿਸ਼ਲੇਸ਼ਣ" },
    buyerNav: { dashboard: "ਡੈਸ਼ਬੋਰਡ", browseProduce: "ਫਸਲ ਵੇਖੋ", purchaseRequirements: "ਖਰੀਦ ਲੋੜਾਂ", myOffers: "ਮੇਰੀਆਂ ਪੇਸ਼ਕਸ਼ਾਂ", myOrders: "ਮੇਰੇ ਆਰਡਰ", deliveriesTracking: "ਡਿਲੀਵਰੀ ਅਤੇ ਟਰੈਕਿੰਗ", marketInsights: "ਮੰਡੀ ਜਾਣਕਾਰੀ", businessProfile: "ਵਪਾਰ ਪ੍ਰੋਫਾਈਲ" },
    fpoDash: { title: "FPO ਕੰਟਰੋਲ ਸੈਂਟਰ", membersKpi: "FPO ਮੈਂਬਰ", totalPledgedKpi: "ਕੁੱਲ ਦਰਜ ਫਸਲ", activeLotsKpi: "ਸਰਗਰਮ ਲੌਟ", buyerOffersKpi: "ਖਰੀਦਦਾਰ ਪੇਸ਼ਕਸ਼ਾਂ", totalPayoutsKpi: "ਕੁੱਲ ਭੁਗਤਾਨ", createLot: "ਲੌਟ ਬਣਾਓ", postToBuyers: "ਖਰੀਦਦਾਰਾਂ ਨੂੰ ਭੇਜੋ", recordWeighment: "ਤੋਲ ਦਰਜ ਕਰੋ", processPayouts: "ਭੁਗਤਾਨ ਕਰੋ" },
    buyerDash: { welcomePrefix: "ਜੀ ਆਇਆਂ ਨੂੰ", notificationsLabel: "ਸੂਚਨਾਵਾਂ", browseProduceBtn: "ਫਸਲ ਵੇਖੋ", createRequirementBtn: "ਲੋੜ ਦਰਜ ਕਰੋ", trackOrdersBtn: "ਆਰਡਰ ਟਰੈਕ ਕਰੋ", activeReqsKpi: "ਸਰਗਰਮ ਲੋੜਾਂ", pendingOffersKpi: "ਬਾਕੀ ਪੇਸ਼ਕਸ਼ਾਂ", activeOrdersKpi: "ਸਰਗਰਮ ਆਰਡਰ", committedValueKpi: "ਕੁੱਲ ਖਰੀਦ ਮੁੱਲ" },
    advisorUi: { directAnswer: "ਸਿੱਧਾ ਜਵਾਬ", nextSteps: "ਅਗਲੇ ਕਦਮ", missingTitle: "ਅਧੂਰੀ ਜਾਣਕਾਰੀ", sourcesCited: "ਡੇਟਾ ਸਰੋਤ:" },
  }),
  ta: makeRegionalStrings({
    brandTagline: "சந்தையிலிருந்து உங்கள் வயலுக்கு",
    nav: { dashboard: "முகப்பு", markets: "சந்தை விலை", netback: "விற்பனை வாய்ப்புகள்", fpo: "கூட்டு விற்பனை (FPO)", buyers: "வாங்குபவர்கள்", orders: "என் பரிவர்த்தனைகள்", advisor: "AI ஆலோசகர்", account: "கணக்கு" },
    greeting: { helloFarmer: "வணக்கம், விவசாய நண்பரே", subtitle: "இன்றைய சந்தை விலை மற்றும் நிகர லாபம் — ஒரே இடத்தில்." },
    hero: { aiTag: "AI பரிந்துரை", headlinePrefix: "உங்கள் வெங்காயத்திற்கு அதிகபட்ச நிகர வருமானம் புனே சந்தையில் கிடைக்கலாம்.", netRateLabel: "நிகர விலை (மதிப்பீடு)", totalNetLabel: "மொத்த நிகர வருமானம்", perQuintal: "/ குவிண்டால்", viewDetails: "விவரம் பார்க்க" },
    marketTable: { title: "சந்தை ஒப்பீடு (வெங்காயம்)", market: "சந்தை", marketRate: "சந்தை விலை", estCost: "செலவு மதிப்பீடு", netRate: "நிகர விலை", bestOption: "சிறந்த வாய்ப்பு" },
    stats: { todaysPrice: "இன்றைய விலை", myStock: "என் இருப்பு", activeLots: "செயலில் உள்ள லாட்", recentTransactions: "என் பரிவர்த்தனைகள்" },
    support: { needHelp: "உதவி தேவையா?", speakBtn: "பேசுங்கள்" },
    fpoCard: { title: "கூட்டு விற்பனை (FPO)", joinLot: "லாட்டில் சேரவும்" },
    forms: { calculateNetback: "நிகர வருமானத்தை ஒப்பிடுக", submitPledge: "FPO லாட்டில் சேர்க்கவும்", cancel: "ரத்து செய்", loading: "ஏற்றுகிறது...", tapToSpeak: "குரல் தட்டச்சு", listening: "கேட்கிறது..." },
    roles: { farmer: "விவசாயி", fpo_manager: "FPO மேலாளர்", buyer: "வாங்குபவர்", admin: "நிர்வாகி" },
    commonNav: { settings: "அமைப்புகள்", helpSupport: "உதவி & ஆதரவு", logout: "வெளியேறு", approvalStatus: "ஒப்புதல் நிலை", pending: "நிலுவையில்", live: "நேரலை", demo: "மாதிரி" },
    authUi: { loginTitle: "உள்நுழைக", signUpTitle: "புதிய கணக்கு", continueGoogle: "Google உடன் தொடரவும்", signUpGoogle: "Google உடன் பதிவு செய்யவும்", orUseEmail: "அல்லது மின்னஞ்சலைப் பயன்படுத்தவும்", fullNameOrg: "முழு பெயர் / நிறுவனம்", district: "மாவட்டம்", email: "மின்னஞ்சல்", password: "கடவுச்சொல்", confirmPassword: "கடவுச்சொல்லை உறுதிப்படுத்து", forgotPassword: "கடவுச்சொல் மறந்துவிட்டதா?", signInBtn: "உள்நுழைக", signUpBtn: "பதிவு செய்க", welcomeBack: "மீண்டும் வருக", helloThere: "வணக்கம்" },
    fpoNav: { dashboard: "டாஷ்போர்டு", members: "உறுப்பினர்கள்", pledges: "விவசாயி பதிவுகள்", lots: "கூட்டு லாட்கள்", buyerOffers: "வாங்குபவர் சலுகைகள்", ordersDispatch: "ஆர்டர்கள் & அனுப்புதல்", weighmentPayouts: "எடை & பணம்", reportsAnalytics: "அறிக்கைகள்" },
    buyerNav: { dashboard: "டாஷ்போர்டு", browseProduce: "பொருட்களைக் காண்க", purchaseRequirements: "கொள்முதல் தேவைகள்", myOffers: "என் சலுகைகள்", myOrders: "என் ஆர்டர்கள்", deliveriesTracking: "விநியோகம் & கண்காணிப்பு", marketInsights: "சந்தை தகவல்", businessProfile: "வணிக சுயவிவரம்" },
    fpoDash: { title: "FPO கட்டுப்பாட்டு மையம்", membersKpi: "FPO உறுப்பினர்கள்", totalPledgedKpi: "மொத்த பதிவு", activeLotsKpi: "செயலில் உள்ள லாட்கள்", buyerOffersKpi: "வாங்குபவர் சலுகைகள்", totalPayoutsKpi: "மொத்த பணம்", createLot: "லாட் உருவாக்கு", postToBuyers: "வாங்குபவர்களுக்கு அனுப்பு", recordWeighment: "எடை பதிவு", processPayouts: "பணம் செலுத்து" },
    buyerDash: { welcomePrefix: "வணக்கம்", notificationsLabel: "அறிவிப்புகள்", browseProduceBtn: "பொருட்களைக் காண்க", createRequirementBtn: "தேவை சேர்", trackOrdersBtn: "ஆர்டர் கண்காணி", activeReqsKpi: "செயலில் உள்ள தேவைகள்", pendingOffersKpi: "நிலுவை சலுகைகள்", activeOrdersKpi: "செயலில் உள்ள ஆர்டர்கள்", committedValueKpi: "மொத்த கொள்முதல் மதிப்பு" },
    advisorUi: { directAnswer: "நேரடி பதில்", nextSteps: "அடுத்த படிகள்", missingTitle: "விடுபட்ட தகவல்", sourcesCited: "தரவு ஆதாரங்கள்:" },
  }),
  te: makeRegionalStrings({
    brandTagline: "మార్కెట్ నుండి మీ పొలం వరకు",
    nav: { dashboard: "హోమ్", markets: "మార్కెట్ ధరలు", netback: "అమ్మకపు అవకాశాలు", fpo: "సమిష్టి అమ్మకం (FPO)", buyers: "కొనుగోలుదారులు", orders: "నా ఆర్డర్లు", advisor: "AI సలహాదారు", account: "ఖాతా" },
    greeting: { helloFarmer: "నమస్కారం, రైతు మిత్రమా", subtitle: "నేటి మార్కెట్ ధర మరియు నికర ఆదాయం — ఒకే చోట." },
    hero: { aiTag: "AI సిఫార్సు", headlinePrefix: "మీ ఉల్లిపాయలకు అత్యధిక అంచనా నికర ఆదాయం పుణె మార్కెట్లో లభించవచ్చు.", netRateLabel: "అంచనా నికర ధర", totalNetLabel: "మొత్తం నికర ఆదాయం", perQuintal: "/ క్వింటాల్", viewDetails: "వివరాలు చూడండి" },
    marketTable: { title: "మార్కెట్ పోలిక (ఉల్లి)", market: "మార్కెట్", marketRate: "మార్కెట్ ధర", estCost: "అంచనా ఖర్చు", netRate: "నికర ధర", bestOption: "ఉత్తమ ఎంపిక" },
    stats: { todaysPrice: "నేటి ధర", myStock: "నా స్టాక్", activeLots: "యాక్టివ్ లాట్లు", recentTransactions: "నా లావాదేవీలు" },
    support: { needHelp: "సహాయం కావాలా?", speakBtn: "మాట్లాడండి" },
    fpoCard: { title: "సమిష్టి అమ్మకం (FPO)", joinLot: "లాట్‌లో చేరండి" },
    forms: { calculateNetback: "నికర ఆదాయం పోల్చండి", submitPledge: "FPO లాట్‌లో చేర్చండి", cancel: "రద్దు చేయి", loading: "లోడ్ అవుతోంది...", tapToSpeak: "వాయిస్ టైపింగ్", listening: "వింటోంది..." },
    roles: { farmer: "రైతు", fpo_manager: "FPO మేనేజర్", buyer: "కొనుగోలుదారు", admin: "అడ్మిన్" },
    commonNav: { settings: "సెట్టింగ్‌లు", helpSupport: "సహాయం & మద్దతు", logout: "లాగ్ అవుట్", approvalStatus: "ఆమోద స్థితి", pending: "పెండింగ్", live: "లైవ్", demo: "డెమో" },
    authUi: { loginTitle: "లాగిన్", signUpTitle: "కొత్త ఖాతా", continueGoogle: "Google తో కొనసాగండి", signUpGoogle: "Google తో సైన్ అప్ చేయండి", orUseEmail: "లేదా మీ ఇమెయిల్ ఉపయోగించండి", fullNameOrg: "పూర్తి పేరు / సంస్థ", district: "జిల్లా", email: "ఇమెయిల్", password: "పాస్‌వర్డ్", confirmPassword: "పాస్‌వర్డ్ నిర్ధారించండి", forgotPassword: "పాస్‌వర్డ్ మర్చిపోయారా?", signInBtn: "సైన్ ఇన్", signUpBtn: "సైన్ అప్", welcomeBack: "తిరిగి స్వాగతం", helloThere: "నమస్కారం" },
    fpoNav: { dashboard: "డాష్‌బోర్డ్", members: "సభ్యులు", pledges: "రైతు నమోదులు", lots: "సమిష్టి లాట్లు", buyerOffers: "కొనుగోలుదారు ఆఫర్లు", ordersDispatch: "ఆర్డర్లు & పంపిణీ", weighmentPayouts: "తూకం & చెల్లింపులు", reportsAnalytics: "నివేదికలు" },
    buyerNav: { dashboard: "డాష్‌బోర్డ్", browseProduce: "పంటలు చూడండి", purchaseRequirements: "కొనుగోలు అవసరాలు", myOffers: "నా ఆఫర్లు", myOrders: "నా ఆర్డర్లు", deliveriesTracking: "డెలివరీ & ట్రాకింగ్", marketInsights: "మార్కెట్ సమాచారం", businessProfile: "వ్యాపార ప్రొఫైల్" },
    fpoDash: { title: "FPO నియంత్రణ కేంద్రం", membersKpi: "FPO సభ్యులు", totalPledgedKpi: "మొత్తం నమోదు", activeLotsKpi: "యాక్టివ్ లాట్లు", buyerOffersKpi: "కొనుగోలుదారు ఆఫర్లు", totalPayoutsKpi: "మొత్తం చెల్లింపులు", createLot: "లాట్ సృష్టించు", postToBuyers: "కొనుగోలుదారులకు పంపు", recordWeighment: "తూకం నమోదు", processPayouts: "చెల్లింపు చేయండి" },
    buyerDash: { welcomePrefix: "స్వాగతం", notificationsLabel: "నోటిఫికేషన్లు", browseProduceBtn: "పంటలు చూడండి", createRequirementBtn: "అవసరం జోడించు", trackOrdersBtn: "ఆర్డర్ ట్రాక్ చేయి", activeReqsKpi: "యాక్టివ్ అవసరాలు", pendingOffersKpi: "పెండింగ్ ఆఫర్లు", activeOrdersKpi: "యాక్టివ్ ఆర్డర్లు", committedValueKpi: "మొత్తం కొనుగోలు విలువ" },
    advisorUi: { directAnswer: "నేరుగా సమాధానం", nextSteps: "తదుపరి చర్యలు", missingTitle: "మిగిలిన సమాచారం", sourcesCited: "డేటా వనరులు:" },
  }),
  kn: makeRegionalStrings({
    brandTagline: "ಮಾರುಕಟ್ಟೆಯಿಂದ ನಿಮ್ಮ ಹೊಲಕ್ಕೆ",
    nav: { dashboard: "ಮುಖಪುಟ", markets: "ಮಾರುಕಟ್ಟೆ ದರ", netback: "ಮಾರಾಟ ಆಯ್ಕೆಗಳು", fpo: "ಸಾಮೂಹಿಕ ಮಾರಾಟ (FPO)", buyers: "ಖರೀದಿದಾರರು", orders: "ನನ್ನ ವಹಿವಾಟು", advisor: "AI ಸಲಹೆಗಾರ", account: "ಖಾತೆ" },
    greeting: { helloFarmer: "ನಮಸ್ಕಾರ, ರೈತ ಮಿತ್ರ", subtitle: "ಇಂದಿನ ಮಾರುಕಟ್ಟೆ ದರ ಮತ್ತು ನಿವ್ವಳ ಆದಾಯ — ಒಂದೇ ಕಡೆ." },
    hero: { aiTag: "AI ಶಿಫಾರಸು", headlinePrefix: "ನಿಮ್ಮ ಈರುಳ್ಳಿಗೆ ಹೆಚ್ಚಿನ ಅಂದಾಜು ನಿವ್ವಳ ಆದಾಯ ಪುಣೆ ಮಂಡಿಯಲ್ಲಿ ಸಿಗಬಹುದು.", netRateLabel: "ಅಂದಾಜು ನಿವ್ವಳ ದರ", totalNetLabel: "ಒಟ್ಟು ನಿವ್ವಳ ಆದಾಯ", perQuintal: "/ ಕ್ವಿಂಟಾಲ್", viewDetails: "ವಿವರ ನೋಡಿ" },
    marketTable: { title: "ಮಾರುಕಟ್ಟೆ ಹೋಲಿಕೆ", market: "ಮಾರುಕಟ್ಟೆ", marketRate: "ಮಾರುಕಟ್ಟೆ ದರ", estCost: "ಅಂದಾಜು ವೆಚ್ಚ", netRate: "ನಿವ್ವಳ ದರ", bestOption: "ಉತ್ತಮ ಆಯ್ಕೆ" },
    stats: { todaysPrice: "ಇಂದಿನ ದರ", myStock: "ನನ್ನ ದಾಸ್ತಾನು", activeLots: "ಸಕ್ರಿಯ ಲಾಟ್", recentTransactions: "ನನ್ನ ವಹಿವಾಟು" },
    support: { needHelp: "ಸಹಾಯ ಬೇಕೇ?", speakBtn: "ಮಾತನಾಡಿ" },
    fpoCard: { title: "ಸಾಮೂಹಿಕ ಮಾರಾಟ (FPO)", joinLot: "ಲಾಟ್ ಸೇರಿ" },
    forms: { calculateNetback: "ನಿವ್ವಳ ಆದಾಯ ಹೋಲಿಸಿ", submitPledge: "FPO ಲಾಟ್‌ಗೆ ಸೇರಿಸಿ", cancel: "ರದ್ದುಮಾಡಿ", loading: "ಲೋಡ್ ಆಗುತ್ತಿದೆ...", tapToSpeak: "ಧ್ವನಿ ಟೈಪಿಂಗ್", listening: "ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ..." },
    roles: { farmer: "ರೈತ", fpo_manager: "FPO ವ್ಯವಸ್ಥಾಪಕ", buyer: "ಖರೀದಿದಾರ", admin: "ನಿರ್ವಾಹಕ" },
    commonNav: { settings: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು", helpSupport: "ಸಹಾಯ ಮತ್ತು ಬೆಂಬಲ", logout: "ಲಾಗ್ ಔಟ್", approvalStatus: "ಅನುಮೋದನೆ ಸ್ಥಿತಿ", pending: "ಬಾಕಿ", live: "ಲೈವ್", demo: "ಡೆಮೊ" },
    authUi: { loginTitle: "ಲಾಗಿನ್", signUpTitle: "ಹೊಸ ಖಾತೆ", continueGoogle: "Google ನೊಂದಿಗೆ ಮುಂದುವರಿಯಿರಿ", signUpGoogle: "Google ನೊಂದಿಗೆ ಸೈನ್ ಅಪ್ ಮಾಡಿ", orUseEmail: "ಅಥವಾ ನಿಮ್ಮ ಇಮೇಲ್ ಬಳಸಿ", fullNameOrg: "ಪೂರ್ಣ ಹೆಸರು / ಸಂಸ್ಥೆ", district: "ಜಿಲ್ಲೆ", email: "ಇಮೇಲ್", password: "ಪಾಸ್‌ವರ್ಡ್", confirmPassword: "ಪಾಸ್‌ವರ್ಡ್ ದೃಢೀಕರಿಸಿ", forgotPassword: "ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿರಾ?", signInBtn: "ಸೈನ್ ಇನ್", signUpBtn: "ಸೈನ್ ಅಪ್", welcomeBack: "ಮರಳಿ ಸ್ವಾಗತ", helloThere: "ನಮಸ್ಕಾರ" },
    fpoNav: { dashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್", members: "ಸದಸ್ಯರು", pledges: "ರೈತ ನೋಂದಣಿ", lots: "ಸಾಮೂಹಿಕ ಲಾಟ್‌ಗಳು", buyerOffers: "ಖರೀದಿದಾರರ ಆಫರ್‌ಗಳು", ordersDispatch: "ಆರ್ಡರ್‌ಗಳು ಮತ್ತು ರವಾನೆ", weighmentPayouts: "ತೂಕ ಮತ್ತು ಪಾವತಿ", reportsAnalytics: "ವರದಿಗಳು" },
    buyerNav: { dashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್", browseProduce: "ಬೆಳೆ ನೋಡಿ", purchaseRequirements: "ಖರೀದಿ ಅಗತ್ಯಗಳು", myOffers: "ನನ್ನ ಆಫರ್‌ಗಳು", myOrders: "ನನ್ನ ಆರ್ಡರ್‌ಗಳು", deliveriesTracking: "ವಿತರಣೆ ಮತ್ತು ಟ್ರ್ಯಾಕಿಂಗ್", marketInsights: "ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ", businessProfile: "ವ್ಯಾಪಾರ ಪ್ರೊಫೈಲ್" },
    fpoDash: { title: "FPO ನಿಯಂತ್ರಣ ಕೇಂದ್ರ", membersKpi: "FPO ಸದಸ್ಯರು", totalPledgedKpi: "ಒಟ್ಟು ನೋಂದಣಿ", activeLotsKpi: "ಸಕ್ರಿಯ ಲಾಟ್‌ಗಳು", buyerOffersKpi: "ಖರೀದಿದಾರರ ಆಫರ್‌ಗಳು", totalPayoutsKpi: "ಒಟ್ಟು ಪಾವತಿ", createLot: "ಲಾಟ್ ರಚಿಸಿ", postToBuyers: "ಖರೀದಿದಾರರಿಗೆ ಕಳುಹಿಸಿ", recordWeighment: "ತೂಕ ದಾಖಲಿಸಿ", processPayouts: "ಪಾವತಿ ಮಾಡಿ" },
    buyerDash: { welcomePrefix: "ಸ್ವಾಗತ", notificationsLabel: "ಸೂಚನೆಗಳು", browseProduceBtn: "ಬೆಳೆ ನೋಡಿ", createRequirementBtn: "ಅಗತ್ಯ ಸೇರಿಸಿ", trackOrdersBtn: "ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ", activeReqsKpi: "ಸಕ್ರಿಯ ಅಗತ್ಯಗಳು", pendingOffersKpi: "ಬಾಕಿ ಆಫರ್‌ಗಳು", activeOrdersKpi: "ಸಕ್ರಿಯ ಆರ್ಡರ್‌ಗಳು", committedValueKpi: "ಒಟ್ಟು ಖರೀದಿ ಮೌಲ್ಯ" },
    advisorUi: { directAnswer: "ನೇರ ಉತ್ತರ", nextSteps: "ಮುಂದಿನ ಹಂತಗಳು", missingTitle: "ಬಾಕಿ ಮಾಹಿತಿ", sourcesCited: "ಡೇಟಾ ಮೂಲಗಳು:" },
  }),
  bn: makeRegionalStrings({
    brandTagline: "বাজার থেকে আপনার খামারে",
    nav: { dashboard: "হোম", markets: "বাজার দর", netback: "বিক্রয়ের বিকল্প", fpo: "যৌথ বিক্রয় (FPO)", buyers: "ক্রেতা বাজার", orders: "আমার লেনদেন", advisor: "AI পরামর্শদাতা", account: "অ্যাকাউন্ট" },
    greeting: { helloFarmer: "নমস্কার, কৃষক বন্ধু", subtitle: "আজকের বাজার দর ও নিট মুনাফা — সব এক জায়গায়।" },
    hero: { aiTag: "AI সুপারিশ", headlinePrefix: "আপনার পেঁয়াজের জন্য সর্বোচ্চ আনুমানিক নিট আয় পুনে বাজারে হতে পারে।", netRateLabel: "আনুমানিক নিট দর", totalNetLabel: "মোট আনুমানিক নিট", perQuintal: "/ কুইন্টাল", viewDetails: "বিস্তারিত দেখুন" },
    marketTable: { title: "বাজার তুলনা (পেঁয়াজ)", market: "বাজার", marketRate: "বাজার দর", estCost: "আনুমানিক খরচ", netRate: "নিট দর", bestOption: "সেরা বিকল্প" },
    stats: { todaysPrice: "আজকের দর", myStock: "আমার মজুদ", activeLots: "সক্রিয় লট", recentTransactions: "আমার লেনদেন" },
    support: { needHelp: "সাহায্য চাই?", speakBtn: "বলুন" },
    fpoCard: { title: "যৌথ বিক্রয় (FPO)", joinLot: "লটে যোগ দিন" },
    forms: { calculateNetback: "নিট আয় তুলনা করুন", submitPledge: "FPO লটে যোগ দিন", cancel: "বাতিল", loading: "লোড হচ্ছে...", tapToSpeak: "ভয়েস টাইপিং", listening: "শুনছি..." },
    roles: { farmer: "কৃষক", fpo_manager: "FPO ম্যানেজার", buyer: "ক্রেতা", admin: "অ্যাডমিন" },
    commonNav: { settings: "সেটিংস", helpSupport: "সাহায্য ও সহায়তা", logout: "লগ আউট", approvalStatus: "অনুমোদনের অবস্থা", pending: "মুলতুবি", live: "লাইভ", demo: "ডেমো" },
    authUi: { loginTitle: "লগইন", signUpTitle: "নতুন অ্যাকাউন্ট", continueGoogle: "Google দিয়ে চালিয়ে যান", signUpGoogle: "Google দিয়ে সাইন আপ করুন", orUseEmail: "অথবা আপনার ইমেল ব্যবহার করুন", fullNameOrg: "পুরো নাম / সংস্থা", district: "জেলা", email: "ইমেল", password: "পাসওয়ার্ড", confirmPassword: "পাসওয়ার্ড নিশ্চিত করুন", forgotPassword: "পাসওয়ার্ড ভুলে গেছেন?", signInBtn: "সাইন ইন", signUpBtn: "সাইন আপ", welcomeBack: "স্বাগতম", helloThere: "নমস্কার" },
    fpoNav: { dashboard: "ড্যাশবোর্ড", members: "সদস্য", pledges: "কৃষক নিবন্ধন", lots: "যৌথ লট", buyerOffers: "ক্রেতা অফার", ordersDispatch: "অর্ডার ও ডিসপ্যাচ", weighmentPayouts: "ওজন ও পেমেন্ট", reportsAnalytics: "রিপোর্ট ও বিশ্লেষণ" },
    buyerNav: { dashboard: "ড্যাশবোর্ড", browseProduce: "ফসল দেখুন", purchaseRequirements: "ক্রয় চাহিদা", myOffers: "আমার অফার", myOrders: "আমার অর্ডার", deliveriesTracking: "ডেলিভারি ও ট্র্যাকিং", marketInsights: "বাজার তথ্য", businessProfile: "ব্যবসায়িক প্রোফাইল" },
    fpoDash: { title: "FPO কন্ট্রোল সেন্টার", membersKpi: "FPO সদস্য", totalPledgedKpi: "মোট নিবন্ধিত", activeLotsKpi: "সক্রিয় লট", buyerOffersKpi: "ক্রেতা অফার", totalPayoutsKpi: "মোট পেমেন্ট", createLot: "লট তৈরি করুন", postToBuyers: "ক্রেতাদের পাঠান", recordWeighment: "ওজন লিখুন", processPayouts: "পেমেন্ট করুন" },
    buyerDash: { welcomePrefix: "স্বাগতম", notificationsLabel: "বিজ্ঞপ্তি", browseProduceBtn: "ফসল দেখুন", createRequirementBtn: "চাহিদা যোগ করুন", trackOrdersBtn: "অর্ডার ট্র্যাক করুন", activeReqsKpi: "সক্রিয় চাহিদা", pendingOffersKpi: "মুলতুবি অফার", activeOrdersKpi: "সক্রিয় অর্ডার", committedValueKpi: "মোট ক্রয় মূল্য" },
    advisorUi: { directAnswer: "সরাসরি উত্তর", nextSteps: "পরবর্তী পদক্ষেপ", missingTitle: "অসম্পূর্ণ তথ্য", sourcesCited: "তথ্যসূত্র:" },
  }),
  or: makeRegionalStrings({
    brandTagline: "ବଜାରରୁ ଆପଣଙ୍କ କ୍ଷେତକୁ",
    nav: { dashboard: "ମୁଖ୍ୟ ପୃଷ୍ଠା", markets: "ବଜାର ଦର", netback: "ବିକ୍ରୟ ବିକଳ୍ପ", fpo: "ମିଳିତ ବିକ୍ରୟ (FPO)", buyers: "କ୍ରେତା ବଜାର", orders: "ମୋର କାରବାର", advisor: "AI ପରାମର୍ଶଦାତା", account: "ଆକାଉଣ୍ଟ" },
    greeting: { helloFarmer: "ନମସ୍କାର, ଚାଷୀ ବନ୍ଧୁ", subtitle: "ଆଜିର ବଜାର ଦର ଏବଂ ନିଟ୍ ଆୟ — ଗୋଟିଏ ସ୍ଥାନରେ।" },
    hero: { aiTag: "AI ସୁପାରିଶ", headlinePrefix: "ଆପଣଙ୍କ ପିଆଜ ପାଇଁ ସର୍ବାଧିକ ଆନୁମାନିକ ନିଟ୍ ଆୟ ପୁଣେ ବଜାରରେ ମିଳିପାରେ।", netRateLabel: "ଆନୁମାନିକ ନିଟ୍ ଦର", totalNetLabel: "ମୋଟ ଆନୁମାନିକ ନିଟ୍", perQuintal: "/ କ୍ୱିଣ୍ଟାଲ୍", viewDetails: "ବିବରଣୀ ଦେଖନ୍ତୁ" },
    marketTable: { title: "ବଜାର ତୁଳନା", market: "ବଜାର", marketRate: "ବଜାର ଦର", estCost: "ଆନୁମାନିକ ଖର୍ଚ୍ଚ", netRate: "ନିଟ୍ ଦର", bestOption: "ସର୍ବୋତ୍ତମ ବିକଳ୍ପ" },
    stats: { todaysPrice: "ଆଜିର ଦର", myStock: "ମୋର ଷ୍ଟକ୍", activeLots: "ସକ୍ରିୟ ଲଟ୍", recentTransactions: "ମୋର କାରବାର" },
    support: { needHelp: "ସାହାଯ୍ୟ ଦରକାର କି?", speakBtn: "କୁହନ୍ତୁ" },
    fpoCard: { title: "ମିଳିତ ବିକ୍ରୟ (FPO)", joinLot: "ଲଟରେ ଯୋଗ ଦିଅନ୍ତୁ" },
    forms: { calculateNetback: "ନିଟ୍ ଆୟ ତୁଳନା କରନ୍ତୁ", submitPledge: "FPO ଲଟରେ ଯୋଡ଼ନ୍ତୁ", cancel: "ବାତିଲ୍ କରନ୍ତୁ", loading: "ଲୋଡ୍ ହେଉଛି...", tapToSpeak: "ଭଏସ୍ ଟାଇପିଂ", listening: "ଶୁଣୁଛି..." },
    roles: { farmer: "ଚାଷୀ", fpo_manager: "FPO ପରିଚାଳକ", buyer: "କ୍ରେତା", admin: "ଆଡମିନ୍" },
    commonNav: { settings: "ସେଟିଂସ୍", helpSupport: "ସାହାଯ୍ୟ ଓ ସହାୟତା", logout: "ଲଗ୍ ଆଉଟ୍", approvalStatus: "ଅନୁମୋଦନ ସ୍ଥିତି", pending: "ବାକି", live: "ଲାଇଭ୍", demo: "ଡେମୋ" },
    authUi: { loginTitle: "ଲଗଇନ୍", signUpTitle: "ନୂତନ ଆକାଉଣ୍ଟ", continueGoogle: "Google ସହିତ ଜାରି ରଖନ୍ତୁ", signUpGoogle: "Google ସହିତ ସାଇନ୍ ଅପ୍ କରନ୍ତୁ", orUseEmail: "କିମ୍ବା ଆପଣଙ୍କ ଇମେଲ୍ ବ୍ୟବହାର କରନ୍ତୁ", fullNameOrg: "ପୂର୍ଣ୍ଣ ନାମ / ସଂସ୍ଥା", district: "ଜିଲ୍ଲା", email: "ଇମେଲ୍", password: "ପାସୱାର୍ଡ", confirmPassword: "ପାସୱାର୍ଡ ନିଶ୍ଚିତ କରନ୍ତୁ", forgotPassword: "ପାସୱାର୍ଡ ଭୁଲିଗଲେ କି?", signInBtn: "ସାଇନ୍ ଇନ୍", signUpBtn: "ସାଇନ୍ ଅପ୍", welcomeBack: "ପୁନଃ ସ୍ୱାଗତ", helloThere: "ନମସ୍କାର" },
    fpoNav: { dashboard: "ଡ୍ୟାଶବୋର୍ଡ", members: "ସଦସ୍ୟ", pledges: "ଚାଷୀ ପଞ୍ଜୀକରଣ", lots: "ମିଳିତ ଲଟ୍", buyerOffers: "କ୍ରେତା ଅଫର୍", ordersDispatch: "ଅର୍ଡର ଓ ପଠାଣ", weighmentPayouts: "ଓଜନ ଓ ପେମେଣ୍ଟ", reportsAnalytics: "ରିପୋର୍ଟ" },
    buyerNav: { dashboard: "ଡ୍ୟାଶବୋର୍ଡ", browseProduce: "ଫସଲ ଦେଖନ୍ତୁ", purchaseRequirements: "କ୍ରୟ ଆବଶ୍ୟକତା", myOffers: "ମୋର ଅଫର୍", myOrders: "ମୋର ଅର୍ଡର", deliveriesTracking: "ଡେଲିଭରି ଓ ଟ୍ରାକିଂ", marketInsights: "ବଜାର ସୂଚନା", businessProfile: "ବ୍ୟବସାୟ ପ୍ରୋଫାଇଲ୍" },
    fpoDash: { title: "FPO ନିୟନ୍ତ୍ରଣ କେନ୍ଦ୍ର", membersKpi: "FPO ସଦସ୍ୟ", totalPledgedKpi: "ମୋଟ ପଞ୍ଜୀକୃତ", activeLotsKpi: "ସକ୍ରିୟ ଲଟ୍", buyerOffersKpi: "କ୍ରେତା ଅଫର୍", totalPayoutsKpi: "ମୋଟ ପେମେଣ୍ଟ", createLot: "ଲଟ୍ ତିଆରି କରନ୍ତୁ", postToBuyers: "କ୍ରେତାଙ୍କୁ ପଠାନ୍ତୁ", recordWeighment: "ଓଜନ ଲେଖନ୍ତୁ", processPayouts: "ପେମେଣ୍ଟ କରନ୍ତୁ" },
    buyerDash: { welcomePrefix: "ସ୍ୱାଗତ", notificationsLabel: "ସୂଚନା", browseProduceBtn: "ଫସଲ ଦେଖନ୍ତୁ", createRequirementBtn: "ଆବଶ୍ୟକତା ଯୋଡ଼ନ୍ତୁ", trackOrdersBtn: "ଅର୍ଡର ଟ୍ରାକ୍ କରନ୍ତୁ", activeReqsKpi: "ସକ୍ରିୟ ଆବଶ୍ୟକତା", pendingOffersKpi: "ବାକି ଅଫର୍", activeOrdersKpi: "ସକ୍ରିୟ ଅର୍ଡର", committedValueKpi: "ମୋଟ କ୍ରୟ ମୂଲ୍ୟ" },
    advisorUi: { directAnswer: "ସିଧାସଳଖ ଉତ୍ତର", nextSteps: "ପରବର୍ତ୍ତୀ ପଦକ୍ଷେପ", missingTitle: "ଅଧୁରା ସୂଚନା", sourcesCited: "ଡେଟା ଉତ୍ସ:" },
  }),
  ml: makeRegionalStrings({
    brandTagline: "വിപണിയിൽ നിന്ന് നിങ്ങളുടെ കൃഷിയിടത്തിലേക്ക്",
    nav: { dashboard: "ഹോം", markets: "വിപണി വില", netback: "വിൽപ്പന അവസരങ്ങൾ", fpo: "കൂട്ടായ വിൽപ്പന (FPO)", buyers: "വാങ്ങുന്നവർ", orders: "എന്റെ ഇടപാടുകൾ", advisor: "AI ഉപദേശകൻ", account: "അക്കൗണ്ട്" },
    greeting: { helloFarmer: "നമസ്കാരം, കർഷക സുഹൃത്തേ", subtitle: "ഇന്നത്തെ വിപണി വിലയും അറ്റ ​​ലാഭവും — ഒരിടത്ത്." },
    hero: { aiTag: "AI ശുപാർശ", headlinePrefix: "നിങ്ങളുടെ ഉള്ളിക്ക് ഏറ്റവും ഉയർന്ന അറ്റ ​​വരുമാനം പൂനെ വിപണിയിൽ ലഭിച്ചേക്കാം.", netRateLabel: "അറ്റ നിരക്ക് (അനുമാനം)", totalNetLabel: "ആകെ അറ്റ ​​വരുമാനം", perQuintal: "/ ക്വിന്റൽ", viewDetails: "വിശദാംശങ്ങൾ കാണുക" },
    marketTable: { title: "വിപണി താരതമ്യം", market: "വിപണി", marketRate: "വിപണി വില", estCost: "ചെലവ്", netRate: "അറ്റ നിരക്ക്", bestOption: "മികച്ച ഓപ്ഷൻ" },
    stats: { todaysPrice: "ഇന്നത്തെ വില", myStock: "എന്റെ ശേഖരം", activeLots: "സജീവ ലോട്ടുകൾ", recentTransactions: "എന്റെ ഇടപാടുകൾ" },
    support: { needHelp: "സഹായം വേണോ?", speakBtn: "സംസാരിക്കുക" },
    fpoCard: { title: "കൂട്ടായ വിൽപ്പന (FPO)", joinLot: "ലോട്ടിൽ ചേരുക" },
    forms: { calculateNetback: "അറ്റ ​​വരുമാനം താരതമ്യം ചെയ്യുക", submitPledge: "FPO ലോട്ടിൽ ചേർക്കുക", cancel: "റദ്ദാക്കുക", loading: "ലോഡ് ചെയ്യുന്നു...", tapToSpeak: "വോയ്സ് ടൈപ്പിംഗ്", listening: "കേൾക്കുന്നു..." },
    roles: { farmer: "കർഷകൻ", fpo_manager: "FPO മാനേജർ", buyer: "വാങ്ങുന്നയാൾ", admin: "അഡ്മിൻ" },
    commonNav: { settings: "ക്രമീകരണങ്ങൾ", helpSupport: "സഹായവും പിന്തുണയും", logout: "ലോഗ് ഔട്ട്", approvalStatus: "അംഗീകാര നില", pending: "ബാക്കിയുള്ളത്", live: "ലൈവ്", demo: "ഡെമോ" },
    authUi: { loginTitle: "ലോഗിൻ", signUpTitle: "പുതിയ അക്കൗണ്ട്", continueGoogle: "Google വഴി തുടരുക", signUpGoogle: "Google വഴി സൈൻ അപ്പ് ചെയ്യുക", orUseEmail: "അല്ലെങ്കിൽ ഇമെയിൽ ഉപയോഗിക്കുക", fullNameOrg: "മുഴുവൻ പേര് / സ്ഥാപനം", district: "ജില്ല", email: "ഇമെയിൽ", password: "പാസ്‌വേഡ്", confirmPassword: "പാസ്‌വേഡ് സ്ഥിരീകരിക്കുക", forgotPassword: "പാസ്‌വേഡ് മറന്നോ?", signInBtn: "സൈൻ ഇൻ", signUpBtn: "സൈൻ അപ്പ്", welcomeBack: "വീണ്ടും സ്വാഗതം", helloThere: "നമസ്കാരം" },
    fpoNav: { dashboard: "ഡാഷ്‌ബോർഡ്", members: "അംഗങ്ങൾ", pledges: "കർഷക രജിസ്ട്രേഷൻ", lots: "കൂട്ടായ ലോട്ടുകൾ", buyerOffers: "വാങ്ങുന്നവരുടെ ഓഫറുകൾ", ordersDispatch: "ഓർഡറുകളും ഡിസ്പാച്ചും", weighmentPayouts: "തൂക്കവും പേയ്‌മെന്റും", reportsAnalytics: "റിപ്പോർട്ടുകൾ" },
    buyerNav: { dashboard: "ഡാഷ്‌ബോർഡ്", browseProduce: "ഉൽപ്പന്നങ്ങൾ കാണുക", purchaseRequirements: "വാങ്ങൽ ആവശ്യങ്ങൾ", myOffers: "എന്റെ ഓഫറുകൾ", myOrders: "എന്റെ ഓർഡറുകൾ", deliveriesTracking: "ഡെലിവറി & ട്രാക്കിംഗ്", marketInsights: "വിപണി വിവരങ്ങൾ", businessProfile: "ബിസിനസ് പ്രൊഫൈൽ" },
    fpoDash: { title: "FPO കൺട്രോൾ സെന്റർ", membersKpi: "FPO അംഗങ്ങൾ", totalPledgedKpi: "ആകെ രജിസ്റ്റർ ചെയ്തത്", activeLotsKpi: "സജീവ ലോട്ടുകൾ", buyerOffersKpi: "വാങ്ങുന്നവരുടെ ഓഫറുകൾ", totalPayoutsKpi: "ആകെ പേയ്‌മെന്റ്", createLot: "ലോട്ട് ഉണ്ടാക്കുക", postToBuyers: "വാങ്ങുന്നവർക്ക് അയയ്ക്കുക", recordWeighment: "തൂക്കം രേഖപ്പെടുത്തുക", processPayouts: "പേയ്‌മെന്റ് നൽകുക" },
    buyerDash: { welcomePrefix: "സ്വാഗതം", notificationsLabel: "അറിയിപ്പുകൾ", browseProduceBtn: "ഉൽപ്പന്നങ്ങൾ കാണുക", createRequirementBtn: "ആവശ്യം ചേർക്കുക", trackOrdersBtn: "ഓർഡറുകൾ ട്രാക്ക് ചെയ്യുക", activeReqsKpi: "സജീവ ആവശ്യങ്ങൾ", pendingOffersKpi: "ബാക്കിയുള്ള ഓഫറുകൾ", activeOrdersKpi: "സജീവ ഓർഡറുകൾ", committedValueKpi: "ആകെ വാങ്ങൽ മൂല്യം" },
    advisorUi: { directAnswer: "നേരിട്ടുള്ള ഉത്തരം", nextSteps: "അടുത്ത ഘട്ടങ്ങൾ", missingTitle: "ബാക്കിയുള്ള വിവരങ്ങൾ", sourcesCited: "ഡാറ്റ സ്രോതസ്സുകൾ:" },
  }),
};

export function getTranslations(locale: LocaleCode): UIStrings {
  return TRANSLATIONS[locale] ?? TRANSLATIONS.mr;
}

export function getLanguageMeta(locale: LocaleCode): LanguageMeta {
  return LANGUAGES.find((l) => l.code === locale) ?? LANGUAGES[0]!;
}
