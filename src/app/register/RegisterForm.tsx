"use client";

import { FormEvent, useState, useEffect } from "react";
import Link from "next/link";
import en from "@/locales/en.json";
import es from "@/locales/es.json";

type Locale = "en" | "es";
const translations = { en, es };

const LANG_COOKIE = "kl_lang";

function getCookieLang(): Locale {
  if (typeof document === "undefined") return "en";
  const match = document.cookie.match(new RegExp(`(?:^|; )${LANG_COOKIE}=([^;]*)`));
  const val = match ? decodeURIComponent(match[1]) : null;
  return val === "es" ? "es" : "en";
}

function setCookieLang(lang: Locale) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=${60 * 60 * 24 * 365}`;
}

function getPasswordStrength(password: string): 0 | 1 | 2 | 3 {
  if (password.length === 0) return 0;
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password) || /[^A-Za-z0-9]/.test(password)) score++;
  return score as 0 | 1 | 2 | 3;
}

const strengthColors = ["#e2e8f0", "#ef4444", "#f97316", "#22c55e"];
const strengthWidths = ["0%", "33%", "66%", "100%"];

export default function RegisterForm() {
  const [locale, setLocale] = useState<Locale>("en");
  const t = translations[locale].register;

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const passwordStrength = getPasswordStrength(password);
  const strengthLabels = [
    "",
    t.passwordStrengthWeak,
    t.passwordStrengthFair,
    t.passwordStrengthGood,
    t.passwordStrengthStrong,
  ];
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  useEffect(() => {
    setLocale(getCookieLang());
  }, []);

  function toggleLocale() {
    const next: Locale = locale === "en" ? "es" : "en";
    setLocale(next);
    setCookieLang(next);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage("");

    const response = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, email, password, confirmPassword }),
    });

    const result = await response.json();
    setSubmitting(false);

    if (!response.ok) {
      setErrorMessage(result.error || "Something went wrong.");
      return;
    }

    setSuccess(true);
  }

  return (
    <div
      className="min-h-screen bg-slate-50 flex flex-col"
      style={{ fontFamily: "var(--font-geist-sans, system-ui, sans-serif)" }}
    >
      {/* Nav */}
      <nav className="bg-white border-b border-slate-100 flex items-center justify-between px-8 py-4">
        <Link href="/" className="text-lg font-semibold tracking-tight text-slate-900">
          Fis<span style={{ color: "var(--brand)" }}>io</span>
        </Link>
        <div className="flex items-center gap-4">
          <button
            onClick={toggleLocale}
            className="flex items-center gap-1.5 text-sm border border-slate-200 rounded-md px-2.5 py-1 text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <span className="text-base leading-none">{locale === "en" ? "🇬🇧" : "🇪🇸"}</span>
            <span className="font-medium">{locale === "en" ? "EN" : "ES"}</span>
          </button>
          <span className="text-sm text-slate-400">{t.loginPrompt}</span>
          <Link
            href="/login"
            className="text-sm font-medium rounded-md px-4 py-1.5 border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
          >
            {t.loginLink}
          </Link>
        </div>
      </nav>

      {/* Body */}
      <div className="flex-1 flex items-start justify-center px-6 py-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-[1fr_480px] gap-10 items-start">

          {/* Left — branding panel */}
          <div className="hidden lg:flex flex-col justify-between h-full pt-4">
            <div>
              <p
                className="text-xs font-semibold tracking-widest uppercase mb-4"
                style={{ color: "var(--brand)" }}
              >
                {t.eyebrow}
              </p>
              <h1 className="text-4xl font-semibold tracking-tight text-slate-900 leading-tight mb-4">
                {t.headline}
              </h1>
              <p className="text-slate-500 text-sm leading-relaxed mb-10">
                {t.sub}
              </p>

              <div className="space-y-5">
                {[
                  locale === "en" ? "Register your account" : "Registra tu cuenta",
                  locale === "en" ? "Log in immediately" : "Inicia sesión de inmediato",
                  locale === "en" ? "Set up & share your booking page" : "Configura y comparte tu página de reservas",
                ].map((label, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                      style={{ background: "var(--brand-light)", color: "var(--brand-dark)" }}
                    >
                      {i + 1}
                    </div>
                    <span className="text-sm text-slate-700">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-xs text-slate-400 mt-12">
              <Link href="/" className="hover:text-slate-600 transition-colors">
                {t.backHome}
              </Link>
            </p>
          </div>

          {/* Right — form card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
            {success ? (
              <div className="text-center py-6">
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center text-2xl mx-auto mb-5"
                  style={{ background: "var(--brand-light)", color: "var(--brand-dark)" }}
                >
                  ✓
                </div>
                <h2 className="text-xl font-semibold text-slate-900 mb-2">{t.successTitle}</h2>
                <p className="text-sm text-slate-500 leading-relaxed mb-6">{t.successMessage}</p>
                <Link
                  href="/login"
                  className="text-sm font-medium text-white rounded-md px-5 py-2.5 inline-block transition-colors"
                  style={{ background: "var(--brand)" }}
                >
                  {t.loginNow}
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="mb-6 lg:hidden">
                  <p className="text-xs font-semibold tracking-widest uppercase mb-1" style={{ color: "var(--brand)" }}>
                    {t.eyebrow}
                  </p>
                  <h1 className="text-2xl font-semibold text-slate-900">{t.headline}</h1>
                </div>

                {/* Full name */}
                <div>
                  <label htmlFor="fullName" className="block text-xs font-medium text-slate-600 mb-1.5">
                    {t.fullName}
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t.fullNamePlaceholder}
                    required
                    className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400 transition-colors"
                  />
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="email" className="block text-xs font-medium text-slate-600 mb-1.5">
                    {t.email}
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.emailPlaceholder}
                    required
                    className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400 transition-colors"
                  />
                </div>

                {/* Password */}
                <div>
                  <label htmlFor="password" className="block text-xs font-medium text-slate-600 mb-1.5">
                    {t.password}
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t.passwordPlaceholder}
                      required
                      className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 pr-16 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  {password.length > 0 && (
                    <div className="mt-2">
                      <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: strengthWidths[passwordStrength],
                            background: strengthColors[passwordStrength],
                          }}
                        />
                      </div>
                      <p className="text-xs mt-1 text-slate-400">
                        {t.passwordStrengthLabel}:{" "}
                        <span className="font-medium" style={{ color: strengthColors[passwordStrength] }}>
                          {strengthLabels[passwordStrength + 1]}
                        </span>
                      </p>
                    </div>
                  )}
                </div>

                {/* Confirm password */}
                <div>
                  <label htmlFor="confirmPassword" className="block text-xs font-medium text-slate-600 mb-1.5">
                    {t.confirmPassword}
                  </label>
                  <div className="relative">
                    <input
                      id="confirmPassword"
                      type={showConfirm ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={t.confirmPasswordPlaceholder}
                      required
                      className={`w-full rounded-lg border px-3.5 py-2.5 pr-16 text-sm text-slate-800 placeholder-slate-400 focus:outline-none transition-colors ${
                        passwordsMismatch
                          ? "border-red-300 focus:border-red-400"
                          : passwordsMatch
                          ? "border-green-300 focus:border-green-400"
                          : "border-slate-200 focus:border-slate-400"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
                    >
                      {showConfirm ? "Hide" : "Show"}
                    </button>
                    {passwordsMatch && (
                      <span className="absolute right-12 top-1/2 -translate-y-1/2 text-green-500 text-sm">✓</span>
                    )}
                  </div>
                  {passwordsMismatch && (
                    <p className="text-xs text-red-500 mt-1">
                      {locale === "en" ? "Passwords do not match" : "Las contraseñas no coinciden"}
                    </p>
                  )}
                </div>

                {/* Error */}
                {errorMessage && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 flex gap-2 items-start">
                    <span className="text-red-500 text-sm shrink-0">⚠</span>
                    <p className="text-sm text-red-700">{errorMessage}</p>
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={submitting || passwordsMismatch}
                  className="w-full rounded-lg py-2.5 text-sm font-medium text-white transition-opacity disabled:opacity-60 disabled:cursor-not-allowed mt-2"
                  style={{ background: "var(--brand)" }}
                >
                  {submitting ? t.submitting : t.submit}
                </button>

                <p className="text-center text-xs text-slate-400 pt-1">
                  {t.loginPrompt}{" "}
                  <Link href="/login" className="font-medium" style={{ color: "var(--brand)" }}>
                    {t.loginLink}
                  </Link>
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
