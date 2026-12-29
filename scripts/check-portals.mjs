import {checkAnnouncements} from "./check-announcements.mjs";
import {checkRequests} from "./check-requests.mjs";
import assert from "node:assert/strict";
import {spawn,execFileSync} from "node:child_process";
import {portalFixture} from "./portal-fixture.mjs";
import {cpSync, mkdirSync, symlinkSync, writeFileSync, mkdtempSync,rmSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createRequire} from "node:module";
import {DatabaseSync} from "node:sqlite";
import {randomBytes} from "node:crypto";
import {createServer} from "node:net";
import {once} from "node:events";
const require=createRequire(import.meta.url);
const fixture=await portalFixture();
const root=mkdtempSync(join(process.platform==="win32"?process.cwd():tmpdir(),".fatma-test-"));
const env={...process.env,WHATSAPP_PROVIDER:"click-to-chat",ENABLE_LOCAL_OTP_DEMO:"true",...fixture.env,HMS_ISOLATED_TEST:"1", HMS_DATABASE:"sqlite",HMS_DIR:join(root,".hms"),NEXT_TELEMETRY_DISABLED:"1",NODE_ENV:"production"};
let server,db;
try {
 // Next inlines public URLs at build time. Build outside the checkout with loopback settings.
 for(const file of ["src","next.config.mjs","tsconfig.json","global.d.ts","package.json","postcss.config.js","tailwind.config.ts"])
  cpSync(file,join(root,file),{recursive:true});
 for(const dir of ["node_modules","public"])symlinkSync(join(process.cwd(),dir),join(root,dir),process.platform==="win32"?"junction":"dir");
 // Exercise the existing SQLite CMS form separately from the Supabase /admin workspace.
 const legacyDir=join(root,"src/app/legacy-admin");
 mkdirSync(legacyDir);
 writeFileSync(join(legacyDir,"page.tsx"),`
 import Portal from "@/components/Portal";
 export default async function TestAdmin({searchParams}:{searchParams:Promise<Record<string,string>>}) {
   return <Portal area="admin" query={await searchParams}/>;
 }`);
 const legacyStaff=join(root,"src/app/legacy-staff");
 mkdirSync(legacyStaff);
 writeFileSync(join(legacyStaff,"page.tsx"),`import Portal from "@/components/Portal";
 export default async function TestStaff({searchParams}:{searchParams:Promise<Record<string,string>>}) {
   return <Portal area="staff" query={await searchParams}/>;
 }`);
 execFileSync(process.execPath,[require.resolve("next/dist/bin/next"),"build"],{cwd:root,env,stdio:"inherit"});
const setup=execFileSync(process.execPath,["scripts/setup-admin.mjs"],{env,encoding:"utf8"});
const password=setup.match(/password (\S+)/)[1];
const pass=randomBytes(18).toString("hex");
const socket=createServer().listen(0,"127.0.0.1");
await once(socket,"listening");
const port=socket.address().port;
socket.close();
const origin="http://127.0.0.1:"+port;
server=spawn(process.execPath,[require.resolve("next/dist/bin/next"),"start","-H","127.0.0.1","-p",String(port)],{cwd:root,env,stdio:"inherit"});
async function post(fields,cookie="",expected="Saved"){
 const body=new FormData();
 for(const [key,value] of Object.entries(fields))body.set(key,value);
 const res=await fetch(origin+"/api/portal",{headers:{origin,cookie},method:"POST",body,redirect:"manual"});
 assert.equal(res.status,303,fields.action);
 const message=new URL(res.headers.get("location")).searchParams.get("message")||"";
 assert.ok(message.startsWith(expected),fields.action+": "+message);
 if(fields.action==="login" && fields.area==="patient" && !message){
  const target=new URL(res.headers.get("location"));
  assert.equal(target.pathname,"/patient");
  assert.equal(target.searchParams.get("tab"),"reports");
 }
 return res.headers.get("set-cookie")?.split(";")[0];
}
async function page(path,cookie=""){
 const res=await fetch(origin+path,{headers:{cookie}});
 assert.equal(res.status,200,path);
 // Server-rendered suspense boundaries can appear after the first Flight script.
 return (await res.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
}
 for(let i=0;i<80;i++){
  try{await fetch(origin+"/admin");break}catch{await new Promise(r=>setTimeout(r,200))}
 }
 const legacyPortrait="/images/assets/doctor/dr_rajeev_kumar.png";
 const portraitResponse=await fetch(origin+legacyPortrait);
 assert.equal(portraitResponse.status,200);
 assert.equal(portraitResponse.headers.get("content-type"),"image/jpeg");
 assert.equal(portraitResponse.headers.get("x-content-type-options"),"nosniff");
 const legacyBytes=readFileSync("public"+legacyPortrait);
 assert.equal(legacyBytes.subarray(0,3).toString("hex"),"ffd8ff");
 assert.ok(Buffer.from(await portraitResponse.arrayBuffer()).equals(legacyBytes));
 console.log("Legacy portrait JPEG MIME and byte preservation passed");
 db=new DatabaseSync(join(env.HMS_DIR,"hospital.sqlite"));
 if(process.env.FH_EMERGENCY) {
  const {checkEmergencyPortal}=await import("./check-emergency.mjs");
  await checkEmergencyPortal(origin,fixture);
 }
 // The intake compares dates in India. UTC tomorrow can already be today in Kolkata.
 const tomorrow=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(Date.now()+86400000);
 const slot={date:tomorrow,time:"Morning · 9 am – 12 pm"};
 const appointment={source:"Appointment",name:"Test enquiry",phone:"+91 9000000000",language:"hi",problem:"परीक्षण",submission:crypto.randomUUID(),department:"nephrology",doctor:"dr-manoj-gupta",consent:"on",...slot};
 async function submit(fields,expected,requestOrigin=origin,expectedWrites=Number(expected===201)){
  const body=new FormData();
  for(const [key,value] of Object.entries(fields))body.set(key,value);
  if(!body.has("idempotency_key"))body.set("idempotency_key",fields.submission||crypto.randomUUID());
  const before=fixture.writes.length;
  const res=await fetch(origin+"/api/enquiry",{method:"POST",headers:{origin:requestOrigin},body});
  const result=await res.json();
  assert.equal(res.status,expected,result.error);
  assert.equal(fixture.writes.length,before+expectedWrites);
  if(expected!==201)assert.ok(result.error&&!result.id);
  return result;
 }
 for(const field of ["name","phone","department","doctor","date","time","problem","consent"]){
  const incomplete={...appointment};
  delete incomplete[field];
  await submit(incomplete,400);
 }
 await submit({...appointment,date:"2027-02-30"},400);
 await submit(appointment,403,"https://example.invalid");
 const booking=await submit(appointment,201);
 const saved=fixture.writes.at(-1);
 const writesBeforeRetry=fixture.writes.length;
 const repeated=await submit(appointment,201,origin,0);
 assert.equal(repeated.id,booking.id);
 assert.equal(fixture.writes.length,writesBeforeRetry);
 assert.equal(saved.pathname,"/rest/v1/patient_bookings");
 assert.match(booking.id,/^FH-OPD-[A-F0-9]{8}$/);
 assert.equal(saved.body.booking_ref,booking.id);
 assert.equal(saved.body.department_id,appointment.department);
 assert.equal(saved.body.doctor_id,appointment.doctor);
 assert.equal(saved.body.preferred_date,slot.date);
 assert.equal(saved.body.preferred_slot,slot.time);
 assert.equal(saved.body.status,"pending");
 assert.equal(saved.body.booking_source,"website");
 assert.equal(saved.body.idempotency_key,appointment.submission);
 assert.ok(saved.body.patient_id);
 assert.equal(saved.body.phone_normalized,"9000000000");
 assert.ok(saved.body.dpdp_consent&&saved.body.consent_at);
 const activeConflictKey=crypto.randomUUID();
 const activeConflict=await submit({...appointment,submission:activeConflictKey,idempotency_key:activeConflictKey},409,origin,0);
 assert.equal(activeConflict.error,"An active booking request already exists for this doctor and date.");
 for(const patch of [{problem:" "},{problem:"x".repeat(1001)},{date:"2000-01-01"},{time:"bad"},{doctor:"fake"}])await submit({...appointment,...patch},400);
 const context={...appointment,context:"selected",date:"",time:"",submission:crypto.randomUUID()};
 await submit(context,201);
 assert.equal(fixture.writes.at(-1).body.preferred_date,null);
 const lab={...appointment,source:"LabReport",date:"2000-01-01",department:"test:sugar",doctor:"",submission:crypto.randomUUID()};
 await submit({...lab,date:slot.date},400);
 delete lab.problem;
 await submit({...lab,other:"conflict"},400);
 for(const other of ["   ","x".repeat(151)])await submit({...lab,department:"other",other},400);
 await submit(lab,201);
 assert.ok(!("patient_notes" in fixture.writes.at(-1).body));
 assert.equal(fixture.writes.at(-1).pathname,"/rest/v1/lab_report_requests");
 assert.equal(fixture.writes.at(-1).body.patient_phone,"9000000000");
 fixture.failInsert=true;
 const unavailable={...appointment,submission:crypto.randomUUID()};
 unavailable.idempotency_key=unavailable.submission;
 await submit(unavailable,503,origin,0);
 fixture.failInsert=false;
 // Verify the submitted synthetic rows through the authenticated report endpoints.
 {
  const previous=fixture.permissions;
  const cookie=await fixture.login();
  const report=path=>fetch(origin+"/api/admin/reports/"+path,{headers:{cookie}});
  fixture.permissions=[];
  assert.equal((await report("footfall")).status,403);
  assert.equal((await report("export?format=xlsx")).status,403);
  fixture.permissions=["bookings.view","labs.view"];
  for(const preset of ["today","7d","month","custom&from=2000-01-01&to=2000-01-02"]){
   const response=await report("footfall?preset="+preset);
   assert.equal(response.status,200);
   assert.match(response.headers.get("cache-control"),/no-store/);
   const data=await response.json();
   const expected=fixture.requests.filter(row=>{
    const day=new Date(Date.parse(row.created_at)+19800000).toISOString().slice(0,10);
    return day>=data.filters.from && day<=data.filters.to;
   });
   assert.equal(data.summary.totalFootfall,expected.length);
   assert.equal(data.summary.labsTotal,expected.filter(r=>r.path.endsWith("lab_report_requests")).length);
   assert.equal(data.dailyBreakdown.reduce((n,row)=>n+row.total,0),expected.length);
  }
  fixture.permissions=["labs.view"];
  const scoped=await (await report("footfall?preset=all")).json();
  assert.deepEqual(scoped.allowedDatasets,["labs"]);
  assert.equal(scoped.summary.bookingsTotal,0);
  assert.equal(scoped.summary.labsTotal,1);
  for(const format of ["xlsx","pdf"]){
   const response=await report("export?preset=all&format="+format);
   assert.equal(response.status,200);
   assert.match(response.headers.get("cache-control"),/no-store/);
   const bytes=Buffer.from(await response.arrayBuffer());
   if(format==="xlsx"){
    const book=await new (require("exceljs").Workbook)().xlsx.load(bytes);
    assert.equal(book.worksheets[0].getCell("B9").value,1);
   }else assert.equal(bytes.subarray(0,4).toString(),"%PDF");
  }
  assert.deepEqual(fixture.exportFormats,["xlsx","pdf"]);
  fixture.permissions=previous;
  console.log("Authenticated footfall periods, scoped totals and audited XLSX/PDF exports passed");
 }
 await checkRequests(origin,fixture);
 await checkAnnouncements(origin,fixture);
 const labDuplicateKey=crypto.randomUUID();
 await submit({...lab,submission:labDuplicateKey,idempotency_key:labDuplicateKey},201);
 assert.equal(fixture.writes.at(-1).body.is_possible_duplicate,true);
 assert.ok(fixture.writes.at(-1).body.duplicate_of_id);
 const application={source:"CareerApplication",name:"Test applicant",phone:"9000000000",resume:"https://example.invalid/cv"};
 await submit({...application,opening:"closed"},409);
 assert.match((await submit({...application,opening:"fixture-open"},201)).id,/^FH-HR-/);
 assert.equal(fixture.writes.at(-1).body.resume_url,application.resume);
 assert.match((await submit({...application,source:"TalentPool"},201)).id,/^FH-TP-/);
 const partner=consent=>fetch(origin+"/api/partner-enquiry",{
   method:"POST",headers:{origin,"content-type":"application/json"},
   body:JSON.stringify({institute_name:"Fixture College",contact_person_name:"Test Contact",
     contact_designation:"Principal",official_phone:"9000000000",official_email:"test@example.invalid",
     institute_address:"Fixture address",placement_cell_phone:"9000000000",tpo_name:"Test Officer",dpdp_consent:consent})
 });
 assert.equal((await partner(false)).status,400);
 const accepted=await partner(true);
 assert.equal(accepted.status,201);
 assert.match((await accepted.json()).reference_code,/^FH-PTR-/);
 assert.equal(fixture.writes.at(-1).pathname,"/rest/v1/partner_enquiries");
 assert.equal((await fetch(origin+"/api/doctor-images/private.pdf")).status,404);
 assert.equal((await fetch(origin+"/api/doctor-images/unlisted.webp")).status,404);
 console.log("Partner consent, careers and portrait denial passed");
 await submit({...lab,phone:"9000000009",department:"other",other:"परीक्षण",submission:crypto.randomUUID()},201);
 assert.equal(fixture.writes.at(-1).body.other_test,"परीक्षण");
 const serviceRequest={...context,doctor:"",phone:"9000000003"};
 for(const department of ["nephrology","package:basic","test:sugar"])await submit({...serviceRequest,department,submission:crypto.randomUUID()},201);
 for(const department of ["ivf","ayushman","package:unknown"])await submit({...serviceRequest,department},400);
 if(process.env.FH_SEO){
  // Keep the loopback Supabase fixture responsive while SEO pages load the doctor roster.
  const seo=spawn(process.execPath,["scripts/check-seo.mjs",origin],{env,stdio:"inherit"});
  const [code]=await once(seo,"exit");
  assert.equal(code,0,"SEO checks failed");
 }
 for(const [source,type] of [["Admission","admission"],["Callback","callback"]]){
  const fields={source,name:"Test enquiry",phone:"9000000000"};
  if(source==="Callback")fields.department="nephrology";
  const {id}=await submit(fields,201);
  const record=fixture.writes.at(-1);
  assert.equal(record.pathname,"/rest/v1/enquiry_messages");
  assert.match(id,/^FH-MSG-\d{8}-[A-F0-9]{4}$/);
  assert.equal(record.body.reference_code,id);
  assert.equal(record.body.enquiry_type,type);
  assert.equal(record.body.department_id,fields.department??null);
 }
 const contactFields={source:"Contact",name:"Test enquiry",mobile:"9000000000",consent:"on",enquiryType:"General Enquiry",message:"Please call"};
 for (const [enquiryType,type] of [
   ["General Enquiry","general"], ["OPD Appointment","opd_appointment"], ["Admission Enquiry","admission"],
   ["Health Packages","health_package"], ["Insurance & TPA","insurance_tpa"], ["Feedback & Suggestions","feedback"],
   ["HR / Careers","hr_careers"], ["Other","others"],
 ]) {
   await submit({...contactFields,enquiryType},201);
   const record=fixture.writes.at(-1);
   assert.equal(record.pathname,"/rest/v1/enquiry_messages");
   assert.equal(record.body.enquiry_type,type);
   assert.equal(record.body.message,"Please call");
   assert.equal(record.body.dpdp_consent,true);
 }
 for(const invalid of [{consent:""},{consent:"off"},{message:" "},{mobile:"123"},{enquiryType:"Unknown"},
   {enquiryType:"Ayushman Bharat"},{enquiryType:"IVF & Fertility Consultation"}])
   await submit({...contactFields,...invalid},400);
 assert.doesNotMatch(await page("/contact"),/<option[^>]*>(Ayushman Bharat|IVF &amp; Fertility Consultation)/);
 for (const path of ["/ivf","/ayushman-bharat","/blogs/missing-article"])
   assert.equal((await fetch(origin+path)).status,404,path);
 assert.doesNotMatch(await page("/"),/Local review only|Corona Warrior Award/);
 const campaign={published:true,overview:"test",treatments:"test",eligibility:"test",consultation:"test",
   overviewHi:"test",treatmentsHi:"test",eligibilityHi:"test",consultationHi:"test"};
 const campaignRevision=db.prepare("INSERT INTO revisions(section,content,author,at,live) VALUES('ayushman',?,'fixture',1,1)");
 campaignRevision.run(JSON.stringify(campaign));
 assert.equal((await fetch(origin+"/ayushman-bharat")).status,200);
 assert.match(await page("/sitemap.xml"),/ayushman-bharat/);
 assert.match(await page("/contact"),/<option[^>]*>Ayushman Bharat/);
 await submit({...contactFields,enquiryType:"Ayushman Bharat",utm_source:"google",utm_medium:"private"},201);
 assert.equal(fixture.writes.at(-1).body.message,"Ayushman Bharat · utm_source=google");
 assert.equal(fixture.writes.at(-1).body.enquiry_type,"callback");
 campaignRevision.run(JSON.stringify({...campaign,published:false}));
 assert.equal((await fetch(origin+"/ayushman-bharat")).status,404);
 assert.doesNotMatch(await page("/sitemap.xml"),/ayushman-bharat/);
 await submit({...contactFields,enquiryType:"Ayushman Bharat"},400);
 console.log("Appointment and enquiry HTTP checks passed (loopback Supabase fixture)");
 const admin=await post({area:"admin",action:"login",id:"admin",password},"","");
 assert.ok(admin);
 for(const tab of ["accounts","roles","cms","audit","media","overview","doctors","reports"])assert.match(await page("/legacy-admin?tab="+tab,admin),/Sign out/);
 const role={action:"role",name:"Test staff","opd.queue.read":"department","opd.queue.write":"department","cms.homepage":"all"};
 await post(role,admin);
 const id=db.prepare("select id from roles where name='Test staff'").get().id;
 const dept="nephrology";
 for(const who of ["staff1","patient1","patient2"])await post({action:"account",id:who,role:who==="staff1"?id:"patient",name:who,dept,password:pass,enabled:"on"},admin);
 await post({action:"deleteRole",id},admin,"Reassign");
 for(const area of ["patient","admin","staff"]){
  const screen=await page(area==="admin"?"/legacy-admin":area==="staff"?"/legacy-staff":"/"+area);
  assert.doesNotMatch(screen,/<a\b[^>]*href="\/(?:patient|admin|staff)/);
  if(area==="patient")assert.match(screen,/name="tab" value="reports"/);
  for(const [role,id] of [["patient","patient1"],["staff","staff1"],["admin","admin"]]){
   if(area===role)continue;
   const denied=await post({action:"login",area,id,password:role==="admin"?password:pass},"","Check your ID");
   assert.equal(denied,undefined);
  }
 }
 const login=(area,id)=>post({action:"login",area,id,password:pass,tab:area==="patient"?"reports":""},"","");
 const staff=await login("staff","staff1"),p1=await login("patient","patient1"),p2=await login("patient","patient2");
 assert.doesNotMatch(await page("/legacy-admin",staff),/Save role/);
 await post({action:"role",name:"Denied"},staff,"Access denied");
 await post({action:"create",kind:"appointments",dept,detail:"Appointment test"},p1,"Access denied");
 await post({action:"create",kind:"appointments",dept,patient:"patient1",detail:"Appointment test"},admin);
 assert.match(await page("/patient?tab=appointments",p1),/Appointment test/);
 assert.doesNotMatch(await page("/patient?tab=appointments",p2),/Appointment test/);
 const entry={action:"create",kind:"opd",patient:"patient1",dept,detail:"OPD-NEPH"};
 await post(entry,admin);
 await post({...entry,detail:"OPD-SURGERY",dept:"general-surgery-urology"},admin);
 const queue=await page("/legacy-staff?tab=opd",staff);
 assert.match(queue,/OPD-NEPH/);assert.doesNotMatch(queue,/OPD-SURGERY/);
 const row=db.prepare("SELECT id FROM records WHERE detail='OPD-NEPH'").get();
 await post({action:"update",id:row.id,kind:"opd",status:"Complete"},staff);
 assert.match(await page("/patient?tab=opd",p1),/Complete/);
 assert.doesNotMatch(await page("/patient?tab=opd",p2),/OPD-NEPH/);
 await post({...entry,kind:"reports",detail:"PDF test",file:new Blob(["%PDF-1.4 test"])},admin);
 const report=db.prepare("SELECT id FROM records WHERE kind='reports'").get();
 for(const [cookie,status] of [[p1,200],[p2,404],[staff,404],["",404]])assert.equal((await fetch(origin+"/api/report/"+report.id,{headers:{cookie}})).status,status);
 // Exercise the actual CMS form values, including upgrades from earlier revisions.
 async function content(section) {
  const html=await page("/legacy-admin?tab=cms&section="+section,admin);
  const raw=html.match(/name="content" value="([^"]*)"/)?.[1];
  assert.ok(raw,section);
  return JSON.parse(raw.replaceAll("&quot;",'"').replaceAll("&#x27;","'").replaceAll("&lt;","<").replaceAll("&gt;",">").replaceAll("&amp;","&"));
 }
 const publish=(section,value,expected="Saved")=>post({section,action:"publish",content:JSON.stringify(value)},admin,expected);
 const [feedback]=await content("testimonials");
 assert.equal(feedback.published,false);
 const hidden={...feedback,quote:"PRIVATE_FEEDBACK_MARKER"};
 await post({section:"testimonials",action:"draft",content:JSON.stringify([hidden])},staff,"Access denied");
 await publish("testimonials",[{...hidden,published:true}],"Confirm hospital collection");
 await publish("testimonials",[hidden]);
 const feedbackPage=await page("/");
 assert.doesNotMatch(feedbackPage,/PRIVATE_FEEDBACK_MARKER/);
 assert.match(feedbackPage,/What Our Patients Say/);
 assert.match(feedbackPage,/View All Google Reviews/);
 await publish("testimonials",[]);
 console.log("Feedback permissions, consent gate and public filtering passed");
 const ivf=await content("ivf");
 assert.equal(ivf.published,false);
 await post({section:"ivf",action:"draft",content:JSON.stringify(ivf)},staff,"Access denied");
 await publish("ivf",{...ivf,published:true},"Complete");
 ivf.overview="SyntheticServiceMarker";
 await publish("ivf",ivf);
 assert.ok(!(await (await fetch(origin+"/")).text()).includes(ivf.overview));
 const workspace=await fixture.login();
 const ivfApi=origin+"/api/admin/ivf";
 const headers={origin,cookie:workspace,"content-type":"application/json"};
 const saveIvf=async (input,status)=>{
  const res=await fetch(ivfApi,{method:"POST",headers,body:JSON.stringify(input)});
  const data=await res.json();
  assert.equal(res.status,status,data.error);
  return data;
 };
 const enquiry={source:"IVFConsultation",name:"Test",phone:"9000000000",consent:"on"};
 await submit(enquiry,400);
 assert.equal((await fetch(ivfApi)).status,401);
 assert.equal((await fetch(ivfApi,{headers})).status,403);
 assert.equal((await fetch(origin+"/admin/preview/ivf",{redirect:"manual"})).status,307);
 const deniedPreview=await fetch(origin+"/admin/preview/ivf",{headers});
 const deniedBody=await deniedPreview.text();
 assert.ok(deniedPreview.status===404||deniedBody.includes("NEXT_HTTP_ERROR_FALLBACK;404"));
 assert.doesNotMatch(deniedBody,/Private preview|Expert fertility consultation|SyntheticServiceMarker/);
 fixture.permissions=["cms.ivf"];
 Object.assign(ivf,{associatedCentre:"InternalExampleOnly",logo:"/images/private-logo.webp"});
 await publish("ivf",ivf);
 const snapshot=await (await fetch(ivfApi,{headers})).json();
 assert.ok(!("associatedCentre" in snapshot.copy));
 const copy={...snapshot.copy,heading:"Fixture consultation",consultation:"Test consultation",
  referral:"Test referral",guidance:"Test guidance",image:"/images/home_hero/fatma-hospital-consultation-hero.webp",
  imageAlt:"Consultation",appointmentCTA:"Book a Consultation"};
 const education={...snapshot.education,firstVisit:"SyntheticEducationMarker"};
 const draft=await saveIvf({action:"draft",copy,education,revision:snapshot.revision},200);
 await saveIvf({...draft,action:"publish",approved:true},403);
 for(const view of ["ivf","ivf-page"]){
  const preview=await fetch(origin+"/admin/preview/"+view,{headers});
  assert.match(preview.headers.get("cache-control"),/no-store/);
  const html=await preview.text();
  assert.doesNotMatch(html,/NEXT_HTTP_ERROR_FALLBACK|\"digest\":\"[0-9]+/);
  assert.match(html,/SyntheticServiceMarker/);
  if(view==="ivf")assert.match(html,/id="centres"/);
  assert.equal(html.includes("SyntheticEducationMarker"),view==="ivf-page");
 }
 for(const route of ["/","/ivf","/sitemap.xml"]){
  const raw=await (await fetch(origin+route)).text();
  assert.doesNotMatch(raw,/SyntheticServiceMarker|InternalExampleOnly|private-logo|href="\/ivf"|\/ivf<\/loc>/);
 }
 fixture.permissions.push("cms.publish");
 const release={...draft,action:"publish",approved:true};
 await saveIvf({...release,approved:false},400);
 await saveIvf({...release,copy:{...copy,heading:"InternalExampleOnly"}},400);
 await saveIvf({...release,copy:{...copy,referral:""}},400);
 await saveIvf({...release,copy:{...copy,image:"https://example.invalid/file.webp"}},400);
 await saveIvf({...release,includeEducation:true},400);
 await saveIvf({...release,includeEducation:true,clinicianApproved:true,education:{...education,firstVisit:"Unsaved"}},400);
 const baseOnly=await saveIvf(release,200);
 assert.doesNotMatch(await page("/ivf"),/SyntheticEducationMarker|Understanding Your IVF Journey/);
 const live=await saveIvf({...baseOnly,action:"publish",approved:true,includeEducation:true,clinicianApproved:true},200);
 assert.match(await page("/ivf"),/SyntheticEducationMarker/);
 assert.doesNotMatch(await page("/"),/SyntheticEducationMarker/);
 await saveIvf(release,409);
 assert.equal((await content("ivf")).associatedCentre,"InternalExampleOnly");
 for(const route of ["/","/ivf"]){
  const raw=await (await fetch(origin+route)).text();
  assert.match(raw,/SyntheticServiceMarker/);
  assert.match(raw,/href="\/ivf"/);
  assert.doesNotMatch(raw,/InternalExampleOnly|private-logo/);
 }
 assert.match(await page("/sitemap.xml"),/\/ivf<\/loc>/);
 await submit({...enquiry,consent:""},400);
 assert.match(await page("/contact"),/<option[^>]*>IVF &amp; Fertility Consultation/);
 await submit({...contactFields,enquiryType:"IVF & Fertility Consultation",message:""},201);
 assert.equal(fixture.writes.at(-1).body.message,"IVF & Fertility Care");
 await submit({...serviceRequest,department:"ivf",submission:crypto.randomUUID()},201);
 await submit(enquiry,201);
 assert.equal(fixture.writes.at(-1).body.message,"IVF & Fertility Care");
 assert.equal(fixture.writes.at(-1).body.enquiry_type,"callback");
 assert.equal(fixture.writes.at(-1).body.department_id,null);
 assert.ok(!("doctor_id" in fixture.writes.at(-1).body));
 await saveIvf({...live,action:"unpublish"},200);
 assert.doesNotMatch(await page("/sitemap.xml"),/\/ivf<\/loc>/);
 await submit(enquiry,400);
 fixture.permissions=["users.manage"];
 console.log("Private IVF previews, CMS permissions, publication, privacy and consultation routing passed");
 const institutional=await content("institution");
 assert.equal(institutional.videoUrl,"https://youtu.be/XePX2oVQbTc");
 await publish("institution",{...institutional,videoUrl:"https://example.com/embed/XePX2oVQbTc"},"Enter a valid YouTube");
 await publish("institution",{...institutional,videoUrl:""});
 assert.doesNotMatch(await page("/about"),/id="hospital-video"/);
 institutional.vision={published:true,text:"SyntheticVisionMarker"};
 institutional.leadership[0].message="UnpublishedMarker";
 await publish("institution",institutional);
 const videoPage=await page("/about");
 assert.match(videoPage,/SyntheticVisionMarker/);
 assert.match(videoPage,/id="hospital-video"/);
 assert.match(await (await fetch(origin+"/about")).text(),/youtube-nocookie[.]com\/embed\/XePX2oVQbTc/);
 assert.doesNotMatch(videoPage,/<iframe[^>]+youtube/);
 assert.doesNotMatch(await page("/about"),/UnpublishedMarker/);
 const awards=await content("awards");
 await publish("awards",[{...awards[0],published:true}],"Complete");
 const photo="/images/fatma_hospital_logo.webp";
 const review="/staff/preview/awards";
 const anonymous=await fetch(origin+review,{redirect:"manual"});
 const responseText=await anonymous.text();
 assert.doesNotMatch(responseText,/Corona Warrior Award|Image placeholder/);
 // Streaming can deliver a Next.js redirect inside a 200 response.
 assert.match(anonymous.headers.get("location") ?? responseText,/\/staff\?tab=cms/);
 assert.doesNotMatch(await (await fetch(origin+review,{headers:{cookie:staff}})).text(),/Corona Warrior Award/);
 assert.match(await page(review,admin),/Image placeholder/);
 const sample={...awards[0],title:"SyntheticAwardMarker",description:"Fixture",photos:[photo],published:true};
 await publish("awards",[sample],"Complete");
 await publish("awards",[{...sample,approved:true,year:"2025-02-30"}],"Complete");
 await publish("awards",[{...sample,approved:true,photos:["/images/nonexistent.webp"]}],"Use an existing hospital-approved");
 await publish("awards",[{...sample,approved:true},{...awards[0],title:"PrivateAwardMarker"}]);
 const awardHome=await page("/");
 assert.match(awardHome,/href="\/about#awards"/);
 assert.match(awardHome,/SyntheticAwardMarker/);
 assert.doesNotMatch(awardHome,/PrivateAwardMarker|id="awards"/);
 institutional.leadership=[1,2].map(i=>({published:true,name:"Fixture",heading:"Test heading",message:"SyntheticMessage"+i,designation:"Fixture",photo,signature:""}));
 await publish("institution",institutional);
 const about=await page("/about");
 assert.match(about,/SyntheticAwardMarker/);
 assert.doesNotMatch(about,/PrivateAwardMarker/);
 await publish("awards",[{...sample,approved:true,photos:[],certificate:photo,year:"2020-12-01"}]);
 assert.match(await page("/about"),/View certificate/);
 await publish("awards",[{...sample,published:false}]);
 for(const path of ["/","/about"])assert.doesNotMatch(await page(path),/SyntheticAwardMarker|Corona Warrior Award|View Recognition/);
 assert.doesNotMatch(about,/SyntheticMessage|Leadership &amp; Management Team|Clinical Support Team/);
 const leadership=await page("/about/leadership");
 for(const marker of ["SyntheticMessage1","SyntheticMessage2"]) assert.ok(leadership.includes(marker));
 const images=await content("hospitalImages");
 await publish("hospitalImages",{...images,heroAlt:"SyntheticHeroMarker"});
 assert.match(await page("/"),/SyntheticHeroMarker/);
 const config=await content("HOSPITAL_CONFIG");
 const legacyConfig=structuredClone(config);
 delete legacyConfig.contacts.followUp;
 delete legacyConfig.facebookUrl;
 delete legacyConfig.linkedinUrl;
 delete legacyConfig.youtubeUrl;
 legacyConfig.instagramUrl="https://www.instagram.com/fatmahospitalpurnea/";
 await publish("HOSPITAL_CONFIG",legacyConfig);
 const originalContact=await page("/contact");
 assert.ok(originalContact.includes(config.contacts.opd.number));
 assert.match(originalContact,/https:\/\/wa\.me/);
 await publish("HOSPITAL_CONFIG",{...config,contacts:{...config.contacts,opd:{...config.contacts.opd,number:"+910000000000"}}},"Verify new");
 const followUp=config.contacts.followUp;
 assert.equal(followUp.number,"+916200325017");
 assert.equal(originalContact.split("tel:"+followUp.number).length,2);
 assert.ok(!originalContact.split("<footer").at(-1).includes(followUp.number));
 assert.ok(!(await page("/")).includes(followUp.number));
 for(const url of [config.facebookUrl,config.instagramUrl,config.linkedinUrl])
  assert.ok(originalContact.includes('href="'+url+'"'));
 assert.match(originalContact,/YouTube channel pending/);
 await publish("HOSPITAL_CONFIG",{...config,youtubeUrl:"https://www.youtube.com/"},"Enter a secure youtube profile URL");
 await publish("HOSPITAL_CONFIG",{...config,contacts:{...config.contacts,followUp:{...followUp,whatsapp:true}}},"Patient follow-up");
 config.youtubeUrl="https://www.youtube.com/@local-test-fixture";
 followUp.visible=false;
 config.contacts.opd.visible=false;
 config.contacts.messaging.whatsapp=false;
 await publish("HOSPITAL_CONFIG",config);
 const contact=await page("/contact");
 assert.ok(!contact.includes(config.contacts.opd.number));
 assert.ok(!contact.includes(followUp.number));
 assert.ok(contact.includes('href="'+config.youtubeUrl+'"'));
 assert.doesNotMatch(contact,/https:\/\/wa\.me/);
 for(const cookie of ["",staff,p1]){
  const res=await fetch(origin+"/admin/preview/about",{headers:{cookie}});
  assert.doesNotMatch(await res.text(),/Private preview|Shobha Topno|Talha Salim/);
  const photo=await fetch(origin+"/api/portraits/shobha-topno",{headers:{cookie}});
  assert.equal(photo.status,404);
  assert.match(photo.headers.get("cache-control"),/no-store/);
 }
 for(const cookie of ["",admin,staff,p1]){
  const res=await fetch(origin+"/admin",{headers:{cookie},redirect:"manual"});
  assert.equal(res.status,307);
  assert.equal(new URL(res.headers.get("location")).pathname,"/admin/login");
  assert.equal((await fetch(origin+"/api/admin?module=staff",{headers:{cookie}})).status,401);
 }
 const dashboard=await page("/admin",workspace);
 assert.ok(dashboard.includes("Fixture Admin"),"Authenticated admin workspace did not render");
 console.log("Admin workspace authenticated");
 assert.equal((await fetch(origin+"/api/admin?module=bookings",{headers:{cookie:workspace}})).status,403);
 fixture.permissions=[];
 assert.equal((await fetch(origin+"/api/admin?module=staff",{headers:{cookie:workspace}})).status,403);
 fixture.permissions=["users.manage"];
 const teamPreview=await page("/admin/preview/about",workspace);
 for(const label of ["Head of Nursing","Administrator","Senior Accountant Manager","TPA Coordinator cum Billing Executive","Marketing Manager","Hospital Operations &amp; Patient Care","Billing Executive","OPD Assistant","DMLT, DMRT, BEMS"])
  assert.ok(teamPreview.includes(label),label);
 for(const path of ["/","/doctors"])
  assert.doesNotMatch(await (await fetch(origin+path)).text(),/api\/portraits|Shobha Topno|Talha Salim/);
 await post({action:"create",kind:"appointments",dept,patient:"patient1",detail:"Historical doctor dr-sumit-kumar"},admin);
 const doctors=await content("DOCTORS");
 const listed=doctors.filter(d=>d.published);
 assert.equal(listed.length,23);
 assert.equal(new Set(listed.map(d=>d.id)).size,23);
 assert.deepEqual(listed.slice(0,2).map(d=>d.role),["Director","Managing Director"]);
 assert.deepEqual(["consultant","resident","intensivist"].map(group=>listed.filter(d=>d.medicalTeam===group).length),[13,9,1]);
 assert.equal(listed.filter(d=>d.employment==="Full Time").length,11);
 assert.equal(listed.filter(d=>d.employment==="Part Time").length,2);
 assert.deepEqual(listed.filter(d=>d.onlineBooking).map(d=>d.id).sort(),[
  "dr-md-tanweer-alam","dr-nikhat-fatma","dr-manoj-gupta","dr-om-prakash-bharti",
  "dr-shyam-kishor","dr-nishit-anand","dr-nikhil-arya","dr-sp-jha",
  "dr-akhlaqur-rahman","dr-rajeev-kumar","dr-amitabh-chakravarti"
 ].sort());
 // Production must ignore local review portraits even with SQLite and the review flag.
 assert.equal(listed.filter(d=>!d.image).length,12);
 for(const id of ["dr-satish-kumar","dr-pradeep-kumar"])assert.ok(listed.some(d=>d.id===id&&!d.image));
 assert.ok(listed.find(d=>d.id==="dr-kumar-sumit" && !d.onlineBooking && !d.image));
 for(const route of ["/","/doctors"]){
  const html=await page(route);
  assert.doesNotMatch(html,/Dr\. Sumit Kumar/);
  for(const d of listed)assert.ok(html.includes(d.name),d.id);
 }
 for(const d of doctors.filter(d=>!d.onlineBooking)){
  await submit({...appointment,doctor:d.id,department:d.departmentId},400);
 }
 assert.deepEqual(doctors.filter(d=>!d.published && !d.onlineBooking && !d.showInDirectory && !d.showOnHomepage).map(d=>d.id),["dr-sumit-kumar"]);
 for(const section of ["clinicalStaff","management"]){
  const profiles=await content(section);
  assert.equal(profiles.length,section==="management"?8:1);
  assert.ok(profiles.every(p=>!p.approved && !p.published));
  await post({section,action:"publish",content:JSON.stringify(profiles)},staff,"Access denied");
  const initial=await page("/about/leadership");
  for(const p of profiles){
   assert.equal(initial.includes(p.name),p.published);
   if(p.published){
    const image=await fetch(origin+p.photo);
    assert.equal(image.status,200);
    assert.equal(image.headers.get("content-type"),"image/webp");
   }
  }
  await publish(section,profiles.map(p=>({...p,published:false})));
  for(const p of profiles) assert.ok(!(await page("/about/leadership")).includes(p.name));
  await publish(section,profiles);
  const republished=await page("/about/leadership");
  for(const p of profiles) assert.ok(!republished.includes(p.name));
  await publish(section,profiles.map(p=>({...p,approved:true,published:true})));
  const approved=await page("/about/leadership");
  for(const p of profiles) assert.ok(approved.includes(p.name));
  await publish(section,profiles.map(p=>({...p,approved:true,published:true,photo:""})));
  const textOnly=await page("/about/leadership");
  for(const p of profiles) assert.ok(textOnly.includes(p.name));
  await publish(section,profiles.map(p=>({...p,published:true,biography:"Unapproved edit"})),"Complete");
  await publish(section,profiles.map(p=>({...p,approved:true,published:true,designation:"",qualifications:""})),"Complete");
  const sample=profiles.map((p,i)=>({...p,name:"TestTeam"+i+section,photo:"/images/Fatma_Hospital.webp",designation:"Test role",department:"Test department",approved:true,published:true,displayOrder:profiles.length-i}));
  await publish(section,sample.map((p,i)=>i===0?{...p,photo:"/api/portraits/"+p.id}:p),"Complete");
  await publish(section,sample);
  const rendered=await page("/about/leadership");
  assert.match(rendered,/TestTeam0/);
  if(sample.length>1) assert.ok(rendered.indexOf("TestTeam5")<rendered.indexOf("TestTeam0"));
  assert.doesNotMatch(await page("/doctors"),/TestTeam/);
  await publish(section,sample.map(p=>({...p,archived:true})));
  assert.doesNotMatch(await page("/about/leadership"),/TestTeam/);
  await publish(section,sample.map(p=>({...p,published:false})));
  assert.doesNotMatch(await page("/about/leadership"),/TestTeam/);
 }
 await publish("DOCTORS",[...doctors,doctors[0]],"Check duplicate");
 await publish("DOCTORS",doctors.map(d=>d.id==="dr-satish-kumar"?{...d,onlineBooking:true}:d),"Complete");
 const archived=doctors.find(d=>d.id==="dr-sumit-kumar");
 assert.ok(archived.archived);
 await publish("DOCTORS",doctors.map(d=>d===archived?{...d,published:true,onlineBooking:true,archived:false}:d));
 assert.doesNotMatch(await page("/doctors"),/Dr\. Sumit Kumar/);
 assert.match(await page("/patient?tab=appointments",p1),/Historical doctor dr-sumit-kumar/);
 const legacy=listed.map(d=>Object.fromEntries(Object.entries(d).filter(([key])=>!["medicalTeam","employment","priorQualification","services","availability","showInDirectory","showOnHomepage","onlineBooking","published"].includes(key))));
 await publish("DOCTORS",legacy);
 assert.ok((await content("DOCTORS")).every(d=>d.published&&d.onlineBooking===listed.find(profile=>profile.id===d.id).onlineBooking&&d.showOnHomepage&&d.showInDirectory));
 const doctor=doctors.find(d=>d.id==="dr-manoj-gupta");
 doctor.services.onCall=doctor.services.duty=true;
 doctor.onlineBooking=false;
 doctor.showOnHomepage=false;
 doctor.availability="SyntheticAvailability";
 await publish("DOCTORS",doctors);
 assert.match(await page("/legacy-admin?tab=doctors",admin),/SyntheticAvailability/);
 assert.ok((await content("DOCTORS")).find(d=>d.id===doctor.id).services.onCall);
 for(const path of ["/","/doctors","/about","/about/leadership"]){
  const html=await (await fetch(origin+path)).text();
  assert.doesNotMatch(html,/SyntheticAvailability|priorQualification|Full Time|Part Time|Visiting Consultant|On-call Doctor|Duty Doctor|Filter by service/i);
 }
 assert.doesNotMatch(await page("/"),/SyntheticAvailability/);
 // Supabase booking eligibility is separate from the legacy SQLite CMS.
 fixture.bookingEnabled=false;
 assert.match((await submit(appointment,400)).error,/not available/);
 fixture.bookingEnabled=true;
 doctor.showInDirectory=false;
 await publish("DOCTORS",doctors);
 assert.ok(!(await page("/doctors")).includes(doctor.id));
 doctor.published=false;
 await publish("DOCTORS",doctors);
 assert.ok(!(await (await fetch(origin+"/doctors")).text()).includes("SyntheticAvailability"));
 console.log("CMS publication and doctor controls passed");
 const cms={section:"homepage",content:JSON.stringify({heading:"PreviewOnlyHeading",accent:"Test",sections:["HeroSection"],gallery:[]})};
 await post({...cms,action:"draft"},staff);
 assert.doesNotMatch(await page("/"),/PreviewOnlyHeading/);
 await post({...cms,action:"publish"},staff,"Access denied");
 await post({...cms,action:"publish"},admin);
 assert.match(await page("/"),/PreviewOnlyHeading/);
 await post({action:"role",id,name:role.name},admin);
 assert.doesNotMatch(await page("/legacy-staff?tab=opd",staff),/OPD-NEPH/);
 await post({action:"account",editing:"yes",id:"staff1",role:"lab",name:"staff1",dept},admin);
 assert.doesNotMatch(await page("/legacy-staff",staff),/Sign out/);
 await post({action:"deleteRole",id},admin);
 assert.equal(db.prepare("select * from roles where id=?").get(id),undefined);
 const change={area:"admin",action:"password",login:"office@example.test",old:password,password:pass,confirm:pass};
 await post({...change,old:"wrong"},admin,"Check current");
 await post({...change,confirm:"wrong"},admin,"New passwords");
 await post({...change,login:"patient1"},admin,"That login ID");
 await post(change,admin,"Credentials saved");
 assert.doesNotMatch(await page("/legacy-admin",admin),/Sign out/);
 await post({area:"admin",action:"login",id:"admin",password:pass},"","Check your ID");
 await post({area:"admin",action:"login",id:change.login,password},"","Check your ID");
 const updated=await post({area:"admin",action:"login",id:change.login,password:pass},"","");
 assert.match(await page("/legacy-admin?tab=password",updated),/Administrator login ID/);

 console.log("Portal checks passed");
}finally{
 db?.close();
 fixture.close();
 if(server?.exitCode===null){server.kill();await once(server,"exit")}
 rmSync(root,{recursive:true,force:true,maxRetries:3});
}
