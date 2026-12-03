async function initializeEventCountdown() {
  const banner = document.querySelector(".event-countdown");
  const list = banner.querySelector(".event-countdown-list");
  const scheduleUrl = new URL(banner.querySelector(".event-countdown-link").href);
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
    const url = new URL(scheduleUrl);
    url.hash = card.id;

    return {
      name: card.dataset.event,
      start: getDay(start.dateTime),
      end: getDay(end.dateTime),
      calendar: new Intl.DateTimeFormat("en", {
        timeZone: card.dataset.timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }),
      url,
    };
  });
  if (!events.length) return;

  let previousState;
  function renderCountdown() {
    const now = new Date();
    const daysUntil = events.map(event => {
      const parts = Object.fromEntries(event.calendar.formatToParts(now).map(part => [part.type, part.value]));
      const today = getDay(`${parts.year}-${parts.month}-${parts.day}`);
      return today <= event.end ? event.start - today : null;
    });
    const state = daysUntil.join(",");
    if (state === previousState) return;
    previousState = state;

    const items = events.flatMap((event, index) => {
      const days = daysUntil[index];
      if (days === null || days > 14) return [];

      const link = document.createElement("a");
      link.href = event.url;
      const status = document.createElement("strong");
      status.textContent = days > 0 ? `还有 ${days} 天` : "进行中";
      link.append(event.name + " ", status);
      const item = document.createElement("li");
      item.append(link);
      return [item];
    });

    if (!items.length) {
      const item = document.createElement("li");
      item.textContent = "未来 14 天暂无活动";
      items.push(item);
    }

    list.replaceChildren(...items);
    banner.hidden = false;
  }

  renderCountdown();
  setInterval(renderCountdown, 60000);
  window.addEventListener("pageshow", renderCountdown);
}

initializeEventCountdown().catch(error => console.warn("Unable to load the GLA event countdown", error));
