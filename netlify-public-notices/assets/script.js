const buttons = document.querySelectorAll("button[lang]");
function selectLanguage(language) {
  document.documentElement.lang = language;
  document.title = document.querySelector(`h1 span[lang="${language}"]`).textContent + " | Fatma Hospital";
  for (const button of buttons) button.setAttribute("aria-pressed", String(button.lang === language));
}
for (const button of buttons) {
  button.addEventListener("click", () => {
    selectLanguage(button.lang);
    try { localStorage.setItem("fh-language", button.lang); } catch { /* Storage is optional. */ }
  });
}
try {
  if (localStorage.getItem("fh-language") === "hi") selectLanguage("hi");
} catch { /* Keep English by default. */ }
