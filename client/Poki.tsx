import { useEffect, useRef, useState } from "react";
import { camera, Motion } from "./webHands";

const games = [
  ["subway-surfers", "Subway Surfers"],
  ["temple-run-2", "Temple Run 2"],
] as const;
function command(detail: string) {
  window.dispatchEvent(new CustomEvent("gw-command", { detail }));
}

export function Poki({ level, busy }: { level: number; busy: boolean }) {
  const [installed, detect] = useState(false),
    [message, status] = useState("");
  const active = useRef<AbortController | null>(null);
  useEffect(() => {
    const ready = () => detect(true);
    const stop = () => active.current?.abort();
    window.addEventListener("gw-ready", ready);
    window.addEventListener("pagehide", stop);
    window.dispatchEvent(new Event("gw-check"));
    return () => {
      stop();
      window.removeEventListener("gw-ready", ready);
      window.removeEventListener("pagehide", stop);
    };
  }, []);
  async function launch(game: string, title: string) {
    const pip = (
      window as Window & {
        documentPictureInPicture?: {
          requestWindow: (size: {
            width: number;
            height: number;
          }) => Promise<Window>;
        };
      }
    ).documentPictureInPicture;
    if (!pip)
      return status(
        "Open Gaming Mode directly in desktop Chrome for the floating camera.",
      );
    active.current?.abort();
    const session = new AbortController();
    active.current = session;
    const signal = session.signal;
    let win: Window | undefined;
    let launched = false;
    session.signal.addEventListener(
      "abort",
      () => {
        if (launched) command("stop");
        active.current = null;
        win?.close();
        status("");
      },
      { once: true },
    );
    function fail(e: Error) {
      if (signal.aborted) return;
      session.abort();
      status(
        e.name === "NotAllowedError"
          ? "Allow the camera and floating window in Chrome, then retry."
          : e.message,
      );
    }
    try {
      status("Starting " + title + "...");
      win = await pip.requestWindow({ width: 272, height: 338 });
      if (signal.aborted) {
        win.close();
        return;
      }
      const panel = win;
      const doc = panel.document;
      doc.title = "GestureWave";
      doc.body.style.cssText =
        "background:#10152c;color:white;font:14px system-ui;margin:10px;text-align:center";
      const heading = doc.createElement("strong");
      heading.textContent = title;
      const preview = doc.createElement("div");
      preview.style.cssText =
        "position:relative;margin:6px auto;aspect-ratio:4/3;max-height:47vh;transform:scaleX(-1)";
      const video = document.createElement("video"),
        canvas = document.createElement("canvas");
      video.playsInline = true;
      canvas.width = 320;
      canvas.height = 240;
      video.style.cssText = canvas.style.cssText =
        "position:absolute;inset:0;width:100%;height:100%";
      preview.append(video, canvas);
      const tracking = doc.createElement("div"),
        connection = doc.createElement("div");
      connection.style.color = "#5eead4";
      const slider = doc.createElement("input");
      slider.type = "range";
      slider.value = String(level);
      slider.ariaLabel = "Sensitivity";
      const stop = doc.createElement("button");
      stop.textContent = "Stop";
      stop.onclick = () => session.abort();
      doc.body.append(
        heading,
        preview,
        tracking,
        connection,
        "Sensitivity ",
        slider,
        stop,
      );
      panel.addEventListener("pagehide", () => session.abort(), { once: true });
      panel.addEventListener(
        "keydown",
        (e) => {
          if (e.key === "F9") session.abort();
        },
        { signal },
      );
      let sent = 0;
      window.addEventListener(
        "gw-status",
        (event) => {
          const result = (event as CustomEvent<string>).detail;
          if (!result) return;
          if (result === "Game closed") {
            session.abort();
            return;
          }
          if (result.startsWith("Sent ")) sent = Date.now();
          if (result !== "Game connected" || Date.now() - sent > 900)
            connection.textContent = result;
        },
        { signal },
      );
      const motion = new Motion();
      await camera(
        video,
        canvas,
        signal,
        (hand, now) => {
          if (!launched) {
            launched = true;
            command(game);
            status("Keep this tab open. Click Play inside " + title + ".");
            const timer = panel.setInterval(() => command("probe"), 1200);
            signal.addEventListener("abort", () => panel.clearInterval(timer), {
              once: true,
            });
          }
          tracking.textContent = hand ? "Tracking" : "Show one open hand";
          if (!hand) return;
          const { action } = motion.read(hand, now, slider.valueAsNumber);
          if (action && action !== "pinch") command(action);
        },
        fail,
        (text) => {
          tracking.textContent = text;
        },
        panel,
      );
    } catch (e) {
      fail(e as Error);
    }
  }
  return (
    <section className="panel space-y-3 my-5">
      <div className="flex flex-wrap justify-between gap-2">
        <h3 className="text-xl font-bold">Play on Poki</h3>
        <span className="text-teal-200">
          {installed ? "Extension connected" : "Chrome extension required"}
        </span>
      </div>
      <p>
        Choose a game to start the floating camera. Click inside the game to
        play. Swipe left or right to turn, up to jump and down to roll. Close
        the preview to stop.
      </p>
      <div className="flex gap-3 flex-wrap">
        {games.map(([id, name]) => (
          <button
            className="primary"
            key={id}
            data-gw-game={id}
            disabled={!installed || busy || !!active.current}
            onClick={() => launch(id, name)}
          >
            Start {name}
          </button>
        ))}
        {active.current && (
          <button onClick={() => active.current?.abort()}>
            Stop Poki controls
          </button>
        )}
      </div>
      {busy && <p>Stop the Orbit Dash camera first.</p>}
      <p role="status">{message}</p>
      <details open={!installed}>
        <summary className="cursor-pointer">One-time Chrome setup</summary>
        <p>
          <a
            className="underline text-teal-200"
            href="/gesturewave-chrome.zip"
            download
          >
            Download extension ZIP
          </a>{" "}
          and extract it. Open <code>chrome://extensions</code>, enable
          Developer mode, select Load unpacked and choose the folder containing
          manifest.json. Refresh Gaming Mode.
        </p>
        <p>
          Only swipe directions go to the game. Video stays on your device. If a
          game ignores simulated keys, use the Windows edition.
        </p>
      </details>
    </section>
  );
}
