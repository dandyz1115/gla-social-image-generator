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
      name: card.dataset.event,
      nameEn: card.dataset.eventEn,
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
    const daysUntil = events.map(event => {
      const parts = Object.fromEntries(event.calendar.formatToParts(now).map(part => [part.type, part.value]));
      const today = getDay(`${parts.year}-${parts.month}-${parts.day}`);
      return today <= event.end ? event.start - today : null;
    });
    const state = `${english}:${daysUntil.join(",")}`;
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

    const items = events.flatMap((event, index) => {
      const days = daysUntil[index];
      if (event.status) updateEventStatus(event.status, days, english);
      if (days === null || days > 14) return [];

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
    const originalTitle = document.title;
    const pageUrl = new URL(window.location.href);

    function selectLanguage(language, updateUrl = false) {
      const english = language === "en";
      document.documentElement.lang = language;
      document.title = english ? "GLA Event Schedule · GLA Business Tools" : originalTitle;
      for (const [node, chinese] of text) node.textContent = english ? node.dataset.en : chinese;
      for (const [node, chinese] of labels) node.setAttribute("aria-label", english ? node.dataset.enLabel : chinese);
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
