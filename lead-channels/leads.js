"use strict";

const leadsFilters = document.querySelector(".leads-filters");
const leadsRegion = document.querySelector("#market-region");
const leadsGoal = document.querySelector("#market-goal");
const leadsSearch = document.querySelector("#market-search");
const leadsResults = document.querySelector("#market-results");
const leadsEmpty = document.querySelector("#market-empty");

const leadMarkets = [...document.querySelectorAll("[data-market]")].map(card => ({
  card,
  key: card.dataset.market,
  profile: [card.querySelector(".market-card-head"), card.querySelector(".market-insights")]
    .map(section => section.textContent.toLocaleLowerCase()).join(" "),
  channels: [...card.querySelectorAll("[data-goals]")].map(item => ({
    item,
    goals: item.dataset.goals.split(" "),
    text: item.textContent.toLocaleLowerCase(),
  })),
}));

let selectedLeadRegion = "";
function filterLeadMarkets() {
  const region = leadsRegion.value;
  const goal = leadsGoal.value;
  const words = leadsSearch.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  let marketsShown = 0;
  let channelsShown = 0;

  for (const market of leadMarkets) {
    const regionMatches = !region || region === market.key;
    let matchingChannels = 0;
    for (const channel of market.channels) {
      const matches = regionMatches && (!goal || channel.goals.includes(goal)) &&
        words.every(word => market.profile.includes(word) || channel.text.includes(word));
      channel.item.hidden = !matches;
      matchingChannels += Number(matches);
    }
    market.card.hidden = matchingChannels === 0;
    marketsShown += Number(matchingChannels > 0);
    channelsShown += matchingChannels;
  }

  leadsResults.textContent = `${marketsShown} 个地区 · ${channelsShown} 个渠道`;
  leadsEmpty.hidden = marketsShown > 0;

  if (selectedLeadRegion !== region) {
    selectedLeadRegion = region;
    document.dispatchEvent(new CustomEvent("lead-market-change", { detail: { region } }));
  }
}

leadsFilters.hidden = false;
leadsResults.hidden = false;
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
