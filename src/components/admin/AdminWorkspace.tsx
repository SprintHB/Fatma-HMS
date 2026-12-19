"use client";

import dynamic from "next/dynamic";
import { contactCategory } from "@/lib/contactEnquiries";
import { ivfLabel } from "@/lib/ivf";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  CalendarDays, ClipboardList, LayoutDashboard,
  Menu, ShieldCheck, BriefcaseBusiness, Newspaper, X,
} from "lucide-react";
import type { ActivityLog, PatientBooking, EnquiryMessage, CareerOpening, CareerApplication, HospitalEvent, BlogArticle, StaffUser, Role, Permission, Department, Doctor } from "@/types/adminSchema";

const CampaignEditor = dynamic(() => import("./CampaignEditor"));
const IvfEditor = dynamic(() => import("./IvfEditor"));

type Tab = "ayushman" | "ivf" | "dashboard" | "enquiries" | "access" | "bookings" | "announcements" | "blogs";
type Sub = "users" | "roles" | "career" | "applications" | "events";
type MutationField = {
  name: string;
  label: string;
  kind?: "text" | "email" | "password" | "number" | "date" | "datetime-local" | "textarea" | "json" | "checkbox" | "select";
  required?: boolean;
  options?: string[];
  optionLabels?: {value:string;label:string}[];
};

const nav: {id:Tab;label:string;icon:typeof LayoutDashboard}[] = [
  {id:"dashboard",label:"Dashboard",icon:LayoutDashboard},
  {id:"enquiries",label:"Enquiry Msg",icon:ClipboardList},
  {id:"access",label:"Access Management",icon:ShieldCheck},
  {id:"bookings",label:"Patient Bookings",icon:CalendarDays},
  {id:"announcements",label:"Announcements",icon:BriefcaseBusiness},
  {id:"ayushman",label:"Ayushman Bharat",icon:ClipboardList},
  {id:"ivf",label:"IVF & Fertility Care",icon:ClipboardList},
  {id:"blogs",label:"Blogs",icon:Newspaper},
];

const permissionForTab:Record<Tab,string>={ayushman:"users.manage",ivf:"cms.ivf",dashboard:"dashboard.view",enquiries:"enquiries.view",access:"users.manage",bookings:"bookings.view",announcements:"careers.manage",blogs:"blogs.manage"};

function canSeeTab(tab:Tab,permissions:string[]){
  if(tab==="access")return permissions.includes("users.manage")||permissions.includes("roles.manage");
  if(tab==="announcements")return permissions.includes("careers.manage")||permissions.includes("applications.view")||permissions.includes("events.manage");
  return permissions.includes(permissionForTab[tab]);
}

function defaultSub(tab:Tab,permissions:string[]):Sub{
  if(tab==="access")return permissions.includes("users.manage")?"users":"roles";
  if(tab==="announcements"){
    if(permissions.includes("careers.manage"))return "career";
    if(permissions.includes("applications.view"))return "applications";
    return "events";
  }
  return "users";
}

async function responseJson<T>(response:Response):Promise<T>{
  const result=await response.json();
  if(!response.ok)throw new Error(result.error||"Could not load admin data.");
  return result as T;
}

export default function AdminWorkspace({initialTab="dashboard", initialSub, permissions, staffName, roleName}:{initialTab?:string;initialSub?:string;permissions:string[];staffName:string;roleName:string}) {
  const requestedTab=(["dashboard","enquiries","access","bookings","announcements","blogs","ayushman","ivf"].includes(initialTab)?initialTab:"dashboard") as Tab;
  const selectedTab=canSeeTab(requestedTab,permissions)?requestedTab:nav.find(item=>canSeeTab(item.id,permissions))?.id??"dashboard";
  const requestedSub=(["users","roles","career","applications","events"].includes(initialSub ?? "")?initialSub:undefined) as Sub|undefined;
  const validSub=requestedSub==="users"?selectedTab==="access"&&permissions.includes("users.manage")
    :requestedSub==="roles"?selectedTab==="access"&&permissions.includes("roles.manage")
      :requestedSub==="career"?selectedTab==="announcements"&&permissions.includes("careers.manage")
        :requestedSub==="applications"?selectedTab==="announcements"&&permissions.includes("applications.view")
          :requestedSub==="events"?selectedTab==="announcements"&&permissions.includes("events.manage"):false;
  const [tab,setTab]=useState<Tab>(selectedTab);
  const [sub,setSub]=useState<Sub>(validSub&&requestedSub?requestedSub:defaultSub(selectedTab,permissions));
  const [open,setOpen]=useState(false);
  const [bookings,setBookings]=useState<PatientBooking[]>([]);
  const [departments,setDepartments]=useState<Department[]>([]);
  const [doctors,setDoctors]=useState<Doctor[]>([]);
  const [enquiries,setEnquiries]=useState<EnquiryMessage[]>([]);
  const [assignees,setAssignees]=useState<{id:string;full_name:string}[]>([]);
  const [staff,setStaff]=useState<StaffUser[]>([]);
  const [roles,setRoles]=useState<Role[]>([]);
  const [permissionCatalog,setPermissionCatalog]=useState<Permission[]>([]);
  const [careers,setCareers]=useState<CareerOpening[]>([]);
  const [events,setEvents]=useState<HospitalEvent[]>([]);
  const [applications,setApplications]=useState<CareerApplication[]>([]);
  const [blogs,setBlogs]=useState<BlogArticle[]>([]);
  const [search,setSearch]=useState("");
  const [stats,setStats]=useState<Record<string, number>|null>(null);
  const [recentActivity,setRecentActivity]=useState<ActivityLog[]>([]);
  const [signOutError,setSignOutError]=useState("");
  const [dataError,setDataError]=useState("");
  const [refreshVersion,setRefreshVersion]=useState(0);
  const visibleNav=nav.filter(item=>canSeeTab(item.id,permissions));

  useEffect(()=>{
    const loadTable=async()=>{
      setDataError("");
      try{
        if(tab==="dashboard"){
          const [bookingResponse,statsResponse]=await Promise.all([
            fetch("/api/admin?module=bookings&status=pending&pageSize=8"),
            fetch("/api/admin?module=dashboard"),
          ]);
          setBookings((await responseJson<{items:PatientBooking[]}>(bookingResponse)).items||[]);
          const dashboard=await responseJson<{stats:Record<string,number>;recentActivity:ActivityLog[]}>(statsResponse);
          setStats(dashboard.stats);
          setRecentActivity(dashboard.recentActivity||[]);
        }
        if(tab==="enquiries"){
          const enquiryRequest=fetch(`/api/admin?module=enquiries&search=${encodeURIComponent(search)}&pageSize=20`);
          const requests=permissions.includes("enquiries.manage")
            ?Promise.all([enquiryRequest,fetch("/api/admin?module=assignees")])
            :Promise.all([enquiryRequest]);
          const responses=await requests;
          const data=await responseJson<{items:EnquiryMessage[]}>(responses[0]);
          setEnquiries(data.items||[]);
          if(responses[1])setAssignees(await responseJson<{id:string;full_name:string}[]>(responses[1]));
        }
        if(tab==="access"&&sub==="users"){
          const [staffResponse,roleResponse]=await Promise.all([
            fetch(`/api/admin?module=staff&search=${encodeURIComponent(search)}`),fetch("/api/admin?module=staff_roles"),
          ]);
          const [staffData,roleData]=await Promise.all([
            responseJson<StaffUser[]>(staffResponse),responseJson<Role[]>(roleResponse),
          ]);
          setStaff(staffData);setRoles(roleData);
        }
        if(tab==="access"&&sub==="roles"){
          const [roleResponse,permissionResponse]=await Promise.all([
            fetch("/api/admin?module=roles"),fetch("/api/admin?module=permissions"),
          ]);
          const [roleData,permissionData]=await Promise.all([
            responseJson<Role[]>(roleResponse),responseJson<Permission[]>(permissionResponse),
          ]);
          setRoles(roleData);setPermissionCatalog(permissionData);
        }
        if(tab==="bookings"){
          const [bookingResponse,departmentResponse,doctorResponse]=await Promise.all([
            fetch(`/api/admin?module=bookings&search=${encodeURIComponent(search)}&pageSize=20`),
            fetch("/api/admin?module=departments"),fetch("/api/admin?module=doctors"),
          ]);
          const [bookingData,departmentData,doctorData]=await Promise.all([
            responseJson<{items:PatientBooking[]}>(bookingResponse),responseJson<Department[]>(departmentResponse),
            responseJson<Doctor[]>(doctorResponse),
          ]);
          setBookings(bookingData.items||[]);setDepartments(departmentData);setDoctors(doctorData);
        }
        if(tab==="announcements"&&sub==="career"){
          const data=await responseJson<{items:CareerOpening[]}>(await fetch(`/api/admin?module=careers&search=${encodeURIComponent(search)}&pageSize=20`));
          setCareers(data.items||[]);
        }
        if(tab==="announcements"&&sub==="applications"){
          const data=await responseJson<{items:CareerApplication[]}>(await fetch("/api/admin?module=career_applications&pageSize=20"));
          setApplications(data.items||[]);
        }
        if(tab==="announcements"&&sub==="events"){
          const data=await responseJson<{items:HospitalEvent[]}>(await fetch(`/api/admin?module=events&search=${encodeURIComponent(search)}&pageSize=20`));
          setEvents(data.items||[]);
        }
        if(tab==="blogs"){
          const data=await responseJson<{items:BlogArticle[]}>(await fetch(`/api/admin?module=blogs&search=${encodeURIComponent(search)}&pageSize=20`));
          setBlogs(data.items||[]);
        }
      }catch(error){
        setDataError(error instanceof Error?error.message:"Could not load admin data.");
      }
    };
    void loadTable();
  },[tab,sub,search,refreshVersion,permissions]);

  const navigate=(next:Tab)=>{
    setTab(next);setSub(defaultSub(next,permissions));setOpen(false);
    const url=new URL(window.location.href);url.searchParams.set("tab",next);url.searchParams.delete("sub");window.history.replaceState({}, "", url);
  };

  const title=nav.find(n=>n.id===tab)?.label||"Dashboard";
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      {open&&<button aria-label="Close menu" className="fixed inset-0 z-40 bg-slate-950/40 md:hidden" onClick={()=>setOpen(false)} />}
      <aside className={`${open?"translate-x-0":"-translate-x-full"} fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col bg-[#0b2423] text-white transition md:sticky md:top-0 md:h-screen md:w-[250px] md:translate-x-0`}>
        <div className="flex h-16 items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2 font-display font-extrabold"><span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-teal-800">FH</span><span>Fatma Hospital</span></Link>
          <button aria-label="Close" className="md:hidden" onClick={()=>setOpen(false)}><X size={20}/></button>
        </div>
        <nav className="mt-3 flex-1 space-y-1 px-3" aria-label="Admin navigation">
          {visibleNav.map(({id,label,icon:Icon})=>(
            <button key={id} onClick={()=>navigate(id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold ${tab===id?"bg-teal-700 text-white":"text-teal-50 hover:bg-white/10"}`}>
              <Icon size={18}/>{label}
            </button>
          ))}
        </nav>
        <div className="border-t border-white/10 p-3">
          <p className="px-3 py-2 text-xs text-teal-100">{staffName} · {roleName}</p>
          {signOutError&&<p role="alert" className="px-3 py-2 text-xs text-red-200">{signOutError}</p>}
          <button type="button" onClick={async()=>{const response=await fetch("/api/admin/signout",{method:"POST"});if(response.ok){window.location.assign("/admin/login");}else setSignOutError("Could not sign out. Please try again.");}} className="w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-teal-100 hover:bg-white/10">Sign out</button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-7">
          <button aria-label="Open menu" className="md:hidden" onClick={()=>setOpen(true)}><Menu size={22}/></button>
          <p className="text-sm font-bold text-slate-800">Fatma Hospital Administration</p>
          <span className="hidden text-xs text-slate-500 sm:inline">{staffName} · {roleName}</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 text-xs font-bold text-teal-800">FH</div>
        </header>
        <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">Website Operations</p><h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{title}</h1></div>
            {tab!=="dashboard"&&tab!=="ayushman"&&tab!=="ivf"&&<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search..." className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm sm:w-72"/>}
          </div>
          {dataError&&<p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{dataError}</p>}
          {tab==="dashboard"&&<Dashboard bookings={bookings} stats={stats} recentActivity={recentActivity}/>}
          {tab==="enquiries"&&permissions.includes("enquiries.view")&&<Enquiries items={enquiries} assignees={assignees} canManage={permissions.includes("enquiries.manage")} onSaved={()=>setRefreshVersion(v=>v+1)}/>}
          {tab==="access"&&(permissions.includes("users.manage")||permissions.includes("roles.manage"))&&<Access sub={sub} setSub={setSub} staff={staff} roles={roles} permissionCatalog={permissionCatalog} permissions={permissions} onSaved={()=>setRefreshVersion(v=>v+1)}/>}
          {tab==="bookings"&&<Bookings items={bookings} departments={departments} doctors={doctors} canCreate={permissions.includes("bookings.create")} canConfirm={permissions.includes("bookings.confirm")} canCancel={permissions.includes("bookings.cancel")} onSaved={()=>setRefreshVersion(v=>v+1)}/>}
          {tab==="announcements"&&<Announcements sub={sub} setSub={setSub} careers={careers} applications={applications} events={events} permissions={permissions} onSaved={()=>setRefreshVersion(v=>v+1)}/>}
          {tab==="ayushman"&&permissions.includes("users.manage")&&<CampaignEditor canPublish={permissions.includes("cms.publish")}/>}
          {tab==="ivf"&&permissions.includes("cms.ivf")&&<IvfEditor canPublish={permissions.includes("cms.publish")}/>}
          {tab==="blogs"&&<Blogs items={blogs} onSaved={()=>setRefreshVersion(v=>v+1)}/>}
        </main>
      </div>
    </div>
  );
}

function Dashboard({bookings,stats,recentActivity}:{bookings:PatientBooking[];stats:Record<string,number>|null;recentActivity:ActivityLog[]}){
  const cards=[
    ["Today's Bookings",stats?.todays_bookings ?? 0,"bookings"],["Pending Confirmations",stats?.pending_confirmations ?? bookings.length,"bookings"],["Unread Enquiries",stats?.unread_enquiries ?? 0,"enquiries"],
    ["Open Careers & Upcoming Events",stats?.open_careers_upcoming_events ?? 0,"announcements"],["Published Blogs",stats?.published_blogs ?? 0,"blogs"],
  ] as const;
  return <div className="space-y-5"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{cards.map(([label,value,target])=>(
    <Link key={label} href={`?tab=${target}`} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-300"><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-2 text-2xl font-extrabold text-slate-900">{value}</p></Link>
  ))}</div><div className="grid gap-5 lg:grid-cols-2"><section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-display font-bold">Pending Patient Bookings</h2><QuickBookings items={bookings}/></section><section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-display font-bold">Recent Activity Log</h2><div className="mt-4 divide-y divide-slate-100">{recentActivity.length?recentActivity.map(item=><p key={item.id} className="py-3 text-sm"><strong>{item.action}</strong><span className="ml-2 text-slate-500">{item.module} · {item.actor_id}</span></p>):<p className="py-3 text-sm text-slate-500">No recent activity.</p>}</div></section></div></div>;
}

function QuickBookings({items}:{items:PatientBooking[]}){
  return <div className="mt-4 divide-y divide-slate-100">{items.length?items.slice(0,8).map(b=><div key={b.id} className="flex items-center justify-between gap-3 py-3"><div><p className="text-sm font-bold">{b.patient_name}</p><p className="text-xs text-slate-500">{b.booking_ref} · {b.preferred_date}</p></div><span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-bold text-amber-800">{b.status}</span></div>):<p className="py-5 text-sm text-slate-500">No pending bookings.</p>}</div>;
}

function Enquiries({items,assignees,canManage,onSaved}:{items:EnquiryMessage[];assignees:{id:string;full_name:string}[];canManage:boolean;onSaved:()=>void}){
  return <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><Table headers={canManage?["Reference","Name","Phone","Type","Status","Update"]:["Reference","Name","Phone","Type","Status"]} rows={items.map(e=>[e.reference_code,e.sender_name,e.sender_phone,e.enquiry_type==="callback" && e.message===ivfLabel ? ivfLabel : e.enquiry_type==="callback" && e.message?.startsWith("Ayushman Bharat") ? e.message : contactCategory(e.message?.split("\n",1)[0] ?? "")?.label ?? e.enquiry_type,e.status,...(canManage?[<MutationForm key={e.id} action="enquiry.update" fixed={{id:e.id}} fields={[
    {name:"status",label:"Status",kind:"select",options:["new","in_progress","resolved","spam"]},
    {name:"assigned_to_staff_id",label:"Assigned staff",kind:"select",options:["",...assignees.map(staff=>staff.id)],optionLabels:[{value:"",label:"Unassigned"},...assignees.map(staff=>({value:staff.id,label:staff.full_name}))]},
    {name:"internal_notes",label:"Internal notes",kind:"textarea"},
  ]} initial={{status:e.status,assigned_to_staff_id:e.assigned_to_staff_id??"",internal_notes:e.internal_notes}} onSaved={onSaved}/>]:[])])}/></div>;
}

function Bookings({items,departments,doctors,canCreate,canConfirm,canCancel,onSaved}:{items:PatientBooking[];departments:Department[];doctors:Doctor[];canCreate:boolean;canConfirm:boolean;canCancel:boolean;onSaved:()=>void}){
  const allowedStatuses=[...(canConfirm?["pending","confirmed","rescheduled","completed","no_show"]:[]),...(canCancel?["cancelled"]:[])];
  return <div className="space-y-4">{canCreate&&<MutationForm action="booking.create" fields={[
    {name:"patient_name",label:"Patient name",required:true},{name:"patient_phone",label:"Phone",required:true},
    {name:"patient_email",label:"Email",kind:"email"},{name:"patient_age",label:"Age",kind:"number"},
    {name:"patient_gender",label:"Gender"},{name:"department_id",label:"Department",kind:"select",required:true,options:departments.map(d=>d.id),optionLabels:departments.map(d=>({value:d.id,label:d.name}))},
    {name:"doctor_id",label:"Doctor",kind:"select",required:true,options:doctors.map(d=>d.id),optionLabels:doctors.map(d=>({value:d.id,label:d.full_name}))},
    {name:"preferred_date",label:"Preferred date",kind:"date",required:true},{name:"preferred_slot",label:"Preferred time",required:true},
    {name:"patient_notes",label:"Patient notes",kind:"textarea"},
  ]} onSaved={onSaved} submitLabel="Create desk booking"/>}
  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><Table headers={allowedStatuses.length?["Reference","Patient","Phone","Date","Source","Status","Update"]:["Reference","Patient","Phone","Date","Source","Status"]} rows={items.map(b=>[b.booking_ref,b.patient_name,b.patient_phone,b.preferred_date,b.booking_source,b.status,...(allowedStatuses.length?[<MutationForm key={b.id} action="booking.update" fixed={{id:b.id,revision:b.updated_revision ?? 0}} fields={[
    {name:"status",label:"Status",kind:"select",options:allowedStatuses},
    {name:"confirmed_date",label:"Confirmed date",kind:"date"},
    {name:"confirmed_slot",label:"Confirmed time",kind:"text"},
    {name:"staff_remarks",label:"Staff notes",kind:"text"},
  ]} initial={{status:allowedStatuses.includes(b.status)?b.status:allowedStatuses[0],confirmed_date:b.confirmed_date ?? "",confirmed_slot:b.confirmed_slot ?? "",staff_remarks:b.staff_remarks}} onSaved={onSaved}/>]:[])])}/></div></div>;
}

function Access({sub,setSub,staff,roles,permissionCatalog,permissions,onSaved}:{sub:Sub;setSub:(v:Sub)=>void;staff:StaffUser[];roles:Role[];permissionCatalog:Permission[];permissions:string[];onSaved:()=>void}){
  return <div><div className="mb-4 flex gap-2">{permissions.includes("users.manage")&&<button onClick={()=>setSub("users")} className={sub==="users"?"rounded-lg bg-teal-800 px-4 py-2 text-sm font-bold text-white":"rounded-lg bg-white px-4 py-2 text-sm font-bold text-slate-700"}>Staff &amp; User Directory</button>}{permissions.includes("roles.manage")&&<button onClick={()=>setSub("roles")} className={sub==="roles"?"rounded-lg bg-teal-800 px-4 py-2 text-sm font-bold text-white":"rounded-lg bg-white px-4 py-2 text-sm font-bold text-slate-700"}>Roles &amp; Permissions</button>}</div>{sub==="users"&&permissions.includes("users.manage")?(
    <div className="space-y-4">
      <MutationForm action="staff.create" fields={[
        {name:"email",label:"Email",kind:"email",required:true},{name:"password",label:"Temporary password",kind:"password",required:true},
        {name:"full_name",label:"Full name",required:true},{name:"staff_code",label:"Staff code",required:true},
        {name:"phone",label:"Phone",required:true},{name:"designation",label:"Designation",required:true},
        {name:"role_id",label:"Role ID",required:true},
      ]} onSaved={onSaved} submitLabel="Create staff account"/>
      {roles.length>0&&<div className="rounded-xl border border-slate-200 bg-white p-4"><p className="mb-2 text-xs font-bold uppercase text-slate-500">Available role IDs</p><div className="flex flex-wrap gap-2">{roles.map(role=><span key={role.id} className="rounded bg-slate-100 px-2 py-1 text-xs">{role.name}: {role.id}</span>)}</div></div>}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><Table headers={["Code","Name","Email","Phone","Role","Active","Access"]} rows={staff.map(s=>[s.staff_code,s.full_name,s.email,s.phone,s.role_id,s.is_active?"Active":"Inactive",<div key={s.id} className="space-y-2"><MutationForm action="staff.active" fixed={{id:s.id}} fields={[{name:"is_active",label:"Active account",kind:"checkbox"}]} initial={{is_active:s.is_active} } onSaved={onSaved} submitLabel="Update"/><MutationForm action="staff.password" fixed={{id:s.id}} fields={[{name:"password",label:"New password",kind:"password",required:true}]} onSaved={onSaved} submitLabel="Reset password"/></div>])}/></div>
    </div>
  ):sub==="roles"&&permissions.includes("roles.manage")?(
    <div className="space-y-4">
      <MutationForm action="role.upsert" fields={[
        {name:"id",label:"Existing role ID (leave blank to create)"},{name:"slug",label:"Role slug",required:true},{name:"name",label:"Role name",required:true},
        {name:"description",label:"Description",kind:"textarea"},
        {name:"permission_ids",label:"Permission IDs (JSON array)",kind:"json"},
      ]} onSaved={onSaved} submitLabel="Save role"/>
      <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="mb-2 text-xs font-bold uppercase text-slate-500">Permission IDs for role editing</p><div className="grid gap-2 sm:grid-cols-2">{permissionCatalog.map(permission=><p key={permission.id} className="break-all text-xs"><strong>{permission.code}</strong> · {permission.id}</p>)}</div></div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{roles.map(r=><article key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="font-bold">{r.name}</h3><p className="mt-1 text-xs text-slate-500">{r.description}</p><span className="mt-3 inline-block rounded-full bg-slate-100 px-2 py-1 text-xs">{r.slug}</span><p className="mt-2 break-all text-[10px] text-slate-400">{r.id}</p><MutationForm action="role.delete" fixed={{id:r.id}} fields={[]} onSaved={onSaved} submitLabel="Delete role" confirmMessage="Delete this role? System roles and roles assigned to staff are protected."/></article>)}</div>
    </div>
  ):<p className="rounded-xl bg-white p-6 text-sm text-slate-500">No access to this section.</p>}</div>;
}

function Announcements({sub,setSub,careers,applications,events,permissions,onSaved}:{sub:Sub;setSub:(v:Sub)=>void;careers:CareerOpening[];applications:CareerApplication[];events:HospitalEvent[];permissions:string[];onSaved:()=>void}){
  return <div><div className="mb-4 flex gap-2">{permissions.includes("careers.manage")&&<button onClick={()=>setSub("career")} className={sub==="career"?"rounded-lg bg-teal-800 px-4 py-2 text-sm font-bold text-white":"rounded-lg bg-white px-4 py-2 text-sm font-bold text-slate-700"}>Career</button>}{permissions.includes("applications.view")&&<button onClick={()=>setSub("applications")} className={sub==="applications"?"rounded-lg bg-teal-800 px-4 py-2 text-sm font-bold text-white":"rounded-lg bg-white px-4 py-2 text-sm font-bold text-slate-700"}>Applications</button>}{permissions.includes("events.manage")&&<button onClick={()=>setSub("events")} className={sub==="events"?"rounded-lg bg-teal-800 px-4 py-2 text-sm font-bold text-white":"rounded-lg bg-white px-4 py-2 text-sm font-bold text-slate-700"}>Events</button>}</div>{sub==="career"&&permissions.includes("careers.manage")?(
    <div className="space-y-4"><MutationForm action="career.upsert" fields={[
      {name:"id",label:"Opening ID",required:true},{name:"slug",label:"Slug",required:true},{name:"title",label:"Title",required:true},
      {name:"category",label:"Category",required:true},{name:"department_name",label:"Department",required:true},
      {name:"qualification",label:"Qualification",required:true},{name:"experience_range",label:"Experience",required:true},
      {name:"shift_type",label:"Shift",required:true},{name:"location",label:"Location",required:true},
      {name:"summary",label:"Summary",kind:"textarea",required:true},{name:"responsibilities",label:"Responsibilities (JSON array)",kind:"json"},
      {name:"status",label:"Status",kind:"select",options:["draft","open","closed"]},
    ]} onSaved={onSaved} submitLabel="Save opening"/>
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><Table headers={["Title","Category","Department","Status","Delete"]} rows={careers.map(c=>[c.title,c.category,c.department_name,c.status,<MutationForm key={c.id} action="career.delete" fixed={{id:c.id}} fields={[]} onSaved={onSaved} submitLabel="Delete" confirmMessage="Delete this opening? Existing applications prevent deletion."/>])}/></div></div>
  ):sub==="applications"&&permissions.includes("applications.view")?(
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><Table headers={["Reference","Applicant","Email","Current role","Status","Review"]} rows={applications.map(a=>[a.application_ref,a.applicant_name,a.applicant_email,a.current_role,a.status,<MutationForm key={a.id} action="career_application.update" fixed={{id:a.id}} fields={[
      {name:"status",label:"Status",kind:"select",options:["received","shortlisted","interviewed","hired","rejected"]},
      {name:"hr_notes",label:"HR notes",kind:"textarea"},
    ]} initial={{status:a.status,hr_notes:a.hr_notes}} onSaved={onSaved} submitLabel="Save review"/>])}/></div>
  ):sub==="events"&&permissions.includes("events.manage")?(
    <div className="space-y-4"><MutationForm action="event.upsert" fields={[
      {name:"id",label:"Event ID",required:true},{name:"slug",label:"Slug",required:true},{name:"title",label:"Title",required:true},
      {name:"event_type",label:"Type",kind:"select",options:["health_camp","eye_camp","awareness","announcement","award"]},
      {name:"summary",label:"Summary",kind:"textarea",required:true},{name:"description",label:"Description",kind:"textarea",required:true},
      {name:"venue",label:"Venue"},{name:"starts_at",label:"Starts",kind:"datetime-local",required:true},
      {name:"ends_at",label:"Ends",kind:"datetime-local",required:true},{name:"banner_image_url",label:"Banner URL"},
      {name:"status",label:"Status",kind:"select",options:["draft","published","completed","archived"]},
    ]} onSaved={onSaved} submitLabel="Save event"/>
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><Table headers={["Title","Type","Venue","Status","Delete"]} rows={events.map(e=>[e.title,e.event_type,e.venue,e.status,<MutationForm key={e.id} action="event.delete" fixed={{id:e.id}} fields={[]} onSaved={onSaved} submitLabel="Delete" confirmMessage="Delete this event?"/>])}/></div></div>
  ):<p className="rounded-xl bg-white p-6 text-sm text-slate-500">No access to this section.</p>}</div>;
}

function Blogs({items,onSaved}:{items:BlogArticle[];onSaved:()=>void}){
  return <div className="space-y-4"><MutationForm action="blog.upsert" fields={[
    {name:"id",label:"Blog ID",required:true},{name:"slug",label:"Slug",required:true},{name:"title",label:"Title",required:true},
    {name:"category",label:"Category",required:true},{name:"summary",label:"Summary",kind:"textarea",required:true},
    {name:"read_time",label:"Read time",required:true},{name:"cover_image_url",label:"Cover image URL",required:true},
    {name:"author_doctor_id",label:"Author doctor ID",required:true},{name:"key_takeaways",label:"Key takeaways (JSON array)",kind:"json"},
    {name:"content_sections",label:"Content sections (JSON array)",kind:"json"},
    {name:"status",label:"Status",kind:"select",options:["draft","scheduled","published","archived"]},
  ]} onSaved={onSaved} submitLabel="Save blog"/>
  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><Table headers={["Title","Slug","Category","Status","Delete"]} rows={items.map(b=>[b.title,b.slug,b.category,b.status,<MutationForm key={b.id} action="blog.delete" fixed={{id:b.id}} fields={[]} onSaved={onSaved} submitLabel="Delete" confirmMessage="Delete this blog?"/>])}/></div></div>;
}

function Table({headers,rows}:{headers:string[];rows:ReactNode[][]}){
  return <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="border-b border-slate-200 bg-slate-50"><tr>{headers.map(h=><th key={h} className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j} className="px-4 py-3 text-slate-700">{cell??""}</td>)}</tr>)}</tbody></table>{rows.length===0&&<p className="p-8 text-center text-sm text-slate-500">No records found.</p>}</div>;
}

function MutationForm({action,fields,fixed={},initial={},onSaved,submitLabel="Save",confirmMessage}:{
  action:string;fields:MutationField[];fixed?:Record<string,unknown>;initial?:Record<string,unknown>;onSaved:()=>void;submitLabel?:string;confirmMessage?:string;
}){
  const [error,setError]=useState("");
  const [pending,setPending]=useState(false);
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setError("");setPending(true);
    if(confirmMessage&&!window.confirm(confirmMessage)){setPending(false);return;}
    const formElement=event.currentTarget;
    const form=new FormData(formElement);
    const payload:Record<string,unknown>={action,...fixed};
    try{
      for(const field of fields){
        const element=event.currentTarget.elements.namedItem(field.name);
        if(field.kind==="checkbox")payload[field.name]=form.has(field.name);
        else if(field.kind==="json"){
          const value=String(form.get(field.name)||"[]");
          payload[field.name]=JSON.parse(value);
        }else if(field.kind==="number"){
          const value=String(form.get(field.name)||"").trim();
          payload[field.name]=value?Number(value):null;
        }
        else{
          const value=String(form.get(field.name)||"").trim();
          payload[field.name]=field.kind==="datetime-local"&&value?new Date(value).toISOString():value;
        }
        if(element instanceof HTMLInputElement&&field.required&&!element.value.trim()){
          setError(`${field.label} is required.`);setPending(false);return;
        }
      }
      const response=await fetch("/api/admin",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Could not save this change.");
      onSaved();
      formElement.reset();
    }catch(cause){
      setError(cause instanceof Error?cause.message:"Could not save this change.");
    }finally{setPending(false);}
  }
  return <form onSubmit={submit} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
    {fields.map(field=><label key={field.name} className="grid gap-1 text-xs font-semibold text-slate-600">
      {field.label}
      {field.kind==="textarea"||field.kind==="json"
        ?<textarea name={field.name} required={field.required} defaultValue={initial[field.name]===undefined?"":field.kind==="json"?JSON.stringify(initial[field.name]):String(initial[field.name])} rows={field.kind==="json"?4:2} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900"/>
        :field.kind==="checkbox"
          ?<input name={field.name} type="checkbox" defaultChecked={Boolean(initial[field.name])} className="h-4 w-4 accent-teal-700"/>
          :field.kind==="select"
            ?<select name={field.name} required={field.required} defaultValue={String(initial[field.name]??field.options?.[0]??"")} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900">{(field.optionLabels??field.options?.map(option=>({value:option,label:option})))?.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select>
            :<input name={field.name} type={field.kind??"text"} required={field.required} defaultValue={String(initial[field.name]??"")} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900"/>}
    </label>)}
    {error&&<p role="alert" className="text-sm text-red-700 sm:col-span-2 lg:col-span-3">{error}</p>}
    <button disabled={pending} className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{pending?"Saving...":submitLabel}</button>
  </form>;
}
