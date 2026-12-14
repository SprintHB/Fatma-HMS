import "server-only";
import { existsSync } from "node:fs";

export const localReview = !process.env.NETLIFY && !process.env.SITE_ID &&
  process.env.HMS_DATABASE !== "supabase" &&
  (process.env.NODE_ENV === "development" || process.env.HMS_DATABASE === "sqlite");

export type Group = "DOCTORS" | "management" | "clinicalStaff";
const files: Record<string, string> = {
  "dr-manoj-gupta": "dr-manoj-gupta-professional",
  "dr-om-prakash-bharti": "dr-om-prakash-bharti-simple",
  "dr-pradeep-kumar": "dr-pradeep-kumar",
  "dr-rajeev-kumar": "dr-rajeev",
  "dr-satish-kumar": "dr-satish-kumar",
  "dr-shyam-kishor": "dr-shyam-kishore",
  "ajay-prasad-rai": "ajay-prasad-rai-no-logo",
  "gopal-kumar-mishra": "gopal-kumar-mishra",
  "mr-abhinaba-chanda": "mr-abhinaba-chanda",
  "raman-kumar-jha": "raman-kumar-jha",
  "umesh-kumar": "umesh-kumar",
  "shobha-topno": "shobha-topno",
  "md-talha-salim": "md-talha-salim",
};

export function portrait(id: string) {
  if (!Object.hasOwn(files, id)) return;
  const group: Group = id.startsWith("dr-") ? "DOCTORS" : id === "md-talha-salim" ? "clinicalStaff" : "management";
  return { group, file: files[id] + ".webp" };
}

// Resolve only at local catalog initialization. Never use the private API on public pages.
export function localPortrait(id: string) {
  if (!localReview) return;
  const entry = portrait(id);
  if (!entry) return;
  const directory = entry.group === "DOCTORS" ? "assets/doctor" :
    entry.group === "management" ? "management" : "clinical-staff";
  const path = "/images/" + directory + "/" + entry.file;
  return existsSync("public" + path) ? path : undefined;
}
