// Light or dark, search, and copy buttons, as on Whittle's own site. Without it the page still has every model.

// Light or dark. What's chosen is kept; until then it follows the system.
const themeButton = document.querySelector(".theme");
if (themeButton) {
  themeButton.addEventListener("click", () => {
    const root = document.documentElement;
    const dark = root.dataset.theme
      ? root.dataset.theme === "dark"
      : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
  });
}

// Shared models
const gallery = document.getElementById("gallery");
const q = document.getElementById("q");
const none = document.getElementById("none");

let device = "";

function filter() {
  const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
  let shown = 0;
  for (const card of gallery.children) {
    const on = !device || card.dataset.devices.split(" ").includes(device);
    const hit = on && words.every((w) => card.dataset.words.includes(w));
    card.hidden = !hit;
    if (hit) shown++;
  }
  none.hidden = shown > 0;
}

if (gallery && q) q.addEventListener("input", filter);

// Which device's models are shown: all, a Mac's or an iPhone's.
for (const b of document.querySelectorAll(".devices button")) {
  b.addEventListener("click", () => {
    device = b.dataset.device;
    for (const other of document.querySelectorAll(".devices button")) other.setAttribute("aria-pressed", String(other === b));
    filter();
  });
}

document.addEventListener("click", (ev) => {
  const b = ev.target.closest(".copy");
  if (!b || !navigator.clipboard) return;
  navigator.clipboard.writeText(b.dataset.copy).then(() => {
    const was = b.textContent;
    b.classList.add("done");
    b.textContent = "Copied";
    setTimeout(() => {
      b.classList.remove("done");
      b.textContent = was;
    }, 1200);
  });
});
