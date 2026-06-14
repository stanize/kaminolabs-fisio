"use client";

import { useState, useEffect } from "react";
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

export default function LandingPage() {
  const [locale, setLocale] = useState<Locale>("en");
  const t = translations[locale];

  useEffect(() => {
    setLocale(getCookieLang());
  }, []);

  function toggleLocale() {
    const next: Locale = locale === "en" ? "es" : "en";
    setLocale(next);
    setCookieLang(next);
  }

  return (
    <div className="min-h-screen bg-white text-slate-800" style={{ fontFamily: "var(--font-geist-sans, system-ui, sans-serif)" }}>

      {/* ── Nav ──────────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-10 bg-white border-b border-slate-100 flex items-center justify-between px-8 py-4">
        <div className="text-xl font-semibold tracking-tight">
          Fis<span style={{ color: "var(--brand)" }}>io</span>
        </div>

        <div className="flex items-center gap-6">
          <span className="text-sm text-slate-500 hidden sm:block">{t.nav.forTherapists}</span>
          <span className="text-sm text-slate-500 hidden sm:block">{t.nav.howItWorks}</span>

          {/* Language toggle */}
          <button
            onClick={toggleLocale}
            className="flex items-center gap-1.5 text-sm border border-slate-200 rounded-md px-2.5 py-1 text-slate-600 hover:bg-slate-50 transition-colors"
            aria-label="Toggle language"
          >
            <span className="text-base leading-none">{locale === "en" ? "🇬🇧" : "🇪🇸"}</span>
            <span className="font-medium">{locale === "en" ? "EN" : "ES"}</span>
          </button>

          <Link
            href="/login"
            className="text-sm text-slate-600 hover:text-slate-900 transition-colors"
          >
            {t.nav.login}
          </Link>
          <Link
            href="/register"
            className="text-sm font-medium text-white rounded-md px-4 py-2 transition-colors"
            style={{ background: "var(--brand)" }}
          >
            {t.nav.getStarted}
          </Link>
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-8 py-20 grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
        <div>
          <p
            className="text-xs font-semibold tracking-widest uppercase mb-4"
            style={{ color: "var(--brand)" }}
          >
            {t.hero.eyebrow}
          </p>
          <h1 className="text-5xl font-semibold leading-tight tracking-tight text-slate-900 mb-6">
            {t.hero.headline1}<br />
            {t.hero.headline2}{" "}
            <em className="not-italic" style={{ color: "var(--brand)" }}>
              {t.hero.headline3}
            </em>
            <br />
            {t.hero.headline4}
          </h1>
          <p className="text-lg text-slate-500 leading-relaxed mb-8 max-w-md">
            {t.hero.sub}
          </p>
          <div className="flex gap-3 flex-wrap">
            <Link
              href="/register"
              className="text-sm font-medium text-white rounded-md px-5 py-2.5 transition-colors"
              style={{ background: "var(--brand)" }}
            >
              {t.hero.cta}
            </Link>
            <Link
              href="/login"
              className="text-sm font-medium text-slate-700 border border-slate-200 rounded-md px-5 py-2.5 hover:bg-slate-50 transition-colors"
            >
              {t.hero.secondary}
            </Link>
          </div>
        </div>

        {/* Booking UI mockup */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 shadow-sm">
          <p className="text-sm font-semibold text-slate-800 mb-4">{t.mockup.title}</p>

          {/* Therapist card */}
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold shrink-0"
              style={{ background: "var(--brand-light)", color: "var(--brand-dark)" }}
            >
              SA
            </div>
            <div>
              <p className="text-sm font-medium text-slate-800">{t.mockup.name}</p>
              <p className="text-xs text-slate-500">{t.mockup.specialty}</p>
            </div>
          </div>

          <p className="text-xs font-medium mb-1" style={{ color: "var(--brand)" }}>
            fisio.kaminolabs.dev/dr-alves
          </p>

          <div className="h-px bg-slate-200 my-3" />

          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">
            {t.mockup.dateLabel}
          </p>

          <div className="grid grid-cols-3 gap-2">
            {["09:00", "10:00", "11:00", "14:00", "15:00", "16:00"].map((time, i) => (
              <div
                key={time}
                className="rounded-lg py-2 text-center text-xs font-medium border transition-colors"
                style={
                  i === 3
                    ? { background: "var(--brand)", color: "#fff", borderColor: "var(--brand)" }
                    : i < 2
                    ? { background: "var(--brand-light)", color: "var(--brand-dark)", borderColor: "var(--brand-light)" }
                    : { background: "#fff", color: "#475569", borderColor: "#e2e8f0" }
                }
              >
                {time}{i === 3 ? " ✓" : ""}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Divider ──────────────────────────────────────────────────────── */}
      <div className="h-px bg-slate-100 max-w-5xl mx-auto" />

      {/* ── How it works ─────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-8 py-16">
        <p className="text-xs font-semibold tracking-widest uppercase text-slate-400 mb-10">
          {t.howItWorks.label}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {t.howItWorks.steps.map((step, i) => (
            <div key={i}>
              <div
                className="w-8 h-8 rounded-full border flex items-center justify-center text-sm font-semibold mb-4"
                style={{ borderColor: "var(--brand-light)", color: "var(--brand)" }}
              >
                {i + 1}
              </div>
              <h3 className="text-base font-semibold text-slate-800 mb-2">{step.title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────────────────── */}
      <section className="bg-slate-50 border-y border-slate-100">
        <div className="max-w-5xl mx-auto px-8 py-16">
          <p className="text-xs font-semibold tracking-widest uppercase text-slate-400 mb-8">
            {t.features.label}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {t.features.items.map((feat, i) => {
              const icons = ["📅", "🔗", "👤", "🕐"];
              return (
                <div
                  key={i}
                  className="bg-white border border-slate-200 rounded-xl p-6 hover:border-slate-300 transition-colors"
                >
                  <div className="text-xl mb-3">{icons[i]}</div>
                  <h4 className="text-sm font-semibold text-slate-800 mb-1">{feat.title}</h4>
                  <p className="text-sm text-slate-500 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── CTA banner ───────────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-8 py-16">
        <div className="border border-slate-200 rounded-2xl px-10 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900 mb-2">
              {t.cta.headline1}{" "}
              <em className="not-italic" style={{ color: "var(--brand)" }}>
                {t.cta.headline2}
              </em>{" "}
              {t.cta.headline3}
            </h2>
            <p className="text-slate-500 text-sm">{t.cta.sub}</p>
          </div>
          <div className="flex flex-col gap-2 shrink-0">
            <Link
              href="/register"
              className="text-sm font-medium text-white rounded-md px-5 py-2.5 text-center transition-colors"
              style={{ background: "var(--brand)" }}
            >
              {t.cta.primary}
            </Link>
            <Link
              href="/login"
              className="text-sm font-medium text-slate-700 border border-slate-200 rounded-md px-5 py-2.5 text-center hover:bg-slate-50 transition-colors"
            >
              {t.cta.secondary}
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer className="border-t border-slate-100 px-8 py-6 flex items-center justify-between max-w-5xl mx-auto">
        <div className="text-sm font-semibold tracking-tight">
          Fis<span style={{ color: "var(--brand)" }}>io</span>
        </div>
        <p className="text-xs text-slate-400">
          © {new Date().getFullYear()} Fisio. {t.footer.rights}
        </p>
      </footer>
    </div>
  );
}
