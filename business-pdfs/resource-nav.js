(() => {
  const catalog = document.getElementById("resource-catalog");
  const links = [...catalog.querySelectorAll(".resource-shortcuts a")];
  const search = document.getElementById("resource-query");
  const status = catalog.querySelector(".resource-status");
  const reset = catalog.querySelector(".resource-reset");
  const all = links[0].hash;

  const directory = catalog.querySelector(".social-directory");
  const accounts = directory.querySelector(".social-directory-list");
  for (const card of catalog.querySelectorAll(".social-grid article")) {
    const name = card.querySelector("h3").textContent;
    const destination = card.querySelector('.actions a[target="_blank"]');
    const account = document.createElement("li");
    account.className = "social-account";
    account.dataset.socialQr = card.querySelector(".asset-preview").href;
    account.dataset.account = name;
    account.dataset.scanApp = card.dataset.icon === "douyin" ? "请用抖音扫码" : "";

    const icon = document.createElement("img");
    icon.src = `./social-icons/${card.dataset.icon}.svg`;
    icon.alt = "";
    icon.width = icon.height = 22;

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "social-account-qr";
    trigger.setAttribute("aria-label", `查看${name}二维码`);
    if (destination) {
      const link = document.createElement("a");
      link.href = destination.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute("aria-label", `在新标签页打开${name}`);
      link.append(icon, name);
      trigger.textContent = "扫码";
      account.append(link, trigger);
    } else {
      trigger.classList.add("social-account-qr-only");
      const hint = document.createElement("span");
      hint.className = "social-account-hint";
      hint.textContent = "扫码";
      hint.setAttribute("aria-hidden", "true");
      trigger.append(icon, name, hint);
      account.append(trigger);
    }
    accounts.append(account);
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
