import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  BedDouble,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  LogOut,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  XCircle,
} from "lucide-react";
import { StatusBadge, ThemeLangControls, ZemaLogo } from "../components/ZemaBrand";
import { apiFetch, formatMoney } from "../lib/api";
import { useAuth } from "../lib/auth";
import { usePreferences } from "../lib/preferences";
import type { Branch, HotelProfile, Reservation, RoomType } from "../lib/types";

interface PortalSearchResponse {
  check_in: string;
  check_out: string;
  nights: number;
  policy: HotelProfile;
  branches: Branch[];
}

const HERO_SLIDES = [
  {
    url: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1800&q=85",
    captionEn: "ZEMA Bole Flagship • Poolside Sanctuary",
    captionAm: "ዜማ ቦሌ ፍላግሺፕ • የመዋኛ ገንዳ እና መዝናኛ",
  },
  {
    url: "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1800&q=85",
    captionEn: "Executive Suites • Timeless Luxury",
    captionAm: "ኤግዚኪዩቲቭ ስዊትስ • ልዩ ምቾት",
  },
  {
    url: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1800&q=85",
    captionEn: "ZEMA Hawassa Lakeside • Sunset Views",
    captionAm: "ዜማ ሀዋሳ ሌክሳይድ • የሐይቅ ዳርቻ እይታ",
  },
  {
    url: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1800&q=85",
    captionEn: "Signature Rooms • Smart Comfort",
    captionAm: "ዘመናዊ ክፍሎች • ምቹ ቆይታ",
  },
  {
    url: "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1800&q=85",
    captionEn: "Ethiopian Hospitality • Fine Dining & Lounge",
    captionAm: "የኢትዮጵያ መስተንግዶ • ሬስቶራንት እና ላውንጅ",
  },
];

function addDays(base: Date, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

export function BookingPortalPage() {
  const { user, logout } = useAuth();
  const { t, lang } = usePreferences();
  const [activeTab, setActiveTab] = useState<"explore" | "bookings">("explore");
  const [heroSlide, setHeroSlide] = useState(0);

  const [city, setCity] = useState("");
  const [checkIn, setCheckIn] = useState(() => addDays(new Date(), 1));
  const [checkOut, setCheckOut] = useState(() => addDays(new Date(), 3));
  const [guests, setGuests] = useState(2);

  const [searchResult, setSearchResult] = useState<PortalSearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Booking Modal State
  const [selectedOffer, setSelectedOffer] = useState<{
    branch: Branch;
    roomType: RoomType;
  } | null>(null);
  const [bookingForm, setBookingForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    nationality: "Ethiopian",
    special_requests: "",
  });
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Reservation | null>(null);

  // My Bookings State
  const [lookupCode, setLookupCode] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [myBookings, setMyBookings] = useState<Reservation[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  // Rotating hero hotel background animation
  useEffect(() => {
    const timer = setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const runSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        check_in: checkIn,
        check_out: checkOut,
        guests: String(guests),
      });
      if (city.trim()) params.set("city", city.trim());
      const data = await apiFetch<PortalSearchResponse>(
        `/hotel/portal/search/?${params.toString()}`
      );
      setSearchResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load available rooms.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSearch();
  }, []);

  useEffect(() => {
    if (user) {
      setBookingForm((prev) => ({
        ...prev,
        full_name: `${user.first_name} ${user.last_name}`.trim() || user.username,
        email: user.email,
        phone: user.phone || prev.phone,
      }));
    }
  }, [user]);

  const loadMyBookings = async (codeOverride?: string) => {
    setBookingsLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      const code = codeOverride ?? lookupCode.trim();
      if (code) {
        params.set("booking_code", code);
        if (lookupPhone.trim()) params.set("phone", lookupPhone.trim());
      }
      const query = params.toString() ? `?${params.toString()}` : "";
      const list = await apiFetch<Reservation[]>(`/hotel/portal/bookings/${query}`);
      setMyBookings(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load bookings.");
    } finally {
      setBookingsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "bookings" && (user || lookupCode.trim())) {
      loadMyBookings();
    }
  }, [activeTab, user]);

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOffer) return;
    setBookingSubmitting(true);
    setError("");
    try {
      const created = await apiFetch<Reservation>("/hotel/portal/book/", {
        method: "POST",
        body: JSON.stringify({
          branch: selectedOffer.branch.id,
          room_type: selectedOffer.roomType.id,
          check_in_date: checkIn,
          check_out_date: checkOut,
          adults: guests,
          children: 0,
          ...bookingForm,
        }),
      });
      setConfirmedBooking(created);
      setSelectedOffer(null);
      setLookupCode(created.booking_code);
      runSearch();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed.");
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleCancelBooking = async (booking: Reservation) => {
    if (
      !window.confirm(
        `Cancel reservation ${booking.booking_code}? Free cancellation applies at least ${
          searchResult?.policy.free_cancellation_hours ?? 24
        } hours before check-in.`
      )
    ) {
      return;
    }
    try {
      const updated = await apiFetch<Reservation>(
        `/hotel/portal/bookings/${booking.id}/cancel/`,
        {
          method: "POST",
          body: JSON.stringify({ booking_code: booking.booking_code }),
        }
      );
      setMyBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      runSearch();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cancellation failed.");
    }
  };

  return (
    <div className="min-h-screen bg-[#fdfaf3] text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Sticky Navigation */}
      <header className="sticky top-0 z-30 border-b border-amber-400/20 bg-[#06234b]/95 backdrop-blur-md dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <ZemaLogo />

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              onClick={() => setActiveTab("explore")}
              className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition ${
                activeTab === "explore"
                  ? "bg-[#d99b16] text-[#06234b] shadow"
                  : "text-slate-200 hover:bg-white/10"
              }`}
            >
              {t.browseStays}
            </button>
            <button
              onClick={() => setActiveTab("bookings")}
              className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition ${
                activeTab === "bookings"
                  ? "bg-[#d99b16] text-[#06234b] shadow"
                  : "text-slate-200 hover:bg-white/10"
              }`}
            >
              {t.myBookings}
            </button>

            {user && user.role !== "CUSTOMER" && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs sm:text-sm font-semibold text-amber-300 ring-1 ring-amber-400/30 hover:bg-white/20"
              >
                <LayoutDashboard className="h-4 w-4" />
                {t.staffPortal}
              </Link>
            )}

            <ThemeLangControls variant="dark-header" />

            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden text-xs font-medium text-amber-200 lg:inline">
                  {user.first_name || user.username}
                </span>
                <button
                  onClick={logout}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/20 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {t.signOut}
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="rounded-xl border border-amber-400/50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-amber-300 hover:bg-amber-400/10"
              >
                {t.signIn}
              </Link>
            )}
          </div>
        </div>
      </header>

      {activeTab === "explore" ? (
        <>
          {/* Animated Luxury Hotel Hero */}
          <section className="relative overflow-hidden bg-[#06234b] pb-20 pt-14 text-white">
            {/* Rotating Hotel Background Slides with Ken Burns zoom-pan */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {HERO_SLIDES.map((slide, idx) => (
                <div
                  key={slide.url}
                  className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                    idx === heroSlide ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <img
                    src={slide.url}
                    alt={slide.captionEn}
                    className={`h-full w-full object-cover ${
                      idx === heroSlide ? "animate-ken-burns" : ""
                    }`}
                  />
                </div>
              ))}
              {/* Balanced Navy Atmospheric Overlay so hotel photography shines clearly */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#041733]/65 via-[#06234b]/38 to-transparent dark:from-slate-950/72 dark:via-[#06234b]/45 dark:to-slate-950/25" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#041733]/50 via-transparent to-transparent" />
              {/* Ambient Gold Shimmer Orbs */}
              <div className="animate-float-orb absolute -left-16 top-16 h-72 w-72 rounded-full bg-amber-400/15 blur-3xl" />
              <div className="animate-float-orb-delayed absolute right-10 top-10 h-80 w-80 rounded-full bg-sky-400/10 blur-3xl" />
            </div>

            <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
              <div className="grid items-center gap-8 lg:grid-cols-12">
                <div className="animate-fade-up lg:col-span-8">
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/15 px-4 py-1.5 text-xs font-semibold text-amber-300 backdrop-blur-sm">
                    <Sparkles className="h-3.5 w-3.5" />
                    {t.heroBadge}
                  </div>
                  <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-[3.25rem]">
                    {t.heroTitlePrefix}{" "}
                    <span className="bg-gradient-to-r from-amber-300 via-[#f2b729] to-amber-200 bg-clip-text text-transparent">
                      ZEMA ዜማ
                    </span>{" "}
                    {t.heroTitleSuffix}
                  </h1>
                  <p className="mt-4 max-w-2xl text-base text-slate-200 sm:text-lg">
                    {t.heroSubtitle}
                  </p>

                  {/* 4 Luxury Trust Highlights */}
                  <div className="mt-6 flex flex-wrap gap-3 text-xs font-semibold text-amber-100">
                    {[
                      { icon: <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />, label: t.highlightComfort },
                      { icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />, label: t.highlightInstant },
                      { icon: <Award className="h-3.5 w-3.5 text-amber-300" />, label: t.highlightBranches },
                      { icon: <Clock className="h-3.5 w-3.5 text-sky-300" />, label: t.highlightCancel },
                    ].map((pill) => (
                      <span
                        key={pill.label}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 backdrop-blur-sm ring-1 ring-white/15"
                      >
                        {pill.icon}
                        {pill.label}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Floating Brand Card + Slide Indicator */}
                <div className="hidden flex-col items-end gap-4 lg:col-span-4 lg:flex">
                  <div className="rounded-3xl bg-white/95 p-5 shadow-2xl ring-4 ring-amber-400/40 backdrop-blur transition duration-500 hover:scale-[1.02]">
                    <img
                      src="/zema-logo.png"
                      alt="ZEMA ዜማ"
                      className="h-40 w-auto object-contain"
                    />
                  </div>
                  <div className="flex items-center gap-2 rounded-full bg-slate-950/60 px-3.5 py-1.5 text-xs text-amber-200 backdrop-blur-md ring-1 ring-white/15">
                    <span>
                      {lang === "am"
                        ? HERO_SLIDES[heroSlide].captionAm
                        : HERO_SLIDES[heroSlide].captionEn}
                    </span>
                    <div className="ml-2 flex gap-1">
                      {HERO_SLIDES.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setHeroSlide(idx)}
                          aria-label={`Slide ${idx + 1}`}
                          className={`h-1.5 rounded-full transition-all ${
                            idx === heroSlide ? "w-5 bg-[#f2b729]" : "w-1.5 bg-white/40"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Glassmorphism Floating Search Bar */}
              <form
                onSubmit={runSearch}
                className="mt-10 grid gap-3 rounded-2xl bg-white/95 p-4 text-slate-900 shadow-2xl ring-1 ring-amber-400/40 backdrop-blur-md dark:bg-slate-900/95 dark:text-slate-100 dark:ring-amber-400/25 sm:grid-cols-2 lg:grid-cols-5"
              >
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                    {t.cityLabel}
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-[#d99b16]" />
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder={t.cityPlaceholder}
                      className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                    {t.checkInLabel}
                  </label>
                  <div className="relative">
                    <CalendarDays className="absolute left-3 top-2.5 h-4 w-4 text-[#d99b16]" />
                    <input
                      type="date"
                      value={checkIn}
                      onChange={(e) => setCheckIn(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                    {t.checkOutLabel}
                  </label>
                  <div className="relative">
                    <CalendarDays className="absolute left-3 top-2.5 h-4 w-4 text-[#d99b16]" />
                    <input
                      type="date"
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                    {t.guestsLabel}
                  </label>
                  <div className="relative">
                    <Users className="absolute left-3 top-2.5 h-4 w-4 text-[#d99b16]" />
                    <input
                      type="number"
                      min={1}
                      max={6}
                      value={guests}
                      onChange={(e) => setGuests(Number(e.target.value) || 1)}
                      className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d99b16] to-[#f2b729] py-2.5 text-sm font-bold text-[#06234b] shadow-lg transition hover:brightness-105"
                  >
                    <Search className="h-4 w-4" />
                    {t.searchRooms}
                  </button>
                </div>
              </form>
            </div>
          </section>

          {/* Main Results */}
          <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
            {confirmedBooking && (
              <div className="mb-8 rounded-2xl border border-emerald-300 bg-emerald-50 p-6 shadow-sm dark:border-emerald-700 dark:bg-emerald-950/50">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <h3 className="text-lg font-bold text-emerald-900 dark:text-emerald-200">
                        {t.confirmedTitle} {confirmedBooking.booking_code}
                      </h3>
                      <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-300">
                        {confirmedBooking.branch_name} • {confirmedBooking.room_type_name} (Room #
                        {confirmedBooking.room_number}) • {confirmedBooking.check_in_date} →{" "}
                        {confirmedBooking.check_out_date} ({confirmedBooking.nights}{" "}
                        {t.nightsWord})
                      </p>
                      <p className="mt-1 text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                        {t.totalInclTax} {formatMoney(confirmedBooking.invoice_total)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setConfirmedBooking(null);
                      setActiveTab("bookings");
                    }}
                    className="rounded-xl bg-[#06234b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d346b] dark:bg-[#d99b16] dark:text-[#06234b]"
                  >
                    {t.viewMyBooking}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div className="mb-6 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-800">
                {error}
              </div>
            )}

            {searchResult?.policy && (
              <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-3.5 text-sm shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                <div className="flex items-center gap-2 text-[#06234b] dark:text-slate-200">
                  <ShieldCheck className="h-5 w-5 text-[#d99b16]" />
                  <span>
                    <strong>{t.policyPrefix}</strong> {t.policyBody}{" "}
                    <strong>{searchResult.policy.free_cancellation_hours}h</strong>{" "}
                    {t.policyMiddle} {searchResult.policy.late_cancellation_fee_percent}%{" "}
                    {t.policySuffix}
                  </span>
                </div>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.showingNights} {searchResult.nights} {t.nightsWord}
                </span>
              </div>
            )}

            {loading ? (
              <div className="py-16 text-center text-slate-500 dark:text-slate-400">
                {t.checkingAvail}
              </div>
            ) : (
              <div className="space-y-10">
                {searchResult?.branches.map((branch) => (
                  <section
                    key={branch.id}
                    className="group overflow-hidden rounded-3xl bg-white shadow-md ring-1 ring-slate-200 transition hover:shadow-xl dark:bg-slate-900 dark:ring-slate-800"
                  >
                    <div className="grid lg:grid-cols-12">
                      <div className="relative h-64 overflow-hidden bg-[#06234b] lg:col-span-4 lg:h-auto">
                        {branch.image_url ? (
                          <img
                            src={branch.image_url}
                            alt={branch.name}
                            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-amber-300">
                            <Building2 className="h-14 w-14" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#06234b]/70 via-transparent to-transparent" />
                        <div className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-[#06234b]/90 px-3 py-1 text-xs font-bold text-amber-300 backdrop-blur">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {branch.star_rating}
                          {t.starBranch}
                        </div>
                      </div>

                      <div className="p-6 lg:col-span-8">
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
                          <div>
                            <h2 className="text-2xl font-bold text-[#06234b] dark:text-white">
                              {branch.name}
                            </h2>
                            <p className="mt-1 flex flex-wrap items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-4 w-4 text-[#d99b16]" />
                                {branch.address}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Phone className="h-4 w-4 text-[#d99b16]" />
                                {branch.phone}
                              </span>
                            </p>
                          </div>
                          <span className="rounded-xl bg-amber-50 px-3 py-1 text-xs font-bold text-[#06234b] ring-1 ring-amber-300/60 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30">
                            {branch.city}
                          </span>
                        </div>

                        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                          {branch.description}
                        </p>

                        <div className="mt-5 grid gap-4 md:grid-cols-2">
                          {branch.room_types.length === 0 ? (
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                              {t.noMatchingRooms}
                            </p>
                          ) : (
                            branch.room_types.map((rt) => {
                              const avail = rt.available_rooms ?? 0;
                              const stayTotal =
                                Number(rt.base_price) * (searchResult?.nights || 1);
                              return (
                                <div
                                  key={rt.id}
                                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:-translate-y-0.5 hover:border-[#d99b16] hover:shadow-md dark:border-slate-800 dark:bg-slate-800/70"
                                >
                                  <div>
                                    <div className="flex items-start justify-between gap-2">
                                      <div>
                                        <h3 className="font-bold text-[#06234b] dark:text-white">
                                          {rt.name}
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                          <BedDouble className="mr-1 inline h-3.5 w-3.5 text-[#d99b16]" />
                                          {rt.bed_type} • {rt.size_sqm} m² • {t.upTo}{" "}
                                          {rt.max_adults + rt.max_children} {t.guestsWord}
                                        </p>
                                      </div>
                                      <span
                                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                          avail > 0
                                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                            : "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                                        }`}
                                      >
                                        {avail > 0 ? `${avail} ${t.leftCount}` : t.soldOut}
                                      </span>
                                    </div>

                                    <div className="mt-3 flex flex-wrap gap-1.5">
                                      {rt.amenities?.map((am) => (
                                        <span
                                          key={am}
                                          className="rounded-lg bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
                                        >
                                          {am}
                                        </span>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-700">
                                    <div>
                                      <div className="text-base font-extrabold text-[#06234b] dark:text-amber-300">
                                        {formatMoney(rt.base_price)}
                                        <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                                          {" "}
                                          {t.perNight}
                                        </span>
                                      </div>
                                      <div className="text-xs text-slate-500 dark:text-slate-400">
                                        {searchResult.nights} {t.nightsWord}:{" "}
                                        {formatMoney(stayTotal)}
                                      </div>
                                    </div>
                                    <button
                                      disabled={avail === 0}
                                      onClick={() => setSelectedOffer({ branch, roomType: rt })}
                                      className="rounded-xl bg-[#06234b] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0d346b] disabled:cursor-not-allowed disabled:bg-slate-300 dark:bg-[#d99b16] dark:text-[#06234b] dark:hover:bg-[#f2b729] dark:disabled:bg-slate-700 dark:disabled:text-slate-400"
                                    >
                                      {t.bookNow}
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  </section>
                ))}
              </div>
            )}
          </main>
        </>
      ) : (
        /* My Bookings Tab */
        <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <div className="rounded-3xl bg-white p-6 shadow-md ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
            <h2 className="text-2xl font-bold text-[#06234b] dark:text-white">
              {t.myReservationsTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t.myReservationsDesc}
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadMyBookings();
              }}
              className="mt-5 grid gap-3 sm:grid-cols-3"
            >
              <input
                type="text"
                placeholder={t.bookingCodePh}
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="text"
                placeholder={t.phoneOptPh}
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#06234b] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0d346b] dark:bg-[#d99b16] dark:text-[#06234b]"
              >
                {t.findReservation}
              </button>
            </form>

            {error && (
              <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                {error}
              </div>
            )}

            <div className="mt-6 space-y-4">
              {bookingsLoading ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {t.loadingReservations}
                </p>
              ) : myBookings.length === 0 ? (
                <p className="rounded-2xl bg-slate-50 p-6 text-center text-sm text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  {t.noReservations}
                </p>
              ) : (
                myBookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 p-5 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm font-bold text-[#06234b] dark:text-amber-300">
                          {b.booking_code}
                        </span>
                        <StatusBadge value={b.status} />
                        {b.invoice_status && <StatusBadge value={b.invoice_status} />}
                      </div>
                      <h3 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">
                        {b.branch_name} — {b.room_type_name}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        {b.check_in_date} → {b.check_out_date} ({b.nights} {t.nightsWord}) •{" "}
                        {b.room_number ? `#${b.room_number}` : t.assignedAtCheckin}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#06234b] dark:text-amber-300">
                        {t.totalInclTax} {formatMoney(b.invoice_total ?? b.total_room_amount)} •{" "}
                        {t.paidLabel} {formatMoney(b.invoice_paid ?? 0)}
                        {Number(b.cancellation_fee) > 0 &&
                          ` • Cancellation Fee: ${formatMoney(b.cancellation_fee)}`}
                      </p>
                    </div>

                    {(b.status === "PENDING" || b.status === "CONFIRMED") && (
                      <button
                        onClick={() => handleCancelBooking(b)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                      >
                        <XCircle className="h-4 w-4" />
                        {t.cancelBooking}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </main>
      )}

      {/* Booking Modal */}
      {selectedOffer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-700">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h3 className="text-xl font-bold text-[#06234b] dark:text-white">
                  {t.completeBooking}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {selectedOffer.branch.name} • {selectedOffer.roomType.name}
                </p>
              </div>
              <button
                onClick={() => setSelectedOffer(null)}
                className="rounded-lg px-2 py-1 text-sm text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            <div className="my-4 rounded-2xl bg-amber-50 p-3.5 text-sm text-[#06234b] dark:bg-amber-500/15 dark:text-amber-200">
              <div className="flex justify-between font-medium">
                <span>
                  {checkIn} → {checkOut} ({searchResult?.nights || 1} {t.nightsWord})
                </span>
                <span className="font-bold">
                  {formatMoney(
                    Number(selectedOffer.roomType.base_price) * (searchResult?.nights || 1)
                  )}{" "}
                  + VAT
                </span>
              </div>
            </div>

            <form onSubmit={handleConfirmBooking} className="space-y-3">
              <input
                type="text"
                required
                placeholder={t.fullName}
                value={bookingForm.full_name}
                onChange={(e) => setBookingForm({ ...bookingForm, full_name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="email"
                  required
                  placeholder={t.email}
                  value={bookingForm.email}
                  onChange={(e) => setBookingForm({ ...bookingForm, email: e.target.value })}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="tel"
                  required
                  placeholder={t.phone}
                  value={bookingForm.phone}
                  onChange={(e) => setBookingForm({ ...bookingForm, phone: e.target.value })}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <input
                type="text"
                placeholder={t.nationality}
                value={bookingForm.nationality}
                onChange={(e) => setBookingForm({ ...bookingForm, nationality: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <textarea
                rows={2}
                placeholder={t.specialRequests}
                value={bookingForm.special_requests}
                onChange={(e) =>
                  setBookingForm({ ...bookingForm, special_requests: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedOffer(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={bookingSubmitting}
                  className="rounded-xl bg-[#d99b16] px-5 py-2.5 text-sm font-bold text-[#06234b] shadow hover:bg-[#f2b729] disabled:opacity-60"
                >
                  {bookingSubmitting ? t.bookingProgress : t.confirmReservation}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
