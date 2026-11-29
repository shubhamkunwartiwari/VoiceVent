import { NextResponse } from "next/server";
import { normalizeExtraction, normalizeLetter } from "@/lib/civic";
import {
  EXTRACT_RESPONSE_SCHEMA,
  generateGeminiJson,
  LETTER_RESPONSE_SCHEMA,
} from "@/lib/gemini";
import {
  buildExtractUserPrompt,
  buildLetterPrompt,
  EXTRACT_SYSTEM_PROMPT,
} from "@/lib/prompts";
import type { Language, ProcessRequestBody, UserDetails } from "@/lib/types";

const SERVER_TIMEOUT_MS = 22000;
const MAX_TRANSCRIPT_LENGTH = 8000;

function isLanguage(value: unknown): value is Language {
  return value === "en" || value === "hi";
}

function sanitizeUserDetails(raw: unknown): UserDetails {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  return {
    name: typeof obj.name === "string" ? obj.name.slice(0, 120) : "",
    phone: typeof obj.phone === "string" ? obj.phone.slice(0, 30) : "",
    address: typeof obj.address === "string" ? obj.address.slice(0, 300) : "",
  };
}

function mapGeminiErrorResponse(
  error: unknown,
  timeoutMessage: string,
  fallbackMessage: string
) {
  const msg = error instanceof Error ? error.message : String(error);
  console.error("[/api/process] Gemini upstream error:", msg);
  const isTimeout =
    error instanceof Error &&
    (error.name === "TimeoutError" || error.name === "AbortError");

  if (isTimeout) {
    return NextResponse.json(
      { error: timeoutMessage, code: "TIMEOUT" },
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
      {
        error: "Gemini API quota or rate limit reached. Please try again shortly.",
        code: "RATE_LIMITED",
      },
      { status: 429 }
    );
  }

  if (/UNAVAILABLE|\b503\b|high demand|overloaded/i.test(msg)) {
    return NextResponse.json(
      {
        error: "The AI service is temporarily experiencing high demand. Please retry in a moment.",
        code: "MODEL_BUSY",
      },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { error: fallbackMessage, code: "UPSTREAM_ERROR" },
    { status: 500 }
  );
}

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

  let body: Partial<ProcessRequestBody>;
  try {
    body = (await request.json()) as Partial<ProcessRequestBody>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const language: Language = isLanguage(body.language) ? body.language : "en";

  if (body.step === "extract") {
    const transcript =
      typeof body.transcript === "string" ? body.transcript.trim() : "";
    if (!transcript) {
      return NextResponse.json(
        { error: "Transcript is required." },
        { status: 400 }
      );
    }
    if (transcript.length > MAX_TRANSCRIPT_LENGTH) {
      return NextResponse.json(
        { error: "Transcript exceeds maximum allowed length." },
        { status: 400 }
      );
    }

    try {
      const rawJson = await generateGeminiJson({
        apiKey: geminiKey,
        systemInstruction: EXTRACT_SYSTEM_PROMPT,
        userPrompt: buildExtractUserPrompt(transcript, language),
        responseSchema: EXTRACT_RESPONSE_SCHEMA,
        timeoutMs: SERVER_TIMEOUT_MS,
      });
      const extraction = normalizeExtraction(rawJson, language);
      return NextResponse.json({ extraction });
    } catch (error) {
      return mapGeminiErrorResponse(
        error,
        "Request timed out while understanding your complaint.",
        "Failed to process complaint with Gemini API."
      );
    }
  }

  if (body.step === "letter") {
    if (!body.extraction || typeof body.extraction !== "object") {
      return NextResponse.json(
        { error: "Confirmed extraction details are required." },
        { status: 400 }
      );
    }

    const extraction = normalizeExtraction(body.extraction, language);
    const userDetails = sanitizeUserDetails(body.userDetails);
    const { system, user } = buildLetterPrompt(
      extraction,
      userDetails,
      language
    );

    try {
      const rawJson = await generateGeminiJson({
        apiKey: geminiKey,
        systemInstruction: system,
        userPrompt: user,
        responseSchema: LETTER_RESPONSE_SCHEMA,
        timeoutMs: SERVER_TIMEOUT_MS,
      });
      const letter = normalizeLetter(
        rawJson,
        extraction,
        userDetails,
        language
      );
      return NextResponse.json({ letter });
    } catch (error) {
      return mapGeminiErrorResponse(
        error,
        "Request timed out while generating your letter.",
        "Failed to generate formal letter with Gemini API."
      );
    }
  }

  return NextResponse.json(
    { error: "Invalid step. Expected 'extract' or 'letter'." },
    { status: 400 }
  );
}
