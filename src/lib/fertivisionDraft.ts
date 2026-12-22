import {
  awardCategory,
  awardDefaults,
  blank,
  type Achievement,
} from "./announcements";

// The same stable announcement ID is used for all edits, including archive.
export const fertivisionDraft: Achievement = {
  ...blank,
  id: "dr-nikhat-fatma-fertivision-2026-award",
  category: awardCategory,
  title: "Dr. Nikhat Fatma Honoured at FERTIVISION 2026",
  summary: "IFS–Meyer Appreciation Award · Kolkata, India",
  description:
    "A proud moment for Fatma Hospital as Dr. Nikhat Fatma receives the IFS–Meyer Appreciation Award at FERTIVISION 2026, the 22nd Annual National Conference of the Indian Fertility Society, held in Kolkata.",
  start: "2026-12-20T00:00",
  homepage: true,
  award: {
    ...awardDefaults,
    slug: "dr-nikhat-fatma-fertivision-2026-award",
    review: true,
    ivf: true,
    recipient: "Dr. Nikhat Fatma",
    doctorId: "dr-nikhat-fatma",
    name: "IFS–Meyer Appreciation Award",
    event: "FERTIVISION 2026",
    conference:
      "22nd Annual National Conference of the Indian Fertility Society",
    dates: "18–20 December 2026",
    location: "Kolkata, India",
    theme: "Progress with Precision",
    featured: "featured-award",
    gallery: [
      "award-stage",
      "award-with-colleague",
      "conference-faculty",
      "ifs-exhibition",
    ],
  },
};
