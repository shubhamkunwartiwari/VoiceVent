import {
  DEPARTMENT_MAP,
  formatLocationSummary,
  formatTodayDate,
  getDepartmentForCategory,
  NOT_PROVIDED,
} from "./civic";
import type { ExtractionResult, Language, UserDetails } from "./types";

export const EXTRACT_SYSTEM_PROMPT = `You are helping an Indian citizen file a civic complaint. The input is a rambling spoken account, possibly mixed Hindi and English, possibly transliterated into Latin script. Extract the facts into English fields.

Rules:
- Never invent specific factual details like personal names, street names, landmarks, cities, numbers, or durations. If location, category, or duration is not mentioned, return null for those fields and list them in "missing".
- However, for "affected" and "desired_action", if the resident did not state them explicitly, DO reasonably infer them from the civic problem and location (never leave "affected" or "desired_action" null when "is_civic" is true).
  - Examples for reasonable inference:
    - Pothole/road damage -> affected: "Daily commuters, two-wheeler riders, and pedestrians", desired_action: "Inspect the damaged stretch and repair and resurface the road"
    - Garbage/waste -> affected: "Local residents and passersby", desired_action: "Clear the accumulated waste and resume regular garbage collection"
    - Water supply -> affected: "Households and residents in the area", desired_action: "Inspect the supply pipeline and restore clean, regular drinking water"
    - Drainage/flooding -> affected: "Neighborhood residents and commuters", desired_action: "Desilt and clear the blocked drains to prevent waterlogging"
    - Streetlight -> affected: "Pedestrians, motorists, and local residents at night", desired_action: "Repair or replace the non-functional streetlights"
    - Electricity -> affected: "Local households and shops", desired_action: "Inspect the electrical fault and restore safe, uninterrupted power supply"

Return strict JSON:
{
  "category": "road_pothole | garbage | water_supply | drainage | streetlight | electricity | other",
  "summary": string (clear 1-sentence summary in English for the official municipal letter),
  "spoken_summary": string (clear 1-sentence spoken summary in Hindi Devanagari if UI language is "hi" OR if detected_language is "hi"; otherwise in English),
  "location": {"text": string|null, "landmark": string|null, "city": string|null},
  "duration": string|null,
  "affected": string|null,
  "desired_action": string|null,
  "missing": [field names from: location, category, duration],
  "follow_up_question": string|null (in Hindi Devanagari if UI language is "hi" OR detected_language is "hi", otherwise English; only if location, category, or duration is missing),
  "confidence": number 0-1,
  "detected_language": "en" | "hi" | "mixed",
  "is_emergency": boolean,
  "is_civic": boolean
}`;

export function buildExtractUserPrompt(
  transcript: string,
  language: Language
): string {
  const chosenLanguageName = language === "hi" ? "Hindi (Devanagari)" : "English";
  return [
    `Chosen UI language: ${chosenLanguageName} (${language}).`,
    `Language rule for spoken_summary and follow_up_question: Write them in Hindi (Devanagari script) whenever Chosen UI language is Hindi ("hi") OR the citizen spoke in Hindi (detected_language="hi"). Otherwise write them in English. Keep "summary" in English so the formal municipal letter remains in English.`,
    `Priority order for missing fields if any are absent: location, then category, then duration.`,
    `If the complaint describes an immediate life-safety emergency (fire, medical emergency, injury, live electrocution danger in progress, violence, crime), set is_emergency=true.`,
    `If the text is clearly not about public infrastructure or municipal civic services (e.g. personal dispute, weather chat, random text), set is_civic=false.`,
    `Transcript:`,
    transcript.trim(),
  ].join("\n\n");
}

export function buildLetterPrompt(
  extraction: ExtractionResult,
  userDetails: UserDetails,
  language: Language
): { system: string; user: string } {
  const department = getDepartmentForCategory(extraction.category);
  const city = extraction.location.city?.trim() || "[City]";
  const today = formatTodayDate();
  const spokenLang = language === "hi" ? "Hindi (Devanagari)" : "English";

  const system = `You write formal, polite, firm civic complaint letters for Indian municipal corporations.
Return strict JSON with these 4 fields:
{
  "subject": string,
  "opening_paragraph": string,
  "action_paragraph": string,
  "spoken_summary": string
}

Rules:
- "subject": Concise formal subject line WITHOUT the prefix "Subject:" (e.g. "Complaint regarding huge pothole near Gate 2, Indiranagar Metro Station").
- "opening_paragraph": 2 to 3 formal sentences in English stating the civic problem, exact location, duration, and who is affected, using ONLY the provided facts (do NOT include Date, To, Subject, or "Respected Sir/Madam," in this field). If location or duration is "${NOT_PROVIDED}", keep "${NOT_PROVIDED}" explicitly. Remove any abusive language.
- "action_paragraph": 1 to 2 formal sentences requesting the ${department} to take specific corrective action within 7 days of receiving this complaint (do NOT include "Yours sincerely," or signatures in this field).
- "spoken_summary": Exactly 2 short, clear sentences in ${spokenLang} confirming the letter to ${department} is ready and reminding the resident to enter their name and download the PDF.

Department reference map:
${JSON.stringify(DEPARTMENT_MAP)}`;

  const user = JSON.stringify({
    date: today,
    department,
    city,
    extraction: {
      category: extraction.category,
      summary: extraction.summary,
      location: formatLocationSummary(extraction.location),
      duration: extraction.duration || NOT_PROVIDED,
      affected: extraction.affected || "local residents and commuters",
      desired_action:
        extraction.desired_action ||
        "inspect the site and resolve the issue promptly",
    },
    resident: {
      name: userDetails.name.trim() || "[Your Name]",
      phone: userDetails.phone.trim() || null,
      address: userDetails.address.trim() || null,
    },
    spoken_language: spokenLang,
  });

  return { system, user };
}
