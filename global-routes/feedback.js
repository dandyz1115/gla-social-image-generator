"use strict";

const feedbackDialog = document.querySelector("#feedback-dialog");
const feedbackForm = document.querySelector("#feedback-form");
const feedbackMessage = document.querySelector("#feedback-message");
const feedbackStatus = document.querySelector("#feedback-status");
const feedbackEmail = document.querySelector("#feedback-email");
const feedbackSubmit = feedbackForm.querySelector('button[type="submit"]');
const feedbackSubject = "【3D全球航线】用户反馈";

document.querySelector(".route-feedback").addEventListener("click", () => feedbackDialog.showModal());
document.querySelector("#feedback-close").addEventListener("click", () => feedbackDialog.close());
feedbackMessage.addEventListener("input", () => feedbackMessage.setCustomValidity(""));

feedbackForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (feedbackSubmit.disabled) return;

  const message = feedbackMessage.value.trim();
  if (!message) {
    feedbackMessage.setCustomValidity("请输入反馈内容。");
    feedbackMessage.reportValidity();
    return;
  }

  const pageUrl = new URL("./", window.location.href).href;
  const payload = Object.fromEntries(new FormData(feedbackForm));
  payload["反馈内容"] = message;
  payload._subject = feedbackSubject;
  payload._url = pageUrl;

  feedbackSubmit.disabled = true;
  feedbackMessage.readOnly = true;
  feedbackEmail.hidden = true;
  feedbackStatus.textContent = "正在发送…";
  try {
    const response = await fetch(feedbackForm.action, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15_000),
    });
    const result = await response.json();
    if (!response.ok || (result.success !== true && result.success !== "true")) {
      throw new Error("Feedback submission rejected");
    }
    feedbackForm.reset();
    feedbackStatus.textContent = "反馈已提交，谢谢！";
  } catch {
    const subject = encodeURIComponent(feedbackSubject);
    const body = encodeURIComponent(message + "\n\n页面：" + pageUrl);
    feedbackEmail.href = `mailto:190647625@qq.com?subject=${subject}&body=${body}`;
    feedbackEmail.hidden = false;
    feedbackStatus.textContent = "暂时无法提交，内容已保留。";
  } finally {
    feedbackSubmit.disabled = false;
    feedbackMessage.readOnly = false;
  }
});
