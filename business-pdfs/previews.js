const viewer = document.querySelector("#image-preview");
const title = viewer.querySelector("strong");
const image = viewer.querySelector("img");
const paging = viewer.querySelector("footer");
const previous = viewer.querySelector("[data-prev]");
const next = viewer.querySelector("[data-next]");
let active;
let page;

function showPage(number) {
  const count = Number(active.dataset.pages || 1);
  page = Math.max(1, Math.min(count, number));
  const version = active.dataset.version ? `?v=${encodeURIComponent(active.dataset.version)}` : "";
  image.src = active.dataset.edition
    ? `./previews/proposal-${active.dataset.edition}-${page}.webp${version}`
    : active.href;
  image.alt = count > 1 ? `${title.textContent}，第${page}页` : title.textContent;
  paging.hidden = count === 1;
  previous.disabled = page === 1;
  next.disabled = page === count;
  paging.querySelector("span").textContent = `${page} / ${count}`;
}

document.querySelectorAll(".asset-preview").forEach(link => {
  link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    active = link;
    title.textContent = link.closest("article").querySelector("h3").textContent;
    showPage(1);
    viewer.showModal();
  });
});
viewer.querySelector("[data-close]").addEventListener("click", () => viewer.close());
previous.addEventListener("click", () => showPage(page - 1));
next.addEventListener("click", () => showPage(page + 1));
viewer.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft") showPage(page - 1);
  if (event.key === "ArrowRight") showPage(page + 1);
});
