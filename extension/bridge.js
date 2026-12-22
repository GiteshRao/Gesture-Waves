// Only the next launch following a real game-button click is accepted.
let intent;
window.addEventListener(
  "click",
  (event) => {
    const game = event.target.closest?.("[data-gw-game]")?.dataset.gwGame;
    if (event.isTrusted && game) intent = { game, time: Date.now() };
  },
  true,
);
const ready = () => window.dispatchEvent(new Event("gw-ready"));
window.addEventListener("gw-check", ready);
ready();
window.addEventListener("gw-command", async (event) => {
  if (location.pathname !== "/gaming-mode") return;
  if (["subway-surfers", "temple-run-2"].includes(event.detail)) {
    if (
      !intent ||
      intent.game !== event.detail ||
      Date.now() - intent.time > 120000
    )
      return;
    intent = undefined;
  }
  let result;
  try {
    result = await chrome.runtime.sendMessage(event.detail);
  } catch {
    result = "Reload Gaming Mode";
  }
  window.dispatchEvent(new CustomEvent("gw-status", { detail: result }));
});
