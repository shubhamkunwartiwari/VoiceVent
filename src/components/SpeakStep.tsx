"use client";

import { ArrowRight, CheckCircle2, RotateCcw } from "lucide-react";
import { motion } from "motion/react";
import { countWords, hasMinimumWords } from "@/lib/civic";
import type { CopySet } from "@/lib/i18n";
import type { Language } from "@/lib/types";
import { VoiceRecorderField } from "./VoiceRecorderField";

interface SpeakStepProps {
  language: Language;
  copy: CopySet;
  transcript: string;
  isOnline: boolean;
  apiError: string | null;
  apiErrorDetail?: string | null;
  onTranscriptChange: (next: string) => void;
  onSubmit: () => void;
  onRetry: () => void;
  onSilenceWarning: (msg: string) => void;
  onRecordingStateChange?: (recording: boolean) => void;
}

export function SpeakStep({
  language,
  copy,
  transcript,
  isOnline,
  apiError,
  apiErrorDetail,
  onTranscriptChange,
  onSubmit,
  onRetry,
  onSilenceWarning,
  onRecordingStateChange,
}: SpeakStepProps) {
  const words = countWords(transcript);
  const canSubmit = hasMinimumWords(transcript, 5);
  const progressRatio = Math.min(words / 5, 1);

  return (
    <section aria-labelledby="speak-step-heading" className="space-y-5">
      <div className="space-y-1.5">
        <h1
          id="speak-step-heading"
          className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance"
        >
          {copy.speakHeading}
        </h1>
        <p className="text-base text-slate-700 leading-relaxed">
          {copy.speakSubheading}
        </p>
      </div>

      {apiError && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
          role="alert"
          className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="space-y-0.5">
            <p className="text-base font-bold text-amber-950">{apiError}</p>
            {apiErrorDetail && (
              <p className="text-xs text-amber-900">{apiErrorDetail}</p>
            )}
          </div>
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onRetry}
            disabled={!isOnline}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-900 text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-amber-950 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{copy.retry}</span>
          </motion.button>
        </motion.div>
      )}

      <VoiceRecorderField
        value={transcript}
        onChange={onTranscriptChange}
        language={language}
        copy={copy}
        placeholder={copy.textareaPlaceholder}
        textareaLabel={
          language === "hi"
            ? "आपकी शिकायत (बोलें या लिखें)"
            : "Your complaint (speak or type)"
        }
        onSilenceWarning={onSilenceWarning}
        onRecordingStateChange={onRecordingStateChange}
        onKeyboardSubmit={() => {
          if (canSubmit && isOnline) onSubmit();
        }}
      />

      <div className="space-y-2 px-1">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-slate-700 tabular-nums">
            {words} {language === "hi" ? "शब्द" : words === 1 ? "word" : "words"}
          </span>

          {canSubmit ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-800 font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{copy.readyToSubmit}</span>
            </span>
          ) : (
            <span className="text-slate-600">{copy.minWordsHint}</span>
          )}
        </div>

        <div className="h-1.5 w-full rounded-full bg-stone-200 overflow-hidden" aria-hidden="true">
          <motion.div
            className={`h-full rounded-full ${
              canSubmit ? "bg-emerald-600" : "bg-blue-700"
            }`}
            initial={false}
            animate={{ scaleX: progressRatio }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: "left center" }}
          />
        </div>
      </div>

      {canSubmit && (
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={isOnline ? { scale: 1.01 } : undefined}
          whileTap={isOnline ? { scale: 0.985 } : undefined}
          transition={{ duration: 0.16 }}
          onClick={onSubmit}
          disabled={!isOnline}
          className="cursor-pointer w-full min-h-[58px] px-6 py-4 rounded-2xl bg-slate-950 text-white text-lg font-bold flex items-center justify-center gap-2 hover:bg-slate-800 disabled:bg-stone-300 disabled:text-slate-600 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 transition-colors shadow-sm"
        >
          <span>{copy.doneButton}</span>
          <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
        </motion.button>
      )}

      {!transcript.trim() && (
        <div className="pt-1 space-y-2">
          <p className="text-xs font-semibold text-slate-600">
            {copy.tryExamplesLabel}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {copy.examples.map((sample) => (
              <motion.button
                key={sample.label}
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.985 }}
                transition={{ duration: 0.14 }}
                onClick={() => onTranscriptChange(sample.text)}
                className="cursor-pointer min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-stone-300 text-left text-sm font-medium text-slate-800 hover:border-blue-800 hover:bg-blue-50/40 transition-colors"
              >
                {sample.label}
              </motion.button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
