// Run with node --conditions=react-server scripts/check-meta.mjs
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {testProvider} from "../src/lib/metaTest.ts";
import {canTest,previews} from "../src/lib/whatsappTests.ts";
const env={NODE_ENV:"development",WHATSAPP_ENABLED:"true",WHATSAPP_PROVIDER:"meta",WHATSAPP_TEST_MODE:"true",WHATSAPP_ACCESS_TOKEN:"dummy",WHATSAPP_PHONE_NUMBER_ID:"123",WHATSAPP_BUSINESS_ACCOUNT_ID:"456",WHATSAPP_GRAPH_API_VERSION:"v23.0",WHATSAPP_TEST_RECIPIENT:"+15555550123"};
let calls=0;
globalThis.fetch=async(url,init)=>{
 calls++;
 if(init.method==="GET")return Response.json({display_phone_number:"+15555550100"});
 assert.equal(url,"https://graph.facebook.com/v23.0/123/messages");
 assert.deepEqual(JSON.parse(init.body),{messaging_product:"whatsapp",to:"15555550123",type:"template",template:{name:"hello_world",language:{code:"en_US"}}});
 return Response.json({messages:[{id:"wamid.example"}]});
};
for(const bad of [{WHATSAPP_ACCESS_TOKEN:""},{WHATSAPP_TEST_RECIPIENT:"invalid"},{NODE_ENV:"production"},{WHATSAPP_TEST_MODE:"false"}])
 assert.equal((await testProvider({...env,...bad}).run("Test message","a")).status,400);
assert.equal(calls,0);
assert.equal(canTest(["bookings.view","bookings.update"]),false);
assert.equal(canTest(["roles.manage","labs.view","labs.update"]),true);
const api=testProvider(env);
assert.equal((await api.run("","1")).status,200);
assert.equal((await api.run("Test message","2")).id,"wamid.example");
assert.equal((await api.run("Test message","2")).status,409);
assert.equal((await api.run("Test message","3")).status,429);
assert.equal(calls,2);
assert.equal(api.history[0].status,"Accepted");
for(const event of Object.keys(previews))assert.equal((await testProvider(env).run(event,"a")).status,200);
globalThis.fetch=async()=>Response.json({error:{code:190,message:"dummy"}},{status:400});
await api.run("","4");
assert.equal(api.state.token,"Expired or invalid");
assert(!JSON.stringify(api).includes("dummy"));
assert(testProvider({...env,WHATSAPP_AUTO_SEND:"true"}).state.issue);
console.log("Mock Meta tests passed");

// Exercise the real handlers with synthetic staff and no Supabase or Graph access.
registerHooks({
 resolve(name,ctx,next){
  if(name==="@/lib/adminAuth"||name==="@/lib/localReview"){
    const code=name.endsWith("adminAuth")?"export const getCurrentStaffActor=async()=>globalThis.mockActor":"export const localReview=true";
    return {shortCircuit:true,url:"data:text/javascript,"+encodeURIComponent(code)};
  }
  if(name.startsWith("@/lib/"))return next(new URL("../src/lib/"+name.slice(6)+".ts",import.meta.url).href,ctx);
  return next(name,ctx);
 }
});
Object.assign(process.env,env);
const {POST,GET}=await import("../src/app/api/admin/whatsapp/[action]/route.ts");
const origin="http://localhost:3000";
function invoke(action,body){
 const json=JSON.stringify(body);
 const req=new Request(origin+"/api/admin/whatsapp/"+action,{
 method:body?"POST":"GET",body:json,headers:{host:"localhost:3000",origin,"content-type":"application/json","content-length":String(json?.length||0)}
 });
 return (body?POST:GET)(req,{params:Promise.resolve({action})});
}
const body={key:crypto.randomUUID(),event:"Test message"};
assert.equal((await invoke("status")).status,401);
globalThis.mockActor={permissions:["labs.view","labs.update"]};
assert.equal((await invoke("test",body)).status,403);
globalThis.mockActor.permissions.push("roles.manage");
assert.equal((await invoke("test",{...body,to:"15555550110"})).status,400);
assert.equal((await invoke("test",{...body,event:"custom text"})).status,400);
globalThis.fetch=async()=>Response.json({messages:[{id:"wamid.example"}]});
assert.equal((await invoke("test",body)).status,200);
assert.equal((await invoke("test",body)).status,409);
assert.equal((await (await invoke("history")).json())[0].id,"wamid.example");
assert(!(await (await invoke("status")).text()).includes("dummy"));
console.log("Admin route checks passed");
