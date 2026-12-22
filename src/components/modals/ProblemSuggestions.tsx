import { useState } from "react";

type Phrase = readonly [string, string];
const common: Phrase[] = [
  ["Fever", "बुखार"],
  ["Cough", "खाँसी"],
  ["Headache", "सिर दर्द"],
  ["Stomach pain", "पेट में दर्द"],
  ["Back pain", "पीठ में दर्द"],
  ["Joint pain", "जोड़ों में दर्द"],
  ["Feeling weak", "कमज़ोरी"],
  ["Pain when passing urine", "पेशाब में दर्द"],
  ["Blood pressure check", "बीपी की जाँच"],
  ["Blood sugar check", "शुगर की जाँच"],
  ["Follow-up visit", "दोबारा दिखाना है"],
  ["Discuss my reports", "रिपोर्ट दिखानी है"],
];
const reasons: Record<string, Phrase[]> = {
  "general-surgery-urology": [
    ["Stomach pain", "पेट में दर्द"],
    ["Pain when passing urine", "पेशाब में दर्द"],
    ["Stone problem", "पथरी की समस्या"],
    ["Piles", "बवासीर"],
  ],
  "obstetrics-gynaecology": [
    ["Pregnancy check-up", "गर्भावस्था की जाँच"],
    ["Period pain", "माहवारी में दर्द"],
    ["Irregular periods", "समय पर माहवारी नहीं आती"],
    ["Trouble getting pregnant", "गर्भ ठहरने में परेशानी"],
  ],
  neurosurgery: [
    ["Headache", "सिर दर्द"],
    ["Back pain", "पीठ में दर्द"],
    ["Neck pain", "गर्दन में दर्द"],
  ],
  "general-internal-medicine": [
    ["Fever", "बुखार"],
    ["Cough", "खाँसी"],
    ["Blood pressure check", "बीपी की जाँच"],
    ["Blood sugar check", "शुगर की जाँच"],
    ["Allergy", "एलर्जी"],
    ["Thyroid check", "थायरॉइड की जाँच"],
  ],
  nephrology: [
    ["Kidney stones", "गुर्दे में पथरी"],
    ["Kidney check-up", "गुर्दे की जाँच"],
    ["Pain when passing urine", "पेशाब में दर्द"],
    ["Discuss my reports", "रिपोर्ट दिखानी है"],
  ],
  orthopaedics: [
    ["Knee pain", "घुटने में दर्द"],
    ["Joint pain", "जोड़ों में दर्द"],
    ["Back pain", "पीठ में दर्द"],
    ["Pain after an injury", "चोट के बाद दर्द"],
  ],
  paediatrics: [
    ["My child has a fever", "बच्चे को बुखार है"],
    ["My child has a cough", "बच्चे को खाँसी है"],
    ["Baby check-up", "शिशु की जाँच"],
  ],
  "dentistry-critical-care": [
    ["Toothache", "दाँत में दर्द"],
    ["Swollen gums", "मसूड़ों में सूजन"],
    ["Dental check-up", "दाँतों की जाँच"],
  ],
  "oral-maxillofacial-surgery": [
    ["Jaw pain", "जबड़े में दर्द"],
    ["Mouth pain", "मुँह में दर्द"],
  ],
  "anaesthesiology-critical-care": [["Check-up before surgery", "ऑपरेशन से पहले जाँच"]],
  ivf: [
    ["Trouble getting pregnant", "गर्भ ठहरने में परेशानी"],
    ["Fertility consultation", "संतान के लिए सलाह चाहिए"],
  ],
  package: [
    ["Health check-up", "सेहत की जाँच"],
    ["Help choosing a package", "पैकेज चुनने में मदद चाहिए"],
  ],
  test: [
    ["I need a test", "जाँच करवानी है"],
    ["Ask about a test", "जाँच के बारे में पूछना है"],
  ],
};

export default function ProblemSuggestions({
  service,
  hi,
  value,
  onChange,
}: {
  service: string;
  hi: boolean;
  value: string;
  onChange: (text: string) => void;
}) {
  const [expanded, show] = useState(false);
  const specific = reasons[service.split(":")[0]] || [];
  const options = [...specific, ...common.filter(([en]) => !specific.some(([label]) => label === en))];
  const entries = value.split(/[\n,]/).map((s) => s.trim().toLowerCase());
  const title = hi ? "समस्या चुनें या नीचे लिखें" : "Choose a reason or type below";
  return (
    <div role="group" aria-label={title} className="my-2">
      <p className="mb-2 text-xs font-normal text-slate-600">{title}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.slice(0, expanded ? options.length : 4).map((pair) => {
          const text = pair[hi ? 1 : 0];
          const selected = pair.some((s) => entries.includes(s.toLowerCase()));
          const next = value.trim() ? value.trimEnd() + ", " + text : text;
          return (
            <button
              type="button"
              key={pair[0]}
              disabled={selected || next.length > 1000}
              className="rounded-full border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900 hover:bg-teal-100 focus-visible:outline-teal-700 disabled:opacity-60"
              onClick={() => onChange(next)}
            >
              {selected ? "✓ " : ""}
              {text}
            </button>
          );
        })}
        <button
          type="button"
          aria-expanded={expanded}
          className="rounded-lg px-2 py-2 text-xs font-bold text-teal-800 underline"
          onClick={() => show(!expanded)}
        >
          {expanded ? (hi ? "कम दिखाएँ" : "Show less") : hi ? "और विकल्प" : "More options"}
        </button>
      </div>
    </div>
  );
}
