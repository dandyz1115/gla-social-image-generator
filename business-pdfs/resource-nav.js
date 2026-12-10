(() => {
  const catalog = document.getElementById("resource-catalog");
  const links = [...catalog.querySelectorAll(".resource-shortcuts a")];
  const search = document.getElementById("resource-query");
  const status = catalog.querySelector(".resource-status");
  const reset = catalog.querySelector(".resource-reset");
  const all = links[0].hash;

  const directory = catalog.querySelector(".social-directory");
  const accountLinks = directory.querySelector("nav");
  for (const card of catalog.querySelectorAll(".social-grid article")) {
    const name = card.querySelector("h3").textContent;
    const qr = card.querySelector(".actions [data-social-qr]");
    if (qr) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.socialQr = qr.href;
      button.dataset.account = name;
      qr.dataset.account = name;
      const hint = document.createElement("small");
      hint.setAttribute("aria-hidden", "true");
      hint.textContent = "扫码";
      button.append(name, hint);
      accountLinks.append(button);
      continue;
    }
    const link = document.createElement("a");
    link.href = card.querySelector('.actions a[target="_blank"]').href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", `在新标签页打开${name}`);
    const arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    link.append(name, arrow);
    accountLinks.append(link);
  }
  const compact = matchMedia("(max-width: 1000px)");
  function setDirectoryLayout() {
    directory.open = !compact.matches;
  }
  setDirectoryLayout();
  compact.addEventListener("change", setDirectoryLayout);
  directory.hidden = false;

  function normalize(value) {
    return value.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
  }

  const groups = links.slice(1).map(link => {
    const heading = document.getElementById(link.hash.slice(1));
    const section = heading.closest("section");
    const groupName = link.textContent + " " + heading.textContent;
    const cards = [...section.querySelectorAll("article")].map(element => ({
      element,
      text: normalize(groupName + " " + element.textContent)
    }));
    return { link, section, cards };
  });

  function filterResources() {
    const selected = links.find(link => link.hash === location.hash) || links[0];
    const words = normalize(search.value).split(" ").filter(Boolean);
    let count = 0;

    for (const link of links) {
      if (link === selected) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    for (const { link, section, cards } of groups) {
      const inCategory = selected.hash === all || selected === link;
      let sectionCount = 0;
      for (const { element, text } of cards) {
        const visible = inCategory && words.every(word => text.includes(word));
        if (!visible && !element.hidden) element.querySelector("video")?.pause();
        element.hidden = !visible;
        if (visible) sectionCount++;
      }
      section.hidden = sectionCount === 0;
      count += sectionCount;
    }
    status.textContent = !count ? "没有找到匹配的资料" :
      words.length || selected.hash !== all ? `共 ${count} 项资料` : "";
    reset.hidden = count !== 0;
  }

  function showResults() {
    filterResources();
    if (catalog.getBoundingClientRect().top < 0) catalog.scrollIntoView();
  }

  function selectCategory(hash) {
    if (location.hash !== hash) history.pushState(null, "", hash);
    showResults();
  }

  for (const link of links) {
    link.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      selectCategory(link.hash);
    });
  }

  search.addEventListener("input", showResults);
  reset.addEventListener("click", () => {
    search.value = "";
    selectCategory(all);
    search.focus({ preventScroll: true });
  });
  window.addEventListener("hashchange", showResults);
  window.addEventListener("pageshow", filterResources);
  catalog.querySelector(".resource-search").hidden = false;
  filterResources();
})();
