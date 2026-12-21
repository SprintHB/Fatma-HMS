import assert from "node:assert/strict";

const base = process.argv[2] || "http://localhost:3000";
const read = async (path) => {
  const response = await fetch(new URL(path, base), {
    headers: { "user-agent": "Googlebot" },
    redirect: "manual",
  });
  assert.equal(response.status, 200, path);
  return response.text();
};
const robots = await read("/robots.txt");
const sitemap = new URL(robots.match(/Sitemap:\s*(\S+)/i)[1]);
assert.equal(sitemap.pathname, "/sitemap.xml");
const xml = await read(sitemap.pathname);
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (m) => new URL(m[1]),
);
const paths = new Set(urls.map((u) => u.pathname));
assert.equal(paths.size, urls.length);
for (const path of [
  "/",
  "/about",
  "/announcements",
  "/about/leadership",
  "/doctors",
  "/careers",
  "/gallery",
  "/specialities",
  "/contact",
  "/blogs",
])
  assert(paths.has(path), path);
const titles = new Set(),
  descriptions = new Set(),
  types = new Set();
for (const url of urls) {
  assert.equal(url.origin, sitemap.origin);
  assert(!/^\/(?:api|portal|staff|patient|admin)\b/.test(url.pathname));
  const html = await read(url.pathname);
  const meta = (key) =>
    html.match(
      new RegExp('<meta (?:name|property)="' + key + '" content="([^"]+)"'),
    )?.[1];
  assert.equal(
    new URL(html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]).href,
    url.href,
  );
  assert.equal(new URL(meta("og:url")).href, url.href);
  assert.match(meta("og:image") || "", /^https?:\/\//);
  assert.equal(meta("twitter:card"), "summary_large_image");
  assert(!meta("robots")?.includes("noindex"), url.pathname);
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = meta("description");
  assert(title && !titles.has(title), url.pathname + " title");
  assert(
    description && !descriptions.has(description),
    url.pathname + " description",
  );
  titles.add(title);
  descriptions.add(description);
  for (const match of html.matchAll(
    /<script type="application\/ld\+json">([^<]+)<\/script>/g,
  )) {
    for (const node of JSON.parse(match[1])["@graph"]) types.add(node["@type"]);
  }
}
for (const t of ["Hospital", "WebSite", "ItemList"]) assert(types.has(t), t);
if (urls.some((u) => u.pathname.startsWith("/blogs/")))
  for (const t of ["BlogPosting", "BreadcrumbList"]) assert(types.has(t), t);
const admin = await fetch(new URL("/admin", base), { redirect: "manual" });
assert.equal(admin.status, 307);
assert.equal(new URL(admin.headers.get("location"), base).pathname, "/admin/login");
const staff=await fetch(new URL("/staff",base),{redirect:"manual"});
assert.equal(staff.status,307);
assert.equal(new URL(staff.headers.get("location"),base).pathname,"/admin/login");
for (const path of ["/admin/login", "/patient", "/privacy", "/terms"]) {
  if (!paths.has(path))
    assert.match(await read(path), /<meta name="robots" content="noindex/);
}
console.log(
  "SEO checks passed for",
  urls.length,
  "sitemap entries.",
  [...types].join(", "),
);
