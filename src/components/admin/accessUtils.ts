import type { Permission, Role, StaffUser } from "@/types/adminSchema";
import { getModuleOrderIndex, getPermissionOrderIndex } from "@/lib/permissionLabels";

export type RoleWithPermissions = Role & {
  role_permissions?: { permission_id: string; permissions?: { code: string } | null }[];
};

export type StaffWithRole = StaffUser & {
  roles?: Pick<Role, "name" | "slug"> | null;
};

export type AccessActivityEntry = {
  id: string;
  actor_id: string;
  actor_name?: string;
  module: string;
  action: string;
  target_table: string;
  target_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

const istFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export function formatIstTimestamp(iso: string | null | undefined, emptyLabel = "Never signed in") {
  if (!iso) return emptyLabel;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return emptyLabel;
  return istFormatter.format(date).replace(/\b(am|pm)\b/gi, m => m.toUpperCase());
}

export function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "FH";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function suggestNextStaffCode(staff: StaffUser[]) {
  let maxNumber = 1;
  for (const member of staff) {
    const match = member.staff_code.match(/(\d+)$/);
    if (match) {
      const value = Number(match[1]);
      if (Number.isFinite(value) && value > maxNumber) {
        maxNumber = value;
      }
    }
  }
  return `FH-STF-${String(maxNumber + 1).padStart(3, "0")}`;
}

export function generateStrongPassword(length = 12) {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*";
  const all = upper + lower + digits + symbols;
  const randomIndex = (max: number) => {
    if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return arr[0] % max;
    }
    return Math.floor(Math.random() * max);
  };
  const chars = [
    upper[randomIndex(upper.length)],
    lower[randomIndex(lower.length)],
    digits[randomIndex(digits.length)],
    symbols[randomIndex(symbols.length)],
  ];
  while (chars.length < length) {
    chars.push(all[randomIndex(all.length)]);
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

export function roleBadgeTheme(slug: string) {
  if (slug === "super_admin") {
    return {
      iconBox: "bg-[#0F172A] text-white",
      pill: "border-slate-300 bg-slate-100 text-[#0F172A]",
    };
  }
  if (slug.includes("front") || slug.includes("reception")) {
    return {
      iconBox: "bg-[#0F766E] text-white",
      pill: "border-teal-200 bg-teal-50 text-[#0F766E]",
    };
  }
  if (slug.includes("hr") || slug.includes("career")) {
    return {
      iconBox: "bg-sky-700 text-white",
      pill: "border-sky-200 bg-sky-50 text-sky-800",
    };
  }
  if (slug.includes("content") || slug.includes("blog") || slug.includes("editor")) {
    return {
      iconBox: "bg-emerald-700 text-white",
      pill: "border-emerald-200 bg-emerald-50 text-emerald-800",
    };
  }
  return {
    iconBox: "bg-amber-600 text-white",
    pill: "border-amber-200 bg-amber-50 text-amber-800",
  };
}

export function groupPermissionsByModule(permissions: Permission[]) {
  const groups = new Map<string, Permission[]>();
  for (const perm of permissions) {
    const list = groups.get(perm.module) ?? [];
    list.push(perm);
    groups.set(perm.module, list);
  }
  return Array.from(groups.entries())
    .sort(([a], [b]) => {
      const diff = getModuleOrderIndex(a) - getModuleOrderIndex(b);
      return diff !== 0 ? diff : a.localeCompare(b);
    })
    .map(([moduleName, perms]) => [
      moduleName,
      [...perms].sort((a, b) => {
        const diff = getPermissionOrderIndex(a.code) - getPermissionOrderIndex(b.code);
        return diff !== 0 ? diff : a.code.localeCompare(b.code);
      }),
    ] as [string, Permission[]]);
}
