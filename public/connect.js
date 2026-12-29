document.querySelector("#endpoint").value = new URL(
  "/mcp",
  location.origin,
).href;
const indicator = document.querySelector("#status");
fetch("/health", { cache: "no-store" })
  .then(async (response) => {
    if (!response.ok || (await response.json()).status !== "ok") throw Error();
    indicator.textContent = "● Server online";
    indicator.dataset.ok = "true";
  })
  .catch(() => {
    indicator.textContent = "Status unavailable";
  });
for (const button of document.querySelectorAll("[data-copy]")) {
  const label = button.textContent;
  const item = document.getElementById(button.dataset.copy);
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(item.value ?? item.textContent);
      button.textContent = "Copied";
    } catch {
      if (item.select) item.select();
      else {
        const range = document.createRange();
        range.selectNodeContents(item);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
      button.textContent = "Copy manually";
    }
    setTimeout(() => {
      button.textContent = label;
    }, 1800);
  });
}
