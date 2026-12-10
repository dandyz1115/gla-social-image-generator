"use strict";

const search = document.querySelector("#search");
const fields = ["owner", "size", "type"].filter((field) => document.getElementById(field));
const filters = Object.fromEntries(fields.map((field) => [field, document.getElementById(field)]));
const cards = document.querySelector("#cards");
const status = document.querySelector("#status");
const pagination = document.querySelector("#pagination");
const preview = document.querySelector("#preview");
const previewImage = document.querySelector("#preview-image");
const pageSize = 30;
let images = [];
let matches = [];
let layoutFrame = 0;
const masonryObserver = typeof ResizeObserver === "function" ? new ResizeObserver(scheduleMasonry) : null;

function scheduleMasonry() {
  if (!layoutFrame) layoutFrame = requestAnimationFrame(layoutMasonry);
}

function layoutMasonry() {
  layoutFrame = 0;
  const items = [...cards.children];
  const width = cards.getBoundingClientRect().width;
  if (!items.length || !width) {
    cards.classList.remove("is-masonry");
    cards.style.removeProperty("height");
    return;
  }

  const style = getComputedStyle(cards);
  const columns = Number(style.getPropertyValue("--gallery-columns"));
  const gap = parseFloat(style.getPropertyValue("--gallery-gap"));
  const columnStep = (width + gap) / columns;
  const columnBottoms = Array(columns).fill(0);

  cards.classList.add("is-masonry");
  const heights = items.map((item) => item.getBoundingClientRect().height);
  items.forEach((item, index) => {
    // Keep DOM order and place each new card below the shortest column.
    const top = Math.min(...columnBottoms);
    const column = columnBottoms.indexOf(top);
    item.style.transform = `translate(${column * columnStep}px, ${top}px)`;
    columnBottoms[column] = top + heights[index] + gap;
  });
  cards.style.height = `${Math.max(...columnBottoms) - gap}px`;
}

function normalized(value) {
  return value.normalize("NFKC").toLowerCase().replace(/[×＊*]/g, "x").trim();
}

function describe(entry) {
  return [entry.size, entry.type, entry.owner].filter(Boolean).join(" · ");
}

const originalsBase = window.GLA_ORIGINALS_BASE
  ? new URL(window.GLA_ORIGINALS_BASE)
  : new URL("./", location.href);

function originalURL(entry) {
  if (!/^originals\/[0-9a-f]{20}\.(png|jpe?g|webp)$/i.test(entry.original)) {
    throw new Error("Invalid original path");
  }
  return new URL(entry.original, originalsBase);
}

function downloadLink(link, entry) {
  link.href = originalURL(entry).href;
  link.removeAttribute("download");
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.onclick = async (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link.getAttribute("aria-busy") === "true") return;
    link.setAttribute("aria-busy", "true");
    const notice = document.querySelector("#download-notice");
    document.querySelectorAll(".original-fallback").forEach((node) => node.remove());
    notice.textContent = "正在下载原图…";
    try {
      const response = await fetch(originalURL(entry), {
        mode: "cors", credentials: "omit", redirect: "error",
        signal: AbortSignal.timeout(60000),
      });
      if (!response.ok || !response.headers.get("Content-Type")?.startsWith("image/")) {
        throw new Error("Original unavailable");
      }
      const url = URL.createObjectURL(await response.blob());
      try {
        const file = document.createElement("a");
        file.href = url;
        file.download = entry.filename;
        document.body.append(file);
        file.click();
        file.remove();
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
      notice.textContent = "已发起原图下载。";
    } catch {
      notice.textContent = "下载未完成，可直接打开原图后另存。";
      const fallback = document.createElement("a");
      fallback.className = "original-fallback";
      fallback.href = originalURL(entry).href;
      fallback.textContent = "直接打开原图";
      fallback.target = "_blank";
      fallback.rel = "noopener noreferrer";
      link.insertAdjacentElement("afterend", fallback);
    } finally {
      link.removeAttribute("aria-busy");
    }
  };
}

function openPreview(entry) {
  document.querySelector("#preview-title").textContent = entry.company;
  document.querySelector("#preview-meta").textContent = [describe(entry), entry.variant].filter(Boolean).join(" · ");
  previewImage.alt = entry.company + " 效果图";
  previewImage.src = originalURL(entry).href;
  downloadLink(document.querySelector("#preview-download"), entry);
  preview.showModal();
}

function renderPage(page) {
  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize, matches.length);
  const fragment = document.createDocumentFragment();
  for (const entry of matches.slice(start, end)) {
    const card = document.createElement("article");
    card.className = "booth-card";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "booth-image";
    button.setAttribute("aria-label", "预览 " + entry.company + " " + describe(entry));
    button.addEventListener("click", () => openPreview(entry));
    const thumbnail = document.createElement("img");
    thumbnail.alt = "";
    thumbnail.loading = "lazy";
    thumbnail.decoding = "async";
    thumbnail.src = entry.thumbnail;
    button.append(thumbnail);

    const content = document.createElement("div");
    content.className = "booth-content";
    const title = document.createElement("h2");
    title.textContent = entry.company;
    const meta = document.createElement("p");
    meta.className = "booth-meta";
    meta.textContent = describe(entry);
    content.append(title, meta);
    if (entry.variant) {
      const variant = document.createElement("p");
      variant.className = "booth-variant";
      variant.textContent = entry.variant;
      content.append(variant);
    }
    const link = document.createElement("a");
    link.className = "download";
    link.textContent = "下载原图";
    link.setAttribute("aria-label", "下载 " + entry.company + " " + describe(entry) + " 原图");
    downloadLink(link, entry);
    content.append(link);
    card.append(button, content);
    fragment.append(card);
  }
  masonryObserver?.disconnect();
  cards.replaceChildren(fragment);
  if (masonryObserver) {
    masonryObserver.observe(cards);
    for (const card of cards.children) masonryObserver.observe(card);
    scheduleMasonry();
  }
  const pageCount = Math.ceil(matches.length / pageSize);
  status.textContent = matches.length
    ? `共 ${matches.length} 张 · 第 ${page} / ${pageCount} 页 · 显示第 ${start + 1}–${end} 张`
    : "没有找到符合条件的效果图。";
  renderPagination(page, pageCount);
}

function renderPagination(page, pageCount) {
  pagination.replaceChildren();
  pagination.hidden = pageCount <= 1;
  if (pagination.hidden) return;

  function addButton(label, destination, disabled = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "quiet";
    button.textContent = label;
    button.disabled = disabled;
    button.addEventListener("click", () => {
      renderPage(destination);
      status.focus({ preventScroll: true });
      status.scrollIntoView({ block: "start" });
    });
    pagination.append(button);
    return button;
  }

  addButton("上一页", page - 1, page === 1);
  for (let number = 1; number <= pageCount; number++) {
    const button = addButton(String(number), number, number === page);
    button.setAttribute("aria-label", `第 ${number} 页`);
    if (number === page) button.setAttribute("aria-current", "page");
  }
  addButton("下一页", page + 1, page === pageCount);
}

function applyFilters() {
  const terms = normalized(search.value).split(/\s+/).filter(Boolean);
  matches = images.filter((entry) =>
    fields.every((field) => !filters[field].value || entry[field] === filters[field].value) &&
    terms.every((term) => entry.searchText.includes(term))
  );
  renderPage(1);
}

async function loadImages() {
  try {
    const response = await fetch("./catalog.json");
    if (!response.ok) throw new Error("Catalog unavailable");
    images = await response.json();
    for (const entry of images) {
      const compactSize = entry.size.replace(/[^0-9]/g, "");
      const reversedSize = entry.size.replace(/^(\d+)×(\d+)m$/, "$2×$1m");
      entry.searchText = normalized([entry.filename, entry.company, describe(entry), entry.variant, compactSize, reversedSize, reversedSize.replace(/[^0-9]/g, "")].join(" "));
    }
    for (const field of fields) {
      const values = [...new Set(images.map((entry) => entry[field]).filter(Boolean))].sort();
      for (const value of values) filters[field].add(new Option(value, value));
      filters[field].addEventListener("change", applyFilters);
    }
    search.addEventListener("input", applyFilters);
    document.querySelector("#clear").addEventListener("click", () => {
      search.value = "";
      for (const field of fields) filters[field].value = "";
      applyFilters();
      search.focus();
    });
    applyFilters();
  } catch {
    status.textContent = "图库暂时无法加载，请刷新页面重试。";
  }
}

document.querySelector("#close-preview").addEventListener("click", () => preview.close());
preview.addEventListener("close", () => previewImage.removeAttribute("src"));
loadImages();
