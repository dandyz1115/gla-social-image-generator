const copyDoubaoPrompt = document.querySelector("#copy-doubao-prompt");
const doubaoPrompt = document.querySelector("#doubao-prompt");
const doubaoCopyStatus = document.querySelector("#doubao-copy-status");

copyDoubaoPrompt.hidden = false;
copyDoubaoPrompt.addEventListener("click", async () => {
  const promptText = doubaoPrompt.textContent.trim();
  doubaoCopyStatus.textContent = "";

  try {
    await navigator.clipboard.writeText(promptText);
    doubaoCopyStatus.textContent = "已复制提示词，可以粘贴到豆包。";
  } catch {
    document.querySelector("#doubao-prompt-details").open = true;
    doubaoPrompt.focus();

    const selection = window.getSelection();
    const promptRange = document.createRange();
    promptRange.selectNodeContents(doubaoPrompt);
    selection.removeAllRanges();
    selection.addRange(promptRange);
    doubaoCopyStatus.textContent = "已选中提示词，请手动复制。";
  }
});
