import test from "node:test";
import assert from "node:assert/strict";
import {
  applyUserDetailsToLetter,
  countWords,
  DEPARTMENT_MAP,
  formatLocationSummary,
  getDefaultFollowUpQuestion,
  getDepartmentForCategory,
  getFirstMissingField,
  hasMinimumWords,
  mergeTranscript,
  normalizeExtraction,
  normalizeLetter,
  NOT_PROVIDED,
} from "./civic";

test("DEPARTMENT_MAP maps all 7 categories accurately", () => {
  assert.equal(getDepartmentForCategory("road_pothole"), "Roads and Engineering");
  assert.equal(getDepartmentForCategory("garbage"), "Solid Waste Management");
  assert.equal(getDepartmentForCategory("water_supply"), "Water Supply Board");
  assert.equal(getDepartmentForCategory("drainage"), "Storm Water Drains");
  assert.equal(getDepartmentForCategory("streetlight"), "Electrical Department");
  assert.equal(getDepartmentForCategory("electricity"), "Electrical Department");
  assert.equal(getDepartmentForCategory("other"), "Public Grievance Cell");
  assert.equal(Object.keys(DEPARTMENT_MAP).length, 7);
});

test("word count enforces 5-word minimum across English, Hinglish, and Hindi", () => {
  assert.equal(countWords(""), 0);
  assert.equal(countWords("   pothole   here  "), 2);
  assert.equal(hasMinimumWords("pothole on road", 5), false);
  assert.equal(
    hasMinimumWords("Big pothole near Indiranagar bus stop", 5),
    true
  );
  assert.equal(
    hasMinimumWords("सड़क पर बड़ा गड्ढा दो हफ्ते से है", 5),
    true
  );
});

test("getFirstMissingField enforces priority: location -> category -> duration", () => {
  assert.equal(
    getFirstMissingField(["duration", "category", "location"]),
    "location"
  );
  assert.equal(getFirstMissingField(["duration", "category"]), "category");
  assert.equal(getFirstMissingField(["duration"]), "duration");
  assert.equal(getFirstMissingField([]), null);
});

test("normalizeExtraction handles English pothole transcript accurately", () => {
  const result = normalizeExtraction(
    {
      category: "road_pothole",
      summary:
        "Deep pothole near the MG Road Metro gate causing two-wheeler accidents.",
      location: {
        text: "Near MG Road Metro Station Gate 2",
        landmark: "MG Road Metro Station",
        city: "Bengaluru",
      },
      duration: "3 weeks",
      affected: "Commuters and school children",
      desired_action: "Fill and resurface the pothole",
      missing: [],
      follow_up_question: null,
      confidence: 0.94,
      detected_language: "en",
      is_emergency: false,
      is_civic: true,
    },
    "en"
  );

  assert.equal(result.category, "road_pothole");
  assert.equal(result.missing.length, 0);
  assert.equal(result.follow_up_question, null);
  assert.equal(
    formatLocationSummary(result.location),
    "Near MG Road Metro Station Gate 2, MG Road Metro Station, Bengaluru"
  );
});

test("normalizeExtraction detects missing duration and builds Hindi follow-up", () => {
  const result = normalizeExtraction(
    {
      category: "garbage",
      summary: "Garbage has piled up outside the colony gate.",
      location: {
        text: "Shastri Nagar Gate 1",
        landmark: null,
        city: "Jaipur",
      },
      duration: null,
      affected: "Residents of Shastri Nagar",
      desired_action: "Clear the garbage and restore daily collection",
      missing: [],
      follow_up_question: null,
      confidence: 0.85,
      detected_language: "mixed",
      is_emergency: false,
      is_civic: true,
    },
    "hi"
  );

  assert.deepEqual(result.missing, ["duration"]);
  assert.equal(
    result.follow_up_question,
    getDefaultFollowUpQuestion("duration", "hi")
  );
});

test("normalizeExtraction clamps confidence and preserves emergency/off-topic flags", () => {
  const emergency = normalizeExtraction(
    {
      category: "electricity",
      summary: "Live transformer fire with sparks hitting a house.",
      confidence: 1.5,
      is_emergency: true,
      is_civic: true,
    },
    "en"
  );
  assert.equal(emergency.confidence, 1);
  assert.equal(emergency.is_emergency, true);

  const offTopic = normalizeExtraction(
    {
      category: "other",
      summary: "User asked for cricket scores.",
      confidence: -0.2,
      is_emergency: false,
      is_civic: false,
    },
    "en"
  );
  assert.equal(offTopic.confidence, 0);
  assert.equal(offTopic.is_civic, false);
});

test("normalizeExtraction reasonably infers affected and desired_action when unstated", () => {
  const result = normalizeExtraction(
    {
      category: "road_pothole",
      summary: "Deep pothole near bus stop.",
      location: { text: "MG Road bus stop", landmark: null, city: "Bengaluru" },
      duration: "2 weeks",
      affected: null,
      desired_action: null,
      confidence: 0.9,
      is_emergency: false,
      is_civic: true,
    },
    "en"
  );

  assert.ok(result.affected && result.affected.length > 0);
  assert.ok(result.desired_action && result.desired_action.length > 0);
});

test("normalizeLetter formats Indian official multi-line layout and updates sign-off live", () => {
  const extraction = normalizeExtraction(
    {
      category: "water_supply",
      summary: "No drinking water supply in morning hours.",
      location: { text: "Ward 14 Lane 3", landmark: null, city: null },
      duration: null,
      affected: "40 households",
      desired_action: "Restore morning water supply",
      confidence: 0.88,
      is_emergency: false,
      is_civic: true,
    },
    "en"
  );

  const letter = normalizeLetter(
    null,
    extraction,
    { name: "", phone: "", address: "" },
    "en"
  );

  assert.match(
    letter.letter,
    /To,\nThe Commissioner,\n\[City\] Municipal Corporation,\nWater Supply Board/
  );
  assert.match(letter.letter, /\nSubject: /);
  assert.match(letter.letter, /\nRespected Sir\/Madam,\n/);
  assert.match(letter.letter, new RegExp(NOT_PROVIDED.replace(/[[\]]/g, "\\$&")));

  const updated = applyUserDetailsToLetter(letter.letter, {
    name: "Sunita Devi",
    phone: "9811122233",
    address: "House 22, Ward 14",
  });
  assert.match(
    updated,
    /Yours sincerely,\nSunita Devi\nPhone: 9811122233\nAddress: House 22, Ward 14/
  );
});

test("mergeTranscript joins additions cleanly", () => {
  assert.equal(mergeTranscript("Line one", "Line two"), "Line one\nLine two");
  assert.equal(mergeTranscript("   ", "Line two"), "Line two");
});

test("normalizeExtraction preserves Hindi spoken_summary and uses Hindi follow-up when spoken in Hindi", () => {
  const result = normalizeExtraction(
    {
      category: "water_supply",
      summary: "Dirty drinking water is coming from the pipeline in Dadar West.",
      spoken_summary: "दादर वेस्ट में पाइपलाइन से गंदा पानी आ रहा है।",
      location: { text: "Dadar West", landmark: null, city: "Mumbai" },
      duration: null,
      detected_language: "hi",
      confidence: 0.92,
      is_emergency: false,
      is_civic: true,
    },
    "en"
  );

  assert.equal(result.spoken_summary, "दादर वेस्ट में पाइपलाइन से गंदा पानी आ रहा है।");
  assert.equal(
    result.follow_up_question,
    getDefaultFollowUpQuestion("duration", "hi")
  );
});
