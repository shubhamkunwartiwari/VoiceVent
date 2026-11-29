import { GoogleGenAI, ThinkingLevel, Type, type Schema } from "@google/genai";

export const GEMINI_MODEL = "gemini-4-hydrogen";
export const GEMINI_FALLBACK_MODEL = "gemini-3.1-flash-lite";

export function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

export const EXTRACT_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    category: {
      type: Type.STRING,
      enum: [
        "road_pothole",
        "garbage",
        "water_supply",
        "drainage",
        "streetlight",
        "electricity",
        "other",
      ],
    },
    summary: { type: Type.STRING },
    spoken_summary: { type: Type.STRING },
    location: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, nullable: true },
        landmark: { type: Type.STRING, nullable: true },
        city: { type: Type.STRING, nullable: true },
      },
      required: ["text", "landmark", "city"],
    },
    duration: { type: Type.STRING, nullable: true },
    affected: { type: Type.STRING, nullable: true },
    desired_action: { type: Type.STRING, nullable: true },
    missing: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
        enum: ["location", "category", "duration"],
      },
    },
    follow_up_question: { type: Type.STRING, nullable: true },
    confidence: { type: Type.NUMBER },
    detected_language: {
      type: Type.STRING,
      enum: ["en", "hi", "mixed"],
    },
    is_emergency: { type: Type.BOOLEAN },
    is_civic: { type: Type.BOOLEAN },
  },
  required: [
    "category",
    "summary",
    "spoken_summary",
    "location",
    "duration",
    "affected",
    "desired_action",
    "missing",
    "follow_up_question",
    "confidence",
    "detected_language",
    "is_emergency",
    "is_civic",
  ],
};

export const LETTER_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    subject: { type: Type.STRING },
    opening_paragraph: { type: Type.STRING },
    action_paragraph: { type: Type.STRING },
    spoken_summary: { type: Type.STRING },
  },
  required: [
    "subject",
    "opening_paragraph",
    "action_paragraph",
    "spoken_summary",
  ],
};

/** Races a promise against a timeout and always clears the timer. */
export function raceWithTimeout<T>(
  promise: Promise<T>,
  ms: number,
  message: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(message);
      err.name = "TimeoutError";
      reject(err);
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function isOverloadError(msg: string): boolean {
  return /503|UNAVAILABLE|overloaded|high demand|Service Unavailable/i.test(msg);
}

export async function generateGeminiJson(params: {
  apiKey: string;
  systemInstruction: string;
  userPrompt: string;
  responseSchema: Schema;
  timeoutMs: number;
}): Promise<unknown> {
  const ai = createGeminiClient(params.apiKey);
  const deadline = Date.now() + params.timeoutMs;
  const modelsToTry = [GEMINI_MODEL, GEMINI_MODEL, GEMINI_FALLBACK_MODEL];
  let lastError: unknown;

  for (let attempt = 0; attempt < modelsToTry.length; attempt++) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 400) {
      break;
    }

    const model = modelsToTry[attempt];
    const isLastAttempt = attempt === modelsToTry.length - 1;
    const attemptBudgetMs = isLastAttempt
      ? remainingMs
      : Math.min(remainingMs, attempt === 0 ? 11000 : 8000);

    try {
      const generatePromise = ai.models.generateContent({
        model,
        contents: params.userPrompt,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: "application/json",
          responseSchema: params.responseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const response = await raceWithTimeout(
        generatePromise,
        attemptBudgetMs,
        "Request timed out"
      );
      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        throw new Error("Empty Gemini response");
      }

      return JSON.parse(rawText);
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      const isTimeout =
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError");
      const isNonRetryable =
        /API_KEY_INVALID|PERMISSION_DENIED|NOT_FOUND|\b400\b|\b403\b|\b404\b/i.test(
          msg
        );

      if (isNonRetryable || isLastAttempt || deadline - Date.now() <= 1000) {
        throw error;
      }

      // If primary model is overloaded (503 UNAVAILABLE) or timed out, skip straight to fallback model
      if (attempt === 0 && (isOverloadError(msg) || isTimeout)) {
        attempt = 1; // next loop iteration uses GEMINI_FALLBACK_MODEL
      }

      const backoffMs = isTimeout
        ? 0
        : Math.min(400 * (attempt + 1), Math.max(0, deadline - Date.now() - 800));
      if (backoffMs > 50) {
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
      }
    }
  }

  throw lastError ?? new Error("Gemini request failed");
}
