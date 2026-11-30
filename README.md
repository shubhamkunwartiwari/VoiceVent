# VoiceVent

VoiceVent is a voice-first civic complaint web application designed for Indian residents. Speak a civic infrastructure problem in English, Hindi, or Hinglish and receive a formal, ready-to-submit municipal complaint letter as a downloadable PDF.

## Tech Stack

- **Framework**: Next.js (App Router) with TypeScript
- **Styling**: Tailwind CSS v4 (`Plus Jakarta Sans`, `Noto Sans Devanagari`, `Source Serif 4`)
- **AI Extraction & Letter Drafting**: Server-side `POST /api/process` calling Google Gemini API (`gemini-4-hydrogen` via `@google/genai`, structured JSON schema mode)
- **Voice Input**: Auto-focused textarea (compatible with Wispr Flow dictation) + Web Speech API (`en-IN` / `hi-IN`)
- **Read-Aloud**: Browser `window.speechSynthesis`
- **PDF Export**: Client-side `jsPDF` (zero database, zero file storage, zero accounts)

## Quick Start with Docker (one command)

Requirements: Docker with Compose.

1. Copy the example file and add your keys:
   ```bash
   cp .env.example .env.local
   ```
   Set `GEMINI_API_KEY` in `.env.local`. Set `GOOGLE_MAPS_API_KEY` and `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` too if you want the map pin picker and the Maps check.
2. Start the app:
   ```bash
   docker compose up --build
   ```
3. Open `http://localhost:3000`.

Notes:
- `.env.local` is read at run time and is never copied into the image.
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is inlined into the browser code at build time. If you change it, run `docker compose up --build` again.
- Without `GEMINI_API_KEY`, the app starts but complaint processing shows a "not configured" error.
- To stop the app, press `Ctrl+C` or run `docker compose down`.

## Setup & Run (without Docker)


1. Install dependencies:
   ```bash
   bun install
   ```
   (`npm install` also works.)
2. Create `.env.local` in the project root and add your Gemini API key:
   ```bash
   GEMINI_API_KEY="your-gemini-api-key"
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000`.

### Running Unit Tests

```bash
npm test
```

## Decisions

- **Server-side `@google/genai` SDK with structured `responseSchema`**: Calls `gemini-4-hydrogen` with `ThinkingLevel.LOW`, strict JSON schema validation, and a `22000ms` server timeout / `26000ms` client `AbortController` budget so extraction and letter drafting remain fast and schema-safe.
- **Deterministic post-processing & `[not provided]` enforcement**: `normalizeExtraction` and `normalizeLetter` in `src/lib/civic.ts` deterministically enforce missing-field priority (`location`, then `category`, then `duration`), clamp confidence values, apply `DEPARTMENT_MAP`, and preserve `[not provided]` / `[City]` placeholders even if the model omits them.
- **Live resident sign-off updates**: Editing Name, Phone, or Address on the final Letter screen updates the letter preview and PDF output immediately in the browser via `applyUserDetailsToLetter` without making an extra API roundtrip.
- **Bilingual UI & Devanagari support**: Self-hosted `Noto Sans Devanagari` alongside `Plus Jakarta Sans` (via `@fontsource`, so `npm run build` works offline) so Hindi prompts and labels render crisply at high contrast on 360px mobile screens outdoors.
- **Single-page state flow**: Kept all 6 user steps (`language` -> `speak` -> `understanding` -> `clarify` -> `confirm` -> `letter`) in React state so nothing is stored on any server, while saving only the selected language (`"en"` or `"hi"`) in `localStorage`.

## Known Limits

- **Web Speech API browser support**: `SpeechRecognition` / `webkitSpeechRecognition` is supported primarily in Chromium-based browsers (Chrome, Edge, Android Chrome) and Safari. Firefox and some embedded webviews do not support it; the app displays a clear notice and relies on the auto-focused textarea (for Wispr Flow dictation or typing).
- **Devanagari & Hinglish PDF rendering**: `jsPDF` built-in Times/Helvetica fonts support ASCII Latin characters cleanly. Because Gemini translates extracted facts into formal English for the municipal letter, the generated letter body renders cleanly; however, if a resident enters their name or address in Devanagari script, `jsPDF`'s standard fonts will not render Devanagari glyphs without embedding a custom `.ttf` font.
- **Browser TTS voices**: Headless or minimal OS environments may lack `hi-IN` or `en-IN` `speechSynthesis` voices; VoiceVent detects this and shows a quiet on-screen notice while displaying all prompts visually.
- **No persistence across full page reloads**: By design (no database or accounts), refreshing the browser clears the in-progress complaint transcript while preserving the chosen language in `localStorage`.

## Test Transcripts & Expected Outputs

### 1. English Transcript

**Transcript:**
> "There is a huge pothole right outside Gate 2 of Indiranagar Metro Station in Bengaluru. It has been there for three weeks and two-wheelers keep slipping every morning. Please repair and tar the road before someone gets badly hurt."

**Expected `extract` output:**
```json
{
  "category": "road_pothole",
  "summary": "Huge pothole outside Gate 2 of Indiranagar Metro Station causing two-wheelers to slip every morning.",
  "location": {
    "text": "Outside Gate 2, Indiranagar Metro Station",
    "landmark": "Indiranagar Metro Station Gate 2",
    "city": "Bengaluru"
  },
  "duration": "3 weeks",
  "affected": "Two-wheeler riders and morning commuters",
  "desired_action": "Repair and tar the road",
  "missing": [],
  "follow_up_question": null,
  "confidence": 0.95,
  "detected_language": "en",
  "is_emergency": false,
  "is_civic": true
}
```
**Expected department:** `Roads and Engineering`

---

### 2. Hinglish Transcript (transliterated Hindi + English)

**Transcript:**
> "Hamare colony Shastri Nagar Sector 4 mein pichle 10 din se kachra gaadi nahi aayi hai. Main gate ke paas poora kachra jama ho gaya hai aur bahut badboo aa rahi hai, bachche bimar pad rahe hain."

**Expected `extract` output:**
```json
{
  "category": "garbage",
  "summary": "Garbage collection vehicle has not arrived for 10 days, causing garbage buildup and foul smell near the main gate.",
  "location": {
    "text": "Shastri Nagar Sector 4, near main gate",
    "landmark": "Shastri Nagar Sector 4 main gate",
    "city": null
  },
  "duration": "10 days",
  "affected": "Colony residents and children",
  "desired_action": "Clear accumulated garbage and resume daily collection",
  "missing": [],
  "follow_up_question": null,
  "confidence": 0.88,
  "detected_language": "mixed",
  "is_emergency": false,
  "is_civic": true
}
```
**Expected department:** `Solid Waste Management` (City shows as `[City]` in the letter since city was not mentioned).

---

### 3. Hindi-English Mix with Place Name (Missing Duration -> Triggers Clarify Step)

**Transcript:**
> "दादर वेस्ट में कबूतरखाना के पास पीने के पानी की पाइपलाइन से गंदा पानी आ रहा है। पूरी बिल्डिंग के लोगों को परेशानी हो रही है, प्लीज़ इसे ठीक करवाइए।"

**Expected `extract` output:**
```json
{
  "category": "water_supply",
  "summary": "Contaminated drinking water is coming from the water supply pipeline near Kabutarkhana in Dadar West.",
  "location": {
    "text": "Near Kabutarkhana, Dadar West",
    "landmark": "Kabutarkhana",
    "city": "Mumbai"
  },
  "duration": null,
  "affected": "Residents of the building",
  "desired_action": "Inspect and repair the drinking water pipeline",
  "missing": ["duration"],
  "follow_up_question": "यह समस्या कितने समय से चल रही है?",
  "confidence": 0.89,
  "detected_language": "mixed",
  "is_emergency": false,
  "is_civic": true
}
```
**Expected flow:** Because `duration` is missing, Step 4 asks `"यह समस्या कितने समय से चल रही है?"` in Hindi, appends the user's answer, re-extracts once, and routes to `Water Supply Board`.
