export type Language = "en" | "hi";

export type ComplaintCategory =
  | "road_pothole"
  | "garbage"
  | "water_supply"
  | "drainage"
  | "streetlight"
  | "electricity"
  | "other";

export type MissingField = "location" | "category" | "duration";

export interface ExtractedLocation {
  text: string | null;
  landmark: string | null;
  city: string | null;
  lat?: number | null;
  lng?: number | null;
  plusCode?: string | null;
  formattedAddress?: string | null;
}

export interface PinnedSpot {
  lat: number;
  lng: number;
  formattedAddress: string;
  plusCode?: string | null;
  city?: string | null;
}

export interface ExtractionResult {
  category: ComplaintCategory;
  summary: string;
  spoken_summary?: string;
  location: ExtractedLocation;
  duration: string | null;
  affected: string | null;
  desired_action: string | null;
  missing: MissingField[];
  follow_up_question: string | null;
  confidence: number;
  detected_language: "en" | "hi" | "mixed";
  is_emergency: boolean;
  is_civic: boolean;
}

export interface UserDetails {
  name: string;
  phone: string;
  address: string;
}

export interface LetterResult {
  subject: string;
  letter: string;
  spoken_summary: string;
}

export type AppStep =
  | "language"
  | "speak"
  | "understanding"
  | "clarify"
  | "confirm"
  | "letter"
  | "emergency"
  | "off_topic";

export type ProcessStep = "extract" | "letter";

export interface ExtractRequestBody {
  step: "extract";
  transcript: string;
  language: Language;
}

export interface LetterRequestBody {
  step: "letter";
  language: Language;
  extraction: ExtractionResult;
  userDetails: UserDetails;
}

export type ProcessRequestBody = ExtractRequestBody | LetterRequestBody;

export interface MapsPlace {
  title: string;
  uri: string;
  snippets: string[];
}

export interface MapsGroundingResult {
  summaryText: string;
  places: MapsPlace[];
}

export interface PortalMatch {
  id: string;
  shortName: string;
  name: string;
  scope: "municipal" | "ministry";
  ministryOrBody: string;
  categoryPath: string;
  url: string;
  noteEn: string;
  noteHi: string;
}
