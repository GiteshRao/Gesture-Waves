const games = ["subway-surfers", "temple-run-2"];
async function route(command, sender) {
  const source = new URL(sender.url);
  if (
    source.origin !== "https://gesture-waves-preview.onrender.com" ||
    sender.frameId !== 0 ||
    !sender.tab
  )
    return;
  const key = "source-" + sender.tab.id;
  if (games.includes(command)) {
    const tab = await chrome.tabs.create({
      url: "https://poki.com/en/g/" + command,
    });
    await chrome.storage.session.set({ [key]: { id: tab.id, game: command } });
    return "Loading game";
  }
  if (command === "stop") {
    await chrome.storage.session.remove(key);
    return;
  }
  if (!["probe", "left", "right", "up", "down"].includes(command)) return;
  const target = (await chrome.storage.session.get(key))[key];
  if (!target) return "Restart from Gaming Mode";
  let tab;
  try {
    tab = await chrome.tabs.get(target.id);
  } catch {
    return "Game closed";
  }
  if (!tab.active) return "Switch to Poki";
  try {
    return (
      (await chrome.tabs.sendMessage(target.id, {
        game: target.game,
        command,
      })) || "Loading game"
    );
  } catch {
    return "Waiting for game frame";
  }
}
chrome.runtime.onMessage.addListener((command, sender, reply) => {
  route(command, sender).then(reply, () => reply("Restart from Gaming Mode"));
  return true;
});
chrome.tabs.onRemoved.addListener((id) =>
  chrome.storage.session.remove("source-" + id),
);
