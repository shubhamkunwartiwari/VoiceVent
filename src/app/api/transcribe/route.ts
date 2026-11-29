import { NextResponse } from "next/server";
import { createGeminiClient } from "@/lib/gemini";
import type { Language } from "@/lib/types";

const MAX_AUDIO_BASE64_BYTES = 10 * 1024 * 1024;
const TRANSCRIBE_TIMEOUT_MS = 22000;

export async function POST(request: Request) {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (!geminiKey) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured. Add it in Settings > Secrets or .env.local and retry.",
        code: "MISSING_API_KEY",
      },
      { status: 500 }
    );
  }

  let body: {
    audioBase64?: unknown;
    mimeType?: unknown;
    language?: unknown;
  };
  try {
    body = (await request.json()) as {
      audioBase64?: unknown;
      mimeType?: unknown;
      language?: unknown;
    };
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const audioBase64 =
    typeof body.audioBase64 === "string" ? body.audioBase64.trim() : "";
  if (!audioBase64) {
    return NextResponse.json(
      { error: "Audio data is required." },
      { status: 400 }
    );
  }
  if (audioBase64.length > MAX_AUDIO_BASE64_BYTES) {
    return NextResponse.json(
      { error: "Audio clip is too large. Please keep recordings under 2 minutes." },
      { status: 400 }
    );
  }

  const rawMime =
    typeof body.mimeType === "string" ? body.mimeType.split(";")[0].trim() : "";
  const mimeType = /^audio\/[a-z0-9.+-]+$/i.test(rawMime)
    ? rawMime
    : "audio/webm";
  const language: Language = body.language === "hi" ? "hi" : "en";

  const prompt =
    language === "hi"
      ? "Transcribe this Indian citizen's spoken civic complaint accurately. Preserve Hindi in Devanagari (or natural English/Hinglish words if spoken in English). Return only the exact transcript text."
      : "Transcribe this Indian citizen's spoken civic complaint accurately. Preserve English, Hindi, or Hinglish naturally. Return only the exact transcript text.";

  const ai = createGeminiClient(geminiKey);

  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        const err = new Error("Audio transcription timed out");
        err.name = "TimeoutError";
        reject(err);
      }, TRANSCRIBE_TIMEOUT_MS);
    });

    const generatePromise = ai.models.generateContent({
      model: "gemini-3.5-transcribe",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: audioBase64,
            },
          },
          { text: prompt },
        ],
      },
    });

    const response = await Promise.race([generatePromise, timeoutPromise]);
    const text = (response.text ?? "").trim();

    if (!text) {
      return NextResponse.json(
        {
          error:
            "No clear speech was detected in the recording. Please speak closer to the microphone and try again.",
          code: "EMPTY_TRANSCRIPT",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({ text });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[/api/transcribe] Gemini error:", msg);

    if (error instanceof Error && error.name === "TimeoutError") {
      return NextResponse.json(
        { error: "Audio transcription timed out. Please try a shorter clip.", code: "TIMEOUT" },
        { status: 408 }
      );
    }

    if (/API_KEY_INVALID|PERMISSION_DENIED|\b403\b/i.test(msg)) {
      return NextResponse.json(
        {
          error:
            "Gemini API key was rejected. Check GEMINI_API_KEY in Settings > Secrets or .env.local.",
          code: "INVALID_API_KEY",
        },
        { status: 500 }
      );
    }

    if (/RESOURCE_EXHAUSTED|\b429\b/i.test(msg)) {
      return NextResponse.json(
        { error: "Gemini API quota or rate limit reached. Please try again shortly.", code: "RATE_LIMITED" },
        { status: 429 }
      );
    }

    return NextResponse.json(
      { error: "Could not transcribe the audio recording. Please retry or type directly.", code: "UPSTREAM_ERROR" },
      { status: 500 }
    );
  }
}
