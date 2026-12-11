import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, Mail, Sparkles, UserPlus } from "lucide-react";
import { ThemeLangControls } from "../components/ZemaBrand";
import { apiFetch } from "../lib/api";
import { useAuth } from "../lib/auth";
import { usePreferences } from "../lib/preferences";

const LOGIN_BACKDROPS = [
  "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1800&q=85",
  "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1800&q=85",
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1800&q=85",
];

export function LoginPage() {
  const { login } = useAuth();
  const { t } = usePreferences();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [bgIndex, setBgIndex] = useState(0);
  const [pointer, setPointer] = useState({ x: 50, y: 50 });
  const [showPassword, setShowPassword] = useState(false);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [regForm, setRegForm] = useState({
    username: "",
    email: "",
    first_name: "",
    last_name: "",
    phone: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % LOGIN_BACKDROPS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setPointer({ x, y });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(identifier, password);
      if (user.role === "CUSTOMER") {
        navigate("/");
      } else {
        navigate("/admin");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await apiFetch("/auth/register/", {
        method: "POST",
        body: JSON.stringify(regForm),
      });
      await login(regForm.email, regForm.password);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const quickFill = (email: string) => {
    setMode("login");
    setIdentifier(email);
    setPassword("Zema@2026");
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className="relative min-h-screen overflow-hidden bg-[#06234b] flex flex-col justify-center px-4 py-10 dark:bg-slate-950"
    >
      {/* Animated Luxury Hotel Background Slideshow + Cursor Glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {LOGIN_BACKDROPS.map((url, idx) => (
          <div
            key={url}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              idx === bgIndex ? "opacity-100" : "opacity-0"
            }`}
          >
            <img
              src={url}
              alt="ZEMA Luxury Hotel"
              className={`h-full w-full object-cover ${
                idx === bgIndex ? "animate-ken-burns" : ""
              }`}
            />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-br from-[#041733]/50 via-[#06234b]/35 to-[#041733]/55 dark:from-slate-950/60 dark:via-[#061836]/42 dark:to-slate-950/60" />
        {/* Interactive cursor-following golden spotlight */}
        <div
          className="absolute inset-0 transition-all duration-300 ease-out"
          style={{
            background: `radial-gradient(520px circle at ${pointer.x}% ${pointer.y}%, rgba(242, 183, 41, 0.16), transparent 65%)`,
          }}
        />
        {/* Ambient floating orbs */}
        <div className="animate-float-orb absolute -left-20 top-12 h-80 w-80 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="animate-float-orb-delayed absolute -right-16 bottom-12 h-96 w-96 rounded-full bg-sky-400/15 blur-3xl" />
      </div>

      <div className="animate-fade-up relative z-10 mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs sm:text-sm font-medium text-amber-300 backdrop-blur-md ring-1 ring-white/15 transition-all duration-200 hover:-translate-x-1 hover:bg-white/20 hover:text-amber-200 active:scale-95"
          >
            <ArrowLeft className="h-4 w-4" />
            {t.backToPortal}
          </Link>
          <ThemeLangControls variant="dark-header" />
        </div>

        <div className="rounded-3xl bg-white/95 p-8 shadow-2xl ring-1 ring-amber-400/40 backdrop-blur-xl dark:bg-slate-900/95 dark:ring-amber-400/25">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-3 rounded-2xl bg-white p-2 shadow-md ring-1 ring-amber-400/40 transition-transform duration-300 hover:scale-105">
              <img
                src="/zema-logo.png"
                alt="ZEMA ዜማ"
                className="h-20 w-auto object-contain"
              />
            </div>
            <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-0.5 text-[11px] font-bold text-[#06234b] ring-1 ring-amber-300/60 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30">
              <Sparkles className="h-3 w-3 text-[#d99b16]" />
              ZEMA ዜማ Portal
            </div>
            <h1 className="text-xl font-bold text-[#06234b] dark:text-white">
              {mode === "login" ? t.welcomeBack : t.createGuestAccount}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {mode === "login" ? t.loginSubtitle : t.registerSubtitle}
            </p>
          </div>

          {/* Sliding Pill Switcher */}
          <div className="relative mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-semibold dark:bg-slate-800">
            <div
              className={`absolute bottom-1 top-1 w-[calc(50%-0.25rem)] rounded-lg bg-[#06234b] shadow-md transition-transform duration-300 ease-out dark:bg-[#d99b16] ${
                mode === "login" ? "translate-x-0" : "translate-x-full"
              }`}
            />
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`relative z-10 rounded-lg py-2 transition-colors duration-200 ${
                mode === "login"
                  ? "text-white dark:text-[#06234b]"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              {t.signInTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`relative z-10 rounded-lg py-2 transition-colors duration-200 ${
                mode === "register"
                  ? "text-white dark:text-[#06234b]"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              {t.guestSignUpTab}
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800">
              {error}
            </div>
          )}

          {mode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  {t.emailOrUsername}
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="owner@zema.et"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 transition focus:border-[#d99b16] focus:outline-none focus:ring-2 focus:ring-[#d99b16]/25 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  {t.passwordLabel}
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 transition focus:border-[#d99b16] focus:outline-none focus:ring-2 focus:ring-[#d99b16]/25 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-2.5 rounded-md p-0.5 text-slate-400 transition hover:scale-110 hover:text-[#d99b16]"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#06234b] via-[#0d346b] to-[#06234b] py-3 text-sm font-semibold text-white shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 active:scale-[0.98] disabled:opacity-60 dark:from-[#d99b16] dark:via-[#f2b729] dark:to-[#d99b16] dark:text-[#06234b]"
              >
                <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                <KeyRound className="h-4 w-4 text-amber-400 transition-transform duration-300 group-hover:rotate-12 dark:text-[#06234b]" />
                {submitting ? t.signingIn : t.signInTab}
              </button>

              <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                <p className="mb-2.5 text-center text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {t.demoAccountsTitle}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {[
                    { label: "HQ Owner", email: "owner@zema.et" },
                    { label: "Bole Manager", email: "manager.bole@zema.et" },
                    { label: "Receptionist", email: "reception.bole@zema.et" },
                    { label: "Guest", email: "guest@zema.et" },
                  ].map((demo) => (
                    <button
                      key={demo.email}
                      type="button"
                      onClick={() => quickFill(demo.email)}
                      className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#06234b] ring-1 ring-amber-300/60 transition-all duration-200 hover:-translate-y-1 hover:scale-105 hover:bg-amber-100 hover:shadow-md active:translate-y-0 active:scale-95 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30 dark:hover:bg-amber-500/25"
                    >
                      {demo.label}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="First Name"
                  value={regForm.first_name}
                  onChange={(e) => setRegForm({ ...regForm, first_name: e.target.value })}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="text"
                  required
                  placeholder="Last Name"
                  value={regForm.last_name}
                  onChange={(e) => setRegForm({ ...regForm, last_name: e.target.value })}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Username"
                value={regForm.username}
                onChange={(e) => setRegForm({ ...regForm, username: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="email"
                required
                placeholder={t.email}
                value={regForm.email}
                onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="tel"
                required
                placeholder={t.phone}
                value={regForm.phone}
                onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (min 6 chars)"
                value={regForm.password}
                onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#d99b16] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="submit"
                disabled={submitting}
                className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#d99b16] via-[#f2b729] to-[#d99b16] py-3 text-sm font-bold text-[#06234b] shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 active:scale-[0.98] disabled:opacity-60"
              >
                <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                <UserPlus className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" />
                {submitting ? t.creatingAccount : t.createAccountBtn}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
