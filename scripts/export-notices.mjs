import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { approval, privacy, terms, deletion } from "../src/components/legal/notices.ts";

const root = "netlify-public-notices";
mkdirSync(root + "/assets", { recursive: true });
copyFileSync("public/images/fatma_logo.webp", root + "/assets/logo.webp");
const pages = { "privacy-policy": privacy, "terms-and-conditions": terms, "data-deletion": deletion };
const home = {
  title: ["Public notices", "सार्वजनिक सूचनाएँ"],
  summary: ["Read Fatma Hospital’s policies and instructions in English or Hindi.", "फ़ातमा अस्पताल की नीतियाँ और निर्देश अंग्रेज़ी या हिन्दी में पढ़ें।"],
};
const address = `<address><a href="tel:+919297933313">9297933313</a>
<a href="mailto:fatmahospitalpurnea@gmail.com">fatmahospitalpurnea@gmail.com</a>
NH-31, Line Bazar, Near Kaptan Pul, Purnea, Bihar - 854301</address>`;
function pair(values) {
  return values.map((value, i) => `<span lang="${i ? "hi" : "en"}">${value.replaceAll("&","&amp;").replaceAll("<","&lt;")}</span>`).join("");
}
for (const [slug, page] of Object.entries({ "": home, ...pages })) {
  const base = slug ? "../" : "./";
  const links = Object.entries(pages).map(([path, item]) =>
    `<a href="${base}${path}/">${pair(item.title)}</a>`).join("\n");
  const content = page.sections ? `<nav><strong>${pair(["On this page","इस पन्ने पर"])}</strong><ol>
${page.sections.map(([title], i) => `<li><a href="#section-${i+1}">${pair(title)}</a></li>`).join("\n")}
</ol></nav>
<article>
${page.sections.map(([title, body, contact], i) =>
    `<section id="section-${i+1}"><h2>${pair(title)}</h2><p>${pair(body)}</p>${contact ? address : ""}</section>`).join("\n")}
</article>` : Object.entries(pages).map(([path, item]) =>
    `<a class="card" href="./${path}/"><h2>${pair(item.title)}</h2>${pair(item.summary)}</a>`).join("\n");
  mkdirSync(root + "/" + slug, { recursive: true });
  writeFileSync(root + "/" + slug + "/index.html", `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${page.title[0]} | Fatma Hospital</title>
<meta name="description" content="${page.summary[0]} Effective from 29 December 2026.">
<link rel="stylesheet" href="${base}assets/style.css">
<script defer src="${base}assets/script.js"></script>
</head>
<body>
<header class="wrap"><a href="${base}"><img width="54" height="54" src="${base}assets/logo.webp" alt="">Fatma Hospital</a>
<div role="group" aria-label="Language / भाषा"><button lang="en" aria-pressed="true">English</button><button lang="hi" aria-pressed="false">हिन्दी</button></div></header>
<main>
<div class="hero"><div class="wrap"><strong>${pair(["Patient information","रोगी जानकारी"])}</strong>
<h1>${pair(page.title)}</h1><p>${pair(page.summary)}</p><small>${pair(approval)}</small></div></div>
<div class="wrap ${slug ? "policy" : "cards"}">${content}</div>
</main>
<footer><div class="wrap"><a href="${base}">${pair(home.title)}</a>
${links}</div></footer>
</body>
</html>
`);
}
