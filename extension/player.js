const game = location.hostname.startsWith("5dd312fa-")
  ? "subway-surfers"
  : "temple-run-2";
const arrows = new Map([
  ["left", 37],
  ["up", 38],
  ["right", 39],
  ["down", 40],
]);
const held = new Map();
function release(key) {
  const entry = held.get(key);
  if (!entry) return;
  clearTimeout(entry.timer);
  held.delete(key);
  entry.send("keyup");
}
window.addEventListener("blur", () => held.forEach((_, key) => release(key)));
chrome.runtime.onMessage.addListener(
  ({ game: requested, command }, sender, reply) => {
    if (
      requested !== game ||
      window === top ||
      location.ancestorOrigins[location.ancestorOrigins.length - 1] !==
        "https://poki.com"
    )
      return;
    if (document.hidden || !document.hasFocus())
      return reply("Click inside the game");
    const canvas = [...document.querySelectorAll("canvas")].find(
      (c) => c.clientWidth > 100 && c.clientHeight > 100,
    );
    if (!canvas) return reply("Loading game");
    if (command === "probe") return reply("Game connected");
    const keyCode = arrows.get(command);
    if (!keyCode) return;
    const key = "Arrow" + command[0].toUpperCase() + command.slice(1);
    const send = (type) =>
      canvas.dispatchEvent(
        new KeyboardEvent(type, {
          key,
          code: key,
          keyCode,
          which: keyCode,
          bubbles: true,
          cancelable: true,
          composed: true,
          view: window,
        }),
      );
    release(key);
    send("keydown");
    held.set(key, { send, timer: setTimeout(() => release(key), 65) });
    reply("Sent " + key);
  },
);
