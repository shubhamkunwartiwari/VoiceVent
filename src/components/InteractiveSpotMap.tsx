/// <reference types="google.maps" />
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import {
  Building2,
  Check,
  ExternalLink,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
} from "lucide-react";
import { getDepartmentForCategory } from "@/lib/civic";
import type { ComplaintCategory, Language, PinnedSpot } from "@/lib/types";

const DEFAULT_INDIA_CENTER = { lat: 20.5937, lng: 78.9629 };
const DEFAULT_CITY_FALLBACK = { lat: 12.9716, lng: 77.5946 };

interface NearbyOffice {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  mapsUri: string;
}

interface InteractiveSpotMapProps {
  apiKey: string;
  initialQuery: string;
  city: string | null;
  category: ComplaintCategory;
  language: Language;
  pinnedSpot?: PinnedSpot | null;
  readOnly?: boolean;
  onSelectSpot?: (spot: PinnedSpot) => void;
}

function triggerQuotaBannerIfNeeded(errOrStatus: unknown) {
  const text =
    errOrStatus instanceof Error
      ? errOrStatus.message
      : typeof errOrStatus === "string"
        ? errOrStatus
        : "";
  if (
    errOrStatus === 429 ||
    /RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|QUOTA|OverQuotaMapError/i.test(text)
  ) {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
    }
    return true;
  }
  return false;
}

function OfficeMarkerWithWindow({
  office,
  isOpen,
  onSelect,
  onClose,
  language,
}: {
  office: NearbyOffice;
  isOpen: boolean;
  onSelect: () => void;
  onClose: () => void;
  language: Language;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: office.lat, lng: office.lng }}
        title={office.name}
        onClick={onSelect}
      >
        <Pin
          background="#1d4ed8"
          borderColor="#1e3a8a"
          glyphColor="#ffffff"
          scale={0.95}
        />
      </AdvancedMarker>
      {isOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={250} onCloseClick={onClose}>
          <div className="space-y-1.5 text-xs text-slate-900 pr-1">
            <p className="font-bold text-slate-950 leading-snug">{office.name}</p>
            {office.address && (
              <p className="text-slate-700 leading-snug">{office.address}</p>
            )}
            <a
              href={office.mapsUri}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-blue-800 hover:underline pt-0.5"
            >
              <span>
                {language === "hi" ? "Google Maps में खोलें" : "Open in Google Maps"}
              </span>
              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function SpotMapInner({
  initialQuery,
  city,
  category,
  language,
  pinnedSpot,
  readOnly,
  onSelectSpot,
}: Omit<InteractiveSpotMapProps, "apiKey">) {
  const map = useMap();
  const placesLib = useMapsLibrary("places");

  const [pinPos, setPinPos] = useState<{ lat: number; lng: number } | null>(
    pinnedSpot ? { lat: pinnedSpot.lat, lng: pinnedSpot.lng } : null
  );
  const [resolvedSpot, setResolvedSpot] = useState<PinnedSpot | null>(
    pinnedSpot ?? null
  );
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>(
    pinnedSpot
      ? { lat: pinnedSpot.lat, lng: pinnedSpot.lng }
      : DEFAULT_CITY_FALLBACK
  );
  const [searchInput, setSearchInput] = useState<string>("");
  const [suggestions, setSuggestions] = useState<
    google.maps.places.AutocompleteSuggestion[]
  >([]);
  const [isGeocoding, setIsGeocoding] = useState<boolean>(false);
  const [isUsingGps, setIsUsingGps] = useState<boolean>(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [nearbyOffices, setNearbyOffices] = useState<NearbyOffice[]>([]);
  const [selectedOfficeId, setSelectedOfficeId] = useState<string | null>(null);
  const [spotApplied, setSpotApplied] = useState<boolean>(Boolean(pinnedSpot));

  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const didInitialGeocodeRef = useRef<boolean>(false);

  const fetchNearbyOffices = useCallback(
    async (center: { lat: number; lng: number }) => {
      if (!placesLib?.Place) return;
      const department = getDepartmentForCategory(category);
      const query = `${department} municipal office ${city || ""}`.trim();
      try {
        const result = await placesLib.Place.searchByText({
          textQuery: query,
          locationBias: { center, radius: 5000 },
          fields: [
            "id",
            "displayName",
            "formattedAddress",
            "location",
            "googleMapsURI",
          ],
          maxResultCount: 4,
          region: "in",
          language: language === "hi" ? "hi" : "en",
          internalUsageAttributionIds: ["gmp_mcp_codeassist_v1_aistudio"],
        });

        const mapped: NearbyOffice[] = (result.places ?? [])
          .filter((p) => p.location)
          .map((p, idx) => {
            const lat = p.location!.lat();
            const lng = p.location!.lng();
            const name = p.displayName || "Municipal Office";
            return {
              id: p.id || `office-${idx}`,
              name,
              address: p.formattedAddress || "",
              lat,
              lng,
              mapsUri:
                p.googleMapsURI ||
                `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
            };
          });
        setNearbyOffices(mapped);
      } catch (err) {
        triggerQuotaBannerIfNeeded(err);
      }
    },
    [placesLib, category, city, language]
  );

  const reverseGeocodeSpot = useCallback(
    async (coords: { lat: number; lng: number }, autoNotifyParent = false) => {
      setIsGeocoding(true);
      setGeoError(null);
      try {
        const res = await fetch("/api/geocode", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "reverse",
            lat: coords.lat,
            lng: coords.lng,
            language,
          }),
        });
        if (res.status === 429) {
          triggerQuotaBannerIfNeeded(429);
        }
        const data = (await res.json()) as {
          formattedAddress?: string;
          plusCode?: string | null;
          city?: string | null;
          error?: string;
        };

        const spot: PinnedSpot = {
          lat: coords.lat,
          lng: coords.lng,
          formattedAddress:
            res.ok && data.formattedAddress
              ? data.formattedAddress
              : `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
          plusCode: data.plusCode ?? null,
          city: data.city ?? city ?? null,
        };
        setResolvedSpot(spot);
        setSpotApplied(autoNotifyParent);
        if (autoNotifyParent) {
          onSelectSpot?.(spot);
        }
      } catch {
        const fallbackSpot: PinnedSpot = {
          lat: coords.lat,
          lng: coords.lng,
          formattedAddress: `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
          city: city ?? null,
        };
        setResolvedSpot(fallbackSpot);
        setSpotApplied(autoNotifyParent);
        if (autoNotifyParent) {
          onSelectSpot?.(fallbackSpot);
        }
      } finally {
        setIsGeocoding(false);
      }
    },
    [city, language, onSelectSpot]
  );

  // Initial forward geocode to center map near extracted complaint location
  useEffect(() => {
    if (didInitialGeocodeRef.current || pinnedSpot) return;
    didInitialGeocodeRef.current = true;

    const query = [initialQuery, city, "India"].filter(Boolean).join(", ");
    if (!query || query === "India") {
      setMapCenter(DEFAULT_INDIA_CENTER);
      return;
    }

    let cancelled = false;
    (async () => {
      setIsGeocoding(true);
      try {
        const res = await fetch("/api/geocode", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "forward",
            address: query,
            language,
          }),
        });
        if (res.status === 429) {
          triggerQuotaBannerIfNeeded(429);
          return;
        }
        if (!res.ok) return;
        const data = (await res.json()) as {
          lat?: number;
          lng?: number;
          formattedAddress?: string;
          plusCode?: string | null;
          city?: string | null;
        };
        if (
          !cancelled &&
          typeof data.lat === "number" &&
          typeof data.lng === "number"
        ) {
          const nextPos = { lat: data.lat, lng: data.lng };
          setMapCenter(nextPos);
          setPinPos(nextPos);
          setResolvedSpot({
            lat: data.lat,
            lng: data.lng,
            formattedAddress: data.formattedAddress || query,
            plusCode: data.plusCode ?? null,
            city: data.city ?? city ?? null,
          });
          map?.panTo(nextPos);
          map?.setZoom(16);
          void fetchNearbyOffices(nextPos);
        }
      } catch {
        // Keep fallback map center
      } finally {
        if (!cancelled) setIsGeocoding(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialQuery, city, language, pinnedSpot, map, fetchNearbyOffices]);

  useEffect(() => {
    if (pinnedSpot && placesLib?.Place) {
      void fetchNearbyOffices({ lat: pinnedSpot.lat, lng: pinnedSpot.lng });
    }
  }, [pinnedSpot, placesLib, fetchNearbyOffices]);

  // Places Autocomplete suggestions (modern AutocompleteSuggestion API)
  useEffect(() => {
    if (!placesLib || !searchInput.trim() || readOnly) {
      setSuggestions([]);
      return;
    }

    const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
    if (!AutocompleteSuggestion) return;

    if (!sessionTokenRef.current) {
      sessionTokenRef.current = new AutocompleteSessionToken();
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: searchInput.trim(),
        sessionToken: sessionTokenRef.current ?? undefined,
        includedRegionCodes: ["in"],
        internalUsageAttributionIds: ["gmp_mcp_codeassist_v1_aistudio"],
      })
        .then((res) => {
          if (!cancelled) {
            setSuggestions((res.suggestions ?? []).slice(0, 5));
          }
        })
        .catch((err) => {
          triggerQuotaBannerIfNeeded(err);
          if (!cancelled) setSuggestions([]);
        });
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, searchInput, readOnly]);

  const handleSelectSpot = useCallback(
    (coords: { lat: number; lng: number }) => {
      if (readOnly) return;
      setPinPos(coords);
      setSelectedOfficeId(null);
      setSpotApplied(false);
      void reverseGeocodeSpot(coords, true);
      void fetchNearbyOffices(coords);
    },
    [readOnly, reverseGeocodeSpot, fetchNearbyOffices]
  );

  const handlePickSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    if (!suggestion.placePrediction) return;
    try {
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({
        fields: ["displayName", "formattedAddress", "location", "viewport"],
      });
      sessionTokenRef.current = null;
      setSuggestions([]);
      setSearchInput(place.formattedAddress || place.displayName || "");

      if (place.location) {
        const coords = {
          lat: place.location.lat(),
          lng: place.location.lng(),
        };
        setPinPos(coords);
        setMapCenter(coords);
        map?.panTo(coords);
        map?.setZoom(16);
        const spot: PinnedSpot = {
          lat: coords.lat,
          lng: coords.lng,
          formattedAddress:
            place.formattedAddress || place.displayName || "Selected Location",
          city: city ?? null,
        };
        setResolvedSpot(spot);
        setSpotApplied(true);
        onSelectSpot?.(spot);
        void fetchNearbyOffices(coords);
      }
    } catch (err) {
      triggerQuotaBannerIfNeeded(err);
      setGeoError(
        language === "hi"
          ? "इस स्थान का विवरण नहीं मिल सका।"
          : "Could not load selected place details."
      );
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGeoError(
        language === "hi"
          ? "इस ब्राउज़र में GPS उपलब्ध नहीं है।"
          : "GPS geolocation is unavailable in this browser."
      );
      return;
    }
    setIsUsingGps(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsUsingGps(false);
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setMapCenter(coords);
        map?.panTo(coords);
        map?.setZoom(17);
        handleSelectSpot(coords);
      },
      () => {
        setIsUsingGps(false);
        setGeoError(
          language === "hi"
            ? "GPS स्थान नहीं मिल सका। कृपया मैप पर क्लिक करके पिन लगाएँ।"
            : "Could not access GPS. Tap anywhere on the map to drop a pin."
        );
      },
      { timeout: 7000 }
    );
  };

  return (
    <div className="space-y-3">
      {!readOnly && (
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={
                language === "hi"
                  ? "सड़क, चौराहा या इलाका खोजें..."
                  : "Search street, landmark, or area..."
              }
              aria-label={
                language === "hi"
                  ? "मानचित्र पर स्थान खोजें"
                  : "Search location on Google Maps"
              }
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl border border-stone-300 bg-stone-50/70 text-sm text-slate-950 placeholder:text-slate-500 focus:bg-white focus:border-blue-800 focus:outline-none"
            />
            {suggestions.length > 0 && (
              <ul className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-stone-300 rounded-xl shadow-lg divide-y divide-stone-100 max-h-52 overflow-y-auto">
                {suggestions.map((s, idx) => (
                  <li key={idx}>
                    <button
                      type="button"
                      onClick={() => void handlePickSuggestion(s)}
                      className="w-full text-left px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 hover:bg-blue-50 transition-colors flex items-start gap-2"
                    >
                      <MapPin
                        className="w-4 h-4 text-blue-800 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{s.placePrediction?.text.text}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="button"
            onClick={handleUseGps}
            disabled={isUsingGps}
            className="cursor-pointer min-h-[40px] px-3.5 py-1.5 rounded-xl border border-stone-300 bg-white text-slate-900 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 hover:bg-stone-100 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isUsingGps ? (
              <Loader2 className="w-4 h-4 animate-spin text-blue-800 shrink-0" />
            ) : (
              <LocateFixed
                className="w-4 h-4 text-blue-800 shrink-0"
                aria-hidden="true"
              />
            )}
            <span>{language === "hi" ? "मेरा GPS पिन" : "Pin my GPS"}</span>
          </button>
        </div>
      )}

      {!readOnly && (
        <p className="text-xs text-slate-600">
          {language === "hi"
            ? "सही जगह चुनने के लिए मैप पर कहीं भी क्लिक करें या लाल पिन को खींचकर रखें।"
            : "Tap or click anywhere on the map—or drag the red marker—to point to the exact complaint spot."}
        </p>
      )}

      <div className="relative h-[320px] sm:h-[360px] w-full rounded-2xl overflow-hidden border border-stone-300 bg-stone-100">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={mapCenter}
          defaultZoom={pinPos ? 16 : 12}
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
          onClick={(e) => {
            if (!readOnly && e.detail.latLng) {
              handleSelectSpot({
                lat: e.detail.latLng.lat,
                lng: e.detail.latLng.lng,
              });
            }
          }}
        >
          {pinPos && (
            <AdvancedMarker
              position={pinPos}
              draggable={!readOnly}
              title={
                language === "hi" ? "शिकायत का स्थान" : "Complaint Spot Pin"
              }
              onDragEnd={(e) => {
                if (!readOnly && e.latLng) {
                  handleSelectSpot({
                    lat: e.latLng.lat(),
                    lng: e.latLng.lng(),
                  });
                }
              }}
            >
              <Pin
                background="#b91c1c"
                borderColor="#7f1d1d"
                glyphColor="#ffffff"
                scale={1.15}
              />
            </AdvancedMarker>
          )}

          {nearbyOffices.map((office) => (
            <OfficeMarkerWithWindow
              key={office.id}
              office={office}
              isOpen={selectedOfficeId === office.id}
              onSelect={() => setSelectedOfficeId(office.id)}
              onClose={() => setSelectedOfficeId(null)}
              language={language}
            />
          ))}
        </GoogleMap>
      </div>

      {geoError && (
        <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          {geoError}
        </p>
      )}

      {resolvedSpot && (
        <div className="rounded-xl bg-stone-50 border border-stone-200 p-3 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-0.5 min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <MapPin className="w-3.5 h-3.5 text-red-700 shrink-0" aria-hidden="true" />
                <span>
                  {language === "hi" ? "पिन किया गया स्थान" : "Pinned Complaint Spot"}
                </span>
                {isGeocoding && (
                  <Loader2
                    className="w-3.5 h-3.5 animate-spin text-blue-800 shrink-0"
                    aria-hidden="true"
                  />
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-800 leading-snug">
                {resolvedSpot.formattedAddress}
              </p>
              <p className="text-xs font-mono tabular-nums text-slate-600">
                {resolvedSpot.lat.toFixed(6)}, {resolvedSpot.lng.toFixed(6)}
                {resolvedSpot.plusCode ? ` · ${resolvedSpot.plusCode}` : ""}
              </p>
            </div>

            {!readOnly && onSelectSpot && (
              <button
                type="button"
                onClick={() => {
                  onSelectSpot(resolvedSpot);
                  setSpotApplied(true);
                }}
                className={`cursor-pointer min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  spotApplied
                    ? "bg-emerald-50 text-emerald-900 border border-emerald-300"
                    : "bg-blue-800 text-white hover:bg-blue-900"
                }`}
              >
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {spotApplied
                    ? language === "hi"
                      ? "शिकायत में जुड़ा"
                      : "Applied to complaint"
                    : language === "hi"
                      ? "यह स्थान चुनें"
                      : "Use this pinned spot"}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {nearbyOffices.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <Building2 className="w-3.5 h-3.5 text-blue-800 shrink-0" aria-hidden="true" />
            <span>
              {language === "hi"
                ? "नज़दीकी नगर निगम / सरकारी कार्यालय (नीले पिन)"
                : "Nearby Municipal & Civic Offices (Blue Pins)"}
            </span>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {nearbyOffices.map((office) => (
              <li
                key={office.id}
                className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs space-y-0.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOfficeId(office.id);
                    map?.panTo({ lat: office.lat, lng: office.lng });
                  }}
                  className="font-semibold text-slate-900 hover:text-blue-800 text-left block truncate w-full cursor-pointer"
                >
                  {office.name}
                </button>
                {office.address && (
                  <p className="text-slate-600 line-clamp-1">{office.address}</p>
                )}
                <a
                  href={office.mapsUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-blue-800 hover:underline"
                >
                  <span>
                    {language === "hi" ? "दिशा-निर्देश देखें" : "View on Maps"}
                  </span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function InteractiveSpotMap(props: InteractiveSpotMapProps) {
  if (!props.apiKey) {
    return (
      <div className="rounded-xl bg-stone-100 border border-stone-300 px-4 py-3 text-xs sm:text-sm text-slate-700">
        {props.language === "hi"
          ? "इंटरैक्टिव Google Map लोड करने के लिए Google Maps API key आवश्यक है।"
          : "Configure a Google Maps API key in Settings > Secrets to enable the interactive map pin picker."}
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={props.apiKey}
      language={props.language === "hi" ? "hi" : "en"}
      region="IN"
      libraries={["marker", "places"]}
    >
      <SpotMapInner
        initialQuery={props.initialQuery}
        city={props.city}
        category={props.category}
        language={props.language}
        pinnedSpot={props.pinnedSpot}
        readOnly={props.readOnly}
        onSelectSpot={props.onSelectSpot}
      />
    </APIProvider>
  );
}
