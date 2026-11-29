"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion, MotionConfig } from "motion/react";
import {
  getDefaultFollowUpQuestion,
  getFirstMissingField,
  hasMinimumWords,
  mergeTranscript,
} from "@/lib/civic";
import { COPY } from "@/lib/i18n";
import {
  hasMatchingTtsVoice,
  isSpeechSynthesisSupported,
  speakText,
  stopSpeaking,
} from "@/lib/speech";
import type {
  AppStep,
  ExtractionResult,
  Language,
  LetterResult,
  PinnedSpot,
  ProcessStep,
  UserDetails,
} from "@/lib/types";
import { LanguageStep } from "./LanguageStep";
import { ReactiveBackground } from "./ReactiveBackground";
import { DossierSkeleton, LetterPaperSkeleton } from "./SkeletonScreens";
import { SpeakStep } from "./SpeakStep";
import { TopBar } from "./TopBar";
import { DesktopContextRail } from "./DesktopContextRail";

const UnderstandingStep = dynamic(
  () => import("./UnderstandingStep").then((m) => m.UnderstandingStep),
  { loading: () => <DossierSkeleton /> }
);
const ClarifyStep = dynamic(
  () => import("./ClarifyStep").then((m) => m.ClarifyStep),
  { loading: () => <DossierSkeleton /> }
);
const ConfirmStep = dynamic(
  () => import("./ConfirmStep").then((m) => m.ConfirmStep),
  { loading: () => <DossierSkeleton /> }
);
const LetterStep = dynamic(
  () => import("./LetterStep").then((m) => m.LetterStep),
  { loading: () => <LetterPaperSkeleton /> }
);
const EmergencyState = dynamic(() =>
  import("./AlertStates").then((m) => m.EmergencyState)
);
const OffTopicState = dynamic(() =>
  import("./AlertStates").then((m) => m.OffTopicState)
);

const STORAGE_LANG_KEY = "voicevent_language";
const CLIENT_TIMEOUT_MS = 26000;

if (typeof window !== "undefined") {
  const w = window as unknown as {
    gm_authFailure?: () => void;
    __vvQuotaTapInstalled?: boolean;
  };
  if (!w.__vvQuotaTapInstalled) {
    w.__vvQuotaTapInstalled = true;
    w.gm_authFailure = () => {
      window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
    };
    const origError = console.error;
    console.error = (...args: unknown[]) => {
      origError.apply(console, args);
      const msg = args.map((a) => String(a)).join(" ");
      if (
        msg.includes("OverQuotaMapError") ||
        msg.includes("QuotaExceededError")
      ) {
        window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
      }
    };
  }
}

export function VoiceVentApp({ mapsApiKey = "" }: { mapsApiKey?: string }) {
  const effectiveMapsApiKey =
    mapsApiKey ||
    (process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY as string | undefined) ||
    "";
  const [language, setLanguage] = useState<Language>("en");
  const [savedLanguage, setSavedLanguage] = useState<Language | null>(null);
  const [step, setStep] = useState<AppStep>("language");
  const [loadingMode, setLoadingMode] = useState<ProcessStep>("extract");
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>("");
  const [extraction, setExtraction] = useState<ExtractionResult | null>(null);
  const [clarifyQuestion, setClarifyQuestion] = useState<string>("");
  const [clarifyUsed, setClarifyUsed] = useState<boolean>(false);
  const [letterResult, setLetterResult] = useState<LetterResult | null>(null);
  const [userDetails, setUserDetails] = useState<UserDetails>({
    name: "",
    phone: "",
    address: "",
  });

  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [missingVoice, setMissingVoice] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [apiErrorDetail, setApiErrorDetail] = useState<string | null>(null);
  const hasNavigatedRef = useRef<boolean>(false);
  const [lastProcessAction, setLastProcessAction] = useState<
    "extract" | "letter"
  >("extract");
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState<boolean>(false);

  const copy = COPY[language];

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_LANG_KEY);
      const validStored: Language | null =
        stored === "en" || stored === "hi" ? stored : null;
      if (validStored) {
        setSavedLanguage(validStored);
        setLanguage(validStored);
      }
    } catch {
      // Ignore storage access restrictions
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get("autostart") === "1") {
      setStep("speak");
    }

    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleMapsQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("gmp-quota-exceeded", handleMapsQuota);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("gmp-quota-exceeded", handleMapsQuota);
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    const checkVoice = () => {
      if (!isSpeechSynthesisSupported()) {
        setMissingVoice(true);
        return;
      }
      const voices = window.speechSynthesis.getVoices();
      if (voices.length === 0) {
        setMissingVoice(false);
        return;
      }
      setMissingVoice(!hasMatchingTtsVoice(language));
    };

    checkVoice();
    if (isSpeechSynthesisSupported()) {
      window.speechSynthesis.addEventListener("voiceschanged", checkVoice);
      return () => {
        window.speechSynthesis.removeEventListener("voiceschanged", checkVoice);
      };
    }
  }, [language]);

  const announce = useCallback(
    (text: string, langOverride?: Language) => {
      const targetLang = langOverride ?? language;
      window.requestAnimationFrame(() => {
        const { missingVoice: voiceUnavailable } = speakText(
          text,
          targetLang,
          soundEnabled
        );
        if (voiceUnavailable) {
          setMissingVoice(true);
        }
      });
    },
    [language, soundEnabled]
  );

  const handleSelectLanguage = (lang: Language) => {
    hasNavigatedRef.current = true;
    setLanguage(lang);
    setSavedLanguage(lang);
    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch {
      // Ignore storage access restrictions
    }
    setApiError(null);
    setApiErrorDetail(null);
    setStep("speak");
    announce(COPY[lang].greetingSpoken, lang);
  };

  const handleSwitchLanguage = (lang: Language) => {
    setLanguage(lang);
    setSavedLanguage(lang);
    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch {
      // Ignore storage access restrictions
    }
    stopSpeaking();
  };

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (!next) stopSpeaking();
      return next;
    });
  };

  const callProcessApi = async (payload: unknown) => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
    try {
      const res = await fetch("/api/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const contentType = res.headers.get("content-type") ?? "";
      if (!contentType.includes("application/json")) {
        throw new Error(
          "Server is still warming up or returned an unexpected response. Please retry."
        );
      }

      const data = (await res.json()) as {
        extraction?: ExtractionResult;
        letter?: LetterResult;
        error?: string;
        code?: string;
      };

      if (!res.ok) {
        const err = new Error(data.error || "API request failed") as Error & {
          code?: string;
        };
        err.code = data.code;
        throw err;
      }

      return data;
    } finally {
      window.clearTimeout(timer);
    }
  };

  const runExtract = async (
    textToProcess: string,
    isAfterClarifyOrCorrection: boolean,
    fallbackReturnStep: "speak" | "clarify" | "confirm"
  ) => {
    if (!isOnline || !hasMinimumWords(textToProcess, 5)) return;

    hasNavigatedRef.current = true;
    setApiError(null);
    setApiErrorDetail(null);
    setLastProcessAction("extract");
    setLoadingMode("extract");
    setStep("understanding");

    try {
      const data = await callProcessApi({
        step: "extract",
        transcript: textToProcess,
        language,
      });

      if (!data.extraction) {
        throw new Error("Missing extraction payload");
      }

      const nextExtraction = data.extraction;
      setExtraction(nextExtraction);

      const spokenInHindi =
        nextExtraction.detected_language === "hi" ||
        /[\u0900-\u097F]/.test(textToProcess);
      const effectiveLang: Language =
        language === "hi" || spokenInHindi ? "hi" : language;
      const activeCopy = COPY[effectiveLang];

      if (effectiveLang !== language) {
        setLanguage(effectiveLang);
        setSavedLanguage(effectiveLang);
        try {
          window.localStorage.setItem(STORAGE_LANG_KEY, effectiveLang);
        } catch {
          // Ignore storage access restrictions
        }
      }

      if (nextExtraction.is_emergency) {
        setStep("emergency");
        announce(activeCopy.emergencyText, effectiveLang);
        return;
      }

      if (!nextExtraction.is_civic) {
        setStep("off_topic");
        announce(activeCopy.offTopicText, effectiveLang);
        return;
      }

      const firstMissing = getFirstMissingField(
        nextExtraction.missing,
        nextExtraction
      );

      if (!isAfterClarifyOrCorrection && firstMissing) {
        const question =
          nextExtraction.follow_up_question ||
          getDefaultFollowUpQuestion(firstMissing, effectiveLang);
        setClarifyQuestion(question);
        setStep("clarify");
        announce(question, effectiveLang);
        return;
      }

      setStep("confirm");
      if (nextExtraction.confidence < 0.6) {
        announce(activeCopy.lowConfidenceWarning, effectiveLang);
      } else {
        const confirmBody =
          effectiveLang === "hi"
            ? nextExtraction.spoken_summary || nextExtraction.summary
            : nextExtraction.summary;
        announce(`${activeCopy.confirmSpokenPrefix} ${confirmBody}`, effectiveLang);
      }
    } catch (err) {
      const errCode =
        err instanceof Error ? (err as { code?: string }).code : undefined;
      const detail =
        err instanceof Error &&
        (errCode === "MISSING_API_KEY" ||
          errCode === "INVALID_API_KEY" ||
          errCode === "RATE_LIMITED")
          ? err.message
          : null;
      setApiError(copy.apiErrorText);
      setApiErrorDetail(detail);
      announce(copy.apiErrorText);
      setStep(fallbackReturnStep);
    }
  };

  const runLetterGeneration = async () => {
    if (!isOnline || !extraction) return;

    hasNavigatedRef.current = true;
    setApiError(null);
    setApiErrorDetail(null);
    setLastProcessAction("letter");
    setLoadingMode("letter");
    setStep("understanding");

    try {
      const data = await callProcessApi({
        step: "letter",
        language,
        extraction,
        userDetails,
      });

      if (!data.letter) {
        throw new Error("Missing letter payload");
      }

      setLetterResult(data.letter);
      setStep("letter");
      announce(data.letter.spoken_summary);
    } catch (err) {
      const errCode =
        err instanceof Error ? (err as { code?: string }).code : undefined;
      const detail =
        err instanceof Error &&
        (errCode === "MISSING_API_KEY" ||
          errCode === "INVALID_API_KEY" ||
          errCode === "RATE_LIMITED")
          ? err.message
          : null;
      setApiError(copy.apiErrorText);
      setApiErrorDetail(detail);
      announce(copy.apiErrorText);
      setStep("confirm");
    }
  };

  const handleClarifySubmit = (answer: string) => {
    const merged = mergeTranscript(transcript, answer);
    setTranscript(merged);
    setClarifyUsed(true);
    void runExtract(merged, true, "clarify");
  };

  const handleClarifySkip = () => {
    setClarifyUsed(true);
    setStep("confirm");
    if (extraction) {
      if (extraction.confidence < 0.6) {
        announce(copy.lowConfidenceWarning);
      } else {
        const confirmBody =
          language === "hi"
            ? extraction.spoken_summary || extraction.summary
            : extraction.summary;
        announce(`${copy.confirmSpokenPrefix} ${confirmBody}`);
      }
    }
  };

  const handleCorrectionSubmit = (correction: string) => {
    const merged = mergeTranscript(transcript, correction);
    setTranscript(merged);
    setClarifyUsed(true);
    void runExtract(merged, true, "confirm");
  };

  const handleStartNew = () => {
    hasNavigatedRef.current = true;
    stopSpeaking();
    setTranscript("");
    setExtraction(null);
    setClarifyQuestion("");
    setClarifyUsed(false);
    setLetterResult(null);
    setApiError(null);
    setApiErrorDetail(null);
    setIsRecording(false);
    setStep("speak");
    announce(copy.speakHeading);
  };

  const handleRetry = () => {
    if (lastProcessAction === "letter") {
      void runLetterGeneration();
    } else {
      void runExtract(transcript, clarifyUsed, "speak");
    }
  };

  const handlePinSpot = useCallback((spot: PinnedSpot) => {
    setExtraction((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        location: {
          ...prev.location,
          text: prev.location.text || spot.formattedAddress,
          city: prev.location.city || spot.city || null,
          lat: spot.lat,
          lng: spot.lng,
          plusCode: spot.plusCode ?? null,
          formattedAddress: spot.formattedAddress,
        },
      };
    });
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen flex flex-col bg-[#f6f5f0] text-slate-950">
        {mapsQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{" "}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{" "}
              for instructions to update your account.
            </span>
          </div>
        )}

        <ReactiveBackground step={step} isRecording={isRecording} />

        <div className="relative z-10 flex-1 flex flex-col">
          <TopBar
            language={language}
            step={step}
            loadingMode={loadingMode}
            copy={copy}
            soundEnabled={soundEnabled}
            isOnline={isOnline}
            missingVoice={missingVoice}
            onToggleSound={handleToggleSound}
            onSwitchLanguage={handleSwitchLanguage}
          />

          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 sm:pt-10 sm:pb-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 min-w-0">
                <motion.div
                  key={step}
                  initial={hasNavigatedRef.current ? { opacity: 0.4, y: 6 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                >
                    {step === "language" && (
                      <LanguageStep
                        savedLanguage={savedLanguage}
                        onSelectLanguage={handleSelectLanguage}
                      />
                    )}

                    {step === "speak" && (
                      <SpeakStep
                        language={language}
                        copy={copy}
                        transcript={transcript}
                        isOnline={isOnline}
                        apiError={apiError}
                        apiErrorDetail={apiErrorDetail}
                        onTranscriptChange={setTranscript}
                        onSubmit={() => void runExtract(transcript, false, "speak")}
                        onRetry={handleRetry}
                        onSilenceWarning={(msg) => announce(msg)}
                        onRecordingStateChange={setIsRecording}
                      />
                    )}

                    {step === "understanding" && (
                      <UnderstandingStep
                        language={language}
                        copy={copy}
                        mode={loadingMode}
                        transcriptSnippet={transcript}
                      />
                    )}

                    {step === "clarify" && (
                      <ClarifyStep
                        language={language}
                        copy={copy}
                        question={clarifyQuestion}
                        isOnline={isOnline}
                        apiError={apiError}
                        apiErrorDetail={apiErrorDetail}
                        onReplayQuestion={() => announce(clarifyQuestion)}
                        onSubmitAnswer={handleClarifySubmit}
                        onSkip={handleClarifySkip}
                        onRetry={handleRetry}
                        onSilenceWarning={(msg) => announce(msg)}
                        onRecordingStateChange={setIsRecording}
                      />
                    )}

                    {step === "confirm" && extraction && (
                      <ConfirmStep
                        language={language}
                        copy={copy}
                        extraction={extraction}
                        mapsApiKey={effectiveMapsApiKey}
                        isOnline={isOnline}
                        apiError={apiError}
                        apiErrorDetail={apiErrorDetail}
                        onReplaySummary={() =>
                          announce(
                            extraction.confidence < 0.6
                              ? copy.lowConfidenceWarning
                              : `${copy.confirmSpokenPrefix} ${
                                  language === "hi"
                                    ? extraction.spoken_summary ||
                                      extraction.summary
                                    : extraction.summary
                                }`
                          )
                        }
                        onConfirm={() => void runLetterGeneration()}
                        onSubmitCorrection={handleCorrectionSubmit}
                        onRetryLetter={handleRetry}
                        onSilenceWarning={(msg) => announce(msg)}
                        onRecordingStateChange={setIsRecording}
                        onPinSpot={handlePinSpot}
                      />
                    )}

                    {step === "letter" && letterResult && extraction && (
                      <LetterStep
                        copy={copy}
                        language={language}
                        mapsApiKey={effectiveMapsApiKey}
                        extraction={extraction}
                        letterResult={letterResult}
                        userDetails={userDetails}
                        onUserDetailsChange={setUserDetails}
                        onReplaySummary={() =>
                          announce(letterResult.spoken_summary)
                        }
                        onStartNew={handleStartNew}
                      />
                    )}

                    {step === "emergency" && (
                      <EmergencyState copy={copy} onStartNew={handleStartNew} />
                    )}

                    {step === "off_topic" && (
                      <OffTopicState
                        copy={copy}
                        onTryAgain={() => {
                          setApiError(null);
                          setApiErrorDetail(null);
                          setStep("speak");
                        }}
                      />
                    )}
                  </motion.div>
              </div>

              <div className="lg:col-span-5">
                <DesktopContextRail
                  language={language}
                  step={step}
                />
              </div>
            </div>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
