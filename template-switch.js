(() => {
  document.documentElement.setAttribute("data-templates-ready", "");
  const buttons = [...document.querySelectorAll(".template-switch button")];
  const modules = {};
  const sources = { member: "./app.js?v=editable-labels", attendee: "./attendee-distribution/poster.js?v=editable-metrics" };
  let active, request;
  let retryNumber = 0;

  async function load(retry = false) {
    request?.abort();
    const controller = new AbortController();
    request = controller;
    const key = active;
    const panel = document.getElementById(key + "-template");
    const status = panel.querySelector('.export [role="status"]');
    const again = panel.querySelector(".retry-load");
    again.hidden = true;
    panel.querySelector(".primary").disabled = true;
    status.textContent = "正在加载预览…";
    const slow = setTimeout(() => {
      status.textContent = key === "member" ? "正在加载会员海报字体，完成后即可下载。" : "网络较慢，正在加载高清图稿…";
    }, 2500);
    const timeout = setTimeout(() => controller.abort("timeout"), key === "member" ? 150000 : 30000);
    const failed = () => {
      if (request !== controller) return;
      panel.querySelector(".primary").disabled = true;
      status.textContent = "素材未能加载，请检查网络后重试。";
      again.hidden = false;
    };
    controller.signal.addEventListener("abort", () => {
      clearTimeout(slow);
      clearTimeout(timeout);
      if (controller.signal.reason === "timeout") failed();
    }, { once: true });
    try {
      const suffix = retry ? "&retry=" + ++retryNumber : "";
      const mod = modules[key] ?? await import(sources[key] + suffix);
      controller.signal.throwIfAborted();
      modules[key] = mod;
      await mod.prepare(controller.signal);
      controller.signal.throwIfAborted();
      status.textContent = "";
    } catch {
      if (!controller.signal.aborted) {
        controller.abort();
        failed();
      }
    } finally {
      clearTimeout(slow);
      clearTimeout(timeout);
    }
  }

  function select(key) {
    if (key === active) return;
    active = key;
    for (const button of buttons) {
      const panel = document.getElementById(button.getAttribute("aria-controls"));
      const selected = panel.id === key + "-template";
      button.setAttribute("aria-pressed", String(selected));
      panel.hidden = !selected;
    }
    load();
  }

  for (const button of buttons) {
    const key = button.getAttribute("aria-controls").split("-")[0];
    const panel = document.getElementById(key + "-template");
    panel.querySelector(".retry-load").onclick = null;
    panel.querySelector(".retry-load").addEventListener("click", () => load(true));
    panel.addEventListener("change", event => {
      if (event.target.matches("select") && (key === "attendee" || event.target.id === "language")) load();
    });
    button.addEventListener("click", () => {
      select(key);
      const url = new URL(location.href);
      if (key === "attendee") url.searchParams.set("template", "attendee");
      else url.searchParams.delete("template");
      history.replaceState(history.state, "", url);
    });
  }

  select(new URLSearchParams(location.search).get("template") === "attendee" ? "attendee" : "member");
})();
