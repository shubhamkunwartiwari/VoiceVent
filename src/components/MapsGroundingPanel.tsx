"use client";

import { useState } from "react";
import { ExternalLink, Loader2, MapPin, Sparkles } from "lucide-react";
import type {
  ComplaintCategory,
  Language,
  MapsGroundingResult,
  PinnedSpot,
} from "@/lib/types";
import { InteractiveSpotMap } from "./InteractiveSpotMap";

interface MapsGroundingPanelProps {
  mapsApiKey: string;
  locationText: string;
  city: string | null;
  category: ComplaintCategory;
  language: Language;
  pinnedSpot?: PinnedSpot | null;
  readOnlyMap?: boolean;
  onSelectSpot?: (spot: PinnedSpot) => void;
}

export function MapsGroundingPanel({
  mapsApiKey,
  locationText,
  city,
  category,
  language,
  pinnedSpot,
  readOnlyMap = false,
  onSelectSpot,
}: MapsGroundingPanelProps) {
  const [aiResult, setAiResult] = useState<MapsGroundingResult | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const handleFetchAiGrounding = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/maps-grounding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locationText,
          city: city ?? "",
          category,
          language,
          coords: pinnedSpot
            ? { latitude: pinnedSpot.lat, longitude: pinnedSpot.lng }
            : undefined,
        }),
      });
      const data = (await res.json()) as MapsGroundingResult & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(
          data.error || "Unable to fetch Google Maps AI area summary right now."
        );
      }
      setAiResult({
        summaryText: data.summaryText,
        places: Array.isArray(data.places) ? data.places : [],
      });
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : "Unable to fetch Google Maps AI area summary."
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <section
      aria-label={
        language === "hi"
          ? "Google Maps पिन और नज़दीकी कार्यालय"
          : "Google Maps Spot Pin & Nearby Offices"
      }
      className="bg-white border border-stone-300 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-blue-800 shrink-0" aria-hidden="true" />
          <h2 className="text-sm sm:text-base font-bold text-slate-950">
            {language === "hi"
              ? "Google Maps पर स्थान पिन करें और कार्यालय देखें"
              : "Pin Exact Spot on Google Maps"}
          </h2>
        </div>

        {(locationText || city || pinnedSpot) && (
          <button
            type="button"
            onClick={() => void handleFetchAiGrounding()}
            disabled={aiLoading}
            className="cursor-pointer min-h-[34px] px-3 py-1 rounded-lg border border-stone-300 bg-stone-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5 hover:bg-stone-100 disabled:opacity-50"
          >
            {aiLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-800" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-blue-800" aria-hidden="true" />
            )}
            <span>
              {language === "hi" ? "AI वार्ड सारांश" : "AI Ward Summary"}
            </span>
          </button>
        )}
      </div>

      <InteractiveSpotMap
        apiKey={mapsApiKey}
        initialQuery={locationText}
        city={city}
        category={category}
        language={language}
        pinnedSpot={pinnedSpot}
        readOnly={readOnlyMap}
        onSelectSpot={onSelectSpot}
      />

      {aiError && !aiLoading && (
        <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          {aiError}
        </p>
      )}

      {aiResult && !aiLoading && (
        <div className="rounded-xl bg-blue-50/50 border border-blue-200 p-3 space-y-2">
          <p className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line">
            {aiResult.summaryText}
          </p>

          {aiResult.places.length > 0 && (
            <ul className="space-y-1.5 border-t border-blue-200/70 pt-2">
              {aiResult.places.map((place) => (
                <li key={place.uri} className="text-xs">
                  <a
                    href={place.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-blue-800 hover:text-blue-950 underline underline-offset-2"
                  >
                    <span>{place.title}</span>
                    <ExternalLink
                      className="w-3.5 h-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                  {place.snippets.length > 0 && (
                    <p className="text-slate-600 mt-0.5 pl-1">
                      “{place.snippets[0]}”
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
