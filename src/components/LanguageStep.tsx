"use client";

import { ArrowRight } from "lucide-react";
import { COPY } from "@/lib/i18n";
import type { Language } from "@/lib/types";

interface LanguageStepProps {
  savedLanguage: Language | null;
  onSelectLanguage: (lang: Language) => void;
}

export function LanguageStep({
  savedLanguage,
  onSelectLanguage,
}: LanguageStepProps) {
  return (
    <section
      aria-labelledby="language-step-heading"
      className="space-y-8 py-2 sm:py-4"
    >
      <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
        <div className="space-y-3">
          <p className="text-xs font-semibold text-blue-800">
            Citizen Civic Grievance Assistant · नागरिक शिकायत सहायक
          </p>
          <h1
            id="language-step-heading"
            className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 text-balance leading-[1.15]"
          >
            {COPY.en.languageTitle}
          </h1>
          <p className="text-xl sm:text-2xl font-bold text-slate-800 text-balance leading-snug">
            {COPY.hi.languageTitle}
          </p>
          <p className="text-base text-slate-700 leading-relaxed max-w-xl pt-1">
            {COPY.en.languageSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-600 pt-1 border-t border-stone-100">
          {COPY.en.languageHighlights.map((item, idx) => (
            <span key={item} className="inline-flex items-center gap-2.5">
              {idx > 0 && <span aria-hidden="true">·</span>}
              <span>{item}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-sm font-bold text-slate-800 px-1">
          Choose your language · अपनी भाषा चुनें
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            data-lang-choice="en"
            onClick={() => onSelectLanguage("en")}
            className={`group cursor-pointer min-h-[112px] p-5 sm:p-6 rounded-2xl border-2 text-left flex items-center gap-4 transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 ${
              savedLanguage === "en"
                ? "border-blue-800 bg-blue-50/80 text-slate-950 shadow-xs"
                : "border-stone-300 bg-white text-slate-950 hover:border-blue-800 hover:bg-blue-50/30"
            }`}
          >
            <span
              className="w-14 h-14 rounded-2xl bg-blue-800 text-white text-xl font-bold flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              Aa
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-2xl font-bold tracking-tight">
                English
              </span>
              <span className="block text-sm text-slate-700 mt-0.5">
                English or Hinglish
              </span>
            </span>
            <ArrowRight
              className="w-5 h-5 text-slate-400 group-hover:text-blue-800 group-hover:translate-x-0.5 transition-all shrink-0"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            data-lang-choice="hi"
            onClick={() => onSelectLanguage("hi")}
            className={`group cursor-pointer min-h-[112px] p-5 sm:p-6 rounded-2xl border-2 text-left flex items-center gap-4 transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 ${
              savedLanguage === "hi"
                ? "border-blue-800 bg-blue-50/80 text-slate-950 shadow-xs"
                : "border-stone-300 bg-white text-slate-950 hover:border-blue-800 hover:bg-blue-50/30"
            }`}
          >
            <span
              className="w-14 h-14 rounded-2xl bg-slate-900 text-white text-2xl font-bold flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              अ
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-2xl font-bold tracking-tight">
                हिन्दी
              </span>
              <span className="block text-sm text-slate-700 mt-0.5">
                हिंदी या हिंग्लिश
              </span>
            </span>
            <ArrowRight
              className="w-5 h-5 text-slate-400 group-hover:text-blue-800 group-hover:translate-x-0.5 transition-all shrink-0"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </section>
  );
}
