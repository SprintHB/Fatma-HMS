"use client";

import Communication, { canMessage } from "./Communication";
import EmergencyDesk from "./EmergencyDesk";
import {slots, statuses} from "@/lib/requests";
import RequestQueue,{requestApi} from "./RequestQueue";
import dynamic from "next/dynamic";
import EnquiriesConsole from "./EnquiriesConsole";
import PartnerEnquiriesConsole from "./PartnerEnquiriesConsole";
import DoctorsConsole from "./DoctorsConsole";
import WebsiteFootfallPanel from "./WebsiteFootfallPanel";
import RolesPermissionsConsole from "./RolesPermissionsConsole";
import StaffDirectoryConsole from "./StaffDirectoryConsole";
import { getInitials, type AccessActivityEntry, type RoleWithPermissions, type StaffWithRole } from "./accessUtils";
import { formatAuditAction } from "@/lib/permissionLabels";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  Activity,
  Siren,
  ArrowRight,
  Bell,
  BriefcaseBusiness,
  CalendarCheck2,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  GraduationCap,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import type {
  ActivityLog,
  BlogArticle,
  CareerApplication,
  CareerOpening,
  Department,
  Doctor,
  EnquiryMessage,
  HospitalEvent,
  PatientBooking,
  Permission,
} from "@/types/adminSchema";

const UpdatesEditor = dynamic(() => import("./UpdatesEditor"));
const CampaignEditor = dynamic(() => import("./CampaignEditor"));
const IvfEditor = dynamic(() => import("./IvfEditor"));

type Tab = "emergency" | "communication" | "lab-reports" | "ayushman" | "ivf" | "dashboard" | "enquiries" | "partner-enquiries" | "access" | "bookings" | "doctors" | "announcements" | "blogs";
type Sub = "updates" | "users" | "roles" | "career" | "applications" | "events";
type MutationField = {
  name: string;
  label: string;
  kind?: "text" | "email" | "password" | "number" | "date" | "datetime-local" | "textarea" | "json" | "checkbox" | "select";
  required?: boolean;
  options?: string[];
  optionLabels?: { value: string; label: string }[];
};

const nav: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "emergency", label: "Emergency Bookings", icon: Siren },
  { id: "enquiries", label: "Enquiry Msg", icon: ClipboardList },
  { id: "partner-enquiries", label: "Partner Enquiries", icon: GraduationCap },
  { id: "access", label: "Access Management", icon: ShieldCheck },
  { id: "lab-reports", label:"Lab Report Requests", icon:ClipboardList },
  { id:"communication",label:"Communication",icon:ClipboardList },
  { id: "bookings", label: "Patient Bookings", icon: CalendarDays },
  { id: "doctors", label: "Doctors", icon: Stethoscope },
  { id: "announcements", label: "Announcements", icon: BriefcaseBusiness },
  { id: "ayushman", label: "Ayushman Bharat", icon: ClipboardList },
  { id: "ivf", label: "IVF & Fertility Care", icon: ClipboardList },
  { id: "blogs", label: "Blogs", icon: Newspaper },
];

const permissionForTab: Record<Tab, string> = {
  ayushman: "users.manage",
  ivf: "cms.ivf",
  dashboard: "dashboard.view",
  enquiries: "enquiries.view",
  "partner-enquiries": "partner_enquiries.view",
  access: "users.manage",
  "lab-reports":"labs.view",
  communication:"bookings.update",
  bookings: "bookings.view",
  emergency: "emergency.view",
  doctors: "doctors.view",
  announcements: "careers.manage",
  blogs: "blogs.manage",
};

function canSeeTab(tab: Tab, permissions: string[]) {
  // Role administrators can see setup instructions. Only emergency.view mounts the desk.
  if (tab === "emergency" && permissions.includes("roles.manage")) return true;
  if(tab==="communication")return canMessage(permissions,"labs")||canMessage(permissions,"bookings");
  if (tab==="bookings"&&permissions.includes("bookings.assigned")||tab==="lab-reports"&&permissions.includes("labs.assigned"))return true;
  if (tab === "partner-enquiries") {
    return permissions.includes("partner_enquiries.view") || permissions.includes("partner_enquiries.manage");
  }
  if (tab === "doctors") return permissions.includes("doctors.view") || permissions.includes("doctors.manage");
  if (tab === "access") return permissions.includes("users.manage") || permissions.includes("roles.manage");
  if (tab === "announcements") {
    return (
      permissions.includes("careers.manage") ||
      permissions.includes("applications.view") ||
      permissions.includes("events.manage")
    );
  }
  return permissions.includes(permissionForTab[tab]);
}

function defaultSub(tab: Tab, permissions: string[]): Sub {
  if (tab === "access") return permissions.includes("users.manage") ? "users" : "roles";
  if (tab === "announcements") {
    if (permissions.includes("careers.manage")) return "career";
    if (permissions.includes("applications.view")) return "applications";
    return "events";
  }
  return "users";
}

function inferSearchTab(query: string, permissions: string[], currentTab: Tab): Tab {
  const q = query.trim().toLowerCase();
  if (!q) return currentTab;
  if (/(lab|report)/.test(q) && canSeeTab("lab-reports",permissions)) return "lab-reports";
  if (/(staff|user|role|admin|access|permission)/.test(q) && canSeeTab("access", permissions)) return "access";
  if (/(doctor|consultant|rmo|intensivist|portrait|specialist)/.test(q) && canSeeTab("doctors", permissions)) {
    return "doctors";
  }
  if (/(partner|college|institute|placement|tpo|campus)/.test(q) && canSeeTab("partner-enquiries", permissions)) {
    return "partner-enquiries";
  }
  if (/(enquir|callback|contact|message|feedback|lead)/.test(q) && canSeeTab("enquiries", permissions)) return "enquiries";
  if (/(blog|article|post)/.test(q) && canSeeTab("blogs", permissions)) return "blogs";
  if (/(announcement|update|career|job|opening|applicant|event|camp)/.test(q) && canSeeTab("announcements", permissions)) {
    return "announcements";
  }
  if (canSeeTab("bookings", permissions)) return "bookings";
  if (canSeeTab("enquiries", permissions)) return "enquiries";
  return currentTab;
}

async function responseJson<T>(response: Response): Promise<T> {
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Could not load admin data.");
  return result as T;
}

export default function AdminWorkspace({
  initialTab,
  initialSub,
  permissions,
  staffName,
  roleName,
  currentStaffId = "",
}: {
  initialTab?: string;
  initialSub?: string;
  permissions: string[];
  staffName: string;
  roleName: string;
  currentStaffId?: string;
}) {
  const firstPermittedNav = nav.find(item => canSeeTab(item.id, permissions));
  const hasAnyModule = Boolean(firstPermittedNav);
  const explicitlyRequestedTab = initialTab !== undefined;
  const requestedNav = nav.find(item => item.id === initialTab);
  const requestedTab = (requestedNav?.id ?? firstPermittedNav?.id ?? "dashboard") as Tab;
  const tabAllowed = !explicitlyRequestedTab
    ? hasAnyModule
    : !!requestedNav && canSeeTab(requestedNav.id, permissions);
  const selectedTab = (tabAllowed ? requestedTab : firstPermittedNav?.id ?? "dashboard") as Tab;
  const requestedSub = (
    ["users", "roles", "career", "applications", "updates", "events"].includes(initialSub ?? "") ? initialSub : undefined
  ) as Sub | undefined;
  const validSub =
    requestedSub === "users"
      ? selectedTab === "access" && permissions.includes("users.manage")
      : requestedSub === "roles"
        ? selectedTab === "access" && permissions.includes("roles.manage")
        : requestedSub === "career"
          ? selectedTab === "announcements" && permissions.includes("careers.manage")
          : requestedSub === "applications"
            ? selectedTab === "announcements" && permissions.includes("applications.view")
            : requestedSub === "events" || requestedSub === "updates"
              ? selectedTab === "announcements" && permissions.includes("events.manage")
              : false;
  const initialRestrictedLabel = !hasAnyModule
    ? ""
    : !tabAllowed
      ? nav.find(item => item.id === requestedTab)?.label ?? (initialTab || "Requested Module")
      : requestedSub && !validSub
        ? requestedSub === "roles"
          ? "Roles & Permissions"
          : requestedSub === "users"
            ? "Staff & User Directory"
            : requestedSub
        : "";

  const [tab, setTab] = useState<Tab>(selectedTab);
  const [sub, setSub] = useState<Sub>(validSub && requestedSub ? requestedSub : defaultSub(selectedTab, permissions));
  const [open, setOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [accessMenuExpanded, setAccessMenuExpanded] = useState(selectedTab === "access");
  const [restrictedNotice, setRestrictedNotice] = useState(
    initialRestrictedLabel
      ? `Access Restricted: Your current role does not permit viewing "${initialRestrictedLabel}".`
      : "",
  );
  const [bellOpen, setBellOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [bookings, setBookings] = useState<PatientBooking[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryMessage[]>([]);
  const [enquiryTotal, setEnquiryTotal] = useState(0);
  const [enquiryPage, setEnquiryPage] = useState(1);
  const [enquiryTypeFilter, setEnquiryTypeFilter] = useState("all");
  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState("all");
  const [enquiryLoading, setEnquiryLoading] = useState(false);
  const [assignees, setAssignees] = useState<{ id: string; full_name: string }[]>([]);
  const [staff, setStaff] = useState<StaffWithRole[]>([]);
  const [roles, setRoles] = useState<RoleWithPermissions[]>([]);
  const [permissionCatalog, setPermissionCatalog] = useState<Permission[]>([]);
  const [accessLogs, setAccessLogs] = useState<AccessActivityEntry[]>([]);
  const [auditScope, setAuditScope] = useState<"access" | "all">("access");
  const [accessLoading, setAccessLoading] = useState(false);
  const [careers, setCareers] = useState<CareerOpening[]>([]);
  const [events, setEvents] = useState<HospitalEvent[]>([]);
  const [applications, setApplications] = useState<CareerApplication[]>([]);
  const [blogs, setBlogs] = useState<BlogArticle[]>([]);
  const [search, setSearch] = useState("");
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [recentActivity, setRecentActivity] = useState<ActivityLog[]>([]);
  const [signOutError, setSignOutError] = useState("");
  const [dataError, setDataError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  const bellRef = useRef<HTMLDivElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const signingOutRef = useRef(false);
  const visibleNav = useMemo(() => nav.filter(item => canSeeTab(item.id, permissions)), [permissions]);

  // Normalize URL query when redirected from an unauthorized deep link.
  useEffect(() => {
    if (!initialRestrictedLabel) return;
    const url = new URL(window.location.href);
    url.searchParams.set("tab", selectedTab);
    if (selectedTab === "access") {
      url.searchParams.set("sub", defaultSub("access", permissions));
    } else {
      url.searchParams.delete("sub");
    }
    window.history.replaceState({}, "", url);
  }, [initialRestrictedLabel, permissions, selectedTab]);

  // Keep notification indicator accurate across all tabs when permitted.
  useEffect(() => {
    if (!permissions.includes("dashboard.view")) return;
    let active = true;
    fetch("/api/admin?module=dashboard")
      .then(response => responseJson<{ stats: Record<string, number>; recentActivity: ActivityLog[] }>(response))
      .then(dashboard => {
        if (!active) return;
        setStats(dashboard.stats);
        if (tab === "dashboard") {
          setRecentActivity(dashboard.recentActivity || []);
        }
      })
      .catch(() => {
        // Primary tab loader handles surfacing load errors.
      });
    return () => {
      active = false;
    };
  }, [permissions, refreshVersion, tab]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (bellOpen && bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setBellOpen(false);
      }
      if (searchFocused && searchBoxRef.current && !searchBoxRef.current.contains(event.target as Node)) {
        setSearchFocused(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setBellOpen(false);
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [bellOpen, searchFocused]);

  useEffect(() => {
    const loadTable = async () => {
      setDataError("");
      try {
        if (tab === "dashboard") {
          const dashboard = await responseJson<{ stats: Record<string, number>; recentActivity: ActivityLog[];pendingBookings:PatientBooking[] }>(await fetch("/api/admin?module=dashboard"));
          setBookings(dashboard.pendingBookings||[]);
          setStats(dashboard.stats);
          setRecentActivity(dashboard.recentActivity || []);
        }
        if (tab === "enquiries") {
          setEnquiryLoading(true);
          const params = new URLSearchParams({
            module: "enquiries",
            page: String(enquiryPage),
            pageSize: "20",
          });
          if (search.trim()) params.set("search", search.trim());
          if (enquiryTypeFilter !== "all") params.set("type", enquiryTypeFilter);
          if (enquiryStatusFilter !== "all") params.set("status", enquiryStatusFilter);
          const enquiryRequest = fetch(`/api/admin?${params.toString()}`);
          const departmentRequest = fetch("/api/admin?module=departments");
          const responses = permissions.includes("enquiries.manage")
            ? await Promise.all([enquiryRequest, departmentRequest, fetch("/api/admin?module=assignees")])
            : await Promise.all([enquiryRequest, departmentRequest]);
          const data = await responseJson<{ items: EnquiryMessage[]; total: number }>(responses[0]);
          setEnquiries(data.items || []);
          setEnquiryTotal(data.total ?? 0);
          setDepartments(await responseJson<Department[]>(responses[1]));
          if (responses[2]) setAssignees(await responseJson<{ id: string; full_name: string }[]>(responses[2]));
        }
        if (tab === "access" && sub === "users") {
          setAccessLoading(true);
          const [staffResponse, roleResponse] = await Promise.all([
            fetch(`/api/admin?module=staff&search=${encodeURIComponent(search)}`),
            fetch("/api/admin?module=staff_roles"),
          ]);
          const [staffData, roleData] = await Promise.all([
            responseJson<StaffWithRole[]>(staffResponse),
            responseJson<RoleWithPermissions[]>(roleResponse),
          ]);
          setStaff(staffData);
          setRoles(roleData);
        }
        if (tab === "access" && sub === "roles") {
          setAccessLoading(true);
          const [roleResponse, permissionResponse, staffResponse, logResponse] = await Promise.all([
            fetch("/api/admin?module=roles"),
            fetch("/api/admin?module=permissions"),
            fetch("/api/admin?module=staff"),
            fetch(`/api/admin?module=activity_logs&scope=${auditScope}`),
          ]);
          const [roleData, permissionData, staffData, logData] = await Promise.all([
            responseJson<RoleWithPermissions[]>(roleResponse),
            responseJson<Permission[]>(permissionResponse),
            responseJson<StaffWithRole[]>(staffResponse),
            responseJson<AccessActivityEntry[]>(logResponse),
          ]);
          setRoles(roleData);
          setPermissionCatalog(permissionData);
          setStaff(staffData);
          setAccessLogs(logData);
        }
        if(tab==="bookings"&&permissions.includes("bookings.create")&&permissions.includes("bookings.view")){
          const [departmentResponse,doctorResponse]=await Promise.all([fetch("/api/admin?module=departments"),fetch("/api/admin?module=doctors")]);
          const departmentData=await responseJson<Department[]>(departmentResponse),doctorData=await responseJson<Doctor[]>(doctorResponse);
          setDepartments(departmentData);
          setDoctors(doctorData);
        }
        if (tab === "announcements" && sub === "career") {
          const data = await responseJson<{ items: CareerOpening[] }>(
            await fetch(`/api/admin?module=careers&search=${encodeURIComponent(search)}&pageSize=20`),
          );
          setCareers(data.items || []);
        }
        if (tab === "announcements" && sub === "applications") {
          const data = await responseJson<{ items: CareerApplication[] }>(
            await fetch("/api/admin?module=career_applications&pageSize=20"),
          );
          setApplications(data.items || []);
        }
        if (tab === "announcements" && sub === "events") {
          const data = await responseJson<{ items: HospitalEvent[] }>(
            await fetch(`/api/admin?module=events&search=${encodeURIComponent(search)}&pageSize=20`),
          );
          setEvents(data.items || []);
        }
        if (tab === "blogs") {
          const data = await responseJson<{ items: BlogArticle[] }>(
            await fetch(`/api/admin?module=blogs&search=${encodeURIComponent(search)}&pageSize=20`),
          );
          setBlogs(data.items || []);
        }
      } catch (error) {
        setDataError(error instanceof Error ? error.message : "Could not load admin data.");
      } finally {
        setEnquiryLoading(false);
        setAccessLoading(false);
      }
    };
    void loadTable();
  }, [tab, sub, search, enquiryPage, enquiryTypeFilter, enquiryStatusFilter, auditScope, refreshVersion, permissions]);

  const navigate = (next: Tab, options?: { sub?: Sub; preserveSearch?: boolean }) => {
    if (!canSeeTab(next, permissions)) {
      setRestrictedNotice(`Access Restricted: You do not have permission to view that module.`);
      return;
    }
    const nextSub = options?.sub ?? defaultSub(next, permissions);
    setTab(next);
    setSub(nextSub);
    if (next === "access") setAccessMenuExpanded(true);
    setRestrictedNotice("");
    setOpen(false);
    setBellOpen(false);
    setSearchFocused(false);
    if (!options?.preserveSearch) {
      setSearch("");
      setEnquiryPage(1);
    }
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);url.searchParams.delete("status");
    if (options?.sub) {
      url.searchParams.set("sub", options.sub);
    } else if (next === "access") {
      url.searchParams.set("sub", nextSub);
    } else {
      url.searchParams.delete("sub");
    }
    window.history.replaceState({}, "", url);
  };

  async function handleSignOut() {
    if (signingOutRef.current) return;
    signingOutRef.current = true;
    setSigningOut(true);
    setSignOutError("");
    try {
      const supabase = createSupabaseBrowserClient();
      await Promise.allSettled([
        supabase.auth.signOut({ scope: "local" }),
        fetch("/api/admin/signout", { method: "POST" }),
      ]);
      window.location.replace("/admin/login");
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : "Could not sign out. Please try again.");
      signingOutRef.current = false;
      setSigningOut(false);
    }
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = search.trim();
    if (!trimmed) return;
    if (tab === "dashboard" || tab === "ayushman" || tab === "ivf") {
      const target = inferSearchTab(trimmed, permissions, tab);
      if (target !== tab) {
        navigate(target, { preserveSearch: true });
      }
    }
    setSearchFocused(false);
  }

  const title =
    tab === "access"
      ? sub === "roles"
        ? "Roles & Permissions"
        : "Staff & User Directory"
      : nav.find(n => n.id === tab)?.label || "Dashboard";
  const displayStaffName = staffName || "Fatma Hospital Staff";
  const displayRoleName = roleName || "Staff";
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [pendingEmergencies, setEmergencyCount] = useState(0);
  const emergencyCount = permissions.includes("emergency.view") && !signingOut ? pendingEmergencies : 0;
  const [labCounts, setLabCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    let active = true;
    async function update() {
      const metrics = await Promise.all(["bookings", "labs"].map(queue =>
        canSeeTab(queue === "labs" ? "lab-reports" : "bookings", permissions)
          ? requestApi<Record<string, number>>(queue, "metrics").catch(() => ({}))
          : {},
      ));
      if (active) {
        setCounts(metrics[0]);
        setLabCounts(metrics[1]);
      }
    }
    void update();
    const refreshVisible = () => { if (!document.hidden) void update(); };
    window.addEventListener("focus", refreshVisible);
    const timer = setInterval(refreshVisible, 30000);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshVisible);
      clearInterval(timer);
    };
  }, [permissions, refreshVersion, tab]);
  const pendingCount = canSeeTab("bookings", permissions) ? (counts.pending ?? 0) : 0;
  const unreadEnquiries = canSeeTab("enquiries", permissions) ? (stats?.unread_enquiries ?? 0) : 0;
  const unreadTotal = pendingCount + unreadEnquiries + (canSeeTab("lab-reports", permissions) ? (labCounts.new || 0) : 0);

  if (!firstPermittedNav) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-12 text-[#0F172A]">
        <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-700">
            <ShieldAlert size={24} aria-hidden="true" />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-[#0F766E]">
            {displayRoleName}
          </p>
          <h1 className="mt-1.5 font-display text-xl font-extrabold text-[#0F172A]">
            No Modules Assigned — Contact Administrator
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Signed in as <strong>{displayStaffName}</strong>, but your current role has no active
            admin workspace modules assigned yet.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              prefetch={false}
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] hover:border-[#0F766E]"
            >
              <ExternalLink size={15} className="text-[#0F766E]" aria-hidden="true" />
              View Website
            </Link>
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#115E59] disabled:opacity-60"
            >
              {signingOut ? (
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              ) : (
                <LogOut size={15} aria-hidden="true" />
              )}
              {signingOut ? "Signing out..." : "Sign Out"}
            </button>
          </div>
        </section>
      </main>
    );
  }

  const quickJumpTargets: { tab: Tab; sub?: Sub; label: string; hint: string }[] = [
    ...(canSeeTab("lab-reports",permissions)?[{tab:"lab-reports" as Tab,label:"Search Lab Report Requests",hint:"Filter requests by name, phone, test or reference"}]:[]),
    ...(canSeeTab("bookings", permissions)
      ? [{ tab: "bookings" as Tab, label: "Search Patient Bookings", hint: "Filter appointments by name, phone, or ref" }]
      : []),
    ...(canSeeTab("doctors", permissions)
      ? [{ tab: "doctors" as Tab, label: "Search Doctors Roster", hint: "Filter consultants, RMOs, and critical care doctors" }]
      : []),
    ...(canSeeTab("enquiries", permissions)
      ? [{ tab: "enquiries" as Tab, label: "Search Enquiry Messages", hint: "Filter callback, contact & feedback inbox" }]
      : []),
    ...(canSeeTab("partner-enquiries", permissions)
      ? [{ tab: "partner-enquiries" as Tab, label: "Search Partner Enquiries", hint: "Filter college & institute placement requests" }]
      : []),
    ...(permissions.includes("users.manage")
      ? [{ tab: "access" as Tab, sub: "users" as Sub, label: "Search Staff Directory", hint: "Filter staff accounts by name, code, or email" }]
      : []),
    ...(canSeeTab("blogs", permissions)
      ? [{ tab: "blogs" as Tab, label: "Search Health Blogs", hint: "Filter published & draft blog articles" }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] md:flex">
      {open && (
        <button
          aria-label="Close menu"
          className="fixed inset-0 z-40 bg-slate-950/40 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        className={`${open ? "translate-x-0" : "-translate-x-full"} ${
          sidebarCollapsed ? "md:w-[78px]" : "md:w-[250px]"
        } fixed inset-y-0 left-0 z-50 flex w-[270px] shrink-0 flex-col bg-[#0F172A] text-white transition-all duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Link href="/" className="flex min-w-0 items-center gap-2.5 font-display font-extrabold">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#0F766E] text-sm font-bold text-white shadow-sm">
              FH
            </span>
            {!sidebarCollapsed && <span className="truncate">Fatma Hospital</span>}
          </Link>
          <button
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 md:hidden"
            onClick={() => setOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        <nav className="mt-3 flex-1 space-y-1 overflow-y-auto px-3" aria-label="Admin navigation">
          {visibleNav.map(({ id, label, icon: Icon }) => {
            if (id === "access") {
              const hasUsers = permissions.includes("users.manage");
              const hasRoles = permissions.includes("roles.manage");
              return (
                <div key={id} className="space-y-1">
                  <button
                    type="button"
                    aria-expanded={accessMenuExpanded}
                    title={sidebarCollapsed ? label : undefined}
                    onClick={() => {
                      if (sidebarCollapsed) {
                        setSidebarCollapsed(false);
                        setAccessMenuExpanded(true);
                        if (tab !== "access") navigate("access");
                        return;
                      }
                      setAccessMenuExpanded((value) => !value);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
                      tab === "access"
                        ? "bg-white/10 text-white"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    } ${sidebarCollapsed ? "md:justify-center md:px-2" : ""}`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <Icon size={18} className="shrink-0" aria-hidden="true" />
                      {!sidebarCollapsed && <span className="truncate">{label}</span>}
                    </span>
                    {!sidebarCollapsed && (
                      <ChevronDown
                        size={15}
                        aria-hidden="true"
                        className={`shrink-0 transition-transform ${accessMenuExpanded ? "rotate-180" : ""}`}
                      />
                    )}
                  </button>
                  {accessMenuExpanded && !sidebarCollapsed && (
                    <div className="ml-3 space-y-1 border-l border-white/15 pl-3">
                      {hasUsers && (
                        <button
                          type="button"
                          onClick={() => navigate("access", { sub: "users" })}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                            tab === "access" && sub === "users"
                              ? "bg-[#0F766E] text-white shadow-sm"
                              : "text-slate-300 hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          <Users size={15} className="shrink-0" aria-hidden="true" />
                          <span className="truncate">Staff &amp; User Directory</span>
                        </button>
                      )}
                      {hasRoles && (
                        <button
                          type="button"
                          onClick={() => navigate("access", { sub: "roles" })}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                            tab === "access" && sub === "roles"
                              ? "bg-[#0F766E] text-white shadow-sm"
                              : "text-slate-300 hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          <KeyRound size={15} className="shrink-0" aria-hidden="true" />
                          <span className="truncate">Roles &amp; Permissions</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            }
            if (id === "emergency") {
              return (
                <button key={id} type="button" onClick={() => navigate(id)}
                  aria-current={tab === id ? "page" : undefined}
                  aria-label={emergencyCount ? label + ", " + emergencyCount + " unacknowledged" : label}
                  title={sidebarCollapsed ? label : undefined}
                  data-pending={emergencyCount > 0}
                  className={"emergency-nav relative flex min-h-11 w-full items-center gap-1.5 rounded-xl border-2 border-[#DC2626] px-2 py-2 text-left text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white " +
                    (sidebarCollapsed ? "md:justify-center md:px-0" : "")}>
                  <Siren size={18} className="shrink-0" aria-hidden />
                  <span className={sidebarCollapsed ? "md:sr-only" : ""}>{label}</span>
                  {emergencyCount > 0 && (
                    <span className={"rounded-full bg-white px-1.5 text-center text-xs font-bold leading-5 text-red-600 " +
                      (sidebarCollapsed ? "ml-auto md:absolute md:-right-2 md:-top-1" : "ml-auto")}>
                      {emergencyCount > 99 ? "99+" : emergencyCount}
                    </span>
                  )}
                </button>
              );
            }
            return (
              <button
                key={id}
                type="button"
                title={sidebarCollapsed ? label : undefined}
                onClick={() => navigate(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
                  tab === id
                    ? "bg-[#0F766E] text-white shadow-sm"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                } ${sidebarCollapsed ? "md:justify-center md:px-2" : ""}`}
              >
                <Icon size={18} className="shrink-0" aria-hidden="true" />
                {!sidebarCollapsed && <span className="truncate">{label}</span>}
              </button>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-3">
          {!sidebarCollapsed && (
            <p className="truncate px-3 py-1.5 text-xs text-slate-300">
              {displayStaffName} · {displayRoleName}
            </p>
          )}
          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            title={sidebarCollapsed ? "Sign out" : undefined}
            className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-slate-300 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-60 ${
              sidebarCollapsed ? "md:justify-center md:px-2" : ""
            }`}
          >
            {signingOut ? (
              <Loader2 size={16} className="shrink-0 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut size={16} className="shrink-0" aria-hidden="true" />
            )}
            {!sidebarCollapsed && <span>{signingOut ? "Signing out..." : "Sign out"}</span>}
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                aria-label={emergencyCount ? "Open navigation menu, " + emergencyCount + " unacknowledged emergencies" : "Open navigation menu"}
                className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
                onClick={() => setOpen(true)}
              >
                <Menu size={20} />
                {emergencyCount > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-red-600 px-1.5 text-xs font-bold text-white">{emergencyCount > 99 ? "99+" : emergencyCount}</span>}
              </button>
              <button
                type="button"
                aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                onClick={() => setSidebarCollapsed((value) => !value)}
                className="hidden rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0F172A] md:inline-flex"
              >
                {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
              </button>
              <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
                <button
                  type="button"
                  onClick={() => navigate(firstPermittedNav.id)}
                  className="font-medium text-slate-500 transition-colors hover:text-[#0F766E]"
                >
                  Admin
                </button>
                <ChevronRight size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
                <span className="truncate font-semibold text-[#0F172A]">{title}</span>
              </nav>
            </div>

            <div ref={searchBoxRef} className="relative hidden max-w-md flex-1 md:block">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={search}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setEnquiryPage(1);
                  }}
                  placeholder="Search bookings, enquiries, or staff..."
                  aria-label="Search bookings, enquiries, or staff"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-slate-400 transition focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </form>
              {searchFocused && search.trim().length > 0 && quickJumpTargets.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-40 mt-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Search &ldquo;{search.trim()}&rdquo; in
                  </p>
                  {quickJumpTargets.map((target) => (
                    <button
                      key={`${target.tab}-${target.sub ?? "default"}`}
                      type="button"
                      onClick={() => navigate(target.tab, { sub: target.sub, preserveSearch: true })}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-slate-50"
                    >
                      <span>
                        <span className="block font-semibold text-[#0F172A]">{target.label}</span>
                        <span className="text-slate-500">{target.hint}</span>
                      </span>
                      <ArrowRight size={14} className="shrink-0 text-[#0F766E]" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <div ref={bellRef} className="relative">
                <button
                  type="button"
                  aria-label={`Notifications${unreadTotal > 0 ? ` (${unreadTotal} pending items)` : ""}`}
                  aria-expanded={bellOpen}
                  onClick={() => setBellOpen((value) => !value)}
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-[#0F172A]"
                >
                  <Bell size={17} aria-hidden="true" />
                  {unreadTotal > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#DC2626] ring-2 ring-white"
                    />
                  )}
                </button>
                {bellOpen && (
                  <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Operations Alerts
                      </p>
                      <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-[#0F766E]">
                        {unreadTotal} active
                      </span>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {canSeeTab("lab-reports", permissions) && (
                        <a className="block p-3 text-sm" href="?tab=lab-reports&status=new">
                          New lab requests · {labCounts.new ?? "—"}
                        </a>
                      )}
                      {canSeeTab("bookings", permissions) && (
                        <button
                          type="button"
                          onClick={() => location.assign("?tab=bookings&status=pending")}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-slate-50"
                        >
                          <span className="font-medium text-[#0F172A]">Pending Confirmations</span>
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800">
                            {pendingCount}
                          </span>
                        </button>
                      )}
                      {canSeeTab("enquiries", permissions) && (
                        <button
                          type="button"
                          onClick={() => navigate("enquiries")}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-slate-50"
                        >
                          <span className="font-medium text-[#0F172A]">Unread Enquiries</span>
                          <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-bold text-[#0F766E]">
                            {unreadEnquiries}
                          </span>
                        </button>
                      )}
                      {unreadTotal === 0 && (
                        <p className="px-3 py-2 text-xs text-slate-500">
                          All bookings and enquiries are caught up.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                prefetch={false}
                href="/"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-[#0F172A] transition-colors hover:bg-slate-50"
              >
                <ExternalLink size={15} className="text-[#0F766E]" aria-hidden="true" />
                <span className="hidden sm:inline">View Website</span>
              </Link>

              <div className="hidden items-center gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 lg:flex">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0F172A] text-xs font-bold text-white">
                  {getInitials(displayStaffName)}
                </div>
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-[#0F172A]">{displayStaffName}</p>
                  <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                    Active · {displayRoleName}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626] disabled:cursor-wait disabled:opacity-60"
              >
                {signingOut ? (
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                ) : (
                  <LogOut size={15} aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{signingOut ? "Signing out..." : "Sign Out"}</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] scroll-mt-20 px-4 pb-10 pt-7 sm:px-6 lg:px-8">
          {tab === "emergency" && permissions.includes("roles.manage") && !permissions.includes("emergency.view") && (
            <section className="space-y-3 rounded-2xl border bg-white p-6 text-slate-800">
              <h2 className="text-xl font-bold">Emergency Bookings setup</h2>
              <p>Your role needs <strong>View Emergency Bookings</strong> to see requests and receive alerts.</p>
              <p>If this permission is missing from Roles &amp; Permissions, ask your database administrator to verify the Supabase emergency migration.</p>
              <button type="button" onClick={() => navigate("access", { sub: "roles" })}
                className="rounded-xl bg-teal-700 px-4 py-3 font-bold text-white">
                Open Roles &amp; Permissions
              </button>
            </section>
          )}
          {permissions.includes("emergency.view") && !signingOut && <EmergencyDesk user={currentStaffId} active={tab==="emergency"} permissions={permissions} onCount={setEmergencyCount} showDesk={()=>navigate("emergency")} />}
          {restrictedNotice && (
            <div
              role="alert"
              className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
            >
              <div className="flex items-center gap-2.5 font-medium">
                <ShieldAlert size={18} className="shrink-0 text-amber-700" aria-hidden="true" />
                <span>{restrictedNotice}</span>
              </div>
              <div className="flex items-center gap-2">
                {tab !== firstPermittedNav.id && (
                  <button
                    type="button"
                    onClick={() => navigate(firstPermittedNav.id)}
                    className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-bold text-amber-900 hover:bg-amber-100"
                  >
                    Go to {firstPermittedNav.label}
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Dismiss access notice"
                  onClick={() => setRestrictedNotice("")}
                  className="rounded-lg p-1 text-amber-800 hover:bg-amber-100"
                >
                  <X size={15} />
                </button>
              </div>
            </div>
          )}

          {tab !== "emergency" && tab !== "enquiries" && tab !== "partner-enquiries" && tab !== "access" && tab !== "doctors" && (
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F766E]">Admin / {title}</p>
                <h1 className="mt-1 font-display text-2xl font-extrabold text-[#0F172A] sm:text-3xl">{title}</h1>
              </div>
              {tab !== "dashboard" && tab !== "ayushman" && tab !== "ivf" && !(tab === "announcements" && sub === "updates") && (
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={`Filter ${title.toLowerCase()}...`}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none md:hidden"
                />
              )}
            </div>
          )}

          {signOutError && (
            <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-[#DC2626]">
              {signOutError}
            </p>
          )}
          {dataError && (
            <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-[#DC2626]">
              {dataError}
            </p>
          )}

          {tab === "dashboard" && (
            <Dashboard
              emergencyCount={emergencyCount}
              bookings={bookings}
              stats={stats}
              bookingCounts={counts}
              labCounts={labCounts}
              recentActivity={recentActivity}
              staffName={displayStaffName}
              roleName={displayRoleName}
              permissions={permissions}
              refreshVersion={refreshVersion}
              onNavigate={(next) => navigate(next)}
            />
          )}
          {tab === "enquiries" && permissions.includes("enquiries.view") && (
            <EnquiriesConsole
              items={enquiries}
              total={enquiryTotal}
              page={enquiryPage}
              search={search}
              typeFilter={enquiryTypeFilter}
              statusFilter={enquiryStatusFilter}
              loading={enquiryLoading}
              departments={departments}
              assignees={assignees}
              canManage={permissions.includes("enquiries.manage")}
              onSearchChange={(value) => {
                setSearch(value);
                setEnquiryPage(1);
              }}
              onTypeFilterChange={(value) => {
                setEnquiryTypeFilter(value);
                setEnquiryPage(1);
              }}
              onStatusFilterChange={(value) => {
                setEnquiryStatusFilter(value);
                setEnquiryPage(1);
              }}
              onPageChange={(nextPage) => setEnquiryPage(nextPage)}
              onRefresh={() => setRefreshVersion((v) => v + 1)}
              onRowUpdated={(updated) => {
                setEnquiries((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
                setRefreshVersion((v) => v + 1);
              }}
              onRowDeleted={(deletedId) => {
                setEnquiries((prev) => prev.filter((item) => item.id !== deletedId));
                setEnquiryTotal((prev) => Math.max(0, prev - 1));
                setRefreshVersion((v) => v + 1);
              }}
            />
          )}
          {tab === "partner-enquiries" && canSeeTab("partner-enquiries", permissions) && (
            <PartnerEnquiriesConsole
              canManage={permissions.includes("partner_enquiries.manage")}
              search={search}
              onSearchChange={(value) => setSearch(value)}
              refreshVersion={refreshVersion}
              onSaved={() => setRefreshVersion((v) => v + 1)}
            />
          )}
          {tab === "access" &&
            (permissions.includes("users.manage") || permissions.includes("roles.manage")) &&
            (sub === "roles" && permissions.includes("roles.manage") ? (
              <RolesPermissionsConsole
                roles={roles}
                staff={staff}
                permissionCatalog={permissionCatalog}
                activityLogs={accessLogs}
                auditScope={auditScope}
                canManageUsers={permissions.includes("users.manage")}
                currentStaffId={currentStaffId}
                loading={accessLoading}
                onAuditScopeChange={(scope) => setAuditScope(scope)}
                onRefresh={() => setRefreshVersion((v) => v + 1)}
              />
            ) : sub === "users" && permissions.includes("users.manage") ? (
              <StaffDirectoryConsole
                staff={staff}
                roles={roles}
                search={search}
                currentStaffId={currentStaffId}
                loading={accessLoading}
                onSearchChange={(value) => setSearch(value)}
                onRefresh={() => setRefreshVersion((v) => v + 1)}
              />
            ) : (
              <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
                <p className="font-bold">Access Restricted</p>
                <p className="mt-1">You do not have permission to view this Access Management section.</p>
              </section>
            ))}
          {tab==="communication" && <Communication permissions={permissions}/>}
          {(tab === "bookings" || tab === "lab-reports") && (
            <RequestQueue
              key={tab}
              lab={tab === "lab-reports"}
              permissions={permissions}
              initialSearch={search}
              refresh={refreshVersion}
              metrics={tab === "lab-reports" ? labCounts : counts}
              onSaved={() => setRefreshVersion((v) => v + 1)}
            />
          )}
          {tab === "bookings" &&
            permissions.includes("bookings.create") &&
            permissions.includes("bookings.view") && (
              <details>
                <summary className="cursor-pointer py-3 font-bold">Create desk booking</summary>
                <DeskBooking
                  departments={departments}
                  doctors={doctors}
                  onSaved={() => setRefreshVersion((v) => v + 1)}
                />
              </details>
            )}
          {tab === "doctors" && canSeeTab("doctors", permissions) && (
            <DoctorsConsole
              canManage={permissions.includes("doctors.manage")}
              search={search}
              onSearchChange={(value) => setSearch(value)}
              refreshVersion={refreshVersion}
              onSaved={() => setRefreshVersion((v) => v + 1)}
            />
          )}
          {tab === "announcements" && (
            <Announcements
              sub={sub}
              setSub={setSub}
              careers={careers}
              applications={applications}
              events={events}
              permissions={permissions}
              onSaved={() => setRefreshVersion((v) => v + 1)}
            />
          )}
          {tab === "ayushman" && permissions.includes("users.manage") && (
            <CampaignEditor canPublish={permissions.includes("cms.publish")} />
          )}
          {tab === "ivf" && permissions.includes("cms.ivf") && (
            <IvfEditor canPublish={permissions.includes("cms.publish")} />
          )}
          {tab === "blogs" && <Blogs items={blogs} onSaved={() => setRefreshVersion((v) => v + 1)} />}
        </main>
      </div>
    </div>
  );
}

function Dashboard({
  emergencyCount,
  bookingCounts,
  labCounts,
  bookings,
  stats,
  recentActivity,
  staffName,
  roleName,
  permissions,
  refreshVersion,
  onNavigate,
}: {
  emergencyCount: number;
  bookingCounts: Record<string,number>;
  labCounts: Record<string,number>;
  bookings: PatientBooking[];
  stats: Record<string, number> | null;
  recentActivity: ActivityLog[];
  staffName: string;
  roleName: string;
  permissions: string[];
  refreshVersion: number;
  onNavigate: (tab: Tab) => void;
}) {
  const cards: {
    label: string;
    value: number;
    target: Tab;
    helper: string;
    icon: typeof CalendarDays;
    badgeClass: string;
  }[] = [
    {
      label: "Unread Enquiries",
      value: stats?.unread_enquiries ?? 0,
      target: "enquiries",
      helper: "New messages in inbox",
      icon: Inbox,
      badgeClass: "bg-sky-50 text-sky-700",
    },
    {
      label: "Open Careers & Upcoming Events",
      value: stats?.open_careers_upcoming_events ?? 0,
      target: "announcements",
      helper: "Active openings & scheduled events",
      icon: BriefcaseBusiness,
      badgeClass: "bg-slate-100 text-[#0F172A]",
    },
    {
      label: "Published Blogs",
      value: stats?.published_blogs ?? 0,
      target: "blogs",
      helper: "Live health education articles",
      icon: Newspaper,
      badgeClass: "bg-emerald-50 text-emerald-700",
    },
  ];

  const activityTarget: Tab =
    permissions.includes("users.manage") || permissions.includes("roles.manage")
      ? "access"
      : permissions.includes("bookings.view")
        ? "bookings"
        : "dashboard";

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#132A3A] to-[#0F766E] p-6 text-white shadow-sm">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-teal-100">
              {roleName.toUpperCase()}
            </span>
            <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-white">
              Welcome, {staffName}.
            </h2>
            <p className="mt-1.5 text-sm text-teal-50/90">
              Here is the latest pulse across Fatma Hospital website operations.
            </p>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2.5 [&>a]:min-h-11">
            {permissions.includes("emergency.view") && (
              <Link href="?tab=emergency" onClick={(event) => {
                event.preventDefault();
                onNavigate("emergency");
              }} className="inline-flex max-w-full items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 focus-visible:outline focus-visible:outline-2">
                <Siren size={18} aria-hidden className="shrink-0" />
                Emergency Bookings
                {emergencyCount > 0 && <span className="rounded-full bg-white px-1.5 text-xs font-bold leading-5 text-red-600">{emergencyCount}</span>}
              </Link>
            )}
            {canSeeTab("bookings", permissions) && (
              <Link
                href="?tab=bookings"
                onClick={(event) => {
                  event.preventDefault();
                  onNavigate("bookings");
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] shadow-sm transition hover:bg-teal-50"
              >
                Review Bookings
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )}
            {permissions.includes("enquiries.view") && (
              <Link
                href="?tab=enquiries"
                onClick={(event) => {
                  event.preventDefault();
                  onNavigate("enquiries");
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                View Enquiries
              </Link>
            )}
            {(permissions.includes("users.manage") || permissions.includes("roles.manage")) && (
              <Link
                href="?tab=access"
                onClick={(event) => {
                  event.preventDefault();
                  onNavigate("access");
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                Manage Staff
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        {(["bookings","lab-reports"] as const).map(target=>{
          if(!canSeeTab(target,permissions)) return null;
          const lab=target==="lab-reports";
          const values=lab?labCounts:bookingCounts;
          const title=lab?"Lab Report Requests":"Patient Bookings";
          return <section key={target} aria-label={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <a href={"?tab="+target} className="flex items-center justify-between gap-2 font-bold text-slate-900 hover:text-teal-800">
              {title}<span className="text-sm text-teal-800">View all · {values.total ?? "—"}</span>
            </a>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[...statuses(lab),...(lab?[]:["today"])].map(key=>(
                <a href={"?tab="+target+"&status="+key} key={key} className="rounded-xl bg-slate-50 p-3 text-xs font-semibold text-slate-600 hover:bg-teal-50">
                  <span className="mb-1 block text-xl font-bold text-teal-800">{values[key] ?? "—"}</span>
                  {key==="today"?"Confirmed today":key.replaceAll("_"," ").replace(/^./,c=>c.toUpperCase())}
                </a>
              ))}
            </div>
          </section>
        })}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {cards
          .filter(({ target }) => canSeeTab(target, permissions))
          .map(({ label, value, target, helper, icon: Icon, badgeClass }) => {
            return (
              <Link
                key={label}
                href={`?tab=${target}`}
                onClick={(event) => {
                  event.preventDefault();
                  onNavigate(target);
                }}
                className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-[#0F766E]/40 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${badgeClass}`}>
                    <Icon size={17} aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 font-numeric text-3xl font-bold text-[#0F172A]">{value}</p>
                <p className="mt-1.5 text-xs text-slate-500">{helper}</p>
              </Link>
            );
          })}
      </div>

      <WebsiteFootfallPanel
        permissions={permissions}
        refreshVersion={refreshVersion}
        onNavigate={(target) => onNavigate(target)}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        {permissions.includes("bookings.view") && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
              <h2 className="font-display text-base font-bold text-[#0F172A]">Pending Patient Bookings</h2>
              {permissions.includes("bookings.view") && (
                <Link
                  href="?tab=bookings"
                  onClick={(event) => {
                    event.preventDefault();
                    onNavigate("bookings");
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] transition-colors hover:text-[#115E59]"
                >
                  View all <ArrowRight size={13} aria-hidden="true" />
                </Link>
              )}
            </div>
            <QuickBookings items={bookings} />
          </section>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
            <h2 className="font-display text-base font-bold text-[#0F172A]">Recent Activity Log</h2>
            {activityTarget !== "dashboard" && (
              <Link
                href={`?tab=${activityTarget}`}
                onClick={(event) => {
                  event.preventDefault();
                  onNavigate(activityTarget);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] transition-colors hover:text-[#115E59]"
              >
                View all <ArrowRight size={13} aria-hidden="true" />
              </Link>
            )}
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {recentActivity.length ? (
              recentActivity.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#0F172A]">{formatAuditAction(item.action)}</p>
                    <p className="truncate text-xs text-slate-500">
                      {item.module}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    {item.module}
                  </span>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-400">
                  <Activity size={18} aria-hidden="true" />
                </span>
                <p className="mt-2.5 text-sm font-medium text-slate-600">No recent activity</p>
                <p className="mt-0.5 text-xs text-slate-400">Staff actions and updates will appear here.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function QuickBookings({ items }: { items: PatientBooking[] }) {
  return (
    <div className="mt-3 divide-y divide-slate-100">
      {items.length ? (
        items.slice(0, 8).map(b => (
          <div key={b.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#0F172A]">{b.patient_name}</p>
              <p className="text-xs text-slate-500">
                {b.booking_ref} · {b.preferred_date || "Awaiting schedule"}
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-1 text-xs font-bold capitalize text-amber-800">
              {b.status}
            </span>
          </div>
        ))
      ) : (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-[#0F766E]">
            <CalendarCheck2 size={18} aria-hidden="true" />
          </span>
          <p className="mt-2.5 text-sm font-medium text-slate-600">No pending bookings</p>
          <p className="mt-0.5 text-xs text-slate-400">New patient appointment requests will appear here.</p>
        </div>
      )}
    </div>
  );
}

function DeskBooking({
  departments,
  doctors,
  onSaved,
}: {
  departments: Department[];
  doctors: Doctor[];
  onSaved: () => void;
}) {
  return (
    <MutationForm
      action="booking.create"
      fields={[
        { name: "patient_name", label: "Patient name", required: true },
        { name: "patient_phone", label: "Phone", required: true },
        { name: "patient_notes", label: "Problem description", kind: "textarea", required: true },
        { name: "patient_email", label: "Email", kind: "email" },
        { name: "patient_age", label: "Age", kind: "number" },
        { name: "patient_gender", label: "Gender" },
        {
          name: "department_id",
          label: "Department",
          kind: "select",
          required: true,
          options: departments.map((d) => d.id),
          optionLabels: departments.map((d) => ({ value: d.id, label: d.name })),
        },
        {
          name: "doctor_id",
          label: "Doctor",
          kind: "select",
          required: true,
          options: doctors.map((d) => d.id),
          optionLabels: doctors.map((d) => ({ value: d.id, label: d.full_name })),
        },
        { name: "preferred_date", label: "Preferred date", kind: "date", required: true },
        { name: "preferred_slot", label: "Preferred time", kind: "select", options: slots, required: true },
      ]}
      onSaved={onSaved}
      submitLabel="Create desk booking"
    />
  );
}

function Announcements({
  sub,
  setSub,
  careers,
  applications,
  events,
  permissions,
  onSaved,
}: {
  sub: Sub;
  setSub: (v: Sub) => void;
  careers: CareerOpening[];
  applications: CareerApplication[];
  events: HospitalEvent[];
  permissions: string[];
  onSaved: () => void;
}) {
  return (
    <div>
      <div role="group" aria-label="Announcement sections" className="mb-4 flex flex-wrap gap-2 [&_button]:scroll-mt-20">
        {permissions.includes("events.manage") && (
          <button onClick={() => setSub("updates")} aria-pressed={sub === "updates"}
            className="rounded-lg border bg-white px-4 py-2 text-sm font-bold aria-pressed:bg-teal-700 aria-pressed:text-white">Updates</button>
        )}
        {permissions.includes("careers.manage") && (
          <button
            onClick={() => setSub("career")}
            className={
              sub === "career"
                ? "rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-bold text-white"
                : "rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700"
            }
          >
            Career
          </button>
        )}
        {permissions.includes("applications.view") && (
          <button
            onClick={() => setSub("applications")}
            className={
              sub === "applications"
                ? "rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-bold text-white"
                : "rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700"
            }
          >
            Applications
          </button>
        )}
        {permissions.includes("events.manage") && (
          <button
            onClick={() => setSub("events")}
            className={
              sub === "events"
                ? "rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-bold text-white"
                : "rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700"
            }
          >
            Events
          </button>
        )}
      </div>
      {sub === "updates" && permissions.includes("events.manage") ? <UpdatesEditor publish={permissions.includes("events.publish")} /> : sub === "career" && permissions.includes("careers.manage") ? (
        <div className="space-y-4">
          <MutationForm
            action="career.upsert"
            fields={[
              { name: "id", label: "Opening ID", required: true },
              { name: "slug", label: "Slug", required: true },
              { name: "title", label: "Title", required: true },
              { name: "category", label: "Category", required: true },
              { name: "department_name", label: "Department", required: true },
              { name: "qualification", label: "Qualification", required: true },
              { name: "experience_range", label: "Experience", required: true },
              { name: "shift_type", label: "Shift", required: true },
              { name: "location", label: "Location", required: true },
              { name: "summary", label: "Summary", kind: "textarea", required: true },
              { name: "responsibilities", label: "Responsibilities (JSON array)", kind: "json" },
              { name: "status", label: "Status", kind: "select", options: ["draft", "open", "closed"] },
            ]}
            onSaved={onSaved}
            submitLabel="Save opening"
          />
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <Table
              headers={["Title", "Category", "Department", "Status", "Delete"]}
              rows={careers.map(c => [
                c.title,
                c.category,
                c.department_name,
                c.status,
                <MutationForm
                  key={c.id}
                  action="career.delete"
                  fixed={{ id: c.id }}
                  fields={[]}
                  onSaved={onSaved}
                  submitLabel="Delete"
                  confirmMessage="Delete this opening? Existing applications prevent deletion."
                />,
              ])}
            />
          </div>
        </div>
      ) : sub === "applications" && permissions.includes("applications.view") ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <Table
            headers={["Reference", "Applicant", "Email", "Current role", "Status", "Review"]}
            rows={applications.map(a => [
              a.application_ref,
              a.applicant_name,
              a.applicant_email,
              a.current_role,
              a.status,
              <MutationForm
                key={a.id}
                action="career_application.update"
                fixed={{ id: a.id }}
                fields={[
                  {
                    name: "status",
                    label: "Status",
                    kind: "select",
                    options: ["received", "shortlisted", "interviewed", "hired", "rejected"],
                  },
                  { name: "hr_notes", label: "HR notes", kind: "textarea" },
                ]}
                initial={{ status: a.status, hr_notes: a.hr_notes }}
                onSaved={onSaved}
                submitLabel="Save review"
              />,
            ])}
          />
        </div>
      ) : sub === "events" && permissions.includes("events.manage") ? (
        <div className="space-y-4">
          <MutationForm
            action="event.upsert"
            fields={[
              { name: "id", label: "Event ID", required: true },
              { name: "slug", label: "Slug", required: true },
              { name: "title", label: "Title", required: true },
              {
                name: "event_type",
                label: "Type",
                kind: "select",
                options: ["health_camp", "eye_camp", "awareness", "announcement", "award"],
              },
              { name: "summary", label: "Summary", kind: "textarea", required: true },
              { name: "description", label: "Description", kind: "textarea", required: true },
              { name: "venue", label: "Venue" },
              { name: "starts_at", label: "Starts", kind: "datetime-local", required: true },
              { name: "ends_at", label: "Ends", kind: "datetime-local", required: true },
              { name: "banner_image_url", label: "Banner URL" },
              { name: "status", label: "Status", kind: "select", options: ["draft", "published", "completed", "archived"] },
            ]}
            onSaved={onSaved}
            submitLabel="Save event"
          />
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <Table
              headers={["Title", "Type", "Venue", "Status", "Delete"]}
              rows={events.map(e => [
                e.title,
                e.event_type,
                e.venue,
                e.status,
                <MutationForm
                  key={e.id}
                  action="event.delete"
                  fixed={{ id: e.id }}
                  fields={[]}
                  onSaved={onSaved}
                  submitLabel="Delete"
                  confirmMessage="Delete this event?"
                />,
              ])}
            />
          </div>
        </div>
      ) : (
        <p className="rounded-xl bg-white p-6 text-sm text-slate-500">No access to this section.</p>
      )}
    </div>
  );
}

function Blogs({ items, onSaved }: { items: BlogArticle[]; onSaved: () => void }) {
  return (
    <div className="space-y-4">
      <MutationForm
        action="blog.upsert"
        fields={[
          { name: "id", label: "Blog ID", required: true },
          { name: "slug", label: "Slug", required: true },
          { name: "title", label: "Title", required: true },
          { name: "category", label: "Category", required: true },
          { name: "summary", label: "Summary", kind: "textarea", required: true },
          { name: "read_time", label: "Read time", required: true },
          { name: "cover_image_url", label: "Cover image URL", required: true },
          { name: "author_doctor_id", label: "Author doctor ID", required: true },
          { name: "key_takeaways", label: "Key takeaways (JSON array)", kind: "json" },
          { name: "content_sections", label: "Content sections (JSON array)", kind: "json" },
          { name: "status", label: "Status", kind: "select", options: ["draft", "scheduled", "published", "archived"] },
        ]}
        onSaved={onSaved}
        submitLabel="Save blog"
      />
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <Table
          headers={["Title", "Slug", "Category", "Status", "Delete"]}
          rows={items.map(b => [
            b.title,
            b.slug,
            b.category,
            b.status,
            <MutationForm
              key={b.id}
              action="blog.delete"
              fixed={{ id: b.id }}
              fields={[]}
              onSaved={onSaved}
              submitLabel="Delete"
              confirmMessage="Delete this blog?"
            />,
          ])}
        />
      </div>
    </div>
  );
}

function Table({ headers, rows }: { headers: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            {headers.map(h => (
              <th key={h} className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j} className="px-4 py-3 text-slate-700">
                  {cell ?? ""}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p className="p-8 text-center text-sm text-slate-500">No records found.</p>}
    </div>
  );
}

function MutationForm({
  action,
  fields,
  fixed = {},
  initial = {},
  onSaved,
  submitLabel = "Save",
  confirmMessage,
}: {
  action: string;
  fields: MutationField[];
  fixed?: Record<string, unknown>;
  initial?: Record<string, unknown>;
  onSaved: () => void;
  submitLabel?: string;
  confirmMessage?: string;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    if (confirmMessage && !window.confirm(confirmMessage)) {
      setPending(false);
      return;
    }
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload: Record<string, unknown> = { action, ...fixed };
    try {
      for (const field of fields) {
        const element = event.currentTarget.elements.namedItem(field.name);
        if (field.kind === "checkbox") payload[field.name] = form.has(field.name);
        else if (field.kind === "json") {
          const value = String(form.get(field.name) || "[]");
          payload[field.name] = JSON.parse(value);
        } else if (field.kind === "number") {
          const value = String(form.get(field.name) || "").trim();
          payload[field.name] = value ? Number(value) : null;
        } else {
          const value = String(form.get(field.name) || "").trim();
          payload[field.name] = field.kind === "datetime-local" && value ? new Date(value).toISOString() : value;
        }
        if (element instanceof HTMLInputElement && field.required && !element.value.trim()) {
          setError(`${field.label} is required.`);
          setPending(false);
          return;
        }
      }
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save this change.");
      onSaved();
      formElement.reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this change.");
    } finally {
      setPending(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {fields.map(field => (
        <label key={field.name} className="grid gap-1 text-xs font-semibold text-slate-600">
          {field.label}
          {field.kind === "textarea" || field.kind === "json" ? (
            <textarea
              name={field.name}
              required={field.required}
              defaultValue={
                initial[field.name] === undefined
                  ? ""
                  : field.kind === "json"
                    ? JSON.stringify(initial[field.name])
                    : String(initial[field.name])
              }
              maxLength={field.name==="patient_notes"?1000:undefined} rows={field.kind === "json" ? 4 : 3}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900"
            />
          ) : field.kind === "checkbox" ? (
            <input
              name={field.name}
              type="checkbox"
              defaultChecked={Boolean(initial[field.name])}
              className="h-4 w-4 accent-[#0F766E]"
            />
          ) : field.kind === "select" ? (
            <select
              name={field.name}
              required={field.required}
              defaultValue={String(initial[field.name] ?? field.options?.[0] ?? "")}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900"
            >
              {(field.optionLabels ?? field.options?.map(option => ({ value: option, label: option })))?.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : (
            <input
              name={field.name}
              type={field.kind ?? "text"}
              required={field.required}
              defaultValue={String(initial[field.name] ?? "")}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900"
            />
          )}
        </label>
      ))}
      {error && (
        <p role="alert" className="text-sm text-[#DC2626] sm:col-span-2 lg:col-span-3">
          {error}
        </p>
      )}
      <button
        disabled={pending}
        className="rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#115E59] disabled:opacity-50"
      >
        {pending ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}
