import type { Language } from "./types";

export interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

export interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

export interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

export function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

export function getSpeechLangTag(language: Language): string {
  return language === "hi" ? "hi-IN" : "en-IN";
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function findVoiceForLanguage(
  voices: SpeechSynthesisVoice[],
  language: Language
): SpeechSynthesisVoice | undefined {
  const targetLang = getSpeechLangTag(language).toLowerCase();
  const prefix = language === "hi" ? "hi" : "en";
  return (
    voices.find(
      (v) => v.lang.toLowerCase().replace("_", "-") === targetLang
    ) ??
    voices.find((v) =>
      v.lang.toLowerCase().replace("_", "-").startsWith(prefix)
    ) ??
    (language === "hi"
      ? voices.find((v) => /hindi|हिन्दी/i.test(v.name))
      : undefined)
  );
}

export function hasMatchingTtsVoice(language: Language): boolean {
  if (!isSpeechSynthesisSupported()) return false;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return false;
  return Boolean(findVoiceForLanguage(voices, language));
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speechSynthesis cancellation errors
  }
}

export function speakText(
  text: string,
  language: Language,
  enabled = true
): { spoke: boolean; missingVoice: boolean } {
  if (!enabled || !text.trim() || !isSpeechSynthesisSupported()) {
    return { spoke: false, missingVoice: !isSpeechSynthesisSupported() };
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const targetLang = getSpeechLangTag(language);
    utterance.lang = targetLang;
    utterance.rate = 0.96;

    const voices = window.speechSynthesis.getVoices();
    const exactVoice = findVoiceForLanguage(voices, language);

    if (exactVoice) {
      utterance.voice = exactVoice;
      utterance.lang = exactVoice.lang;
    }

    const missingVoice = voices.length > 0 && !exactVoice;
    window.speechSynthesis.speak(utterance);
    return { spoke: true, missingVoice };
  } catch {
    return { spoke: false, missingVoice: true };
  }
}
