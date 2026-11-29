"use client";

import { useRef, useState } from "react";
import { Check, Copy, Download, Loader2, RotateCcw, Volume2 } from "lucide-react";
import { motion } from "motion/react";
import { applyUserDetailsToLetter, NOT_PROVIDED } from "@/lib/civic";
import type { CopySet } from "@/lib/i18n";
import type {
  ExtractionResult,
  Language,
  LetterResult,
  PinnedSpot,
  UserDetails,
} from "@/lib/types";
import { MapsGroundingPanel } from "./MapsGroundingPanel";
import { PortalDispatchPanel } from "./PortalDispatchPanel";

interface LetterStepProps {
  copy: CopySet;
  language: Language;
  mapsApiKey: string;
  extraction: ExtractionResult;
  letterResult: LetterResult;
  userDetails: UserDetails;
  onUserDetailsChange: (next: UserDetails) => void;
  onReplaySummary: () => void;
  onStartNew: () => void;
}

function renderHighlightedLetterLines(letterText: string) {
  return letterText.split("\n").map((line, lineIdx) => {
    const isStrongLine = /^(To,|To:|Subject:|Yours sincerely,)/i.test(
      line.trim()
    );

    if (!line.includes(NOT_PROVIDED)) {
      return (
        <span
          key={lineIdx}
          className={`block min-h-[1.25em] ${
            isStrongLine ? "font-bold text-slate-950" : ""
          }`}
        >
          {line}
        </span>
      );
    }

    const parts = line.split(NOT_PROVIDED);
    return (
      <span
        key={lineIdx}
        className={`block min-h-[1.25em] ${
          isStrongLine ? "font-bold text-slate-950" : ""
        }`}
      >
        {parts.map((part, partIdx) => (
          <span key={partIdx}>
            {part}
            {partIdx < parts.length - 1 && (
              <mark className="bg-amber-200 text-amber-950 font-semibold px-1 rounded">
                {NOT_PROVIDED}
              </mark>
            )}
          </span>
        ))}
      </span>
    );
  });
}

export function LetterStep({
  copy,
  language,
  mapsApiKey,
  extraction,
  letterResult,
  userDetails,
  onUserDetailsChange,
  onReplaySummary,
  onStartNew,
}: LetterStepProps) {
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const [nameError, setNameError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const liveLetter = applyUserDetailsToLetter(
    letterResult.letter,
    userDetails
  );

  const pinnedSpot: PinnedSpot | null =
    typeof extraction.location.lat === "number" &&
    typeof extraction.location.lng === "number"
      ? {
          lat: extraction.location.lat,
          lng: extraction.location.lng,
          formattedAddress:
            extraction.location.formattedAddress ||
            [extraction.location.text, extraction.location.city]
              .filter(Boolean)
              .join(", "),
          plusCode: extraction.location.plusCode ?? null,
          city: extraction.location.city ?? null,
        }
      : null;

  const handleDownloadPdf = async () => {
    if (!userDetails.name.trim()) {
      setNameError(true);
      nameInputRef.current?.focus();
      return;
    }
    setNameError(false);
    setIsDownloading(true);
    try {
      const { downloadComplaintPdf } = await import("@/lib/pdf");
      downloadComplaintPdf(
        letterResult.letter,
        letterResult.subject,
        userDetails
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(liveLetter);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      const area = document.createElement("textarea");
      area.value = liveLetter;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <section aria-labelledby="letter-step-heading" className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h1
            id="letter-step-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance"
          >
            {copy.letterHeading}
          </h1>
          <p className="text-base text-slate-700">{copy.letterSubheading}</p>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={onReplaySummary}
          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-slate-800 text-xs font-semibold flex items-center gap-1.5 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 mt-1"
        >
          <Volume2 className="w-3.5 h-3.5 text-blue-800 shrink-0" aria-hidden="true" />
          <span>{copy.replayAudio}</span>
        </motion.button>
      </div>

      <div className="bg-white border border-stone-300 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div>
          <label
            htmlFor="resident-name"
            className="block text-sm font-bold text-slate-900 mb-1"
          >
            {copy.nameLabel}
          </label>
          <input
            id="resident-name"
            ref={nameInputRef}
            type="text"
            value={userDetails.name}
            onChange={(e) => {
              onUserDetailsChange({ ...userDetails, name: e.target.value });
              if (e.target.value.trim()) {
                setNameError(false);
              }
            }}
            placeholder={copy.namePlaceholder}
            aria-invalid={nameError}
            className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl text-base text-slate-950 bg-stone-50/50 focus:bg-white focus:outline-none ${
              nameError
                ? "border-2 border-red-600 ring-2 ring-red-100"
                : "border border-stone-300 focus:border-blue-800"
            }`}
          />
          {nameError && (
            <p role="alert" className="mt-1 text-sm font-semibold text-red-700">
              {copy.nameRequiredHint}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="resident-phone"
              className="block text-sm font-semibold text-slate-800 mb-1"
            >
              {copy.phoneLabel}
            </label>
            <input
              id="resident-phone"
              type="tel"
              value={userDetails.phone}
              onChange={(e) =>
                onUserDetailsChange({ ...userDetails, phone: e.target.value })
              }
              placeholder={copy.phonePlaceholder}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 text-base text-slate-950 bg-stone-50/50 focus:bg-white focus:outline-none focus:border-blue-800"
            />
          </div>

          <div>
            <label
              htmlFor="resident-address"
              className="block text-sm font-semibold text-slate-800 mb-1"
            >
              {copy.addressLabel}
            </label>
            <input
              id="resident-address"
              type="text"
              value={userDetails.address}
              onChange={(e) =>
                onUserDetailsChange({
                  ...userDetails,
                  address: e.target.value,
                })
              }
              placeholder={copy.addressPlaceholder}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 text-base text-slate-950 bg-stone-50/50 focus:bg-white focus:outline-none focus:border-blue-800"
            />
          </div>
        </div>
      </div>

      <article
        aria-label="Formal Complaint Letter Preview"
        className="bg-white border border-stone-300 rounded-2xl shadow-sm overflow-hidden"
      >
        <div className="px-5 sm:px-7 py-3 bg-stone-100/80 border-b border-stone-200 flex items-center justify-between gap-3">
          <span className="text-xs font-bold tracking-wide text-slate-700">
            {copy.letterHeaderBadge}
          </span>
          <span className="text-xs text-slate-500 font-medium">A4 PDF Ready</span>
        </div>

        <div className="p-5 sm:p-7 font-serif text-slate-900 text-base leading-relaxed whitespace-pre-wrap">
          {renderHighlightedLetterLines(liveLetter)}
        </div>
      </article>

      <PortalDispatchPanel
        language={language}
        extraction={extraction}
        letterResult={letterResult}
        userDetails={userDetails}
        fullLetterText={liveLetter}
      />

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
        readOnlyMap={true}
      />

      <div className="space-y-3">
        <motion.button
          type="button"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.985 }}
          transition={{ duration: 0.14 }}
          onClick={() => void handleDownloadPdf()}
          disabled={isDownloading}
          className="w-full min-h-[58px] px-6 py-4 rounded-2xl bg-blue-800 text-white text-lg font-bold flex items-center justify-center gap-2 hover:bg-blue-900 disabled:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 transition-colors shadow-sm"
        >
          {isDownloading ? (
            <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
          ) : (
            <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
          )}
          <span>{copy.downloadPdf}</span>
        </motion.button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <motion.button
            type="button"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.985 }}
            transition={{ duration: 0.14 }}
            onClick={handleCopyText}
            className="min-h-[52px] px-5 py-3 rounded-2xl border-2 border-stone-300 bg-white text-slate-950 text-base font-bold flex items-center justify-center gap-2 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 transition-colors"
          >
            {copied ? (
              <Check className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
            ) : (
              <Copy className="w-5 h-5 shrink-0" aria-hidden="true" />
            )}
            <span>{copied ? copy.copiedText : copy.copyText}</span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.985 }}
            transition={{ duration: 0.14 }}
            onClick={onStartNew}
            className="min-h-[52px] px-5 py-3 rounded-2xl border-2 border-stone-300 bg-white text-slate-950 text-base font-bold flex items-center justify-center gap-2 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 transition-colors"
          >
            <RotateCcw className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{copy.startNew}</span>
          </motion.button>
        </div>
      </div>
    </section>
  );
}
