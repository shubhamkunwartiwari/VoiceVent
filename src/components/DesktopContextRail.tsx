"use client";

import { DEPARTMENT_MAP } from "@/lib/civic";
import { CATEGORY_LABELS } from "@/lib/i18n";
import type { AppStep, ComplaintCategory, Language } from "@/lib/types";

interface DesktopContextRailProps {
  language: Language;
  step: AppStep;
}

const STEPS_META: Array<{
  id: AppStep;
  en: string;
  hi: string;
}> = [
  { id: "language", en: "01. Language", hi: "01. भाषा चुनें" },
  { id: "speak", en: "02. Speak Complaint", hi: "02. समस्या बोलें" },
  { id: "understanding", en: "03. Understanding", hi: "03. विश्लेषण" },
  { id: "clarify", en: "04. Clarify (if needed)", hi: "04. स्पष्टीकरण" },
  { id: "confirm", en: "05. Confirm Details", hi: "05. पुष्टि करें" },
  { id: "letter", en: "06. Formal Letter PDF", hi: "06. औपचारिक पत्र" },
];

export function DesktopContextRail({
  language,
  step,
}: DesktopContextRailProps) {
  const categories = Object.keys(DEPARTMENT_MAP) as ComplaintCategory[];

  return (
    <aside
      aria-label="Complaint Flow Guide"
      className="hidden lg:block space-y-5"
    >
      <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-xs space-y-4">
        <h2 className="text-sm font-bold text-slate-950">
          {language === "hi" ? "शिकायत की प्रक्रिया" : "How VoiceVent Works"}
        </h2>
        <ol className="space-y-1.5">
          {STEPS_META.map((item) => {
            const isActive = item.id === step;
            return (
              <li
                key={item.id}
                className={`text-sm py-2 px-3 rounded-xl transition-colors ${
                  isActive
                    ? "bg-blue-50 text-blue-900 font-bold"
                    : "text-slate-600"
                }`}
              >
                {language === "hi" ? item.hi : item.en}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-xs space-y-3">
        <h2 className="text-sm font-bold text-slate-950">
          {language === "hi"
            ? "नगर निगम विभाग"
            : "Municipal Department Routing"}
        </h2>
        <dl className="divide-y divide-stone-100 text-xs">
          {categories.map((cat) => (
            <div
              key={cat}
              className="py-2.5 flex items-center justify-between gap-3"
            >
              <dt className="font-semibold text-slate-800">
                {CATEGORY_LABELS[language][cat]}
              </dt>
              <dd className="text-slate-600 text-right">
                {DEPARTMENT_MAP[cat]}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </aside>
  );
}
