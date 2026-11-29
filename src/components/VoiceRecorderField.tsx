"use client";

import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  Eraser,
  Keyboard,
  Loader2,
  Mic,
  Square,
  Upload,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { hasMinimumWords } from "@/lib/civic";
import type { CopySet } from "@/lib/i18n";
import {
  type BrowserSpeechRecognition,
  getSpeechLangTag,
  getSpeechRecognitionConstructor,
} from "@/lib/speech";
import type { Language } from "@/lib/types";

const MAX_RECORDING_SECONDS = 120;
const WAVE_DELAYS = [0, 0.12, 0.24, 0.16, 0.06];

interface VoiceRecorderFieldProps {
  value: string;
  onChange: (nextValue: string) => void;
  language: Language;
  copy: CopySet;
  placeholder: string;
  textareaLabel: string;
  autoFocus?: boolean;
  onSilenceWarning?: (message: string) => void;
  onRecordingStateChange?: (recording: boolean) => void;
  onKeyboardSubmit?: () => void;
  rows?: number;
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Failed to read recorded audio."));
    reader.readAsDataURL(blob);
  });
}

export function VoiceRecorderField({
  value,
  onChange,
  language,
  copy,
  placeholder,
  textareaLabel,
  autoFocus = true,
  onSilenceWarning,
  onRecordingStateChange,
  onKeyboardSubmit,
  rows = 5,
}: VoiceRecorderFieldProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const baseValueRef = useRef<string>(value);
  const latestTranscriptRef = useRef<string>(value);
  const silenceNotifiedRef = useRef<boolean>(false);
  const micErrorOccurredRef = useRef<boolean>(false);
  const onRecordingStateChangeRef = useRef(onRecordingStateChange);

  const [speechSupported, setSpeechSupported] = useState<boolean>(true);
  const [mediaRecorderSupported, setMediaRecorderSupported] =
    useState<boolean>(false);
  const [recordingMode, setRecordingMode] = useState<"speech" | "audio">(
    "speech"
  );
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [maxTimeReached, setMaxTimeReached] = useState<boolean>(false);
  const [silenceCount, setSilenceCount] = useState<number>(0);
  const [silenceMessage, setSilenceMessage] = useState<string | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(false);

  useEffect(() => {
    const hasSpeech = getSpeechRecognitionConstructor() !== null;
    const hasMedia =
      typeof window !== "undefined" &&
      typeof MediaRecorder !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia);
    setSpeechSupported(hasSpeech);
    setMediaRecorderSupported(hasMedia);
  }, []);

  useEffect(() => {
    latestTranscriptRef.current = value;
  }, [value]);

  useEffect(() => {
    onRecordingStateChangeRef.current = onRecordingStateChange;
  }, [onRecordingStateChange]);

  useEffect(() => {
    onRecordingStateChangeRef.current?.(isRecording);
  }, [isRecording]);

  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [autoFocus]);

  const stopMediaTracks = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      onRecordingStateChangeRef.current?.(false);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup abort errors
        }
        recognitionRef.current = null;
      }
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore cleanup stop errors
        }
      }
      mediaRecorderRef.current = null;
      stopMediaTracks();
    };
  }, []);

  const transcribeBlob = async (blob: Blob, mimeType: string) => {
    setIsTranscribing(true);
    setMicError(null);
    try {
      const audioBase64 = await blobToBase64(blob);
      const res = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64,
          mimeType: mimeType || blob.type || "audio/webm",
          language,
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !data.text) {
        throw new Error(
          data.error ||
            (language === "hi"
              ? "ऑडियो ट्रांसक्राइब नहीं हो सका।"
              : "Could not transcribe the audio recording.")
        );
      }

      const prev = latestTranscriptRef.current.trim();
      const next = [prev, data.text.trim()].filter(Boolean).join(prev ? " " : "");
      latestTranscriptRef.current = next;
      onChange(next);
      if (hasMinimumWords(next, 5)) {
        setSilenceMessage(null);
      }
    } catch (err) {
      setMicError(
        err instanceof Error
          ? err.message
          : language === "hi"
            ? "ऑडियो ट्रांसक्रिप्शन विफल रहा।"
            : "Audio transcription failed."
      );
    } finally {
      setIsTranscribing(false);
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setIsRecording(false);
  };

  useEffect(() => {
    if (!isRecording) return;

    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (next >= MAX_RECORDING_SECONDS) {
          setMaxTimeReached(true);
          stopRecording();
          return MAX_RECORDING_SECONDS;
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isRecording]);

  const handleSilenceCheck = () => {
    if (silenceNotifiedRef.current || micErrorOccurredRef.current) return;
    if (!hasMinimumWords(latestTranscriptRef.current, 5)) {
      silenceNotifiedRef.current = true;
      setSilenceCount((prev) => prev + 1);
      setSilenceMessage(copy.silenceError);
      onSilenceWarning?.(copy.silenceError);
    }
  };

  const startAudioClipRecording = async () => {
    if (!mediaRecorderSupported) {
      setMicError(copy.micUnsupported);
      return;
    }

    setMicError(null);
    micErrorOccurredRef.current = false;
    setMaxTimeReached(false);
    setSilenceMessage(null);
    setElapsedSeconds(0);
    setRecordingMode("audio");
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const preferredMime = ["audio/webm", "audio/mp4", "audio/ogg"].find((m) =>
        MediaRecorder.isTypeSupported(m)
      );
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        setIsRecording(false);
        stopMediaTracks();
        const chunks = audioChunksRef.current;
        audioChunksRef.current = [];
        mediaRecorderRef.current = null;
        if (chunks.length > 0) {
          const mimeType = recorder.mimeType || preferredMime || "audio/webm";
          const blob = new Blob(chunks, { type: mimeType });
          void transcribeBlob(blob, mimeType);
        }
      };

      recorder.onerror = () => {
        micErrorOccurredRef.current = true;
        setMicError(copy.micNoDevice);
        setIsRecording(false);
        stopMediaTracks();
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
    } catch (err) {
      micErrorOccurredRef.current = true;
      const msg = err instanceof Error ? err.message : "";
      if (/NotAllowed|Permission/i.test(msg)) {
        setMicError(copy.micDenied);
      } else {
        setMicError(copy.micNoDevice);
      }
      setIsRecording(false);
      stopMediaTracks();
    }
  };

  const startSpeechRecording = () => {
    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setSpeechSupported(false);
      if (mediaRecorderSupported) {
        void startAudioClipRecording();
      }
      return;
    }

    setMicError(null);
    micErrorOccurredRef.current = false;
    setMaxTimeReached(false);
    setSilenceMessage(null);
    setElapsedSeconds(0);
    setRecordingMode("speech");
    silenceNotifiedRef.current = false;
    baseValueRef.current = value.trim();

    const recognition = new RecognitionCtor();
    recognition.lang = getSpeechLangTag(language);
    recognition.continuous = true;
    recognition.interimResults = true;

    let sessionFinal = "";

    recognition.onresult = (event) => {
      let interim = "";
      let nextFinal = sessionFinal;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0]?.transcript ?? "";
        if (event.results[i].isFinal) {
          nextFinal = `${nextFinal} ${chunk}`.trim();
        } else {
          interim = `${interim} ${chunk}`.trim();
        }
      }
      sessionFinal = nextFinal;
      const combinedSession = [nextFinal, interim].filter(Boolean).join(" ").trim();
      const fullText = [baseValueRef.current, combinedSession]
        .filter(Boolean)
        .join(baseValueRef.current ? " " : "");
      latestTranscriptRef.current = fullText;
      onChange(fullText);
      if (hasMinimumWords(fullText, 5)) {
        setSilenceMessage(null);
      }
    };

    recognition.onerror = (event) => {
      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        micErrorOccurredRef.current = true;
        setMicError(copy.micDenied);
        setIsRecording(false);
        return;
      }
      if (event.error === "audio-capture") {
        micErrorOccurredRef.current = true;
        setMicError(copy.micNoDevice);
        setIsRecording(false);
        return;
      }
      if (event.error === "network") {
        // Automatically switch to MediaRecorder + Gemini audio transcription if browser speech network is blocked
        if (mediaRecorderSupported) {
          recognitionRef.current = null;
          setIsRecording(false);
          void startAudioClipRecording();
          return;
        }
        micErrorOccurredRef.current = true;
        setMicError(copy.micNetwork);
        setIsRecording(false);
        return;
      }
      if (event.error === "no-speech") {
        handleSilenceCheck();
      }
    };

    recognition.onend = () => {
      setIsRecording(false);
      recognitionRef.current = null;
      handleSilenceCheck();
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setIsRecording(true);
    } catch {
      setSpeechSupported(false);
      setIsRecording(false);
      if (mediaRecorderSupported) {
        void startAudioClipRecording();
      }
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else if (speechSupported) {
      startSpeechRecording();
    } else if (mediaRecorderSupported) {
      void startAudioClipRecording();
    }
  };

  const handleClear = () => {
    onChange("");
    setSilenceMessage(null);
    textareaRef.current?.focus();
  };

  const handleAudioFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    void transcribeBlob(file, file.type || "audio/webm");
  };

  const focusTextInputArea = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.focus();
  };

  const canRecord = speechSupported || mediaRecorderSupported;
  const highlightTextareaForTyping = silenceCount >= 2 || !speechSupported;

  return (
    <div className="space-y-4">
      <div
        className={`relative rounded-2xl border p-4 transition-colors ${
          isRecording
            ? "bg-red-50/90 border-red-300 shadow-sm"
            : "bg-white border-stone-200 shadow-xs"
        }`}
      >
        <div className="relative">
          {isRecording && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-xl border-2 border-red-500/70"
              initial={{ scale: 1, opacity: 0.55 }}
              animate={{
                scale: [1, 1.03, 1.055],
                opacity: [0.55, 0.22, 0],
              }}
              transition={{
                duration: 1.6,
                repeat: Infinity,
                ease: "easeOut",
              }}
            />
          )}

          <motion.button
            type="button"
            onClick={toggleRecording}
            disabled={!canRecord || isTranscribing}
            aria-pressed={isRecording}
            animate={
              isRecording
                ? { scale: [1, 1.012, 1] }
                : { scale: 1 }
            }
            whileHover={canRecord && !isTranscribing ? { scale: 1.01 } : undefined}
            whileTap={canRecord && !isTranscribing ? { scale: 0.985 } : undefined}
            transition={
              isRecording
                ? {
                    scale: {
                      duration: 1.6,
                      repeat: Infinity,
                      ease: "easeInOut",
                    },
                  }
                : { duration: 0.14 }
            }
            className={`relative z-10 w-full min-h-[64px] px-6 py-4 rounded-xl text-lg font-bold flex items-center justify-center gap-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 ${
              !canRecord || isTranscribing
                ? "bg-stone-200 text-slate-600 cursor-not-allowed"
                : isRecording
                  ? "cursor-pointer bg-red-700 text-white hover:bg-red-800 shadow-md ring-4 ring-red-200/70"
                  : "cursor-pointer bg-blue-800 text-white hover:bg-blue-900 shadow-sm"
            }`}
          >
            {isTranscribing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
                <span>
                  {language === "hi"
                    ? "ऑडियो लिखा जा रहा है..."
                    : "Transcribing audio..."}
                </span>
              </>
            ) : isRecording ? (
              <>
                <Square className="w-5 h-5 fill-current shrink-0" aria-hidden="true" />
                <span>{copy.micStop}</span>
                <span className="font-mono text-base tabular-nums ml-1">
                  {formatTimer(elapsedSeconds)} / 2:00
                </span>
              </>
            ) : (
              <>
                <Mic className="w-6 h-6 shrink-0" aria-hidden="true" />
                <span>{copy.micStart}</span>
              </>
            )}
          </motion.button>
        </div>

        {/* Dedicated AI audio capture & audio upload triggers powered by gemini-3.5-transcribe */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          {mediaRecorderSupported && !isRecording && (
            <button
              type="button"
              onClick={() => void startAudioClipRecording()}
              disabled={isTranscribing}
              className="cursor-pointer min-h-[38px] px-3 py-1.5 rounded-lg border border-stone-300 bg-stone-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5 hover:bg-stone-100 disabled:opacity-50 transition-colors"
            >
              <AudioLines className="w-3.5 h-3.5 text-blue-800 shrink-0" aria-hidden="true" />
              <span>
                {language === "hi"
                  ? "AI ऑडियो रिकॉर्ड करें (हिंदी/हिंग्लिश)"
                  : "Record AI Audio Clip (Hinglish/Hindi)"}
              </span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleAudioFileUpload}
            className="hidden"
            aria-label={
              language === "hi" ? "ऑडियो फ़ाइल चुनें" : "Upload audio file"
            }
          />
          {!isRecording && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isTranscribing}
              className="cursor-pointer min-h-[38px] px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-stone-50 disabled:opacity-50 transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-slate-700 shrink-0" aria-hidden="true" />
              <span>
                {language === "hi" ? "ऑडियो अपलोड करें" : "Upload Audio"}
              </span>
            </button>
          )}
        </div>

        {isRecording && (
          <div
            aria-live="polite"
            className="mt-3 flex items-center justify-center gap-3 text-sm font-semibold text-red-800"
          >
            <span className="flex items-center gap-1 h-4" aria-hidden="true">
              {WAVE_DELAYS.map((delay, i) => (
                <motion.span
                  key={i}
                  className="w-1 h-4 rounded-full bg-red-600 origin-center"
                  animate={{ scaleY: [0.35, 1, 0.45] }}
                  transition={{
                    duration: 0.65,
                    repeat: Infinity,
                    delay,
                    ease: "easeInOut",
                  }}
                />
              ))}
            </span>
            <span>
              {recordingMode === "audio"
                ? language === "hi"
                  ? "ऑडियो रिकॉर्ड हो रहा है — रोकने पर AI लिखेगा"
                  : "Recording audio clip — stop to transcribe"
                : copy.micListening}
            </span>
          </div>
        )}

        {!canRecord && (
          <p
            role="status"
            className="mt-3 text-sm text-slate-700 bg-stone-100 border border-stone-300 rounded-xl px-4 py-2.5"
          >
            {copy.micUnsupported}
          </p>
        )}

        {micError && (
          <p
            role="alert"
            className="mt-3 text-sm font-medium text-amber-950 bg-amber-50 border border-amber-300 rounded-xl px-4 py-2.5"
          >
            {micError}
          </p>
        )}

        {maxTimeReached && (
          <p
            role="status"
            className="mt-3 text-sm font-medium text-blue-950 bg-blue-50 border border-blue-200 rounded-xl px-4 py-2.5"
          >
            {copy.maxTimeNotice}
          </p>
        )}

        {silenceMessage && (
          <p
            role="alert"
            className="mt-3 text-sm font-semibold text-amber-950 bg-amber-50 border border-amber-300 rounded-xl px-4 py-2.5"
          >
            {silenceMessage}
          </p>
        )}
      </div>

      <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-2">
          <label
            htmlFor="voicevent-transcript-input"
            className="text-sm font-bold text-slate-900"
          >
            {textareaLabel}
          </label>

          <div className="flex items-center gap-3">
            {highlightTextareaForTyping && (
              <span className="text-sm font-bold text-blue-800">
                {copy.youCanTypeNotice}
              </span>
            )}
            {value.trim().length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                aria-label={language === "hi" ? "टेक्स्ट साफ़ करें" : "Clear text"}
                className="min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-950 hover:bg-stone-100 flex items-center gap-1 transition-colors"
              >
                <Eraser className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{language === "hi" ? "साफ़ करें" : "Clear"}</span>
              </button>
            )}
          </div>
        </div>

        <textarea
          id="voicevent-transcript-input"
          ref={textareaRef}
          rows={rows}
          value={value}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && onKeyboardSubmit) {
              e.preventDefault();
              onKeyboardSubmit();
            }
          }}
          onChange={(e) => {
            const next = e.target.value;
            onChange(next);
            if (hasMinimumWords(next, 5)) {
              setSilenceMessage(null);
            }
          }}
          placeholder={placeholder}
          className={`w-full rounded-xl p-3.5 text-base sm:text-lg leading-relaxed text-slate-950 bg-stone-50/50 placeholder:text-slate-400 focus:bg-white focus:outline-none transition-colors ${
            highlightTextareaForTyping
              ? "border-2 border-blue-800 ring-4 ring-blue-100"
              : "border border-stone-300 focus:border-blue-800"
          }`}
        />
      </div>

      <AnimatePresence>
        {!speechSupported && !bannerDismissed && (
          <motion.aside
            role="status"
            aria-live="polite"
            aria-label={copy.speechUnsupportedTitle}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-2xl z-40 rounded-2xl bg-slate-950 text-white border-2 border-amber-400 px-4 py-3 shadow-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4"
          >
            <div className="flex items-start gap-3 min-w-0 pr-10 sm:pr-0">
              <Keyboard
                className="w-5 h-5 text-amber-300 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs sm:text-sm font-bold text-amber-300 leading-tight">
                  {copy.speechUnsupportedTitle}
                </p>
                <p className="text-xs sm:text-sm text-slate-100 leading-snug">
                  {copy.speechUnsupportedBody}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={focusTextInputArea}
                className="cursor-pointer min-h-[40px] px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white transition-colors whitespace-nowrap shrink-0"
              >
                {copy.speechUnsupportedAction}
              </button>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label={copy.dismissLabel}
                className="absolute top-2.5 right-2.5 sm:static cursor-pointer min-h-[40px] min-w-[40px] rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white transition-colors shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
