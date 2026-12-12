import {
  Ambulance, Brain, BriefcaseMedical, ScanFace, Smile, Syringe,
  Activity, Baby, Bone, Droplet, Eye, Heart, HeartPulse,
  Scissors, Stethoscope, Droplets,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Department } from "@/data/hospitalData";

export const departmentIcons = {
  heart: Heart,
  baby: Baby,
  bone: Bone,
  scissors: Scissors,
  activity: Activity,
  stethoscope: Stethoscope,
  eye: Eye,
  cardiac: HeartPulse,
  blood: Droplet,
  dialysis: Droplets,
  monitoring: Activity,
  brain: Brain,
  smile: Smile,
  syringe: Syringe,
  face: ScanFace,
  ambulance: Ambulance,
  medical: BriefcaseMedical,
} satisfies Record<Department["icon"], LucideIcon>;
