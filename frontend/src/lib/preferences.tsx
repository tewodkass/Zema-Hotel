import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";
export type Language = "en" | "am";

const TRANSLATIONS = {
  en: {
    brandTagline: "Stay Smart • Manage Better",
    browseStays: "Browse Stays",
    myBookings: "My Bookings",
    staffPortal: "Staff Portal",
    signIn: "Sign In",
    signOut: "Sign Out",
    heroBadge: "ZEMA Hospitality Group • Addis Ababa & Hawassa",
    heroTitlePrefix: "Experience Ethiopian Luxury Across Every",
    heroTitleSuffix: "Branch",
    heroSubtitle:
      "Reserve signature rooms across Bole Flagship, Piassa Heritage, and Hawassa Lakeside with instant confirmation, transparent rates, and flexible cancellation.",
    highlightComfort: "5-Star Comfort",
    highlightInstant: "Instant Confirmation",
    highlightBranches: "3 Signature Branches",
    highlightCancel: "Free 24h Cancellation",
    cityLabel: "City / Destination",
    cityPlaceholder: "All Cities (Addis, Hawassa)",
    checkInLabel: "Check-in",
    checkOutLabel: "Check-out",
    guestsLabel: "Guests",
    searchRooms: "Search Rooms",
    policyPrefix: "Cancellation Policy:",
    policyBody: "Free cancellation up to",
    policyMiddle: "hours before check-in;",
    policySuffix: "fee afterwards.",
    showingNights: "Showing availability for",
    nightsWord: "night(s)",
    checkingAvail: "Checking live room availability across ZEMA branches...",
    starBranch: "-Star Branch",
    leftCount: "left",
    soldOut: "Sold Out",
    perNight: "/ night",
    bookNow: "Book Now",
    upTo: "Up to",
    guestsWord: "guests",
    noMatchingRooms: "No room types match your guest filter at this branch.",
    confirmedTitle: "Reservation Confirmed! Code:",
    viewMyBooking: "View My Booking",
    completeBooking: "Complete Your Reservation",
    fullName: "Full Name",
    email: "Email",
    phone: "Phone (+251 ...)",
    nationality: "Nationality",
    specialRequests: "Special requests (e.g., airport pickup, late arrival)",
    cancel: "Cancel",
    confirmReservation: "Confirm Reservation",
    bookingProgress: "Booking...",
    myReservationsTitle: "My Reservations",
    myReservationsDesc:
      "Look up a reservation using your booking code (e.g. ZEMA-XXXXXX) or view all stays linked to your account.",
    bookingCodePh: "Booking Code (e.g. ZEMA-A1B2C3)",
    phoneOptPh: "Phone (optional)",
    findReservation: "Find Reservation",
    loadingReservations: "Loading reservations...",
    noReservations: "No reservations found yet. Search with your booking code or book a stay!",
    cancelBooking: "Cancel Booking",
    assignedAtCheckin: "Assigned at check-in",
    totalInclTax: "Total (incl. tax):",
    paidLabel: "Paid:",
    // Login Page
    backToPortal: "Back to ZEMA Booking Portal",
    welcomeBack: "Welcome Back to ZEMA",
    createGuestAccount: "Create Guest Account",
    loginSubtitle: "Sign in to manage hotel operations or your bookings",
    registerSubtitle: "Register to book and manage your stays across ZEMA branches",
    signInTab: "Sign In",
    guestSignUpTab: "Guest Sign Up",
    emailOrUsername: "Email or Username",
    passwordLabel: "Password",
    signingIn: "Signing in...",
    demoAccountsTitle: "Quick Demo Accounts (Password: Zema@2026)",
    creatingAccount: "Creating account...",
    createAccountBtn: "Create Account",
    // Admin Dashboard
    navOverview: "Dashboard & Reports",
    navReservations: "Reservations & Desk",
    navRooms: "Branches & Rooms",
    navGuests: "Guests (CRM)",
    navBilling: "Billing & Invoices",
    navHousekeeping: "Housekeeping",
    navRestaurant: "Restaurant POS",
    navInventory: "Inventory & Expenses",
    navStaff: "Staff & Roles",
    customerPortalLink: "Customer Booking Portal",
    allBranchesOpt: "All ZEMA Branches",
    occupancyRate: "Occupancy Rate",
    collectedRevenue: "Collected Revenue",
    netProfit: "Net Profit",
    activeReservations: "Active Reservations",
    branchComparison: "Branch Financial & Occupancy Comparison",
    lowStockAlerts: "Low Inventory Alerts",
  },
  am: {
    brandTagline: "በብልሃት ይቆዩ • በተሻለ ያስተዳድሩ",
    browseStays: "ክፍሎችን ይመልከቱ",
    myBookings: "የእኔ ቦታ ማስያዣዎች",
    staffPortal: "የሰራተኞች ፓነል",
    signIn: "ግባ / Sign In",
    signOut: "ውጣ",
    heroBadge: "ዜማ ሆቴል ግሩፕ • አዲስ አበባ እና ሀዋሳ",
    heroTitlePrefix: "ልዩ የኢትዮጵያ መስተንግዶ በሁሉም የ",
    heroTitleSuffix: "ቅርንጫፎች",
    heroSubtitle:
      "በቦሌ ፍላግሺፕ፣ በፒያሳ ሄሪቴጅ እና በሀዋሳ ሌክሳይድ ቅርንጫፎቻችን ዘመናዊ ክፍሎችን በፈጣን ማረጋገጫ እና በግልጽ ዋጋ በቀጥታ ይያዙ።",
    highlightComfort: "ባለ 5-ኮከብ ምቾት",
    highlightInstant: "ፈጣን ማረጋገጫ",
    highlightBranches: "3 ልዩ ቅርንጫፎች",
    highlightCancel: "የ24 ሰዓት ነጻ ስረዛ",
    cityLabel: "ከተማ / መዳረሻ",
    cityPlaceholder: "ሁሉም ከተሞች (አዲስ አበባ፣ ሀዋሳ)",
    checkInLabel: "መግቢያ ቀን",
    checkOutLabel: "መውጫ ቀን",
    guestsLabel: "የእንግዳ ብዛት",
    searchRooms: "ክፍሎችን ፈልግ",
    policyPrefix: "የስረዛ ፖሊሲ፡",
    policyBody: "ከመግቢያ ሰዓት ቢያንስ",
    policyMiddle: "ሰዓት በፊት ከተሰረዘ ነጻ ነው፤ ከዚያ በኋላ",
    policySuffix: "ቅጣት አለው።",
    showingNights: "የተመረጠው ቆይታ፡",
    nightsWord: "ሌሊት",
    checkingAvail: "በዜማ ቅርንጫፎች ያሉ ክፍት ክፍሎችን በመፈተሽ ላይ...",
    starBranch: "-ኮከብ ቅርንጫፍ",
    leftCount: "ቀርቷል",
    soldOut: "ተይዟል",
    perNight: "/ ሌሊት",
    bookNow: "አሁን ይያዙ",
    upTo: "እስከ",
    guestsWord: "እንግዶች",
    noMatchingRooms: "በዚህ ቅርንጫፍ ለተመረጠው የእንግዳ ብዛት የሚሆን ክፍል የለም።",
    confirmedTitle: "ቦታ ማስያዝዎ ተረጋግጧል! ኮድ፡",
    viewMyBooking: "ቦታ ማስያዣዬን እይ",
    completeBooking: "ቦታ ማስያዝዎን ያጠናቅቁ",
    fullName: "ሙሉ ስም",
    email: "ኢሜይል",
    phone: "ስልክ ቁጥር (+251 ...)",
    nationality: "ዜግነት",
    specialRequests: "ልዩ ጥያቄ (ለምሳሌ፡ የአውሮፕላን ማረፊያ አቀባበል)",
    cancel: "ተመለስ",
    confirmReservation: "ቦታ ማስያዙን አረጋግጥ",
    bookingProgress: "በመመዝገብ ላይ...",
    myReservationsTitle: "የእኔ ቦታ ማስያዣዎች",
    myReservationsDesc:
      "የማረጋገጫ ኮድዎን (ለምሳሌ ZEMA-XXXXXX) በማስገባት ወይም በመለያዎ ገብተው የያዙትን ክፍል ይመልከቱ።",
    bookingCodePh: "የማረጋገጫ ኮድ (ZEMA-XXXXXX)",
    phoneOptPh: "ስልክ (አማራጭ)",
    findReservation: "ቦታ ማስያዣ ፈልግ",
    loadingReservations: "በመፈለግ ላይ...",
    noReservations: "እስካሁን የተያዘ ቦታ አልተገኘም። በኮድ ይፈልጉ ወይም አዲስ ክፍል ይያዙ!",
    cancelBooking: "ቦታ ማስያዙን ሰርዝ",
    assignedAtCheckin: "Check-in ሲያደርጉ ይመደባል",
    totalInclTax: "ጠቅላላ (ከታክስ ጋር)፡",
    paidLabel: "የተከፈለ፡",
    // Login Page
    backToPortal: "ወደ ዜማ የደንበኛ መግቢያ ተመለስ",
    welcomeBack: "እንኳን ወደ ዜማ በደህና መጡ",
    createGuestAccount: "የእንግዳ መለያ ይፍጠሩ",
    loginSubtitle: "የሆቴሉን አስተዳደር ወይም የራስዎን ቦታ ማስያዣ ለማየት ይግቡ",
    registerSubtitle: "በሁሉም የዜማ ቅርንጫፎች በቀላሉ ክፍል ለመያዝ ይመዝገቡ",
    signInTab: "ግባ",
    guestSignUpTab: "አዲስ ተመዝገብ",
    emailOrUsername: "ኢሜይል ወይም የተጠቃሚ ስም",
    passwordLabel: "የይለፍ ቃል",
    signingIn: "በመግባት ላይ...",
    demoAccountsTitle: "ፈጣን የሙከራ መለያዎች (Password: Zema@2026)",
    creatingAccount: "መለያ በመፍጠር ላይ...",
    createAccountBtn: "መለያ ፍጠር",
    // Admin Dashboard
    navOverview: "ዳሽቦርድ እና ሪፖርቶች",
    navReservations: "ቦታ ማስያዣ እና Desk",
    navRooms: "ቅርንጫፎች እና ክፍሎች",
    navGuests: "እንግዶች (CRM)",
    navBilling: "ክፍያ እና ደረሰኞች",
    navHousekeeping: "ጽዳት (Housekeeping)",
    navRestaurant: "ሬስቶራንት POS",
    navInventory: "ክምችት እና ወጪዎች",
    navStaff: "ሰራተኞች እና ፈቃዶች",
    customerPortalLink: "የደንበኛ Booking ገጽ",
    allBranchesOpt: "ሁሉም የዜማ ቅርንጫፎች",
    occupancyRate: "የክፍል መያዝ መጠን",
    collectedRevenue: "የተሰበሰበ ገቢ",
    netProfit: "የተጣራ ትርፍ",
    activeReservations: "ንቁ ቦታ ማስያዣዎች",
    branchComparison: "የቅርንጫፎች የፋይናንስ እና የክፍል ንጽጽር",
    lowStockAlerts: "ያለቀ/ዝቅተኛ ክምችት ማስጠንቀቂያ",
  },
} as const;

export type TranslationDict = { [K in keyof typeof TRANSLATIONS.en]: string };

interface PreferencesContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: TranslationDict;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem("zema_theme");
    return saved === "dark" ? "dark" : "light";
  });

  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem("zema_lang");
    return saved === "am" ? "am" : "en";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("zema_theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("zema_lang", lang);
  }, [lang]);

  const toggleTheme = () => setTheme((prev) => (prev === "light" ? "dark" : "light"));
  const setLang = (next: Language) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === "en" ? "am" : "en"));

  return (
    <PreferencesContext.Provider
      value={{
        theme,
        toggleTheme,
        lang,
        setLang,
        toggleLang,
        t: TRANSLATIONS[lang],
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used within PreferencesProvider");
  return ctx;
}
