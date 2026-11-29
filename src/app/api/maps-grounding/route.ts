import { NextResponse } from "next/server";
import { getDepartmentForCategory } from "@/lib/civic";
import {
  createGeminiClient,
  GEMINI_FALLBACK_MODEL,
  GEMINI_MODEL,
} from "@/lib/gemini";
import type { ComplaintCategory, Language, MapsPlace } from "@/lib/types";

const MAPS_TIMEOUT_MS = 20000;

interface RawGroundingChunk {
  maps?: {
    uri?: string;
    title?: string;
    placeAnswerSources?: {
      reviewSnippets?: Array<{ content?: string }>;
    };
  };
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

  let body: {
    locationText?: unknown;
    city?: unknown;
    category?: unknown;
    language?: unknown;
    coords?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const locationText =
    typeof body.locationText === "string" ? body.locationText.trim().slice(0, 240) : "";
  const city =
    typeof body.city === "string" ? body.city.trim().slice(0, 120) : "";
  const category = (
    typeof body.category === "string" ? body.category.trim() : "other"
  ) as ComplaintCategory;
  const department = getDepartmentForCategory(category);
  const language: Language = body.language === "hi" ? "hi" : "en";

  const rawCoords =
    body.coords && typeof body.coords === "object"
      ? (body.coords as { latitude?: unknown; longitude?: unknown })
      : null;
  const hasValidCoords =
    rawCoords &&
    typeof rawCoords.latitude === "number" &&
    Number.isFinite(rawCoords.latitude) &&
    typeof rawCoords.longitude === "number" &&
    Number.isFinite(rawCoords.longitude);

  if (!locationText && !city && !hasValidCoords) {
    return NextResponse.json(
      { error: "A location or city is required for Maps verification." },
      { status: 400 }
    );
  }

  const areaQuery = [locationText, city].filter(Boolean).join(", ") || "nearby civic area";
  const langInstruction =
    language === "hi"
      ? "Write a concise 2-3 sentence summary in Hindi (Devanagari)."
      : "Write a concise 2-3 sentence summary in English.";

  const prompt = `Using Google Maps, identify the exact area/landmark for "${areaQuery}" in India and find the nearest relevant municipal corporation ward office or civic service office handling ${department}. ${langInstruction}`;

  const ai = createGeminiClient(geminiKey);
  const modelsToTry = [GEMINI_MODEL, GEMINI_FALLBACK_MODEL];
  let firstError: unknown;
  let lastError: unknown;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    const isLast = i === modelsToTry.length - 1;
    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          const err = new Error("Maps verification timed out");
          err.name = "TimeoutError";
          reject(err);
        }, isLast ? MAPS_TIMEOUT_MS : 11000);
      });

      const generatePromise = ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          tools: [{ googleMaps: {} }],
          ...(hasValidCoords
            ? {
                toolConfig: {
                  retrievalConfig: {
                    latLng: {
                      latitude: rawCoords.latitude as number,
                      longitude: rawCoords.longitude as number,
                    },
                  },
                },
              }
            : {}),
        },
      });

      const response = await Promise.race([generatePromise, timeoutPromise]);
      const summaryText = (response.text ?? "").trim();

      const chunks = (response.candidates?.[0]?.groundingMetadata?.groundingChunks ??
        []) as RawGroundingChunk[];

      const seen = new Set<string>();
      const places: MapsPlace[] = [];

      for (const chunk of chunks) {
        const uri = chunk.maps?.uri?.trim();
        const title = chunk.maps?.title?.trim();
        if (!uri || !title || seen.has(uri)) continue;
        seen.add(uri);
        const snippets = (chunk.maps?.placeAnswerSources?.reviewSnippets ?? [])
          .map((s) => s.content?.trim() ?? "")
          .filter(Boolean)
          .slice(0, 2);
        places.push({ title, uri, snippets });
      }

      return NextResponse.json({
        summaryText:
          summaryText ||
          (language === "hi"
            ? `${areaQuery} के आस-पास की जानकारी Google Maps से प्राप्त की गई है।`
            : `Location context for ${areaQuery} verified using Google Maps.`),
        places,
      });
    } catch (error) {
      if (!firstError) firstError = error;
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      const isRetryableOnFallback =
        !isLast &&
        (/RESOURCE_EXHAUSTED|\b429\b|UNAVAILABLE|\b503\b|high demand|overloaded/i.test(
          msg
        ) ||
          (error instanceof Error && error.name === "TimeoutError"));
      if (isRetryableOnFallback) {
        continue;
      }
      break;
    }
  }

  const chosenError =
    firstError &&
    /RESOURCE_EXHAUSTED|\b429\b/i.test(
      firstError instanceof Error ? firstError.message : String(firstError)
    )
      ? firstError
      : lastError;
  const msg = chosenError instanceof Error ? chosenError.message : String(chosenError);
  console.error("[/api/maps-grounding] Gemini error:", msg);

  if (chosenError instanceof Error && chosenError.name === "TimeoutError") {
    return NextResponse.json(
      { error: "Google Maps lookup timed out. Please retry.", code: "TIMEOUT" },
      { status: 408 }
    );
  }

  if (/RESOURCE_EXHAUSTED|\b429\b/i.test(msg)) {
    return NextResponse.json(
      {
        error: "Google Maps verification rate limit reached. Please retry shortly.",
        code: "RATE_LIMITED",
      },
      { status: 429 }
    );
  }

  if (/UNAVAILABLE|\b503\b|high demand|overloaded/i.test(msg)) {
    return NextResponse.json(
      {
        error: "Google Maps verification is temporarily busy. Please retry in a moment.",
        code: "MODEL_BUSY",
      },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      error: "Unable to verify location with Google Maps right now.",
      code: "UPSTREAM_ERROR",
    },
    { status: 500 }
  );
}
