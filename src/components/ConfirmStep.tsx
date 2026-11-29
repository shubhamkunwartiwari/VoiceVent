"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  MapPin,
  RotateCcw,
  Users,
  Volume2,
} from "lucide-react";
import { motion } from "motion/react";
import {
  formatLocationSummary,
  getDepartmentForCategory,
  NOT_PROVIDED,
} from "@/lib/civic";
import { CATEGORY_LABELS, type CopySet } from "@/lib/i18n";
import type { ExtractionResult, Language, PinnedSpot } from "@/lib/types";
import { MapsGroundingPanel } from "./MapsGroundingPanel";
import { VoiceRecorderField } from "./VoiceRecorderField";

interface ConfirmStepProps {
  language: Language;
  copy: CopySet;
  extraction: ExtractionResult;
  mapsApiKey: string;
  isOnline: boolean;
  apiError: string | null;
  apiErrorDetail?: string | null;
  onReplaySummary: () => void;
  onConfirm: () => void;
  onSubmitCorrection: (correctionText: string) => void;
  onRetryLetter: () => void;
  onSilenceWarning: (msg: string) => void;
  onRecordingStateChange?: (recording: boolean) => void;
  onPinSpot?: (spot: PinnedSpot) => void;
}

export function ConfirmStep({
  language,
  copy,
  extraction,
  mapsApiKey,
  isOnline,
  apiError,
  apiErrorDetail,
  onReplaySummary,
  onConfirm,
  onSubmitCorrection,
  onRetryLetter,
  onSilenceWarning,
  onRecordingStateChange,
  onPinSpot,
}: ConfirmStepProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [correctionText, setCorrectionText] = useState("");

  const pinnedSpot: PinnedSpot | null =
    typeof extraction.location.lat === "number" &&
    typeof extraction.location.lng === "number"
      ? {
          lat: extraction.location.lat,
          lng: extraction.location.lng,
          formattedAddress:
            extraction.location.formattedAddress ||
            formatLocationSummary(extraction.location),
          plusCode: extraction.location.plusCode ?? null,
          city: extraction.location.city ?? null,
        }
      : null;

  const isLowConfidence = extraction.confidence < 0.6;
  const locationDisplay = formatLocationSummary(extraction.location);
  const durationDisplay = extraction.duration || NOT_PROVIDED;
  const affectedDisplay = extraction.affected || NOT_PROVIDED;
  const actionDisplay = extraction.desired_action || NOT_PROVIDED;
  const department = getDepartmentForCategory(extraction.category);
  const categoryLabel = CATEGORY_LABELS[language][extraction.category];

  const problemSummary =
    language === "hi" && extraction.spoken_summary
      ? extraction.spoken_summary
      : extraction.summary;

  const rows = [
    {
      label: copy.fieldProblem,
      value: `${categoryLabel} — ${problemSummary}`,
      highlightYellow: isLowConfidence,
      Icon: FileText,
    },
    {
      label: copy.fieldDepartment,
      value: department,
      highlightYellow: false,
      Icon: Building2,
    },
    {
      label: copy.fieldLocation,
      value: locationDisplay,
      highlightYellow: isLowConfidence || locationDisplay === NOT_PROVIDED,
      Icon: MapPin,
    },
    {
      label: copy.fieldSinceWhen,
      value: durationDisplay,
      highlightYellow: isLowConfidence || durationDisplay === NOT_PROVIDED,
      Icon: Clock,
    },
    {
      label: copy.fieldAffected,
      value: affectedDisplay,
      highlightYellow: affectedDisplay === NOT_PROVIDED,
      Icon: Users,
    },
    {
      label: copy.fieldWanted,
      value: actionDisplay,
      highlightYellow: actionDisplay === NOT_PROVIDED,
      Icon: CheckCircle2,
    },
  ];

  const hasNotProvided = rows.some((r) => r.value === NOT_PROVIDED);

  return (
    <section aria-labelledby="confirm-step-heading" className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1
          id="confirm-step-heading"
          className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance"
        >
          {copy.confirmHeading}
        </h1>
        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={onReplaySummary}
          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-slate-800 text-xs font-semibold flex items-center gap-1.5 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Volume2 className="w-3.5 h-3.5 text-blue-800 shrink-0" aria-hidden="true" />
          <span>{copy.replayAudio}</span>
        </motion.button>
      </div>

      {isLowConfidence && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
          role="status"
          className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 flex items-start gap-3"
        >
          <AlertTriangle
            className="w-5 h-5 text-amber-800 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="text-base font-semibold text-amber-950">
            {copy.lowConfidenceWarning}
          </p>
        </motion.div>
      )}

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
            onClick={onRetryLetter}
            disabled={!isOnline}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-900 text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-amber-950 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{copy.retry}</span>
          </button>
        </div>
      )}

      <dl className="bg-white border border-stone-300 rounded-3xl shadow-xs divide-y divide-stone-200 overflow-hidden">
        {rows.map(({ label, value, highlightYellow, Icon }, idx) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, delay: idx * 0.03 }}
            className={`p-4 sm:px-5 flex items-start gap-3.5 ${
              highlightYellow ? "bg-amber-50/90" : "bg-white"
            }`}
          >
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                highlightYellow
                  ? "bg-amber-200/70 text-amber-950"
                  : "bg-stone-100 text-slate-700"
              }`}
              aria-hidden="true"
            >
              <Icon className="w-4 h-4" />
            </span>
            <div className="min-w-0 flex-1">
              <dt className="text-xs font-semibold text-slate-600">{label}</dt>
              <dd
                className={`mt-0.5 text-base sm:text-lg font-medium leading-snug ${
                  value === NOT_PROVIDED
                    ? "text-amber-950 font-semibold"
                    : "text-slate-950"
                }`}
              >
                {value}
              </dd>
            </div>
          </motion.div>
        ))}
      </dl>

      {hasNotProvided && (
        <p className="text-sm text-amber-900 font-medium px-1">
          {copy.notProvidedHint}
        </p>
      )}

      {isOnline && (
        <MapsGroundingPanel
          mapsApiKey={mapsApiKey}
          locationText={
            [extraction.location.text, extraction.location.landmark]
              .filter(Boolean)
              .join(", ") || ""
          }
          city={extraction.location.city}
          category={extraction.category}
          language={language}
          pinnedSpot={pinnedSpot}
          onSelectSpot={onPinSpot}
        />
      )}

      {!isEditing ? (
        <div className="flex flex-col sm:flex-row gap-3">
          <motion.button
            type="button"
            whileHover={isOnline ? { scale: 1.01 } : undefined}
            whileTap={isOnline ? { scale: 0.985 } : undefined}
            transition={{ duration: 0.14 }}
            onClick={onConfirm}
            disabled={!isOnline}
            className="flex-1 min-h-[58px] px-6 py-3.5 rounded-2xl bg-blue-800 text-white text-lg font-bold flex items-center justify-center gap-2 hover:bg-blue-900 disabled:bg-stone-300 disabled:text-slate-600 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 transition-colors shadow-sm"
          >
            <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{copy.yesCorrect}</span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.985 }}
            transition={{ duration: 0.14 }}
            onClick={() => setIsEditing(true)}
            className="min-h-[58px] px-6 py-3.5 rounded-2xl border-2 border-stone-300 bg-white text-slate-950 text-base font-bold flex items-center justify-center gap-2 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Edit3 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{copy.changeSomething}</span>
          </motion.button>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
          className="bg-white border-2 border-blue-200 rounded-3xl p-4 sm:p-5 space-y-4 shadow-xs"
        >
          <h2 className="text-lg font-bold text-slate-950">
            {copy.correctionHeading}
          </h2>

          <VoiceRecorderField
            value={correctionText}
            onChange={setCorrectionText}
            language={language}
            copy={copy}
            placeholder={copy.correctionPlaceholder}
            textareaLabel={
              language === "hi"
                ? "सुधार बोलें या लिखें"
                : "Correction (speak or type)"
            }
            rows={4}
            onSilenceWarning={onSilenceWarning}
            onRecordingStateChange={onRecordingStateChange}
          />

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => {
                if (!correctionText.trim()) return;
                onSubmitCorrection(correctionText);
              }}
              disabled={!isOnline || !correctionText.trim()}
              className="flex-1 min-h-[52px] px-5 py-3 rounded-xl bg-slate-950 text-white text-base font-bold hover:bg-slate-800 disabled:bg-stone-300 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors"
            >
              {copy.correctionSubmit}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setCorrectionText("");
              }}
              className="min-h-[52px] px-5 py-3 rounded-xl border border-stone-300 bg-white text-slate-800 text-base font-semibold hover:bg-stone-100 transition-colors"
            >
              {copy.correctionCancel}
            </button>
          </div>
        </motion.div>
      )}
    </section>
  );
}
