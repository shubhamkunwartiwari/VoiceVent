"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import type { CopySet } from "@/lib/i18n";
import type { Language, ProcessStep } from "@/lib/types";
import { DossierSkeleton, LetterPaperSkeleton } from "./SkeletonScreens";

interface UnderstandingStepProps {
  language: Language;
  copy: CopySet;
  mode: ProcessStep;
  transcriptSnippet?: string;
}

const STAGES: Record<ProcessStep, Record<Language, string[]>> = {
  extract: {
    en: [
      "Reading your complaint",
      "Identifying municipal department",
      "Structuring location and timeline",
    ],
    hi: [
      "आपकी शिकायत पढ़ रहे हैं",
      "सही नगर निगम विभाग चुन रहे हैं",
      "स्थान और समय की जानकारी निकाल रहे हैं",
    ],
  },
  letter: {
    en: [
      "Formatting official addressee",
      "Drafting formal complaint body",
      "Preparing A4 PDF layout",
    ],
    hi: [
      "नगर निगम अधिकारी का पता लिख रहे हैं",
      "औपचारिक शिकायत पत्र तैयार कर रहे हैं",
      "PDF प्रारूप तैयार कर रहे हैं",
    ],
  },
};

export function UnderstandingStep({
  language,
  copy,
  mode,
  transcriptSnippet,
}: UnderstandingStepProps) {
  const [activeStage, setActiveStage] = useState(0);
  const stages = STAGES[mode][language];

  useEffect(() => {
    setActiveStage(0);
    const t1 = window.setTimeout(() => setActiveStage(1), 900);
    const t2 = window.setTimeout(() => setActiveStage(2), 2100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [mode]);

  return (
    <section aria-live="polite" className="space-y-5">
      <div className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-3.5">
          <motion.div
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
            className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0"
          >
            <Loader2
              className="w-6 h-6 text-blue-800 animate-spin"
              aria-hidden="true"
            />
          </motion.div>

          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-950">
              {mode === "letter"
                ? language === "hi"
                  ? "औपचारिक पत्र तैयार हो रहा है..."
                  : "Drafting your letter..."
                : copy.understandingText}
            </h1>
            <p className="text-sm text-slate-600">
              {mode === "letter"
                ? language === "hi"
                  ? "सही अधिकारी का पता, शिकायत विवरण और 7-दिन की समय-सीमा जोड़ी जा रही है।"
                  : "Formatting addressee, factual summary, and 7-day action request."
                : copy.understandingSub}
            </p>
          </div>
        </div>

        <ol className="space-y-2 pt-1 border-t border-stone-100">
          {stages.map((label, idx) => {
            const done = idx < activeStage;
            const current = idx === activeStage;
            return (
              <li
                key={label}
                className={`flex items-center gap-2.5 text-sm transition-colors ${
                  done
                    ? "text-emerald-800 font-medium"
                    : current
                      ? "text-blue-900 font-semibold"
                      : "text-slate-400"
                }`}
              >
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                ) : current ? (
                  <Loader2 className="w-4 h-4 text-blue-800 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <span
                    className="w-4 h-4 rounded-full border border-stone-300 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{label}</span>
              </li>
            );
          })}
        </ol>

        {transcriptSnippet && mode === "extract" && (
          <div className="bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5">
            <p className="text-xs sm:text-sm text-slate-600 italic line-clamp-2">
              &ldquo;{transcriptSnippet}&rdquo;
            </p>
          </div>
        )}
      </div>

      {mode === "letter" ? <LetterPaperSkeleton /> : <DossierSkeleton />}
    </section>
  );
}
