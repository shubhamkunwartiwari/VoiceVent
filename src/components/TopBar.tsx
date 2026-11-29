"use client";

import { Mic, Volume2, VolumeX, WifiOff } from "lucide-react";
import type { CopySet } from "@/lib/i18n";
import type { AppStep, Language } from "@/lib/types";

interface TopBarProps {
  language: Language;
  step: AppStep;
  loadingMode?: "extract" | "letter";
  copy: CopySet;
  soundEnabled: boolean;
  isOnline: boolean;
  missingVoice: boolean;
  onToggleSound: () => void;
  onSwitchLanguage: (lang: Language) => void;
}

const STEP_INDEX: Partial<Record<AppStep, number>> = {
  language: 1,
  speak: 2,
  understanding: 3,
  clarify: 4,
  confirm: 5,
  letter: 6,
};

const STEP_TITLE: Record<Language, Record<number, string>> = {
  en: {
    2: "Step 2 of 6 · Speak",
    3: "Step 3 of 6 · Understanding",
    4: "Step 4 of 6 · Clarify",
    5: "Step 5 of 6 · Confirm",
    6: "Step 6 of 6 · Formal Letter",
  },
  hi: {
    2: "चरण 2 / 6 · बोलें",
    3: "चरण 3 / 6 · समझ रहे हैं",
    4: "चरण 4 / 6 · स्पष्टीकरण",
    5: "चरण 5 / 6 · पुष्टि",
    6: "चरण 6 / 6 · औपचारिक पत्र",
  },
};

export function TopBar({
  language,
  step,
  loadingMode,
  copy,
  soundEnabled,
  isOnline,
  missingVoice,
  onToggleSound,
  onSwitchLanguage,
}: TopBarProps) {
  const nextLanguage: Language = language === "en" ? "hi" : "en";
  const activeIndex =
    step === "understanding" && loadingMode === "letter" ? 6 : STEP_INDEX[step];

  return (
    <div className="sticky top-0 z-30 bg-white/95 border-b border-stone-200">
      <div className="h-1 w-full bg-blue-800" aria-hidden="true" />

      {!isOnline && (
        <div
          role="alert"
          className="bg-amber-100 border-b border-amber-300 text-amber-950 px-4 py-2 text-sm font-medium flex items-center justify-center gap-2"
        >
          <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{copy.offlineBanner}</span>
        </div>
      )}

      <header className="max-w-6xl mx-auto px-4 sm:px-6 h-13 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 shrink-0">
          <span
            className="w-8 h-8 rounded-lg bg-blue-800 text-white flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <Mic className="w-4 h-4" />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0">
            {copy.brand}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {step !== "language" && (
            <button
              type="button"
              onClick={() => onSwitchLanguage(nextLanguage)}
              className="cursor-pointer min-h-[40px] px-3 py-1.5 text-sm font-semibold text-slate-900 bg-stone-100 border border-stone-300 rounded-lg hover:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.changeLang}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? copy.soundOn : copy.soundOff}
            aria-pressed={soundEnabled}
            className="cursor-pointer min-h-[40px] min-w-[40px] px-3 py-1.5 text-sm font-medium text-slate-900 bg-white border border-stone-300 rounded-lg hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-blue-800 shrink-0" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {soundEnabled ? copy.soundOn : copy.soundOff}
            </span>
          </button>
        </div>
      </header>

      {activeIndex && activeIndex >= 2 && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-2.5 pt-0.5 flex items-center gap-3">
          <div className="flex-1 grid grid-cols-6 gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-colors ${
                  idx <= activeIndex ? "bg-blue-800" : "bg-stone-200"
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0 tabular-nums">
            {STEP_TITLE[language][activeIndex]}
          </span>
        </div>
      )}

      {missingVoice && soundEnabled && step !== "language" && (
        <div className="bg-stone-100 border-t border-stone-200 px-4 py-1 text-xs text-slate-700 text-center">
          {copy.noVoiceNotice}
        </div>
      )}
    </div>
  );
}
