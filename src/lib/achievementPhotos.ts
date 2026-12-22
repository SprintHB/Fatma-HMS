// Original assets. Keep image selection and ordering on the announcement.
export const photoLibrary: Record<string, string> = {
  "featured-award": "Dr. Nikhat Fatma holding the award plaque and certificate",
  "award-stage": "The award ceremony on the FERTIVISION valedictory stage",
  "award-with-colleague":
    "Dr. Nikhat Fatma with a colleague after the presentation",
  "conference-faculty":
    "Dr. Nikhat Fatma with a fellow delegate at the conference",
  "ifs-exhibition":
    "Dr. Nikhat Fatma at the Indian Fertility Society exhibition stand",
  "award-celebration": "Celebrating the award in the conference hall",
  "award-presentation": "Group portrait at the award presentation",
  "conference-event": "Delegates gathering in front of the conference stage",
  "valedictory-event": "The valedictory ceremony in Kolkata",
  "event-collage": "A collection of photographs from FERTIVISION 2026",
};
export const photoUrl = (key: string) =>
  "/images/fertivision-2026/" + key + ".webp";

// Intrinsic aspect ratios let mixed portrait and landscape pairs share a baseline
// without cropping the certificate, faces or stage branding.
export const photoRatio: Record<string, number> = {
  "featured-award": 997 / 1600,
  "award-stage": 988 / 632,
  "award-with-colleague": 1080 / 821,
  "conference-faculty": 942 / 1257,
  "ifs-exhibition": 1396 / 1388,
  "award-celebration": 960 / 1280,
  "award-presentation": 540 / 332,
  "conference-event": 1073 / 769,
  "valedictory-event": 1080 / 751,
  "event-collage": 1080 / 1350,
};
