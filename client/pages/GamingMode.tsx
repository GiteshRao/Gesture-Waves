import WebStudio from "@/WebStudio";
import { hosted } from "@/browserMode";
import { Gamepad2, ArrowLeft, Hand, Play, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  actions,
  allowedKeys,
  runner,
  wasd,
  type Bindings,
} from "@shared/gaming";

const pokiGames = {
  "Subway Surfers": "https://poki.com/en/g/subway-surfers",
  "Temple Run 2": "https://poki.com/en/g/temple-run-2",
};

type Frame = {
  horizontal: number;
  vertical: number;
  hint: string;
  sent: string | null;
  count: number;
  preview: string;
  armed: boolean;
  ready: boolean;
  point: number[] | null;
  action: keyof Bindings | null;
};
const labels = {
  left: "←  Left",
  right: "→  Right",
  up: "↑  Jump",
  down: "↓  Slide",
  pinch: "◎  Pinch",
};
const storage = "gesturewave.game.keys";
function getKeys() {
  try {
    const saved = JSON.parse(localStorage.getItem(storage) ?? "null");
    if (actions.every((a) => allowedKeys.includes(saved?.[a])))
      return saved as Bindings;
  } catch {}
  return runner;
}
export default function GamingMode() {
  const [keys, setKeys] = useState<Bindings>(getKeys);
  const [overlay, setOverlay] = useState(true);
  const [fast, setFast] = useState(true);
  const [gameTitle, setGameTitle] = useState("");
  const [sensitivity, setSensitivity] = useState(() => {
    function saved(axis: string) {
      try {
        const value = Number(
          localStorage.getItem("gesturewave.classic." + axis) ?? 50,
        );
        if (Number.isInteger(value) && value >= 0 && value <= 100) return value;
      } catch {}
      return 50;
    }
    return { horizontal: saved("horizontal"), vertical: saved("vertical") };
  });
  const [sessionId, setSessionId] = useState("");
  const revision = useRef(0);
  const [syncError, setSyncError] = useState(false);
  useEffect(() => {
    if (hosted) return;
    try {
      for (const [axis, value] of Object.entries(sensitivity))
        localStorage.setItem("gesturewave.classic." + axis, String(value));
    } catch {}
    setSyncError(false);
    if (!sessionId || !fast) return;
    const update = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/gaming/session", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "X-Gaming-Session": sessionId,
          },
          body: JSON.stringify({
            ...sensitivity,
            revision: ++revision.current,
          }),
          signal: update.signal,
        });
        if (!response.ok) throw new Error();
      } catch {
        if (!update.signal.aborted) setSyncError(true);
      }
    }, 80);
    return () => {
      window.clearTimeout(timer);
      update.abort();
    };
  }, [sessionId, fast, sensitivity]);
  const [mode, setMode] = useState<
    "Practice" | "Live" | keyof typeof pokiGames | null
  >(null);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [last, setLast] = useState("");
  const [error, setError] = useState("");
  const session = useRef<AbortController | null>(null);
  useEffect(() => {
    const stop = () => session.current?.abort();
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, []);
  function change(next: Bindings) {
    setKeys(next);
    try {
      localStorage.setItem(storage, JSON.stringify(next));
    } catch {}
  }
  async function start(practice: boolean, poki?: keyof typeof pokiGames) {
    if (session.current) return;
    const controller = new AbortController();
    session.current = controller;
    if (poki) setKeys(runner);
    setMode(poki ?? (practice ? "Practice" : "Live"));
    setError("");
    setLast("");
    setFrame(null);
    try {
      const response = await fetch("/api/gaming/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          practice,
          overlay,
          fast,
          ...sensitivity,
          gameTitle: practice || poki ? "" : gameTitle.trim(),
          poki,
          keys: poki ? runner : keys,
        }),
        signal: controller.signal,
      });
      if (!response.ok)
        throw new Error(
          response.status === 404
            ? "Restart the local server to load Gaming Mode."
            : (await response.text()).slice(0, 150),
        );
      setSessionId(response.headers.get("X-Gaming-Session") ?? "");
      const stream = response.body
        .pipeThrough(new TextDecoderStream())
        .getReader();
      let buffer = "";
      while (true) {
        const { value, done } = await stream.read();
        if (done) break;
        const rows = (buffer + value).split("\n");
        buffer = rows.pop();
        for (const row of rows) {
          const data = JSON.parse(row);
          if (data.error) throw new Error(data.error);
          setFrame(data);
          if (data.action)
            setLast(
              labels[data.action] +
                "  ·  " +
                (poki ? runner : keys)[data.action].toUpperCase(),
            );
        }
      }
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e instanceof Error ? e.message : "Controller disconnected.");
    } finally {
      controller.abort();
      session.current = null;
      setSessionId("");
      setMode(null);
      setFrame(null);
    }
  }
  const status = !mode
    ? "Camera off"
    : !frame
      ? "Starting camera…"
      : !frame.point
        ? "Camera on · Show your hand"
        : frame.ready
          ? "Ready to move"
          : frame.hint;
  const panel =
    "rounded-3xl border border-purple-300/15 bg-slate-950/60 p-6 sm:p-8";
  const btn =
    "rounded-xl px-4 py-3 font-semibold flex items-center justify-center gap-2 transition hover:brightness-125 disabled:opacity-50";
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950 text-white">
      <div className="mx-auto max-w-5xl px-5 py-8">
        <a
          href="/"
          className="inline-flex items-center gap-2 text-purple-200 hover:text-white"
        >
          <ArrowLeft size={17} /> GestureWave
        </a>
        <h1 className="mt-8 mb-3 flex items-center gap-4 text-4xl font-bold">
          <Gamepad2 className="text-fuchsia-400" size={42} /> Gaming Mode
        </h1>
        {hosted ? <WebStudio /> : (<>
        <p className="text-slate-300">
          Control keyboard games with one hand. For Subway Surfers or Temple
          Run, use a keyboard-enabled version or map arrow keys to swipes in
          your emulator.
        </p>
        <div className="mt-7 grid gap-5 md:grid-cols-2">
          <section className={panel}>
            <h2 className="text-xl font-semibold">Key mappings</h2>
            <fieldset disabled={!!mode} className="disabled:opacity-70">
              <div className="my-5 flex gap-2">
                {[runner, wasd].map((preset, i) => (
                  <button
                    key={i}
                    onClick={() => change(preset)}
                    aria-pressed={actions.every((a) => keys[a] === preset[a])}
                    className={
                      btn + " flex-1 bg-white/10 aria-pressed:bg-purple-600"
                    }
                  >
                    {i ? "WASD" : "Runner"}
                  </button>
                ))}
              </div>
              {actions.map((a) => (
                <label
                  key={a}
                  className="flex items-center justify-between border-t border-white/10 py-3 font-medium"
                >
                  {labels[a]}
                  <select
                    className="w-32 rounded-lg border border-purple-400/30 bg-slate-900 px-3 py-2 uppercase text-purple-200"
                    value={keys[a]}
                    onChange={(e) => change({ ...keys, [a]: e.target.value })}
                  >
                    {allowedKeys.map((k) => (
                      <option key={k} value={k}>
                        {k.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <label className="mt-3 flex items-center gap-2 text-sm text-purple-100">
                <input
                  type="checkbox"
                  checked={fast}
                  onChange={(e) => setFast(e.target.checked)}
                  className="accent-purple-500"
                />
                Fast mode · Swipe anywhere
              </label>
            </fieldset>
            {fast && (
              <div className="mt-4 rounded-xl bg-purple-400/10 p-4">
                {(["horizontal", "vertical"] as const).map((axis) => (
                  <div key={axis} className="mb-4">
                    <label
                      htmlFor={axis}
                      className="flex justify-between font-medium"
                    >
                      {axis === "horizontal"
                        ? "Left / right · Lane changes"
                        : "Up / down · Jump and roll"}
                      <output className="tabular-nums text-teal-200">
                        {sensitivity[axis]}%
                      </output>
                    </label>
                    <input
                      id={axis}
                      type="range"
                      min="0"
                      max="100"
                      value={sensitivity[axis]}
                      onChange={(e) => {
                        const value = e.target.valueAsNumber;
                        setSensitivity((old) => ({ ...old, [axis]: value }));
                      }}
                      className="mt-3 w-full accent-teal-300"
                      aria-describedby="swipe-help"
                    />
                    <div className="flex justify-between text-xs text-purple-200">
                      <span>Stronger swipe</span>
                      <button
                        className="underline"
                        onClick={() =>
                          setSensitivity((old) => ({ ...old, [axis]: 50 }))
                        }
                      >
                        Reset to 50%
                      </button>
                      <span>Gentler swipe</span>
                    </div>
                  </div>
                ))}
                <p id="swipe-help" className="mt-3 text-sm text-slate-300">
                  Raise either slider for shorter swipes and easier reversals.
                  Lower it if bringing your hand back triggers a move.
                </p>
                {mode && frame && (
                  <p className="mt-2 text-xs text-teal-200">
                    {syncError
                      ? "Update failed. Restart the controller to apply."
                      : "Active · Left/right " +
                        frame.horizontal +
                        "% · Up/down " +
                        frame.vertical +
                        "%"}
                  </p>
                )}
              </div>
            )}
            <p className="mt-3 text-sm text-slate-400">
              Each gesture taps one key. Pinch your thumb and index finger for
              an extra action.
            </p>
          </section>
          <section className={panel}>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">
                {mode || "Hand tracking"}
              </h2>
              <span role="status" className="text-sm text-purple-200">
                {status}
              </span>
            </div>
            <div className="relative my-5 aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-slate-950 text-center text-purple-200">
              {frame?.preview && (
                <img
                  alt="Live webcam preview"
                  className="absolute inset-0 h-full w-full"
                  src={"data:image/jpeg;base64," + frame.preview}
                />
              )}
              {!fast && (
                <>
                  <div
                    style={{ inset: "37.5%" }}
                    className="absolute rounded-xl border-2 border-dashed border-white/80"
                  />
                  <div
                    style={{ inset: "42%" }}
                    className="absolute rounded-lg bg-purple-500/25"
                  />
                </>
              )}
              <span className="absolute inset-x-0 top-2">↑</span>
              <span className="absolute inset-x-0 bottom-2">↓</span>
              <span className="absolute left-4 top-1/2 -translate-y-1/2">
                ←
              </span>
              <span className="absolute right-4 top-1/2 -translate-y-1/2">
                →
              </span>
              {frame?.point ? (
                <span
                  className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-teal-300 shadow-lg shadow-teal-300/50"
                  style={{
                    left: frame.point[0] * 100 + "%",
                    top: frame.point[1] * 100 + "%",
                  }}
                />
              ) : (
                !frame && <Hand className="absolute inset-0 m-auto" />
              )}
            </div>
            <div className="mb-4 text-sm text-teal-200">
              {last
                ? "Last gesture  " + last
                : fast
                  ? "Swipe anywhere in view. Pause briefly to repeat."
                  : "Place the teal dot in the purple box, then flick toward an arrow."}
            </div>
            {!mode && (
              <label className="mb-4 flex items-center gap-2 text-sm text-purple-100">
                <input
                  type="checkbox"
                  checked={overlay}
                  onChange={(e) => setOverlay(e.target.checked)}
                  className="accent-purple-500"
                />
                Keep webcam on top while playing
              </label>
            )}
            {mode && mode !== "Practice" && (
              <p className="mb-3 text-sm">
                {frame?.armed ? "Active" : "Waiting for game"} · Keys sent:{" "}
                {frame?.count ?? 0} {frame?.sent?.toUpperCase()}
              </p>
            )}
            {!mode &&
              (Object.keys(pokiGames) as (keyof typeof pokiGames)[]).map(
                (game) => (
                  <button
                    key={game}
                    disabled={import.meta.env.MODE === "hosted"}
                    className={btn + " mb-3 w-full bg-teal-700"}
                    onClick={() => start(false, game)}
                  >
                    Start {game} · Poki
                  </button>
                ),
              )}
            {!mode && (
              <label className="my-3 block text-sm text-purple-100">
                Other game window title (optional)
                <input
                  className="mt-1 w-full rounded-lg bg-slate-900 border border-white/20 p-2"
                  placeholder="Auto · Subway Surfers or Temple Run"
                  value={gameTitle}
                  maxLength={120}
                  onChange={(e) => setGameTitle(e.target.value)}
                />
                <span className="text-xs text-slate-400">
                  For another game, enter the first 3 or more characters of its
                  window title before starting Live.
                </span>
              </label>
            )}
            {mode ? (
              <button
                onClick={() => session.current?.abort()}
                className={btn + " w-full bg-rose-600"}
              >
                <Square size={16} /> Stop controller · F9
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  className={btn + " flex-1 bg-white/10"}
                  onClick={() => start(true)}
                  disabled={import.meta.env.MODE === "hosted"}
                >
                  Practice
                </button>
                <button
                  className={
                    btn + " flex-1 bg-gradient-to-r from-purple-600 to-pink-600"
                  }
                  disabled={import.meta.env.MODE === "hosted" || (!!gameTitle.trim() && gameTitle.trim().length < 3)}
                  onClick={() => start(false)}
                >
                  <Play size={16} /> Start live
                </button>
              </div>
            )}
            {error && (
              <p role="alert" className="mt-3 text-rose-300">
                {error}
              </p>
            )}
            <p className="mt-4 text-sm leading-6 text-slate-300">
              {mode && mode !== "Live" && mode !== "Practice" ? (
                <>
                  {mode} opens in your default browser. If it doesn’t,{" "}
                  <a
                    className="text-teal-200 underline"
                    href={pokiGames[mode]}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    open Poki
                  </a>
                  . Click inside the game to play. Hold F9 to stop.
                </>
              ) : mode === "Live" ? (
                frame?.armed ? (
                  "Armed. Hold F9 to stop."
                ) : (
                  "Switch to the game window to activate controls automatically."
                )
              ) : (
                "Practice uses the camera without sending keys. Live controls activate automatically when you switch to the game."
              )}{" "}
              {fast
                ? "Use short flicks and keep your palm in view. Snap back for an opposite move, or return gently to reset."
                : "Center your hand to start. Return to center to repeat the same move."}
            </p>
          </section>
        </div>
        <p className="mt-5 text-sm leading-6 text-purple-200">
          Windows only · Keep this page open and use a separate game window.
          Controls pause when you leave the game and resume when you return.
          Hold F9 to stop.
        </p>
        </>)}
      </div>
    </main>
  );
}
