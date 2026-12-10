const shortcuts = [...document.querySelectorAll(".resource-shortcuts a")];
const headings = shortcuts.map(link => document.getElementById(link.hash.slice(1)));
let currentLink;
let scheduled = false;

function updateCurrentSection() {
  scheduled = false;
  const last = headings.length - 1;
  const atBottom = window.scrollY > 0 &&
    Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight;
  let index = 0;
  for (let i = 1; i <= last; i++) {
    if (headings[i].getBoundingClientRect().top > 18) break;
    index = i;
  }
  if (atBottom) index = last;
  const link = shortcuts[index];
  if (link === currentLink) return;
  currentLink?.removeAttribute("aria-current");
  link.setAttribute("aria-current", "location");
  currentLink = link;
}

function scheduleUpdate() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updateCurrentSection);
}

window.addEventListener("scroll", scheduleUpdate, { passive: true });
window.addEventListener("resize", scheduleUpdate);
window.addEventListener("pageshow", scheduleUpdate);
new ResizeObserver(scheduleUpdate).observe(document.body);
updateCurrentSection();
