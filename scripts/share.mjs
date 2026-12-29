// One-way public preview. Never pass browser headers, cookies, Next actions or upgrades.
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { watch } from "node:fs";
import { randomUUID } from "node:crypto";

const base = "http://127.0.0.1:3000";
// Refuse to start a tunnel against an unrelated server or production build.
const review = await fetch(base + "/", { method: "HEAD", redirect: "manual" }).catch(() => null);
if (!review?.ok || !review.headers.get("x-robots-tag")?.includes("noindex")) {
  throw new Error("Start npm run dev from the main workspace on port 3000 before sharing.");
}
const pages = new Set(["/", "/announcements", "/about", "/about/leadership", "/ivf", "/ayushman-bharat",
  "/doctors", "/specialities", "/contact", "/blogs", "/gallery", "/careers", "/privacy", "/terms",
  "/privacy-policy", "/terms-and-conditions", "/data-deletion"]);
const assets = new Set(["main-app", "app-pages-internals", "webpack", "polyfills",
  "_app-pages-browser_src_components_modals_RequestForm_tsx",
  "_app-pages-browser_src_components_modals_ModalForms_tsx"].map(name => "/_next/static/chunks/"+name+".js"));
for (const page of [...pages, "/blogs/[slug]", "/announcements/[slug]"]) {
  assets.add("/_next/static/chunks/app"+(page === "/" ? "" : page)+"/page.js");
}
for (const file of ["layout", "specialities/layout", "doctors/loading"]) {
  assets.add("/_next/static/chunks/app/"+file+".js");
}
assets.add("/_next/static/css/app/layout.css");
const image = path => /^\/api\/media\/[a-f0-9]{64}$/.test(path) || /^\/api\/doctor-images\/[\w-]+\.webp$/.test(path) || /^\/images\/(?:[\w &()-]+\/)*[\w &().-]+\.(webp|png|jpe?g|gif|avif|svg)$/i.test(path);
let revision = randomUUID();
let timer;
for (const dir of ["src", "public/images"]) watch(dir, { recursive: true }, () => {
  clearTimeout(timer);
  timer = setTimeout(() => { revision = randomUUID(); }, 600);
});
const proxy = createServer(async (req, res) => {
  const deny = (status = 404) => { res.writeHead(status); res.end(); };
  res.setHeader("Cache-Control", "no-store, no-transform");
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.setHeader("X-Content-Type-Options", "nosniff");
  try {
    const url = new URL(req.url, base);
    const path = decodeURIComponent(url.pathname);
    if (url.origin !== base || path.includes("..")) return deny();
    const form = ["/api/enquiry","/api/emergency"].includes(path) && req.method === "POST";
    if (form) {
      res.writeHead(503, { "Content-Type":"application/json" });
      return res.end(JSON.stringify({error:"This public preview cannot receive submissions."}));
    }
    if (!["GET","HEAD"].includes(req.method)) return deny();
    const page = pages.has(path) || /^\/(?:blogs|announcements)\/[a-z0-9-]+$/.test(path);
    const headers = { "x-team-preview": "1" };
    if (path === "/review-version") return res.end(revision);
    if (["/api/enquiry", "/api/review-version"].includes(path) && req.method === "GET") {
      // Only the public service picker. Never forward credentials or query strings.
    } else if (page) {
      if (req.headers.rsc === "1") headers.rsc = "1";
    } else if (path === "/_next/image") {
      const src = url.searchParams.get("url");
      if (src && /^https:\/\/whzibkbpqdzjtxnykpeq\.supabase\.co\/storage\/v1\/object\/public\/fatma-public-media\/portraits\/[a-z0-9-]+\/[a-f0-9]{64}\.webp$/.test(src)) {
        // Only immutable public portraits. Never forward browser credentials.
        res.writeHead(302, { Location: src });
        return res.end();
      }
      if (!src || !image(decodeURIComponent(src)) || /[?#%]/.test(decodeURIComponent(src))) return deny();
      // Serve the public original directly. Never relay an optimizer URL.
      url.pathname = decodeURIComponent(src);
    } else if (!assets.has(path) && !image(path) &&
      !/^\/_next\/static\/media\/[\w.-]+\.woff2$/.test(path)) return deny();
    const target = new URL(base);
    target.pathname = url.pathname;
    if (page && url.searchParams.get("lang") === "hi") target.search = "?lang=hi";
    const response = await fetch(target, { headers, method: req.method, redirect: "manual" });
    if (!response.ok) return deny(response.status === 404 ? 404 : 502);
    const type = response.headers.get("content-type") || "";
    if ((page || path === "/api/enquiry") && !response.headers.get("x-robots-tag")?.includes("noindex")) return deny(503);
    res.setHeader("Content-Type", type);
    if (page && type.includes("text/html") && req.method === "GET") {
      const html = await response.text();
      if (html.includes('id="__next_error__"')) return deny(502);
      return res.end(html.replace("</body>", `<script>setInterval(async()=>{try{if(document.hidden||document.activeElement?.closest('form')||document.querySelector('dialog[open], [role=dialog], iframe[src*=youtube]'))return;const r=await fetch('/review-version');if(r.ok&&(await r.text())!=='${revision}')location.reload()}catch{}},5000)</script></body>`));
    }
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch { deny(502); }
});
proxy.on("upgrade", (_, socket) => socket.destroy());
proxy.listen(0, "127.0.0.1", () => {
  const url = "http://127.0.0.1:"+proxy.address().port;
  console.log("Restricted proxy", url);
  const tunnel = spawn("cloudflared", ["tunnel", "--no-autoupdate", "--url", url], {stdio:"inherit"});
  tunnel.on("exit", code => process.exit(code ?? 0));
  for (const signal of ["SIGTERM","SIGINT"]) process.on(signal, () => {
    proxy.close();
    tunnel.kill();
  });
});
