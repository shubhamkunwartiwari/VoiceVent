"use client";

import { AlertCircle, PhoneCall, RotateCcw } from "lucide-react";
import type { CopySet } from "@/lib/i18n";

interface EmergencyStateProps {
  copy: CopySet;
  onStartNew: () => void;
}

export function EmergencyState({ copy, onStartNew }: EmergencyStateProps) {
  return (
    <section
      role="alert"
      aria-labelledby="emergency-heading"
      className="bg-red-50 border-2 border-red-600 rounded-2xl p-6 sm:p-8 space-y-6"
    >
      <div className="space-y-2">
        <h1
          id="emergency-heading"
          className="text-2xl sm:text-3xl font-bold text-red-950 text-balance"
        >
          {copy.emergencyHeading}
        </h1>
        <p className="text-lg font-medium text-red-900 leading-relaxed">
          {copy.emergencyText}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <a
          href="tel:112"
          className="flex-1 min-h-[56px] px-6 py-3.5 rounded-2xl bg-red-700 text-white text-lg font-bold flex items-center justify-center gap-2 hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 transition-colors"
        >
          <PhoneCall className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{copy.call112}</span>
        </a>

        <button
          type="button"
          onClick={onStartNew}
          className="min-h-[56px] px-6 py-3.5 rounded-2xl border-2 border-red-300 bg-white text-red-950 text-base font-bold flex items-center justify-center gap-2 hover:bg-red-100 transition-colors"
        >
          <RotateCcw className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{copy.startNew}</span>
        </button>
      </div>
    </section>
  );
}

interface OffTopicStateProps {
  copy: CopySet;
  onTryAgain: () => void;
}

export function OffTopicState({ copy, onTryAgain }: OffTopicStateProps) {
  return (
    <section
      role="status"
      aria-labelledby="offtopic-heading"
      className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-6 sm:p-8 space-y-6"
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="w-6 h-6 text-amber-900 shrink-0 mt-1"
          aria-hidden="true"
        />
        <div className="space-y-2">
          <h1
            id="offtopic-heading"
            className="text-2xl font-bold text-amber-950 text-balance"
          >
            {copy.offTopicHeading}
          </h1>
          <p className="text-base sm:text-lg text-amber-950 leading-relaxed">
            {copy.offTopicText}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onTryAgain}
        className="w-full min-h-[56px] px-6 py-3.5 rounded-2xl bg-slate-950 text-white text-lg font-bold hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 transition-colors"
      >
        {copy.tryAgain}
      </button>
    </section>
  );
}
