(() => {
  const preview = document.getElementById("social-qr-preview");
  const image = preview.querySelector("img");
  const caption = preview.querySelector("figcaption");
  let active;
  let pinned = false;
  let hideTimer;

  function close() {
    clearTimeout(hideTimer);
    active?.querySelector("button").setAttribute("aria-expanded", "false");
    active = null;
    pinned = false;
    preview.hidden = true;
  }

  function position() {
    if (!active) return;
    const anchor = active.getBoundingClientRect();
    const scrollPanel = active.closest(".social-directory");
    const bounds = scrollPanel?.getBoundingClientRect();
    if (!anchor.width || anchor.bottom <= 0 || anchor.top >= innerHeight ||
        (bounds && (anchor.bottom <= bounds.top || anchor.top >= bounds.bottom))) {
      close();
      return;
    }

    const { width, height } = preview.getBoundingClientRect();
    const gap = 4;
    const margin = 8;
    let x = anchor.left - width - gap;
    let y = anchor.top + (anchor.height - height) / 2;
    if (x < margin) {
      x = anchor.right + gap;
      if (x + width > innerWidth - margin) {
        x = anchor.left + (anchor.width - width) / 2;
        y = anchor.bottom + gap;
        if (y + height > innerHeight - margin) y = anchor.top - height - gap;
      }
    }
    preview.style.left = Math.max(margin, Math.min(x, innerWidth - width - margin)) + "px";
    preview.style.top = Math.max(margin, Math.min(y, innerHeight - height - margin)) + "px";
  }

  function show(trigger) {
    clearTimeout(hideTimer);
    if (active !== trigger) {
      close();
      active = trigger;
      image.src = trigger.dataset.socialQr;
      image.alt = trigger.dataset.account + "二维码";
      caption.textContent = trigger.dataset.scanApp
        ? trigger.dataset.account + " · " + trigger.dataset.scanApp
        : trigger.dataset.account;
      trigger.querySelector("button").setAttribute("aria-expanded", "true");
      preview.hidden = false;
    }
    position();
  }

  function leave() {
    if (!pinned) {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(close, 220);
    }
  }

  for (const trigger of document.querySelectorAll("[data-social-qr]")) {
    const button = trigger.querySelector("button");
    button.setAttribute("aria-controls", preview.id);
    button.setAttribute("aria-expanded", "false");
    trigger.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse") show(trigger);
    });
    trigger.addEventListener("pointerleave", leave);
    trigger.addEventListener("focusin", event => {
      if (event.target.matches(":focus-visible")) show(trigger);
    });
    button.addEventListener("click", () => {
      if (active === trigger && pinned) close();
      else {
        show(trigger);
        pinned = true;
      }
    });
  }

  preview.addEventListener("pointerenter", () => clearTimeout(hideTimer));
  preview.addEventListener("pointerleave", leave);
  function dismissOutside(event) {
    if (active && !active.contains(event.target) && !preview.contains(event.target)) close();
  }
  document.addEventListener("pointerdown", dismissOutside);
  document.addEventListener("focusin", dismissOutside);
  document.addEventListener("keydown", event => {
    if (active && event.key === "Escape") close();
  });
  document.querySelector(".social-directory").addEventListener("toggle", position);
  document.addEventListener("scroll", position, { capture: true, passive: true });
  window.addEventListener("resize", position);
})();
