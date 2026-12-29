"use client";
import PortraitPicker from "./PortraitPicker";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CalendarCheck2,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Stethoscope,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import type { Department, Doctor, DoctorTeamGroup } from "@/types/adminSchema";

interface DoctorsApiResponse {
  doctors: Doctor[];
  departments: Department[];
  bookingsCountByDoctor: Record<string, number>;
  blogsCountByDoctor: Record<string, number>;
}

const TEAM_GROUP_LABELS: Record<DoctorTeamGroup, string> = {
  consultant: "Consultant Doctors",
  rmo: "Resident Medical Officers",
  intensivist: "Intensivist / Critical Care Team",
};

const TEAM_GROUP_BADGES: Record<DoctorTeamGroup, string> = {
  consultant: "Consultant",
  rmo: "RMO",
  intensivist: "Intensivist",
};

function getDoctorInitials(name: string) {
  const cleaned = name.replace(/^Dr\.?\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "DR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function DoctorsConsole({
  mediaEnabled,
  canManage,
  search,
  onSearchChange,
  refreshVersion,
  onSaved,
}: {
  mediaEnabled?: boolean;
  canManage: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  refreshVersion: number;
  onSaved?: () => void;
}) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [bookingsCounts, setBookingsCounts] = useState<Record<string, number>>({});
  const [blogsCounts, setBlogsCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [teamFilter, setTeamFilter] = useState<"all" | DoctorTeamGroup>("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "hidden">("all");

  // Modal state for Add / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [fullName, setFullName] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [specialtyLabel, setSpecialtyLabel] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [teamGroup, setTeamGroup] = useState<DoctorTeamGroup>("consultant");
  const [roleBadge, setRoleBadge] = useState("");
  const [opdSchedule, setOpdSchedule] = useState("");
  const [highlight, setHighlight] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [onlineBookingEnabled, setOnlineBookingEnabled] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [portraitBusy, setPortraitBusy] = useState(false);
  const [selectedPhoto, selectPhoto] = useState<string>();
  const [portraitFile, setPortraitFile] = useState<File | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [removePortrait, setRemovePortrait] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Quick toggle / delete confirmation state
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Doctor | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const loadDoctors = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/doctors", { cache: "no-store" });
      const data = (await res.json()) as DoctorsApiResponse & { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not load doctors roster.");
      setDoctors(data.doctors || []);
      setDepartments(data.departments || []);
      setBookingsCounts(data.bookingsCountByDoctor || {});
      setBlogsCounts(data.blogsCountByDoctor || {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load doctors roster.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDoctors();
  }, [loadDoctors, refreshVersion]);

  useEffect(() => {
    return () => {
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    };
  }, [previewObjectUrl]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (deleteTarget && !deleting) {
        setDeleteTarget(null);
        setDeleteError("");
      } else if (modalOpen && !saving) {
        setModalOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [deleteTarget, deleting, modalOpen, saving]);

  const departmentMap = useMemo(() => {
    const map = new Map<string, Department>();
    for (const dept of departments) map.set(dept.id, dept);
    return map;
  }, [departments]);

  const selectedDept = departmentMap.get(departmentId);
  const isArchivedProtected = editingDoctor?.id === "dr-sumit-kumar";

  const kpis = useMemo(() => {
    const active = doctors.filter((d) => d.is_active);
    const consultants = active.filter((d) => d.team_group === "consultant");
    const supportMedical = active.filter((d) => d.team_group === "rmo" || d.team_group === "intensivist");
    const bookable = active.filter((d) => d.online_booking_enabled);
    return {
      totalActive: active.length,
      consultants: consultants.length,
      supportMedical: supportMedical.length,
      bookable: bookable.length,
    };
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((doc) => {
      if (teamFilter !== "all" && doc.team_group !== teamFilter) return false;
      if (departmentFilter !== "all" && doc.department_id !== departmentFilter) return false;
      if (statusFilter === "active" && !doc.is_active) return false;
      if (statusFilter === "hidden" && doc.is_active) return false;
      if (!q) return true;
      const deptName = departmentMap.get(doc.department_id)?.name ?? "";
      return [
        doc.full_name,
        doc.qualifications,
        doc.specialty_label,
        doc.role_badge,
        deptName,
        TEAM_GROUP_LABELS[doc.team_group] || "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [departmentFilter, departmentMap, doctors, search, statusFilter, teamFilter]);

  function openAddModal() {
    const defaultDept = departments.find((d) => d.is_active && d.is_bookable) ?? departments[0];
    const maxOrder = doctors.reduce((max, d) => Math.max(max, d.display_order || 0), 0);
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    setPreviewObjectUrl(null);
    selectPhoto(undefined);
    setPortraitFile(null);
    setRemovePortrait(false);
    setEditingDoctor(null);
    setFullName("");
    setQualifications("");
    setSpecialtyLabel("");
    setDepartmentId(defaultDept?.id ?? "");
    setTeamGroup("consultant");
    setRoleBadge("");
    setOpdSchedule("Call to confirm OPD timings");
    setHighlight("");
    setDisplayOrder(String(maxOrder + 1));
    setOnlineBookingEnabled(Boolean(defaultDept?.is_bookable));
    setIsActive(true);
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(doc: Doctor) {
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    setPreviewObjectUrl(null);
    selectPhoto(undefined);
    setPortraitFile(null);
    setRemovePortrait(false);
    setEditingDoctor(doc);
    setFullName(doc.full_name);
    setQualifications(doc.qualifications);
    setSpecialtyLabel(doc.specialty_label);
    setDepartmentId(doc.department_id);
    setTeamGroup(doc.team_group || "consultant");
    setRoleBadge(doc.role_badge || "");
    setOpdSchedule(doc.opd_schedule || "");
    setHighlight(doc.highlight || "");
    setDisplayOrder(String(doc.display_order ?? 0));
    setOnlineBookingEnabled(doc.online_booking_enabled);
    setIsActive(doc.is_active);
    setFormError("");
    setModalOpen(true);
  }

  function handleFileChange(file: File | null) {
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    setPreviewObjectUrl(file ? URL.createObjectURL(file) : null);
    setPortraitFile(file);
    if (file) setRemovePortrait(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canManage || saving || portraitBusy) return;

    setFormError("");
    if (!fullName.trim() || !qualifications.trim() || !specialtyLabel.trim() || !departmentId) {
      setFormError("Please complete all required doctor details.");
      return;
    }

    setSaving(true);
    try {
      const form = new FormData();
      if (editingDoctor) form.set("id", editingDoctor.id);
      form.set("full_name", fullName.trim());
      form.set("qualifications", qualifications.trim());
      form.set("specialty_label", specialtyLabel.trim());
      form.set("department_id", departmentId);
      form.set("team_group", teamGroup);
      form.set("role_badge", roleBadge.trim());
      form.set("opd_schedule", opdSchedule.trim());
      form.set("highlight", highlight.trim());
      form.set("display_order", String(Number(displayOrder) || 0));
      form.set("online_booking_enabled", String(onlineBookingEnabled && Boolean(selectedDept?.is_bookable)));
      form.set("is_active", String(isArchivedProtected ? false : isActive));
      if (selectedPhoto && selectedPhoto !== editingDoctor?.portrait_url)
        form.set("library_portrait", selectedPhoto);
      if (portraitFile) form.set("portrait", portraitFile);
      if (removePortrait && !portraitFile) form.set("remove_portrait", "true");

      const res = await fetch("/api/admin/doctors", {
        method: editingDoctor ? "PATCH" : "POST",
        body: form,
      });
      const data = (await res.json()) as { doctor?: Doctor; error?: string };
      if (!res.ok) {
        setFormError(data.error || "Could not save doctor profile.");
        return;
      }

      setModalOpen(false);
      setToast(
        editingDoctor
          ? `Updated ${data.doctor?.full_name || fullName.trim()}.`
          : `Added ${data.doctor?.full_name || fullName.trim()} to the hospital roster.`,
      );
      await loadDoctors();
      onSaved?.();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save doctor profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickVisibilityToggle(doc: Doctor) {
    if (!canManage || togglingId || doc.id === "dr-sumit-kumar") return;
    setTogglingId(doc.id);
    setError("");
    try {
      const nextActive = !doc.is_active;
      const res = await fetch("/api/admin/doctors", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: doc.id, is_active: nextActive }),
      });
      const data = (await res.json()) as { doctor?: Doctor; error?: string };
      if (!res.ok) throw new Error(data.error || "Could not update doctor visibility.");
      setDoctors((prev) => prev.map((row) => (row.id === doc.id && data.doctor ? data.doctor : row)));
      setToast(`${doc.full_name} is now ${nextActive ? "active on the public website" : "hidden from the public website"}.`);
      onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update doctor visibility.");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || !canManage || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/admin/doctors?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { deletedId?: string; error?: string };
      if (!res.ok) {
        setDeleteError(data.error || "Could not delete doctor.");
        return;
      }
      const deletedName = deleteTarget.full_name;
      setDoctors((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      setDeleteTarget(null);
      setToast(`Deleted ${deletedName}. Portrait retained for review.`);
      onSaved?.();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Could not delete doctor.");
    } finally {
      setDeleting(false);
    }
  }

  const activePreviewUrl = removePortrait
    ? null
    : previewObjectUrl || editingDoctor?.portrait_url || null;

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F766E]">Admin / Doctors</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
            Doctors &amp; Medical Roster
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage consultants, resident medical officers, critical care specialists, OPD timings, and WebP portraits.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadDoctors()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#0F172A] hover:border-[#0F766E]"
          >
            <RefreshCw size={15} className={loading ? "animate-spin text-[#0F766E]" : "text-slate-500"} />
            Refresh
          </button>
          {canManage && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#115E59]"
            >
              <Plus size={16} />
              Add Doctor
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Active Doctors</span>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-teal-50 text-[#0F766E]">
              <Stethoscope size={18} />
            </span>
          </div>
          <p className="mt-2 text-3xl font-extrabold text-[#0F172A]">{kpis.totalActive}</p>
          <p className="mt-1 text-xs text-slate-500">Visible across public pages</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Consultants</span>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-sky-50 text-sky-700">
              <UserCheck size={18} />
            </span>
          </div>
          <p className="mt-2 text-3xl font-extrabold text-[#0F172A]">{kpis.consultants}</p>
          <p className="mt-1 text-xs text-slate-500">Specialist OPD consultants</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">RMOs &amp; Intensivists</span>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-[#0F172A]">
              <Users size={18} />
            </span>
          </div>
          <p className="mt-2 text-3xl font-extrabold text-[#0F172A]">{kpis.supportMedical}</p>
          <p className="mt-1 text-xs text-slate-500">24/7 ward &amp; critical care team</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Online Booking Enabled</span>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <CalendarCheck2 size={18} />
            </span>
          </div>
          <p className="mt-2 text-3xl font-extrabold text-[#0F172A]">{kpis.bookable}</p>
          <p className="mt-1 text-xs text-slate-500">Available in appointment picker</p>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-[#115E59]"
        >
          <span>{toast}</span>
          <button type="button" onClick={() => setToast("")} className="rounded-lg p-1 hover:bg-teal-100">
            <X size={15} />
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      {/* Filter Toolbar & Roster Table */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search name, qualification, specialty, or department..."
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:items-center">
            <select
              aria-label="Filter by team group"
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value as "all" | DoctorTeamGroup)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            >
              <option value="all">All Groups</option>
              <option value="consultant">Consultant Doctors</option>
              <option value="rmo">Resident Medical Officers</option>
              <option value="intensivist">Intensivist / Critical Care Team</option>
            </select>
            <select
              aria-label="Filter by department"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            >
              <option value="all">All Departments</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by visibility status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "hidden")}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Doctor</th>
                <th className="px-4 py-3">Specialty &amp; Qualification</th>
                <th className="px-4 py-3">Team &amp; Department</th>
                <th className="px-4 py-3">Online Booking</th>
                <th className="px-4 py-3">Status</th>
                {canManage && <th className="min-w-[210px] whitespace-nowrap px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && doctors.length === 0 ? (
                <tr>
                  <td colSpan={canManage ? 6 : 5} className="px-4 py-12 text-center text-slate-500">
                    <Loader2 size={20} className="mx-auto mb-2 animate-spin text-[#0F766E]" />
                    Loading hospital doctors roster...
                  </td>
                </tr>
              ) : filteredDoctors.length === 0 ? (
                <tr>
                  <td colSpan={canManage ? 6 : 5} className="px-4 py-12 text-center text-slate-500">
                    No doctors match the current filters.
                  </td>
                </tr>
              ) : (
                filteredDoctors.map((doc) => {
                  const dept = departmentMap.get(doc.department_id);
                  const isProtectedArchive = doc.id === "dr-sumit-kumar";
                  const linkedBookings = bookingsCounts[doc.id] ?? 0;
                  const linkedBlogs = blogsCounts[doc.id] ?? 0;
                  const hasLinks = linkedBookings > 0 || linkedBlogs > 0;
                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-teal-50">
                            {doc.portrait_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={doc.portrait_url}
                                alt={doc.full_name}
                                className="h-full w-full object-cover object-top"
                              />
                            ) : (
                              <div className="grid h-full w-full place-items-center text-xs font-bold text-[#0F766E]">
                                {getDoctorInitials(doc.full_name)}
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-[#0F172A]">{doc.full_name}</p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                              {doc.role_badge && (
                                <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-[#0F766E]">
                                  {doc.role_badge}
                                </span>
                              )}
                              {isProtectedArchive && (
                                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                  Archived Record
                                </span>
                              )}
                              <span className="text-xs text-slate-400">#{doc.display_order}</span>
                            </div>
                            {isProtectedArchive && (
                              <p className="mt-1 text-[11px] font-medium text-amber-800">
                                Archived legacy record — protected until hospital confirmation
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0F172A]">{doc.specialty_label}</p>
                        <p className="mt-0.5 text-xs text-slate-600">{doc.qualifications}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-[#0F172A]">
                          {TEAM_GROUP_BADGES[doc.team_group] || "Consultant"}
                        </span>
                        <p className="mt-1 text-xs text-slate-600">{dept?.name || doc.department_id}</p>
                      </td>
                      <td className="px-4 py-3">
                        {doc.online_booking_enabled ? (
                          <span className="inline-flex rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-[#0F766E]">
                            Bookable
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                            Contact Only
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {doc.is_active ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                            Hidden
                          </span>
                        )}
                      </td>
                      {canManage && (
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex flex-nowrap items-center justify-end gap-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              disabled={isProtectedArchive}
                              title={
                                isProtectedArchive
                                  ? "Archived legacy record — protected until hospital confirmation"
                                  : "Edit doctor profile"
                              }
                              onClick={() => openEditModal(doc)}
                              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#0F766E] hover:text-[#0F766E] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              <Pencil size={13} className="shrink-0" />
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={togglingId === doc.id || isProtectedArchive}
                              title={
                                isProtectedArchive
                                  ? "Archived legacy record — protected until hospital confirmation"
                                  : doc.is_active
                                    ? "Hide from public website"
                                    : "Show on public website"
                              }
                              onClick={() => void handleQuickVisibilityToggle(doc)}
                              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0F766E] hover:text-[#0F766E] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              {togglingId === doc.id ? (
                                <Loader2 size={13} className="shrink-0 animate-spin" />
                              ) : doc.is_active ? (
                                <EyeOff size={13} className="shrink-0" />
                              ) : (
                                <Eye size={13} className="shrink-0" />
                              )}
                              {doc.is_active ? "Hide" : "Show"}
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${doc.full_name}`}
                              disabled={isProtectedArchive}
                              title={
                                isProtectedArchive
                                  ? "Archived legacy record — protected until hospital confirmation"
                                  : hasLinks
                                    ? `Linked to ${linkedBookings} booking(s) and ${linkedBlogs} blog(s)`
                                    : "Permanently delete doctor"
                              }
                              onClick={() => {
                                setDeleteError("");
                                setDeleteTarget(doc);
                              }}
                              className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-red-200 bg-white p-1.5 text-[#DC2626] hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Trash2 size={14} className="shrink-0" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
          <span>
            Showing {filteredDoctors.length} of {doctors.length} total doctor records
          </span>
          <span>Uploaded photos are automatically converted to 800×800 WebP</span>
        </div>
      </section>

      {/* Add / Edit Doctor Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setModalOpen(false);
          }}
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F766E]">
                  {editingDoctor ? "Edit Doctor Profile" : "Add Hospital Doctor"}
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#0F172A]">
                  {editingDoctor ? editingDoctor.full_name : "New Doctor Record"}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                {formError && (
                  <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[#DC2626]">
                    {formError}
                  </p>
                )}

                {editingDoctor && mediaEnabled ? (
                  <div className="grid gap-2">
                    <PortraitPicker key={editingDoctor.id} profile={editingDoctor.id} disabled={saving} onBusy={setPortraitBusy}
                      value={selectedPhoto ?? editingDoctor.portrait_url ?? ""}
                      change={url => { selectPhoto(url); setRemovePortrait(!url); }} />
                    {isActive && <p className="text-xs text-slate-600">Saving changes updates this active doctor’s public portrait.</p>}
                  </div>
                ) : (
                <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                      {activePreviewUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={activePreviewUrl}
                          alt="Doctor portrait preview"
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <div className="grid h-full w-full place-items-center bg-teal-50 text-xl font-bold text-[#0F766E]">
                          {getDoctorInitials(fullName || "DR")}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <p className="text-sm font-bold text-[#0F172A]">Doctor Portrait Photo</p>
                      <p className="text-xs text-slate-600">
                        PNG, JPEG or WebP up to 5 MiB
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#0F766E] hover:text-[#0F766E]">
                          <Upload size={14} />
                          {portraitFile ? "Change Photo" : editingDoctor?.portrait_url ? "Replace Photo" : "Upload Photo"}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="sr-only"
                            onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                          />
                        </label>
                        {(portraitFile || (editingDoctor?.portrait_url && !removePortrait)) && (
                          <button
                            type="button"
                            onClick={() => {
                              handleFileChange(null);
                              if (editingDoctor?.portrait_url) setRemovePortrait(true);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
                          >
                            <Trash2 size={13} />
                            Remove Photo
                          </button>
                        )}
                        {removePortrait && editingDoctor?.portrait_url && (
                          <button
                            type="button"
                            onClick={() => setRemovePortrait(false)}
                            className="text-xs font-semibold text-[#0F766E] hover:underline"
                          >
                            Keep existing photo
                          </button>
                        )}
                      </div>
                      {portraitFile && (
                        <p className="text-xs font-medium text-[#0F766E]">Selected: {portraitFile.name}</p>
                      )}
                    </div>
                  </div>
                </div>

                )}
                {/* Form Fields */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                      Full Name *
                    </label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Dr. Ananya Verma"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                      Qualifications *
                    </label>
                    <input
                      required
                      value={qualifications}
                      onChange={(e) => setQualifications(e.target.value)}
                      placeholder="e.g. MBBS, MD (General Medicine)"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                      Specialty Label *
                    </label>
                    <input
                      required
                      value={specialtyLabel}
                      onChange={(e) => setSpecialtyLabel(e.target.value)}
                      placeholder="e.g. General Medicine"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                      Department *
                    </label>
                    <select
                      required
                      value={departmentId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setDepartmentId(nextId);
                        const dept = departmentMap.get(nextId);
                        if (dept && !dept.is_bookable) {
                          setOnlineBookingEnabled(false);
                        }
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                    >
                      <option value="" disabled>
                        Select department
                      </option>
                      {departments.map((dept) => (
                        <option key={dept.id} value={dept.id} disabled={!dept.is_active}>
                          {dept.name}
                          {!dept.is_bookable ? " (Enquiry Only)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                      Team Group *
                    </label>
                    <select
                      required
                      value={teamGroup}
                      onChange={(e) => setTeamGroup(e.target.value as DoctorTeamGroup)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                    >
                      <option value="consultant">Consultant Doctors</option>
                      <option value="rmo">Resident Medical Officers</option>
                      <option value="intensivist">Intensivist / Critical Care Team</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                      Role Badge
                    </label>
                    <input
                      value={roleBadge}
                      onChange={(e) => setRoleBadge(e.target.value)}
                      placeholder="Optional (e.g. Director, Managing Director)"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                      OPD Schedule
                    </label>
                    <input
                      value={opdSchedule}
                      onChange={(e) => setOpdSchedule(e.target.value)}
                      placeholder="e.g. Mon – Sat: 10:00 AM – 2:00 PM"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                      Display Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={9999}
                      value={displayOrder}
                      onChange={(e) => setDisplayOrder(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                      Clinical Highlight
                    </label>
                    <input
                      value={highlight}
                      onChange={(e) => setHighlight(e.target.value)}
                      placeholder="Optional short focus note (e.g. Trauma, Arthroscopy & Joint Replacement)"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Toggles */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label
                    className={`flex items-start gap-3 rounded-xl border p-3.5 ${
                      selectedDept && !selectedDept.is_bookable
                        ? "border-slate-200 bg-slate-50 opacity-70"
                        : "cursor-pointer border-slate-200 bg-white hover:border-[#0F766E]/40"
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={Boolean(selectedDept && !selectedDept.is_bookable)}
                      checked={onlineBookingEnabled && Boolean(selectedDept?.is_bookable)}
                      onChange={(e) => setOnlineBookingEnabled(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E]"
                    />
                    <span className="text-xs">
                      <strong className="block text-sm text-[#0F172A]">Enable Online Appointment Booking</strong>
                      <span className="text-slate-500">
                        {selectedDept && !selectedDept.is_bookable
                          ? "Selected department is enquiry-only."
                          : "Allow patients to select this doctor in Book Appointment."}
                      </span>
                    </span>
                  </label>

                  <label
                    className={`flex items-start gap-3 rounded-xl border p-3.5 ${
                      isArchivedProtected
                        ? "border-amber-200 bg-amber-50/70"
                        : "cursor-pointer border-slate-200 bg-white hover:border-[#0F766E]/40"
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={isArchivedProtected}
                      checked={isArchivedProtected ? false : isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E]"
                    />
                    <span className="text-xs">
                      <strong className="block text-sm text-[#0F172A]">Visible on Public Website (Active)</strong>
                      <span className="text-slate-500">
                        {isArchivedProtected
                          ? "Archived record must remain hidden from public pages."
                          : "Show on /doctors, homepage carousel, and team counts."}
                      </span>
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-[#F8FAFC] px-6 py-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || portraitBusy}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#115E59] disabled:opacity-60"
                >
                  {saving && <Loader2 size={15} className="animate-spin" />}
                  {saving ? "Saving..." : editingDoctor ? "Save Changes" : "Add Doctor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) {
              setDeleteTarget(null);
              setDeleteError("");
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-[#DC2626]">
                <AlertTriangle size={20} />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A]">Delete Doctor Permanently?</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Removing <strong>{deleteTarget.full_name}</strong> permanently deletes their Supabase record.
                  Portrait files are retained for revision and backup review.
                </p>
              </div>
            </div>

            {((bookingsCounts[deleteTarget.id] ?? 0) > 0 || (blogsCounts[deleteTarget.id] ?? 0) > 0) && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-950">
                <strong>Linked records detected:</strong> This doctor has{" "}
                {bookingsCounts[deleteTarget.id] ?? 0} patient booking(s) and{" "}
                {blogsCounts[deleteTarget.id] ?? 0} blog article(s). Consider using <strong>Hide</strong> instead so
                historical clinical records stay intact.
              </div>
            )}

            {deleteError && (
              <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">
                {deleteError}
              </p>
            )}

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteError("");
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting && <Loader2 size={14} className="animate-spin" />}
                {deleting ? "Deleting..." : "Delete Permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
