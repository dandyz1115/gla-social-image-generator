"use strict";

const leadsSidebar = document.querySelector(".leads-sidebar");
const leadsGrid = document.querySelector(".market-grid");
const leadsPrompt = document.querySelector("#market-prompt");
const leadsRegion = document.querySelector("#market-region");
const leadsGoal = document.querySelector("#market-goal");
const leadsSearch = document.querySelector("#market-search");
const leadsResults = document.querySelector("#market-results");
const leadsEmpty = document.querySelector("#market-empty");

function createClockFormatter(timeZone) {
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone, month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit",
    hourCycle: "h23", timeZoneName: "longOffset",
  });
}

function updateClock(clock, formatter, now) {
  const { month, day, hour, minute, timeZoneName } = Object.fromEntries(
    formatter.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  const offset = timeZoneName.replace(/^GMT/, "UTC");
  clock.dateTime = now.toISOString();
  clock.textContent = `${month}月${day}日 ${hour}:${minute} · ${offset}`;
}

const leadMarkets = [...document.querySelectorAll("[data-market]")].map(card => {
  const head = card.querySelector(".market-card-head");
  const insights = card.querySelector(".market-insights");
  const profile = `${head.textContent} ${insights.textContent}`.toLocaleLowerCase();
  const clockRow = document.createElement("p");
  const clock = document.createElement("time");
  clockRow.className = "market-clock";
  clockRow.append(`${card.dataset.clockCity}当地时间 · `, clock);
  head.append(clockRow);

  return {
    card,
    key: card.dataset.market,
    clock,
    clockFormatter: createClockFormatter(card.dataset.clockZone),
    channelHeading: card.querySelector(".market-channel-heading"),
    profile,
    channels: [...card.querySelectorAll("[data-goals]")].map(item => ({
      item,
      goals: item.dataset.goals.split(" "),
      text: item.textContent.toLocaleLowerCase(),
    })),
  };
});

const localClockRow = document.querySelector("#lead-local-clock");
const localClock = localClockRow.querySelector("time");
const localZone = document.querySelector("#lead-local-zone");
const globeStage = document.querySelector("#globe-stage");
const globePreview = globeStage.querySelector(".globe-fallback");
const dayPreview = globePreview.getAttribute("src");
let clockTimer;

function updateMarketClocks() {
  window.clearTimeout(clockTimer);
  const now = new Date();
  const formatter = createClockFormatter();
  localZone.textContent = `本地时区 ${formatter.resolvedOptions().timeZone}`;
  updateClock(localClock, formatter, now);
  for (const { clock, clockFormatter } of leadMarkets) updateClock(clock, clockFormatter, now);
  localClockRow.hidden = false;
  if (!globeStage.classList.contains("is-interactive")) {
    const hour = now.getHours();
    const preview = hour < 6 || hour >= 18 ? globePreview.dataset.nightSrc : dayPreview;
    if (globePreview.getAttribute("src") !== preview) globePreview.src = preview;
  }
  clockTimer = window.setTimeout(updateMarketClocks, 60_000 - now.getTime() % 60_000);
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateMarketClocks();
});
updateMarketClocks();

let selectedLeadRegion = "";
function filterLeadMarkets() {
  const region = leadsRegion.value;
  const goal = leadsGoal.value;
  const words = leadsSearch.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const isFiltered = Boolean(region || goal || words.length);
  let marketsShown = 0;
  let channelsShown = 0;

  for (const market of leadMarkets) {
    const regionMatches = !region || region === market.key;
    let matchingChannels = 0;
    for (const channel of market.channels) {
      const matches = isFiltered && regionMatches && (!goal || channel.goals.includes(goal)) &&
        words.every(word => market.profile.includes(word) || channel.text.includes(word));
      channel.item.hidden = !matches;
      matchingChannels += Number(matches);
    }
    const showMarket = region ? regionMatches : matchingChannels > 0;
    market.card.hidden = !showMarket;
    market.channelHeading.textContent = matchingChannels ? "获客渠道" : "获客渠道 · 暂无匹配";
    marketsShown += Number(showMarket);
    channelsShown += matchingChannels;
  }

  leadsGrid.scrollTop = 0;
  leadsPrompt.hidden = isFiltered;
  leadsResults.hidden = !isFiltered;
  leadsResults.textContent = `${marketsShown} 个地区 · ${channelsShown} 个渠道`;
  leadsEmpty.hidden = !isFiltered || marketsShown > 0;

  if (selectedLeadRegion !== region) {
    selectedLeadRegion = region;
    document.dispatchEvent(new CustomEvent("lead-market-change", { detail: { region } }));
  }
}

leadsSidebar.hidden = false;
leadsRegion.addEventListener("change", filterLeadMarkets);
leadsGoal.addEventListener("change", filterLeadMarkets);
leadsSearch.addEventListener("input", filterLeadMarkets);
document.querySelector("#market-clear").addEventListener("click", () => {
  leadsRegion.value = "";
  leadsGoal.value = "";
  leadsSearch.value = "";
  filterLeadMarkets();
});
filterLeadMarkets();
