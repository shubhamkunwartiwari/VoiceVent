import { NextResponse } from "next/server";

const GEOCODE_TIMEOUT_MS = 10000;

function getMapsApiKey(): string {
  return (
    process.env.GOOGLE_MAPS_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ||
    process.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ||
    ""
  );
}

interface GeocodeV4Result {
  placeId?: string;
  formattedAddress?: string;
  location?: {
    latitude?: number;
    longitude?: number;
  };
  plusCode?: {
    globalCode?: string;
    compoundCode?: string;
  };
  addressComponents?: Array<{
    longText?: string;
    shortText?: string;
    types?: string[];
  }>;
}

interface GeocodeV4Response {
  results?: GeocodeV4Result[];
  plusCode?: {
    globalCode?: string;
    compoundCode?: string;
  };
  error?: {
    code?: number;
    status?: string;
    message?: string;
  };
}

function extractCityFromComponents(
  components?: GeocodeV4Result["addressComponents"]
): string | null {
  if (!Array.isArray(components)) return null;
  const locality = components.find((c) => c.types?.includes("locality"));
  if (locality?.longText) return locality.longText;
  const admin2 = components.find((c) =>
    c.types?.includes("administrative_area_level_2")
  );
  return admin2?.longText ?? null;
}

export async function POST(request: Request) {
  const apiKey = getMapsApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error: "Google Maps API key is not configured.",
        code: "MISSING_MAPS_KEY",
      },
      { status: 500 }
    );
  }

  let body: {
    mode?: unknown;
    address?: unknown;
    lat?: unknown;
    lng?: unknown;
    language?: unknown;
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const languageCode = body.language === "hi" ? "hi" : "en";
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEOCODE_TIMEOUT_MS);

  try {
    if (body.mode === "forward") {
      const address =
        typeof body.address === "string" ? body.address.trim().slice(0, 300) : "";
      if (!address) {
        return NextResponse.json(
          { error: "Address query is required." },
          { status: 400 }
        );
      }

      const encodedAddress = encodeURIComponent(address);
      const url = `https://geocode.googleapis.com/v4/geocode/address/${encodedAddress}?regionCode=in&languageCode=${languageCode}`;

      const res = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask":
            "results.placeId,results.location,results.formattedAddress,results.plusCode,results.addressComponents",
          "X-Goog-Maps-Solution-ID": "gmp_mcp_codeassist_v1_aistudio",
        },
        signal: controller.signal,
      });

      const data = (await res.json()) as GeocodeV4Response;

      if (res.status === 429 || data.error?.status === "RESOURCE_EXHAUSTED") {
        return NextResponse.json(
          {
            error: "Google Maps geocoding quota reached.",
            code: "QUOTA_EXCEEDED",
          },
          { status: 429 }
        );
      }

      if (!res.ok) {
        return NextResponse.json(
          {
            error: data.error?.message || "Failed to geocode address.",
            code: "GEOCODE_ERROR",
          },
          { status: 500 }
        );
      }

      const top = data.results?.[0];
      if (
        !top?.location ||
        typeof top.location.latitude !== "number" ||
        typeof top.location.longitude !== "number"
      ) {
        return NextResponse.json(
          { error: "No matching location found.", code: "NOT_FOUND" },
          { status: 404 }
        );
      }

      return NextResponse.json({
        lat: top.location.latitude,
        lng: top.location.longitude,
        formattedAddress: top.formattedAddress ?? address,
        plusCode: top.plusCode?.compoundCode ?? top.plusCode?.globalCode ?? null,
        city: extractCityFromComponents(top.addressComponents),
        placeId: top.placeId ?? null,
      });
    }

    if (body.mode === "reverse") {
      const lat = typeof body.lat === "number" ? body.lat : Number.NaN;
      const lng = typeof body.lng === "number" ? body.lng : Number.NaN;

      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return NextResponse.json(
          { error: "Valid latitude and longitude are required." },
          { status: 400 }
        );
      }

      const url = new URL("https://geocode.googleapis.com/v4/geocode/location");
      url.searchParams.append("location.latitude", String(lat));
      url.searchParams.append("location.longitude", String(lng));
      url.searchParams.append("languageCode", languageCode);

      const res = await fetch(url.toString(), {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask":
            "results.placeId,results.formattedAddress,results.addressComponents,results.plusCode,plusCode",
          "X-Goog-Maps-Solution-ID": "gmp_mcp_codeassist_v1_aistudio",
        },
        signal: controller.signal,
      });

      const data = (await res.json()) as GeocodeV4Response;

      if (res.status === 429 || data.error?.status === "RESOURCE_EXHAUSTED") {
        return NextResponse.json(
          {
            error: "Google Maps reverse geocoding quota reached.",
            code: "QUOTA_EXCEEDED",
          },
          { status: 429 }
        );
      }

      if (!res.ok) {
        return NextResponse.json(
          {
            error: data.error?.message || "Failed to look up pinned coordinates.",
            code: "GEOCODE_ERROR",
          },
          { status: 500 }
        );
      }

      const top = data.results?.[0];
      return NextResponse.json({
        lat,
        lng,
        formattedAddress:
          top?.formattedAddress ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        plusCode:
          top?.plusCode?.compoundCode ??
          data.plusCode?.compoundCode ??
          top?.plusCode?.globalCode ??
          data.plusCode?.globalCode ??
          null,
        city: extractCityFromComponents(top?.addressComponents),
        placeId: top?.placeId ?? null,
      });
    }

    return NextResponse.json(
      { error: "Invalid geocode mode. Expected 'forward' or 'reverse'." },
      { status: 400 }
    );
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return NextResponse.json(
        { error: "Geocoding request timed out.", code: "TIMEOUT" },
        { status: 408 }
      );
    }
    return NextResponse.json(
      { error: "Unable to complete Google Maps geocoding request." },
      { status: 500 }
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
