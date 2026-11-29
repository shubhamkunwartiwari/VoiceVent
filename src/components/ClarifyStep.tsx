"use client";

import { useState } from "react";
import { ArrowRight, RotateCcw, Volume2 } from "lucide-react";
import { motion } from "motion/react";
import type { CopySet } from "@/lib/i18n";
import type { Language } from "@/lib/types";
import { VoiceRecorderField } from "./VoiceRecorderField";

interface ClarifyStepProps {
  language: Language;
  copy: CopySet;
  question: string;
  isOnline: boolean;
  apiError: string | null;
  apiErrorDetail?: string | null;
  onReplayQuestion: () => void;
  onSubmitAnswer: (answer: string) => void;
  onSkip: () => void;
  onRetry: () => void;
  onSilenceWarning: (msg: string) => void;
  onRecordingStateChange?: (recording: boolean) => void;
}

export function ClarifyStep({
  language,
  copy,
  question,
  isOnline,
  apiError,
  apiErrorDetail,
  onReplayQuestion,
  onSubmitAnswer,
  onSkip,
  onRetry,
  onSilenceWarning,
  onRecordingStateChange,
}: ClarifyStepProps) {
  const [answer, setAnswer] = useState("");

  return (
    <section aria-labelledby="clarify-step-heading" className="space-y-5">
      <div className="bg-white border-2 border-blue-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-bold text-blue-800">
            {copy.clarifyHeading}
          </p>
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onReplayQuestion}
            className="min-h-[36px] px-3 py-1 rounded-lg bg-blue-50 text-blue-900 text-xs font-semibold flex items-center gap-1.5 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
          >
            <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.replayAudio}</span>
          </motion.button>
        </div>

        <h1
          id="clarify-step-heading"
          className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance"
        >
          {question}
        </h1>
        <p className="text-sm text-slate-600">{copy.clarifyHint}</p>
      </div>

      {apiError && (
        <div
          role="alert"
          className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="space-y-0.5">
            <p className="text-base font-bold text-amber-950">{apiError}</p>
            {apiErrorDetail && (
              <p className="text-xs text-amber-900">{apiErrorDetail}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onRetry}
            disabled={!isOnline}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-900 text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-amber-950 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{copy.retry}</span>
          </button>
        </div>
      )}

      <VoiceRecorderField
        value={answer}
        onChange={setAnswer}
        language={language}
        copy={copy}
        placeholder={
          language === "hi"
            ? "यहाँ जवाब बोलें या लिखें..."
            : "Speak or type your answer here..."
        }
        textareaLabel={language === "hi" ? "आपका जवाब" : "Your answer"}
        rows={4}
        onSilenceWarning={onSilenceWarning}
        onRecordingStateChange={onRecordingStateChange}
        onKeyboardSubmit={() => {
          if (isOnline && answer.trim()) onSubmitAnswer(answer);
        }}
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <motion.button
          type="button"
          whileHover={isOnline && answer.trim() ? { scale: 1.01 } : undefined}
          whileTap={isOnline && answer.trim() ? { scale: 0.985 } : undefined}
          transition={{ duration: 0.14 }}
          onClick={() => onSubmitAnswer(answer)}
          disabled={!isOnline || !answer.trim()}
          className="flex-1 min-h-[56px] px-6 py-3.5 rounded-2xl bg-slate-950 text-white text-lg font-bold flex items-center justify-center gap-2 hover:bg-slate-800 disabled:bg-stone-300 disabled:text-slate-600 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 transition-colors"
        >
          <span>{copy.clarifySubmit}</span>
          <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.985 }}
          transition={{ duration: 0.14 }}
          onClick={onSkip}
          className="min-h-[56px] px-6 py-3.5 rounded-2xl border-2 border-stone-300 bg-white text-slate-900 text-base font-semibold hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 transition-colors whitespace-nowrap shrink-0"
        >
          {copy.clarifySkip}
        </motion.button>
      </div>
    </section>
  );
}
