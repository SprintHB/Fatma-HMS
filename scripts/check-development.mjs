// Read the actual public HTML, without seeding a database or starting a second site.
import assert from "node:assert/strict";

const local = "http://127.0.0.1:3000";
const remote = process.argv[2];
if (remote) assert.match(remote, /^https:\/\/[a-z0-9-]+(?:\.z\d+)?\.trycloudflare\.com\/?$/);
const baseline = new Map();
for (const origin of remote ? [local, new URL(remote).origin] : [local]) {
  async function page(path) {
    const response = await fetch(origin + path, { redirect: "manual", signal: AbortSignal.timeout(45000) });
    assert.equal(response.status, 200, origin + path);
    assert.match(response.headers.get("x-robots-tag") || "", /noindex/, "Start the workspace with npm run dev");
    const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
    assert.doesNotMatch(html, /__next_error__|Local sample ·/);
    // Ignore Next asset IDs and the proxy refresh script. Compare visible copy.
    // Cloudflare may mask public email text before its client decoder runs.
    const copy = html.replace(/\[email&#160;protected\]|[\w.+-]+@[\w.-]+\.\w+/gi, "EMAIL").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (origin === local) baseline.set(path, copy);
    else assert(copy === baseline.get(path), "Team preview differs from localhost at " + path);
    return html;
  }
  const home = await page("/");
  assert.equal(home.match(/aria-label="Show slide \d+:/g)?.length, 5);
  assert.equal(home.match(/role="tab"/g)?.length, 17);
  for (const marker of ['id="ayushman"', 'id="ivf"', 'id="milestones"',
    'href="/announcements"', 'aria-controls="footer-quick"', "YouTube", "Facebook", "Instagram", "LinkedIn"]) {
    assert(home.includes(marker), "Missing homepage content: " + marker);
  }
  const doctors = await page("/doctors");
  assert.equal(doctors.match(/<article id=/g)?.length, 23);
  const about = await page("/about");
  assert.match(about, /id="hospital-video"[\s\S]+Welcome to Fatma Hospital, Purnea/);
  const leadership = await page("/about/leadership");
  assert.match(leadership, /Leadership &amp; Management Team/);
  assert.match(leadership, /Clinical Support Team/);
  assert.doesNotMatch(leadership, /\/api\/(?:media|portraits)\//);
  const teamCards = [...leadership.matchAll(/<section aria-label="[^"]*Team"[^>]*>([\s\S]*?)<\/section>/g)]
    .flatMap(match => match[1].match(/<article\b[^>]*>[\s\S]*?<\/article>/g) ?? []);
  const teamIds = ["mr-abhinaba-chanda", "ajay-prasad-rai", "gopal-kumar-mishra", "raman-kumar-jha",
    "umesh-kumar", "shobha-topno", "md-anwarul", "priti-mehta", "md-talha-salim"];
  assert.equal(teamCards.length, teamIds.length);
  assert.match(teamCards[6], /Md\. Anwarul[\s\S]*Billing Executive/);
  assert.match(teamCards[7], /Priti Mehta[\s\S]*OPD Assistant/);
  teamIds.forEach((id,index)=>{
    const card=teamCards[index];
    assert.ok(card.includes(encodeURIComponent("https://whzibkbpqdzjtxnykpeq.supabase.co/storage/v1/object/public/fatma-public-media/portraits/"+id+"/")),id);
    assert.match(card,/loading="lazy"/);
  });
  assert.match(teamCards.at(-1),/DMLT, DMRT, BEMS/);
  const ivf = await page("/ivf");
  assert.match(ivf, /IVF &amp; Fertility Care[\s\S]+Book a Consultation[\s\S]+How We Support You/);
  assert.equal(ivf.split('id="education"')[0].match(/<article\b/g)?.length, 3);
  assert.match(ivf, /What is IVF\?[\s\S]+Understanding Your IVF Journey/);
  assert.equal(new Set(ivf.match(/\/images\/ivf\/[\w-]+\.svg/g)).size, 4);
  assert.match(ivf, /IVF procedures are performed at an associated fertility centre/);
  assert.equal(ivf.match(/name="ivf-questions"/g)?.length, 5);
  assert.match(ivf, /Take the First Step Towards Your Fertility Journey[\s\S]+Book a Consultation/);
  assert.match(await page("/ayushman-bharat"), /Check eligibility/);
  assert.match(await page("/contact"), /Patient Follow-up Desk[\s\S]+Get Directions/);
  const updates = await page("/announcements");
  assert.match(updates, /Announcements, Updates &amp; Events/);
  const version = await fetch(origin + "/api/review-version");
  assert.equal(version.status, 200);
  assert.match(await version.text(), /^[a-f0-9]{64}$/);
  const options = await fetch(origin + "/api/enquiry");
  assert.equal(options.status, 200);
  assert((await options.json()).services.some(s => s.id === "ivf"));
  if (origin !== local) {
    for (const path of ["/admin", "/api/admin/announcements", "/patient", "/api/portal", "/api/admin/doctors", "/api/media/private"]) {
      assert.equal((await fetch(origin + path, {redirect:"manual"})).status, 404, path);
    }
  }
  console.log("Consolidated review passed", origin);
}
