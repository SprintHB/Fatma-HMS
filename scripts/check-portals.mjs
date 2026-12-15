import assert from "node:assert/strict";
import {spawn,execFileSync} from "node:child_process";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createRequire} from "node:module";
import {DatabaseSync} from "node:sqlite";
import {randomBytes} from "node:crypto";
import {createServer} from "node:net";
import {once} from "node:events";
const require=createRequire(import.meta.url);
const env={...process.env,HMS_DATABASE:"sqlite",HMS_DIR:mkdtempSync(join(tmpdir(),"fatma-test-"))};
const setup=execFileSync(process.execPath,["scripts/setup-admin.mjs"],{env,encoding:"utf8"});
const password=setup.match(/password (\S+)/)[1];
const pass=randomBytes(18).toString("hex");
const socket=createServer().listen(0,"127.0.0.1");
await once(socket,"listening");
const port=socket.address().port;
socket.close();
const origin="http://127.0.0.1:"+port;
const server=spawn(process.execPath,[require.resolve("next/dist/bin/next"),"start","-H","127.0.0.1","-p",String(port)],{env,stdio:"inherit"});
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
 return (await res.text()).split("<script>self.__next_f")[0];
}
try{
 for(let i=0;i<80;i++){
  try{await fetch(origin+"/admin");break}catch{await new Promise(r=>setTimeout(r,200))}
 }
 const db=new DatabaseSync(join(env.HMS_DIR,"hospital.sqlite"));
 // Use only this test server and its disposable SQLite database.
 for (const source of ["Appointment", "Admission", "Callback", "Contact"]) {
  const body = new FormData();
  body.set("source", source);
  body.set("name", "Test enquiry");
  body.set(source === "Contact" ? "mobile" : "phone", "0000000000");
  const hasDepartment = source === "Appointment" || source === "Callback";
  if (hasDepartment) body.set("department", "nephrology");
  if (source === "Appointment") body.set("doctor", "dr-manoj-gupta");
  const response = await fetch(origin + "/api/enquiry", {method: "POST", headers: {origin}, body});
  assert.equal(response.status, 200);
  const {id} = await response.json();
  const lead = db.prepare("SELECT dept, detail FROM records WHERE kind='leads' AND id=?").get(id);
  assert.equal(lead.dept, hasDepartment ? "nephrology" : "");
  assert.ok(lead.detail.includes(source));
  if (source === "Appointment") assert.match(lead.detail, /doctor: dr-manoj-gupta/);
 }
 const admin=await post({area:"admin",action:"login",id:"admin",password},"","");
 assert.ok(admin);
 for(const tab of ["accounts","roles","cms","audit","media","overview","doctors","reports"])assert.match(await page("/admin?tab="+tab,admin),/Sign out/);
 const role={action:"role",name:"Test staff","opd.queue.read":"department","opd.queue.write":"department","cms.homepage":"all"};
 await post(role,admin);
 const id=db.prepare("select id from roles where name='Test staff'").get().id;
 const dept="nephrology";
 for(const who of ["staff1","patient1","patient2"])await post({action:"account",id:who,role:who==="staff1"?id:"patient",name:who,dept,password:pass,enabled:"on"},admin);
 await post({action:"deleteRole",id},admin,"Reassign");
 for(const area of ["patient","admin","staff"]){
  const screen=await page("/"+area);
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
 assert.doesNotMatch(await page("/admin",staff),/Save role/);
 await post({action:"role",name:"Denied"},staff,"Access denied");
 await post({action:"create",kind:"appointments",dept,detail:"Appointment test"},p1);
 assert.match(await page("/patient?tab=appointments",p1),/Appointment test/);
 assert.doesNotMatch(await page("/patient?tab=appointments",p2),/Appointment test/);
 const entry={action:"create",kind:"opd",patient:"patient1",dept,detail:"OPD-NEPH"};
 await post(entry,admin);
 await post({...entry,detail:"OPD-SURGERY",dept:"general-surgery-urology"},admin);
 const queue=await page("/staff?tab=opd",staff);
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
  const html=await page("/admin?tab=cms&section="+section,admin);
  const raw=html.match(/name="content" value="([^"]*)"/)?.[1];
  assert.ok(raw,section);
  return JSON.parse(raw.replaceAll("&quot;",'"').replaceAll("&#x27;","'").replaceAll("&lt;","<").replaceAll("&gt;",">").replaceAll("&amp;","&"));
 }
 const publish=(section,value,expected="Saved")=>post({section,action:"publish",content:JSON.stringify(value)},admin,expected);
 const ivf=await content("ivf");
 assert.equal(ivf.published,false);
 await post({section:"ivf",action:"draft",content:JSON.stringify(ivf)},staff,"Access denied");
 await publish("ivf",{...ivf,published:true},"Complete");
 ivf.overview="SyntheticServiceMarker";
 await publish("ivf",ivf);
 assert.ok(!(await (await fetch(origin+"/")).text()).includes(ivf.overview));
 for(const key of Object.keys(ivf))if(!["logo","published","image","imageAlt","doctorId"].includes(key))ivf[key]="SyntheticServiceMarker";
 await publish("ivf",{...ivf,published:true});
 assert.match(await page("/"),/SyntheticServiceMarker/);
 const institutional=await content("institution");
 institutional.vision={published:true,text:"SyntheticVisionMarker"};
 institutional.leadership[0].message="UnpublishedMarker";
 await publish("institution",institutional);
 assert.match(await page("/about"),/SyntheticVisionMarker/);
 assert.doesNotMatch(await page("/about"),/UnpublishedMarker/);
 const awards=await content("awards");
 await publish("awards",[{...awards[0],published:true}],"Complete");
 const photo="/images/fatma_hospital_logo.webp";
 await publish("awards",[{title:"SyntheticAwardMarker",recipients:"Fixture",year:"2000",issuingOrganization:"Fixture",description:"Fixture",photos:[photo],published:true}]);
 institutional.leadership=[1,2].map(i=>({published:true,name:"Fixture",heading:"Test heading",message:"SyntheticMessage"+i,designation:"Fixture",photo,signature:""}));
 await publish("institution",institutional);
 const about=await page("/about");
 for(const marker of ["SyntheticAwardMarker","SyntheticMessage1","SyntheticMessage2"]) assert.ok(about.includes(marker));
 const images=await content("hospitalImages");
 await publish("hospitalImages",{...images,heroAlt:"SyntheticHeroMarker"});
 assert.match(await page("/"),/SyntheticHeroMarker/);
 const config=await content("HOSPITAL_CONFIG");
 await publish("HOSPITAL_CONFIG",{...config,contacts:{...config.contacts,opd:{...config.contacts.opd,number:"+910000000000"}}},"Verify new");
 config.contacts.opd.visible=false;
 config.contacts.messaging.whatsapp=false;
 await publish("HOSPITAL_CONFIG",config);
 const contact=await page("/contact");
 assert.ok(!contact.includes(config.contacts.opd.number));
 assert.doesNotMatch(contact,/https:\/\/wa\.me/);
 for(const cookie of ["",staff,p1]){
  const res=await fetch(origin+"/admin/preview/about",{headers:{cookie}});
  assert.doesNotMatch(await res.text(),/Private preview|Shobha Topno|Talha Salim/);
  const photo=await fetch(origin+"/api/portraits/shobha-topno",{headers:{cookie}});
  assert.equal(photo.status,404);
  assert.match(photo.headers.get("cache-control"),/no-store/);
 }
 const teamPreview=await page("/admin/preview/about",admin);
 for(const label of ["Head of Nursing","Administrator","Senior Accountant Manager","TPA Coordinator cum Billing Executive","Marketing Manager","Hospital Operations &amp; Patient Care","DMLT, DMRT, BEMS"])
  assert.ok(teamPreview.includes(label),label);
 for(const path of ["/","/doctors"])
  assert.doesNotMatch(await (await fetch(origin+path)).text(),/api\/portraits|Shobha Topno|Talha Salim/);
 await post({action:"create",kind:"appointments",dept,detail:"Historical doctor dr-sumit-kumar"},p1);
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
 assert.equal(listed.filter(d=>!d.image).length,10);
 assert.ok(listed.find(d=>d.id==="dr-kumar-sumit" && !d.onlineBooking && !d.image));
 for(const route of ["/","/doctors"]){
  const html=await page(route);
  assert.doesNotMatch(html,/Dr\. Sumit Kumar/);
  for(const d of listed)assert.ok(html.includes(d.name),d.id);
 }
 for(const d of doctors.filter(d=>!d.onlineBooking)){
  const request=new FormData();
  for(const [key,value] of Object.entries({source:"Appointment",doctor:d.id,department:d.departmentId,name:"Test",phone:"0000000000"}))request.set(key,value);
  assert.equal((await fetch(origin+"/api/enquiry",{method:"POST",headers:{origin},body:request})).status,400,d.id);
 }
 assert.deepEqual(doctors.filter(d=>!d.published && !d.onlineBooking && !d.showInDirectory && !d.showOnHomepage).map(d=>d.id),["dr-sumit-kumar"]);
 for(const section of ["clinicalStaff","management"]){
  const profiles=await content(section);
  assert.equal(profiles.length,section==="management"?6:1);
  assert.ok(profiles.every(p=>!p.approved));
  await post({section,action:"publish",content:JSON.stringify(profiles)},staff,"Access denied");
  const initial=await page("/about");
  for(const p of profiles){
   assert.equal(initial.includes(p.name),p.published);
   if(p.published){
    const image=await fetch(origin+p.photo);
    assert.equal(image.status,200);
    assert.equal(image.headers.get("content-type"),"image/webp");
   }
  }
  await publish(section,profiles.map(p=>({...p,published:false})));
  for(const p of profiles) assert.ok(!(await page("/about")).includes(p.name));
  await publish(section,profiles);
  const republished=await page("/about");
  for(const p of profiles)assert.equal(republished.includes(p.name),p.published);
  await publish(section,profiles.map(p=>({...p,published:true,biography:"Unapproved edit"})),"Complete");
  await publish(section,profiles.map(p=>({...p,approved:true,published:true,designation:"",qualifications:""})),"Complete");
  const sample=profiles.map((p,i)=>({...p,name:"TestTeam"+i+section,photo:"/images/Fatma_Hospital.webp",designation:"Test role",department:"Test department",approved:true,published:true,displayOrder:profiles.length-i}));
  await publish(section,sample.map((p,i)=>i===0?{...p,photo:"/api/portraits/"+p.id}:p),"Complete");
  await publish(section,sample);
  const rendered=await page("/about");
  assert.match(rendered,/TestTeam0/);
  if(sample.length>1) assert.ok(rendered.indexOf("TestTeam5")<rendered.indexOf("TestTeam0"));
  assert.doesNotMatch(await page("/doctors"),/TestTeam/);
  await publish(section,sample.map(p=>({...p,archived:true})));
  assert.doesNotMatch(await page("/about"),/TestTeam/);
  await publish(section,sample.map(p=>({...p,published:false})));
  assert.doesNotMatch(await page("/about"),/TestTeam/);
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
 assert.match(await page("/admin?tab=doctors",admin),/SyntheticAvailability/);
 assert.ok((await content("DOCTORS")).find(d=>d.id===doctor.id).services.onCall);
 for(const path of ["/","/doctors","/about"]){
  const html=await (await fetch(origin+path)).text();
  assert.doesNotMatch(html,/SyntheticAvailability|priorQualification|Full Time|Part Time|Visiting Consultant|On-call Doctor|Duty Doctor|Filter by service/i);
 }
 assert.doesNotMatch(await page("/"),/SyntheticAvailability/);
 const blocked=new FormData();
 for (const [k,v] of Object.entries({source:"Appointment",doctor:doctor.id,department:doctor.departmentId,name:"Test",phone:"0000000000"})) blocked.set(k,v);
 assert.equal((await fetch(origin+"/api/enquiry",{method:"POST",headers:{origin},body:blocked})).status,400);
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
 assert.doesNotMatch(await page("/staff?tab=opd",staff),/OPD-NEPH/);
 await post({action:"account",editing:"yes",id:"staff1",role:"lab",name:"staff1",dept},admin);
 assert.doesNotMatch(await page("/staff",staff),/Sign out/);
 await post({action:"deleteRole",id},admin);
 assert.equal(db.prepare("select * from roles where id=?").get(id),undefined);
 const change={area:"admin",action:"password",login:"office@example.test",old:password,password:pass,confirm:pass};
 await post({...change,old:"wrong"},admin,"Check current");
 await post({...change,confirm:"wrong"},admin,"New passwords");
 await post({...change,login:"patient1"},admin,"That login ID");
 await post(change,admin,"Credentials saved");
 assert.doesNotMatch(await page("/admin",admin),/Sign out/);
 await post({area:"admin",action:"login",id:"admin",password:pass},"","Check your ID");
 await post({area:"admin",action:"login",id:change.login,password},"","Check your ID");
 const updated=await post({area:"admin",action:"login",id:change.login,password:pass},"","");
 assert.match(await page("/admin?tab=password",updated),/Administrator login ID/);
 db.close();
 console.log("Portal checks passed");
}finally{
 if(server.exitCode===null){server.kill();await once(server,"exit")}
 rmSync(env.HMS_DIR,{recursive:true,force:true,maxRetries:3});
}
