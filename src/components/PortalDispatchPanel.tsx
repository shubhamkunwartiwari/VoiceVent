"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  ClipboardCopy,
  ExternalLink,
  Globe,
  Info,
} from "lucide-react";
import {
  buildPortalSubmissionPacket,
  getMatchedPortals,
} from "@/lib/portals";
import type {
  ExtractionResult,
  Language,
  LetterResult,
  PortalMatch,
  UserDetails,
} from "@/lib/types";

interface PortalDispatchPanelProps {
  language: Language;
  extraction: ExtractionResult;
  letterResult: LetterResult;
  userDetails: UserDetails;
  fullLetterText: string;
}

const TRACKED_STORAGE_KEY = "voicevent_portal_submissions";

export function PortalDispatchPanel({
  language,
  extraction,
  letterResult,
  userDetails,
  fullLetterText,
}: PortalDispatchPanelProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [openedPortalId, setOpenedPortalId] = useState<string | null>(null);
  const [submittedPortals, setSubmittedPortals] = useState<
    Record<string, { refId: string; savedAt: string }>
  >({});
  const [draftRefId, setDraftRefId] = useState<string>("");

  const portals = useMemo(
    () => getMatchedPortals(extraction.category, extraction.location.city),
    [extraction.category, extraction.location.city]
  );

  const packet = useMemo(
    () =>
      buildPortalSubmissionPacket({
        extraction,
        letterResult,
        userDetails,
        fullLetterText,
      }),
    [extraction, letterResult, userDetails, fullLetterText]
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(TRACKED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<
          string,
          { refId: string; savedAt: string }
        >;
        if (parsed && typeof parsed === "object") {
          setSubmittedPortals(parsed);
        }
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const copyValue = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopiedField(key);
    window.setTimeout(() => {
      setCopiedField((prev) => (prev === key ? null : prev));
    }, 2600);
  };

  const handlePortalOpen = (portal: PortalMatch) => {
    void copyValue(`portal-${portal.id}`, packet.packetText);
    setOpenedPortalId(portal.id);
  };

  const handleMarkSubmitted = (portalId: string) => {
    const next = {
      ...submittedPortals,
      [portalId]: {
        refId: draftRefId.trim() || (language === "hi" ? "दर्ज किया गया" : "Submitted"),
        savedAt: new Date().toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
        }),
      },
    };
    setSubmittedPortals(next);
    setDraftRefId("");
    try {
      window.localStorage.setItem(TRACKED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <section
      aria-label={
        language === "hi"
          ? "आधिकारिक मंत्रालय और नगर निगम शिकायत पोर्टल"
          : "Official Ministry & Municipal Grievance Portals"
      }
      className="bg-white border border-stone-300 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4"
    >
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-blue-800 shrink-0" aria-hidden="true" />
          <h2 className="text-sm sm:text-base font-bold text-slate-950">
            {language === "hi"
              ? "आधिकारिक सरकारी पोर्टल पर शिकायत भेजें"
              : "Submit on Official Ministry & Municipal Portals"}
          </h2>
        </div>

        <div className="rounded-xl bg-blue-50/70 border border-blue-200 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-slate-800 leading-relaxed">
          <Info className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            {language === "hi"
              ? "सरकारी मंत्रालय और नगर निगम वेबसाइट्स (जैसे CPGRAMS) OTP/CAPTCHA और नागरिक लॉगिन मांगती हैं, इसलिए बाहरी ऐप सीधे फॉर्म जमा नहीं कर सकता। नीचे क्लिक करने पर आपका पूरा शिकायत पैकेट तुरंत कॉपी हो जाएगा और आधिकारिक पोर्टल खुल जाएगा।"
              : "Official Indian ministry and municipal portals (such as CPGRAMS) require citizen OTP/CAPTCHA login, so external apps cannot auto-submit forms silently. Clicking below copies your ready-to-paste grievance packet and opens the matched portal."}
          </p>
        </div>
      </div>

      {/* Quick copy fields for pasting into government web forms */}
      <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3 space-y-2">
        <p className="text-xs font-bold text-slate-700">
          {language === "hi"
            ? "पोर्टल फ़ॉर्म के लिए एक-टैप कॉपी:"
            : "One-tap copy for portal form fields:"}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void copyValue("subject", packet.subject)}
            className="cursor-pointer min-h-[34px] px-3 py-1 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-slate-800 hover:bg-stone-100 flex items-center gap-1.5"
          >
            {copiedField === "subject" ? (
              <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            ) : (
              <ClipboardCopy className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            )}
            <span>
              {copiedField === "subject"
                ? language === "hi"
                  ? "विषय कॉपी हुआ"
                  : "Subject copied"
                : language === "hi"
                  ? "विषय कॉपी करें"
                  : "Copy Subject"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void copyValue("location", packet.locationLine)}
            className="cursor-pointer min-h-[34px] px-3 py-1 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-slate-800 hover:bg-stone-100 flex items-center gap-1.5"
          >
            {copiedField === "location" ? (
              <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            ) : (
              <ClipboardCopy className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            )}
            <span>
              {copiedField === "location"
                ? language === "hi"
                  ? "स्थान कॉपी हुआ"
                  : "Location copied"
                : language === "hi"
                  ? "स्थान व पिन कॉपी करें"
                  : "Copy Location & Pin"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void copyValue("packet", packet.packetText)}
            className="cursor-pointer min-h-[34px] px-3 py-1 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-slate-800 hover:bg-stone-100 flex items-center gap-1.5"
          >
            {copiedField === "packet" ? (
              <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            ) : (
              <ClipboardCopy className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            )}
            <span>
              {copiedField === "packet"
                ? language === "hi"
                  ? "पूरा विवरण कॉपी हुआ"
                  : "Full packet copied"
                : language === "hi"
                  ? "पूरा शिकायत पैकेट कॉपी करें"
                  : "Copy Full Grievance Packet"}
            </span>
          </button>
        </div>
      </div>

      {/* Matched official portals */}
      <div className="space-y-2.5">
        {portals.map((portal) => {
          const isJustCopied = copiedField === `portal-${portal.id}`;
          const savedRecord = submittedPortals[portal.id];
          const isOpened = openedPortalId === portal.id;

          return (
            <div
              key={portal.id}
              className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-2.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-blue-900">
                      {portal.scope === "municipal"
                        ? language === "hi"
                          ? "नगर निगम पोर्टल"
                          : "Municipal Portal"
                        : language === "hi"
                          ? "केंद्रीय / राज्य मंत्रालय"
                          : "Union / State Ministry"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{portal.ministryOrBody}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-950">
                    {portal.name}
                  </h3>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {language === "hi" ? portal.noteHi : portal.noteEn}
                  </p>
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold">
                      {language === "hi" ? "श्रेणी चुनें: " : "Select category: "}
                    </span>
                    {portal.categoryPath}
                  </p>
                </div>

                <a
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handlePortalOpen(portal)}
                  className="cursor-pointer min-h-[42px] px-4 py-2 rounded-xl bg-slate-950 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>
                    {isJustCopied
                      ? language === "hi"
                        ? "कॉपी हुआ — पोर्टल खुल रहा है"
                        : "Copied — Opening Portal"
                      : language === "hi"
                        ? `कॉपी करें और ${portal.shortName} खोलें`
                        : `Copy & Open ${portal.shortName}`}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>

              {isOpened && !savedRecord && (
                <div className="pt-2 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center gap-2">
                  <input
                    type="text"
                    value={draftRefId}
                    onChange={(e) => setDraftRefId(e.target.value)}
                    placeholder={
                      language === "hi"
                        ? "शिकायत नंबर (वैकल्पिक, जैसे DOPPW/E/...)"
                        : "Grievance Reference ID (optional)"
                    }
                    className="flex-1 min-h-[36px] px-3 py-1 rounded-lg border border-stone-300 text-xs text-slate-900 bg-stone-50 focus:bg-white focus:outline-none focus:border-blue-800"
                  />
                  <button
                    type="button"
                    onClick={() => handleMarkSubmitted(portal.id)}
                    className="cursor-pointer min-h-[36px] px-3 py-1 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 whitespace-nowrap shrink-0"
                  >
                    {language === "hi"
                      ? "जमा किया गया दर्ज करें"
                      : "Mark as Submitted"}
                  </button>
                </div>
              )}

              {savedRecord && (
                <div className="pt-2 border-t border-stone-100 flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {language === "hi"
                      ? `दर्ज स्थिति: ${savedRecord.refId} (${savedRecord.savedAt})`
                      : `Recorded submission: ${savedRecord.refId} (${savedRecord.savedAt})`}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
