import type {
  ComplaintCategory,
  ExtractionResult,
  Language,
  LetterResult,
  MissingField,
  UserDetails,
} from "./types";

export const DEPARTMENT_MAP: Record<ComplaintCategory, string> = {
  road_pothole: "Roads and Engineering",
  garbage: "Solid Waste Management",
  water_supply: "Water Supply Board",
  drainage: "Storm Water Drains",
  streetlight: "Electrical Department",
  electricity: "Electrical Department",
  other: "Public Grievance Cell",
};

export const VALID_CATEGORIES: ComplaintCategory[] = [
  "road_pothole",
  "garbage",
  "water_supply",
  "drainage",
  "streetlight",
  "electricity",
  "other",
];

export const MISSING_FIELD_PRIORITY: MissingField[] = [
  "location",
  "category",
  "duration",
];

export const NOT_PROVIDED = "[not provided]";

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function hasMinimumWords(text: string, min = 5): boolean {
  return countWords(text) >= min;
}

export function cleanOptionalString(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  if (!trimmed || trimmed.toLowerCase() === "null") return null;
  return trimmed;
}

export function isLocationEmpty(loc: ExtractionResult["location"]): boolean {
  return !loc.text && !loc.landmark && !loc.city;
}

export function getFirstMissingField(
  missing: MissingField[],
  extraction?: Pick<ExtractionResult, "location" | "duration">
): MissingField | null {
  const normalizedSet = new Set<MissingField>(
    missing.filter((m): m is MissingField =>
      MISSING_FIELD_PRIORITY.includes(m)
    )
  );

  if (extraction) {
    if (isLocationEmpty(extraction.location)) {
      normalizedSet.add("location");
    }
    if (!extraction.duration) {
      normalizedSet.add("duration");
    }
  }

  for (const field of MISSING_FIELD_PRIORITY) {
    if (normalizedSet.has(field)) {
      return field;
    }
  }
  return null;
}

export function getDefaultFollowUpQuestion(
  field: MissingField,
  language: Language
): string {
  if (language === "hi") {
    switch (field) {
      case "location":
        return "यह समस्या ठीक किस जगह या मोहल्ले में है? कोई नज़दीकी पहचान या शहर भी बताइए।";
      case "category":
        return "यह किस तरह की समस्या है — सड़क, कचरा, पानी, नाली या स्ट्रीटलाइट?";
      case "duration":
        return "यह समस्या कितने समय से चल रही है?";
    }
  }
  switch (field) {
    case "location":
      return "Where exactly is this problem? Please tell me the street, landmark, or city.";
    case "category":
      return "What kind of civic issue is this — road, garbage, water, drainage, or streetlight?";
    case "duration":
      return "Since when has this problem been happening?";
  }
}

const DEFAULT_AFFECTED_BY_CATEGORY: Record<ComplaintCategory, string> = {
  road_pothole: "Daily commuters, two-wheeler riders, and pedestrians",
  garbage: "Local residents and passersby",
  water_supply: "Households and residents in the area",
  drainage: "Neighborhood residents and daily commuters",
  streetlight: "Pedestrians, motorists, and residents at night",
  electricity: "Local households and nearby shops",
  other: "Residents and commuters in the area",
};

const DEFAULT_ACTION_BY_CATEGORY: Record<ComplaintCategory, string> = {
  road_pothole: "Inspect the damaged stretch and repair and resurface the road",
  garbage: "Clear the accumulated waste and resume regular garbage collection",
  water_supply: "Inspect the pipeline and restore clean, regular water supply",
  drainage: "Desilt and clear the blocked drains to prevent waterlogging",
  streetlight: "Repair or replace the non-functional streetlights",
  electricity: "Inspect the electrical fault and restore safe power supply",
  other: "Inspect the site and resolve the civic issue promptly",
};

export function inferAffected(
  category: ComplaintCategory,
  provided: string | null
): string {
  return provided ?? DEFAULT_AFFECTED_BY_CATEGORY[category];
}

export function inferDesiredAction(
  category: ComplaintCategory,
  provided: string | null
): string {
  return provided ?? DEFAULT_ACTION_BY_CATEGORY[category];
}

export function normalizeExtraction(
  raw: unknown,
  language: Language
): ExtractionResult {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;

  const rawCategory =
    typeof data.category === "string" ? data.category.trim() : "other";
  const category: ComplaintCategory = VALID_CATEGORIES.includes(
    rawCategory as ComplaintCategory
  )
    ? (rawCategory as ComplaintCategory)
    : "other";

  const rawLoc =
    data.location && typeof data.location === "object"
      ? (data.location as Record<string, unknown>)
      : {};

  const lat =
    typeof rawLoc.lat === "number" && Number.isFinite(rawLoc.lat)
      ? rawLoc.lat
      : undefined;
  const lng =
    typeof rawLoc.lng === "number" && Number.isFinite(rawLoc.lng)
      ? rawLoc.lng
      : undefined;
  const plusCode = cleanOptionalString(rawLoc.plusCode) ?? undefined;
  const formattedAddress =
    cleanOptionalString(rawLoc.formattedAddress) ?? undefined;

  const location = {
    text: cleanOptionalString(rawLoc.text),
    landmark: cleanOptionalString(rawLoc.landmark),
    city: cleanOptionalString(rawLoc.city),
    ...(lat !== undefined && lng !== undefined ? { lat, lng } : {}),
    ...(plusCode ? { plusCode } : {}),
    ...(formattedAddress ? { formattedAddress } : {}),
  };

  const is_emergency = Boolean(data.is_emergency);
  const is_civic =
    typeof data.is_civic === "boolean" ? data.is_civic : true;

  const duration = cleanOptionalString(data.duration);
  const rawAffected = cleanOptionalString(data.affected);
  const rawDesiredAction = cleanOptionalString(data.desired_action);
  const affected = is_civic
    ? inferAffected(category, rawAffected)
    : rawAffected;
  const desired_action = is_civic
    ? inferDesiredAction(category, rawDesiredAction)
    : rawDesiredAction;

  const rawMissing = Array.isArray(data.missing)
    ? data.missing.filter((item): item is MissingField =>
        MISSING_FIELD_PRIORITY.includes(item as MissingField)
      )
    : [];

  const missingSet = new Set<MissingField>(rawMissing);
  if (isLocationEmpty(location)) {
    missingSet.add("location");
  } else {
    missingSet.delete("location");
  }
  if (!duration) {
    missingSet.add("duration");
  } else {
    missingSet.delete("duration");
  }

  const orderedMissing = MISSING_FIELD_PRIORITY.filter((f) =>
    missingSet.has(f)
  );

  const detected_language =
    data.detected_language === "en" ||
    data.detected_language === "hi" ||
    data.detected_language === "mixed"
      ? data.detected_language
      : language === "hi"
        ? "hi"
        : "en";

  const effectiveLang: Language =
    language === "hi" || detected_language === "hi" ? "hi" : "en";

  const firstMissing = orderedMissing[0] ?? null;
  const rawQuestion = cleanOptionalString(data.follow_up_question);
  const follow_up_question = firstMissing
    ? rawQuestion ?? getDefaultFollowUpQuestion(firstMissing, effectiveLang)
    : null;

  const rawConfidence =
    typeof data.confidence === "number" && Number.isFinite(data.confidence)
      ? data.confidence
      : 0.7;
  const confidence = Math.max(0, Math.min(1, rawConfidence));

  const summary =
    cleanOptionalString(data.summary) ??
    "Civic infrastructure complaint reported by resident.";

  const spoken_summary =
    cleanOptionalString(data.spoken_summary) ??
    (effectiveLang === "hi"
      ? "आपकी नागरिक समस्या की जानकारी दर्ज कर ली गई है।"
      : summary);

  return {
    category,
    summary,
    spoken_summary,
    location,
    duration,
    affected,
    desired_action,
    missing: orderedMissing,
    follow_up_question,
    confidence,
    detected_language,
    is_emergency,
    is_civic,
  };
}

export function formatLocationSummary(
  loc: ExtractionResult["location"]
): string {
  const parts = [loc.text, loc.landmark, loc.city].filter(
    (part): part is string => Boolean(part && part.trim())
  );
  const base =
    parts.length > 0
      ? parts.join(", ")
      : loc.formattedAddress?.trim() || NOT_PROVIDED;
  if (
    typeof loc.lat === "number" &&
    Number.isFinite(loc.lat) &&
    typeof loc.lng === "number" &&
    Number.isFinite(loc.lng)
  ) {
    return `${base} (Map Pin: ${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}${
      loc.plusCode ? ` · ${loc.plusCode}` : ""
    })`;
  }
  return base;
}

export function getDepartmentForCategory(category: ComplaintCategory): string {
  return DEPARTMENT_MAP[category] ?? DEPARTMENT_MAP.other;
}

export function formatTodayDate(): string {
  return new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function buildSignOffBlock(userDetails: UserDetails): string {
  const name = userDetails.name.trim() || "[Your Name]";
  const lines = ["Yours sincerely,", name];
  if (userDetails.phone.trim()) {
    lines.push(`Phone: ${userDetails.phone.trim()}`);
  }
  if (userDetails.address.trim()) {
    lines.push(`Address: ${userDetails.address.trim()}`);
  }
  return lines.join("\n");
}

export function applyUserDetailsToLetter(
  letterText: string,
  userDetails: UserDetails
): string {
  const signOffBlock = buildSignOffBlock(userDetails);
  const markerRegex = /Yours sincerely,[\s\S]*$/i;
  if (markerRegex.test(letterText)) {
    return letterText.replace(markerRegex, signOffBlock);
  }
  return `${letterText.trim()}\n\n${signOffBlock}`;
}

function cleanSubjectLine(subject: string): string {
  return subject.replace(/^subject:\s*/i, "").trim();
}

function cleanBodyParagraph(paragraph: string): string {
  return paragraph
    .replace(/^(respected\s+sir\/madam,?\s*)/i, "")
    .replace(/\s*(yours\s+sincerely[\s\S]*)$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function assembleFormalLetter(params: {
  city: string;
  department: string;
  subject: string;
  openingParagraph: string;
  actionParagraph: string;
  userDetails: UserDetails;
}): string {
  return [
    `Date: ${formatTodayDate()}`,
    "",
    "To,",
    "The Commissioner,",
    `${params.city} Municipal Corporation,`,
    params.department,
    "",
    `Subject: ${cleanSubjectLine(params.subject)}`,
    "",
    "Respected Sir/Madam,",
    "",
    cleanBodyParagraph(params.openingParagraph),
    "",
    cleanBodyParagraph(params.actionParagraph),
    "",
    buildSignOffBlock(params.userDetails),
  ].join("\n");
}

export function buildFallbackLetter(
  extraction: ExtractionResult,
  userDetails: UserDetails,
  language: Language
): LetterResult {
  const city = extraction.location.city?.trim() || "[City]";
  const department = getDepartmentForCategory(extraction.category);
  const locationDisplay = formatLocationSummary(extraction.location);
  const durationDisplay = extraction.duration || NOT_PROVIDED;
  const affectedDisplay =
    extraction.affected || DEFAULT_AFFECTED_BY_CATEGORY[extraction.category];
  const desiredActionDisplay =
    extraction.desired_action || DEFAULT_ACTION_BY_CATEGORY[extraction.category];

  const subject = `Complaint regarding ${extraction.category.replace(/_/g, " ")} at ${
    extraction.location.text || extraction.location.landmark || city
  }`;

  const openingParagraph = `I am writing to bring to your urgent attention the following civic issue at ${locationDisplay}: ${extraction.summary} This problem has persisted for ${durationDisplay} and is affecting ${affectedDisplay}.`;
  const normalizedAction = desiredActionDisplay.replace(/\.+$/, "");
  const actionParagraph = `I kindly request the ${department} department to ${normalizedAction.charAt(0).toLowerCase()}${normalizedAction.slice(1)} within 7 days of receiving this complaint in the interest of public safety and convenience.`;

  const letter = assembleFormalLetter({
    city,
    department,
    subject,
    openingParagraph,
    actionParagraph,
    userDetails,
  });

  const spoken_summary =
    language === "hi"
      ? `आपका औपचारिक शिकायत पत्र ${department} के लिए तैयार है। अब आप अपना नाम लिखकर PDF डाउनलोड कर सकते हैं।`
      : `Your formal complaint letter to the ${department} is ready. Enter your name below to download the PDF.`;

  return { subject, letter, spoken_summary };
}

export function normalizeLetter(
  raw: unknown,
  extraction: ExtractionResult,
  userDetails: UserDetails,
  language: Language
): LetterResult {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;

  const fallback = buildFallbackLetter(extraction, userDetails, language);
  const rawSubject = cleanOptionalString(data.subject);
  const subject = rawSubject ? cleanSubjectLine(rawSubject) : fallback.subject;
  const spoken_summary =
    cleanOptionalString(data.spoken_summary) ?? fallback.spoken_summary;

  const openingParagraph = cleanOptionalString(data.opening_paragraph);
  const actionParagraph = cleanOptionalString(data.action_paragraph);

  if (openingParagraph && actionParagraph) {
    const city = extraction.location.city?.trim() || "[City]";
    const department = getDepartmentForCategory(extraction.category);
    return {
      subject,
      letter: assembleFormalLetter({
        city,
        department,
        subject,
        openingParagraph,
        actionParagraph,
        userDetails,
      }),
      spoken_summary,
    };
  }

  return {
    subject,
    letter: fallback.letter,
    spoken_summary,
  };
}

export function mergeTranscript(original: string, addition: string): string {
  const a = original.trim();
  const b = addition.trim();
  if (!a) return b;
  if (!b) return a;
  return `${a}\n${b}`;
}
