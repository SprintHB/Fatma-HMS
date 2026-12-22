import "server-only";
import { localPortrait } from "./localPortraits";
import { teamProfile, type TeamProfile } from "./teamProfiles";

// Local display permission covers these exact records only. It never sets CMS approval.
function listing(id: string, order: number, name: string) {
  const path = localPortrait(id);
  return { ...teamProfile(id, order, name, path ?? "/api/portraits/" + id), published: !!path };
}

export const clinicalStaff = [
  {
    ...listing("md-talha-salim", 1, "Md. Talha Salim"),
    qualifications: "DMLT, DMRT, BEMS",
  },
];

export const management = [
  ["mr-abhinaba-chanda", "Mr. Abhinaba Chanda", "Administrator"],
  ["ajay-prasad-rai", "Mr. Ajay Prasad Rai", "Hospital Operations & Patient Care, Sr. Consultant – Fatma Hospital"],
  ["gopal-kumar-mishra", "Gopal Kumar Mishra", "Senior Accountant Manager"],
  ["raman-kumar-jha", "Raman Kumar Jha", "TPA Coordinator cum Billing Executive"],
  ["umesh-kumar", "Umesh Kumar", "Marketing Manager"],
  ["shobha-topno", "Shobha Topno", "Head of Nursing"],
  ["md-anwarul", "Md. Anwarul", "Billing Executive"],
  ["priti-mehta", "Priti Mehta", "OPD Assistant"],
].map(([id, name, designation], index) => ({
  ...listing(id, index + 1, name),
  designation,
}));

type Team = "management" | "clinicalStaff";

export function canDisplay(team: Team, profile: TeamProfile) {
  if (!profile.photo.trim() || !profile.imageAlt.trim() || profile.photo.startsWith("/api/portraits/")) return false;
  if (team === "management" ? !profile.designation.trim() : !(profile.designation.trim() || profile.qualifications.trim())) return false;
  if (profile.approved) return true;
  const original = (team === "management" ? management : clinicalStaff).find(p => p.id === profile.id);
  return !!original?.published && original.name === profile.name && original.photo === profile.photo &&
    original.imageAlt === profile.imageAlt && original.designation === profile.designation &&
    original.department === profile.department && original.qualifications === profile.qualifications &&
    original.biography === profile.biography;
}

export function visibleTeam(team: Team, profiles: TeamProfile[]) {
  return profiles.filter(p => !p.archived && p.published && canDisplay(team, p))
    .sort((a, b) => a.displayOrder - b.displayOrder);
}
