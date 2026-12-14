(() => {
  const buttons = document.querySelectorAll(".template-switch button");

  function selectTemplate(panelId) {
    for (const button of buttons) {
      const panel = document.getElementById(button.getAttribute("aria-controls"));
      const active = panel.id === panelId;
      button.setAttribute("aria-pressed", String(active));
      panel.hidden = !active;
    }
  }

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const panelId = button.getAttribute("aria-controls");
      selectTemplate(panelId);
      const url = new URL(location.href);
      if (panelId === "attendee-template") url.searchParams.set("template", "attendee");
      else url.searchParams.delete("template");
      history.replaceState(history.state, "", url);
    });
  }

  const attendee = new URLSearchParams(location.search).get("template") === "attendee";
  selectTemplate(attendee ? "attendee-template" : "member-template");
})();
