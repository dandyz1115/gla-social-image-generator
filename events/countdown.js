function initializeEventArchive() {
  const archive = document.querySelector("#past-events");
  if (!archive) return null;

  const grid = document.querySelector(".event-grid");
  const scrollHint = document.querySelector(".event-scroll-hint");
  const yearList = archive.querySelector(".event-archive-years");
  const period = archive.querySelector(".event-archive-period");
  const years = new Map([...yearList.children].map(section => [Number(section.dataset.eventYear), section]));
  const generatedYears = new Set();
  const rows = new Map();

  function getYearList(year) {
    let section = years.get(year);
    if (!section) {
      section = document.createElement("details");
      section.className = "event-archive-year";
      section.dataset.eventYear = year;
      const summary = document.createElement("summary");
      summary.append(String(year), " ", document.createElement("span"));
      section.append(summary);
      const nextYear = [...yearList.children].find(child => Number(child.dataset.eventYear) < year);
      yearList.insertBefore(section, nextYear ?? null);
      years.set(year, section);
      generatedYears.add(year);
    }

    let list = section.querySelector(".event-archive-list");
    if (!list) {
      list = document.createElement("ul");
      list.className = "event-archive-list";
      section.append(list);
    }
    return list;
  }

  function revealLinkedEvent() {
    const item = rows.get(window.location.hash.slice(1));
    if (!item) return;
    archive.open = true;
    item.closest(".event-archive-year").open = true;
    item.scrollIntoView({ block: "center" });
  }

  window.addEventListener("hashchange", revealLinkedEvent);

  return function renderArchive(events, timings, english, formatEventDates, dayLength) {
    let linkedEventAdded = false;
    for (const [index, event] of events.entries()) {
      const { card } = event;
      let row = rows.get(event.id);
      if (!timings[index].archived) {
        if (row) {
          row.remove();
          rows.delete(event.id);
          card.id = event.id;
        }
        card.hidden = false;
        continue;
      }

      card.hidden = true;
      card.removeAttribute("id");
      const startsAt = new Date(event.start * dayLength);
      const endsAt = new Date(event.end * dayLength);
      if (!row) {
        row = document.createElement("li");
        row.className = "event-archive-item";
        row.id = event.id;
        row.dataset.endDate = endsAt.toISOString().slice(0, 10);
        const list = getYearList(endsAt.getUTCFullYear());
        const before = [...list.children].find(item => {
          const date = item.dataset.endDate ?? item.querySelector(".event-archive-date time:last-of-type")?.dateTime;
          return date && date < row.dataset.endDate;
        });
        list.insertBefore(row, before ?? null);
        rows.set(event.id, row);
        linkedEventAdded ||= window.location.hash === `#${event.id}`;
      }

      const date = document.createElement("div");
      date.className = "event-archive-date";
      date.textContent = formatEventDates(startsAt, endsAt);
      const detail = document.createElement("div");
      const link = document.createElement("a");
      const website = card.querySelector(".event-card-footer a");
      link.href = website.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = card.querySelector("h2").textContent;
      detail.append(link);

      if (card.hasAttribute("data-milestone")) {
        const badge = document.createElement("span");
        badge.className = "event-archive-milestone";
        badge.textContent = english ? "Milestone" : "里程碑";
        detail.append(badge);
      }
      for (const source of card.querySelectorAll(".event-card-location, .event-card-venue")) {
        const paragraph = document.createElement("p");
        paragraph.textContent = source.textContent;
        detail.append(paragraph);
      }
      row.replaceChildren(date, detail);
    }

    for (const [year, section] of years) {
      const count = section.querySelector(".event-archive-list")?.childElementCount ?? 0;
      if (!count && generatedYears.has(year)) {
        section.remove();
        years.delete(year);
        generatedYears.delete(year);
        continue;
      }
      section.querySelector("summary span").textContent = english
        ? `${count} ${count === 1 ? "record" : "records"}`
        : `${count} 条`;
    }
    period.textContent = `${yearList.lastElementChild.dataset.eventYear}–${yearList.firstElementChild.dataset.eventYear}`;
    grid.hidden = events.every(event => event.card.hidden);
    if (scrollHint) scrollHint.hidden = grid.hidden;
    if (linkedEventAdded) revealLinkedEvent();
  };
}

async function initializeEventCountdown() {
  const banner = document.querySelector(".event-countdown");
  const list = banner.querySelector(".event-countdown-list");
  const scheduleLink = banner.querySelector(".event-countdown-link");
  const toggle = banner.querySelector(".event-countdown-toggle");
  const preferenceKey = "gla-event-countdown-collapsed";
  let collapsed = false;

  function updateVisibility() {
    if (!toggle) return;
    const english = document.documentElement.lang === "en";
    toggle.textContent = collapsed ? (english ? "Expand" : "展开") : (english ? "Collapse" : "收起");
    toggle.setAttribute("aria-expanded", String(!collapsed));
    list.hidden = collapsed;
  }

  function restoreVisibility() {
    try {
      collapsed = localStorage.getItem(preferenceKey) === "true";
    } catch {
      // Storage can be disabled without affecting the current page's control.
    }
    updateVisibility();
  }

  if (toggle) {
    restoreVisibility();
    toggle.addEventListener("click", () => {
      collapsed = !collapsed;
      try {
        localStorage.setItem(preferenceKey, String(collapsed));
      } catch {
        // Keep the in-page value if browser storage is unavailable.
      }
      updateVisibility();
    });
    window.addEventListener("storage", event => {
      if (event.key === preferenceKey || event.key === null) restoreVisibility();
    });
    window.addEventListener("pageshow", restoreVisibility);
  }

  const scheduleUrl = new URL(scheduleLink.href);
  const languagePicker = document.querySelector(".event-language");
  const clock = banner.querySelector(".event-countdown-clock");
  const clockFormatter = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  function renderClock() {
    if (!clock) return;
    const now = new Date();
    const label = document.documentElement.lang === "en" ? "Beijing time" : "北京时间";
    clock.dateTime = now.toISOString();
    clock.textContent = `${label} ${clockFormatter.format(now)}`;
    clock.hidden = false;
  }

  const dayLength = 86400000;
  const eventWindowDays = 14;
  const getDay = date => Date.parse(date) / dayLength;
  let schedule = document;

  if (!schedule.querySelector("[data-event]")) {
    const response = await fetch(scheduleUrl, { cache: "no-cache" });
    if (!response.ok) return;
    schedule = new DOMParser().parseFromString(await response.text(), "text/html");
  }

  const events = [...schedule.querySelectorAll("[data-event]")].map(card => {
    const [start, end = start] = card.querySelectorAll("time[datetime]");
    return {
      id: card.id,
      card,
      name: card.dataset.event,
      nameEn: card.querySelector("h2").dataset.en,
      status: schedule === document ? card.querySelector(".event-card-status") : null,
      start: getDay(start.dateTime),
      end: getDay(end.dateTime),
      calendar: new Intl.DateTimeFormat("en", {
        timeZone: card.dataset.timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }),
    };
  });
  if (!events.length) return;
  const renderArchive = schedule === document ? initializeEventArchive() : null;

  function updateEventStatus(status, days, english) {
    if (days === null) {
      status.dataset.state = "ended";
      status.textContent = english ? "Ended" : "已结束";
    } else if (days > 0) {
      status.dataset.state = "upcoming";
      const number = document.createElement("span");
      number.className = "event-countdown-days";
      number.textContent = days;
      const unit = english ? (days === 1 ? "day" : "days") : "天";
      status.replaceChildren(english ? "Opens in " : "距开幕 ", number, " " + unit);
    } else {
      status.dataset.state = "active";
      status.textContent = english ? "In progress" : "进行中";
    }
    status.hidden = false;
  }

  let previousState;
  function renderCountdown() {
    const english = languagePicker && document.documentElement.lang === "en";
    const now = new Date();
    const timings = events.map(event => {
      const parts = Object.fromEntries(event.calendar.formatToParts(now).map(part => [part.type, part.value]));
      const today = getDay(`${parts.year}-${parts.month}-${parts.day}`);
      return {
        days: today <= event.end ? event.start - today : null,
        archived: today - event.end > eventWindowDays,
      };
    });
    const state = JSON.stringify([english, timings]);
    if (state === previousState) return;
    previousState = state;

    const localizedUrl = new URL(scheduleUrl);
    if (english) localizedUrl.searchParams.set("lang", "en");
    scheduleLink.href = localizedUrl;
    const dateFormatter = new Intl.DateTimeFormat(english ? "en-GB" : "zh-CN", {
      timeZone: "UTC",
      month: english ? "short" : "long",
      day: "numeric",
    });

    function formatEventDates(startsAt, endsAt) {
      if (english || startsAt.getTime() === endsAt.getTime()) {
        return dateFormatter.formatRange(startsAt, endsAt);
      }

      const startYear = startsAt.getUTCFullYear();
      const endYear = endsAt.getUTCFullYear();
      if (startYear !== endYear) {
        return `${startYear}年${dateFormatter.format(startsAt)}–${endYear}年${dateFormatter.format(endsAt)}`;
      }
      if (startsAt.getUTCMonth() === endsAt.getUTCMonth()) {
        return `${startsAt.getUTCMonth() + 1}月${startsAt.getUTCDate()}–${endsAt.getUTCDate()}日`;
      }
      return `${dateFormatter.format(startsAt)}–${dateFormatter.format(endsAt)}`;
    }

    renderArchive?.(events, timings, english, formatEventDates, dayLength);

    const items = events.flatMap((event, index) => {
      const { days } = timings[index];
      if (event.status) updateEventStatus(event.status, days, english);
      if (days === null || days > eventWindowDays) return [];

      const link = document.createElement("a");
      const eventUrl = new URL(localizedUrl);
      eventUrl.hash = event.id;
      link.href = eventUrl;

      const description = document.createElement("span");
      description.className = "event-countdown-description";
      const name = document.createElement("span");
      name.className = "event-countdown-name";
      name.textContent = english ? event.nameEn : event.name;
      const date = document.createElement("span");
      date.className = "event-countdown-date";
      const startsAt = new Date(event.start * dayLength);
      const endsAt = new Date(event.end * dayLength);
      date.textContent = formatEventDates(startsAt, endsAt);
      description.append(name, date);

      const status = document.createElement("strong");
      status.className = "event-countdown-status";
      updateEventStatus(status, days, english);
      link.append(description, status);
      const item = document.createElement("li");
      item.append(link);
      return [item];
    });

    if (!items.length) {
      const item = document.createElement("li");
      item.textContent = english ? "No events in the next 14 days" : "未来 14 天暂无活动";
      items.push(item);
    }

    list.replaceChildren(...items);
    banner.hidden = false;
  }

  if (languagePicker) {
    const buttons = [...languagePicker.querySelectorAll("[data-event-language]")];
    const labels = [...document.querySelectorAll("[data-en-label]")].map(node => [node, node.getAttribute("aria-label")]);
    const text = [...document.querySelectorAll("[data-en]")].map(node => [node, node.textContent]);
    const destinations = [...document.querySelectorAll("[data-en-href]")].map(node => [node, node.getAttribute("href")]);
    const description = document.querySelector('meta[name="description"]');
    const originalDescription = description.content;
    const originalTitle = document.title;
    const pageUrl = new URL(window.location.href);

    function selectLanguage(language, updateUrl = false) {
      const english = language === "en";
      document.documentElement.lang = language;
      document.title = english ? document.querySelector("h1").dataset.en + " · GLA Business Tools" : originalTitle;
      description.content = english ? description.dataset.enContent : originalDescription;
      for (const [node, chinese] of text) node.textContent = english ? node.dataset.en : chinese;
      for (const [node, chinese] of labels) node.setAttribute("aria-label", english ? node.dataset.enLabel : chinese);
      for (const [node, chinese] of destinations) node.setAttribute("href", english ? node.dataset.enHref : chinese);
      for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.eventLanguage === language));

      if (updateUrl && window.location.protocol !== "file:") {
        const url = new URL(window.location.href);
        if (english) url.searchParams.set("lang", "en");
        else url.searchParams.delete("lang");
        window.history.replaceState(null, "", url);
      }
      renderCountdown();
      renderClock();
      updateVisibility();
    }

    for (const button of buttons) {
      button.addEventListener("click", () => selectLanguage(button.dataset.eventLanguage, true));
    }
    selectLanguage(pageUrl.searchParams.get("lang") === "en" ? "en" : "zh-CN");
    languagePicker.hidden = false;
  }

  renderCountdown();
  renderClock();
  setInterval(renderClock, 1000);
  setInterval(renderCountdown, 60000);
  window.addEventListener("pageshow", renderCountdown);
}

initializeEventCountdown().catch(error => console.warn("Unable to load the GLA event countdown", error));
