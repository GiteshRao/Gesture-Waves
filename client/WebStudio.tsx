import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Camera,
  Hand,
  MousePointer2,
  Gamepad2,
  Keyboard,
  Mic,
  Presentation,
} from "lucide-react";
import { Motion, camera, type Action } from "./webHands";
import WebRunner from "./WebRunner";
import { Slides, Voice } from "./BrowserTools";
import "./studio.css";

const modes = [
  [
    "virtual-mouse",
    "Virtual Mouse",
    MousePointer2,
    "Point and pinch to click. Draw or erase with your index finger.",
  ],
  [
    "virtual-keyboard",
    "Virtual Keyboard",
    Keyboard,
    "Compose notes by pointing at keys and pinching.",
  ],
  [
    "presentation-mode",
    "Presentation Mode",
    Presentation,
    "Present your PDF and change slides with a swipe.",
  ],
  [
    "gaming-mode",
    "Gaming Mode",
    Gamepad2,
    "Play Orbit Dash with short flicks and pinches.",
  ],
  [
    "voice-assistant",
    "Voice Assistant",
    Mic,
    "Speak to Jarvis to open tools, search and ask questions.",
  ],
] as const;

function Notes() {
  const [value, set] = useState(""),
    [caps, shift] = useState(false),
    [message, status] = useState("");
  function type(k: string) {
    status("");
    if (k === "Shift") shift(!caps);
    else
      set((v) =>
        k === "Delete"
          ? Array.from(v).slice(0, -1).join("")
          : v +
            (k === "Space"
              ? " "
              : k === "Enter"
                ? "\n"
                : caps
                  ? k
                  : k.toLowerCase()),
      );
  }
  return (
    <div className="space-y-3">
      <textarea
        aria-label="Notes"
        className="w-full rounded-xl bg-slate-950 p-4 h-32"
        placeholder="Start a note…"
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      {["1234567890", "QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM,.?"].map((row) => (
        <div key={row} className="flex justify-center gap-1">
          {Array.from(row).map((k) => (
            <button className="key" key={k} onClick={() => type(k)}>
              {caps ? k : k.toLowerCase()}
            </button>
          ))}
        </div>
      ))}
      <div className="flex gap-2 flex-wrap">
        {["Shift", "Space", "Enter", "Delete"].map((k) => (
          <button
            id={k === "Delete" ? "web-delete" : undefined}
            className="flex-1"
            key={k}
            onClick={() => type(k)}
          >
            {k}
          </button>
        ))}
      </div>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            status("Copied");
          } catch {
            status("Select the note and use Ctrl+C");
          }
        }}
      >
        Copy note
      </button>{" "}
      {message}
      <p>
        Hold the pointer over a key and pinch thumb to index. Release to type
        again. Pinches add text at the end. Copy before leaving this page.
      </p>
    </div>
  );
}

export default function WebStudio() {
  const path = useLocation().pathname.slice(1),
    go = useNavigate();
  const mode = modes.find((m) => m[0] === path),
    mouse = path === "virtual-mouse",
    keyboard = path === "virtual-keyboard",
    voice = path === "voice-assistant";
  const video = useRef<HTMLVideoElement>(null),
    outline = useRef<HTMLCanvasElement>(null),
    pad = useRef<HTMLCanvasElement>(null),
    cursor = useRef<HTMLDivElement>(null);
  const input = useRef<(a: Action) => void>(() => {});
  const [running, set] = useState(false),
    [status, label] = useState("Camera off"),
    [level, adjust] = useState(50),
    [ink, color] = useState("#5eead4"),
    [tool, choose] = useState("Point"),
    [last, report] = useState("");
  const settings = useRef({ level, ink, tool });
  settings.current = { level, ink, tool };
  const stroke = useRef<number[]>();
  function draw(x: number, y: number) {
    const c = pad.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) {
      stroke.current = undefined;
      return;
    }
    const a = ((x - r.left) * c.width) / r.width,
      b = ((y - r.top) * c.height) / r.height;
    const ctx = c.getContext("2d")!;
    ctx.strokeStyle =
      settings.current.tool === "Erase" ? "#090f22" : settings.current.ink;
    ctx.lineWidth = settings.current.tool === "Erase" ? 38 : 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(...((stroke.current || [a, b]) as [number, number]));
    ctx.lineTo(a, b);
    ctx.stroke();
    stroke.current = [a, b];
  }
  useEffect(() => {
    if (!running || !mode || voice) return;
    const abort = new AbortController(),
      motion = new Motion();
    let x = 0,
      y = 0,
      tracked = false,
      lastClick = -Infinity;
    function fail(e: Error) {
      if (!abort.signal.aborted) {
        abort.abort();
        label(
          e.name === "NotAllowedError"
            ? "Allow camera access in site settings and retry in Chrome or Edge."
            : e.name === "NotReadableError"
              ? "Camera busy. Close other camera apps and retry."
              : e.name === "NotFoundError"
                ? "No camera found. Connect a camera and retry."
                : e.message || "Camera unavailable",
        );
        set(false);
      }
    }
    const stop = () => {
      abort.abort();
      set(false);
      label("Camera off");
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "F9") stop();
    };
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("keydown", key);
    label("Loading camera and tracker…");
    camera(
      video.current!,
      outline.current!,
      abort.signal,
      (hand, now) => {
        const pointer = cursor.current!;
        if (!hand) {
          tracked = false;
          stroke.current = undefined;
          pointer.hidden = true;
          label("Show one open hand");
          return;
        }
        const { level, tool } = settings.current;
        const m = motion.read(hand, now, level);
        label("Tracking");
        if (mouse || keyboard) {
          const scale = 1 + level * 0.007;
          const tx = Math.max(
              2,
              Math.min(
                innerWidth - 2,
                ((m.x - 0.5) * scale + 0.5) * innerWidth,
              ),
            ),
            ty = Math.max(
              2,
              Math.min(
                innerHeight - 2,
                ((m.y - 0.5) * scale + 0.5) * innerHeight,
              ),
            );
          if (!tracked) {
            x = tx;
            y = ty;
          } else if (!m.lock) {
            const gain = Math.min(0.82, 0.2 + Math.hypot(tx - x, ty - y) / 300);
            x += (tx - x) * gain;
            y += (ty - y) * gain;
          }
          tracked = true;
          pointer.hidden = false;
          pointer.style.transform = "translate(" + x + "px," + y + "px)";
          if (mouse && tool !== "Point" && !m.lock) draw(x, y);
          else stroke.current = undefined;
          if (m.click && now - lastClick > 300) {
            lastClick = now;
            if (m.click === "right") {
              if (keyboard) document.getElementById("web-delete")?.click();
              else choose(tool === "Erase" ? "Draw" : "Erase");
              report(keyboard ? "Delete" : "Tool switched");
              return;
            }
            const target = document
              .elementFromPoint(x, y)
              ?.closest<HTMLElement>("button,a");
            if (target && !target.hasAttribute("disabled")) {
              report(target.innerText);
              target.click();
            }
          }
        } else if (m.action) {
          report(m.action.toUpperCase());
          input.current(m.action);
        }
      },
      fail,
      label,
    ).catch(fail);
    return () => {
      abort.abort();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("keydown", key);
      if (cursor.current) cursor.current.hidden = true;
    };
  }, [running, path]);
  useEffect(() => {
    set(false);
    label("Camera off");
    report("");
    choose("Point");
  }, [path]);
  return (
    <main className="studio">
      <div className="max-w-6xl mx-auto p-4 sm:p-8">
        <header className="flex justify-between items-center gap-4 mb-8">
          <Link className="flex items-center gap-2 text-xl font-bold" to="/">
            <Hand className="text-teal-300" /> GestureWave
          </Link>
          <a
            href="https://github.com/GiteshRao/Gesture-Waves#install-and-run"
            className="text-sm text-slate-300 underline"
          >
            Windows edition ↗
          </a>
        </header>
        {!mode ? (
          <>
            <div className="pt-10 pb-9">
              <div className="text-teal-300 tracking-widest text-xs font-bold">
                BROWSER EDITION
              </div>
              <h1 className="text-4xl sm:text-6xl font-extrabold my-5">
                Hands-free tools.
                <br />
                <span className="text-purple-300">Right in your browser.</span>
              </h1>
              <p>Choose a tool to begin. No installation required.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {modes.map(([id, name, Icon, info]) => (
                <Link
                  className="panel hover:border-teal-300"
                  key={id}
                  to={"/" + id}
                >
                  <Icon className="text-teal-300 mb-6" size={32} />
                  <h2 className="font-bold text-xl mb-2">{name} ↗</h2>
                  <p>{info}</p>
                </Link>
              ))}
            </div>
            <p className="mt-8">
              Camera tracking runs on your device. For desktop apps and external
              games such as Subway Surfers, use the Windows edition.
            </p>
          </>
        ) : (
          <>
            <nav className="flex gap-2 flex-wrap mb-6">
              {modes.map(([id, name]) => (
                <Link
                  key={id}
                  className={path === id ? "text-teal-200" : "text-slate-400"}
                  to={"/" + id}
                >
                  {name}
                </Link>
              ))}
            </nav>
            <h1 className="text-3xl font-bold mb-2">{mode[1]}</h1>
            <p>{mode[3]}</p>
            <div
              className={
                "grid gap-4 mt-6 " + (voice ? "" : "lg:grid-cols-[1fr_280px]")
              }
            >
              {!voice && (
                <aside className="panel lg:order-last self-start space-y-3">
                  <div className="relative aspect-[4/3] bg-black rounded-xl overflow-hidden max-h-52 mx-auto">
                    <video
                      ref={video}
                      muted
                      playsInline
                      className="absolute w-full h-full -scale-x-100"
                    />
                    <canvas
                      ref={outline}
                      width={320}
                      height={240}
                      className="absolute w-full h-full -scale-x-100"
                    />
                  </div>
                  <div
                    className="text-sm text-teal-200 break-words"
                    role="status"
                  >
                    {status} {running && last && " · " + last}
                  </div>
                  <button
                    className="primary w-full"
                    onClick={() => {
                      if (running) label("Camera off");
                      report("");
                      set(!running);
                    }}
                  >
                    <Camera size={17} className="inline mr-2" />
                    {running ? "Stop camera" : "Start camera"}
                  </button>
                  <label className="block text-sm">
                    Sensitivity · {level}%
                    <input
                      className="block mt-2 w-full accent-teal-300"
                      type="range"
                      value={level}
                      onChange={(e) => adjust(+e.target.value)}
                    />
                  </label>
                  <p>
                    Camera stays in this tab. Press F9 to stop. Switch tools to
                    start a new session.
                  </p>
                </aside>
              )}
              <section className="panel min-w-0 space-y-4">
                {voice ? (
                  <Voice go={go} />
                ) : keyboard ? (
                  <Notes />
                ) : mouse ? (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {["Point", "Draw", "Erase"].map((t) => (
                        <button
                          aria-pressed={tool === t}
                          key={t}
                          onClick={() => {
                            stroke.current = undefined;
                            choose(t);
                          }}
                        >
                          {t}
                        </button>
                      ))}
                      {["#5eead4", "#f9a8d4", "#fcd34d"].map((c) => (
                        <button
                          key={c}
                          aria-label={"Ink " + c}
                          onClick={() => {
                            color(c);
                            choose("Draw");
                          }}
                          style={{
                            background: c,
                            border: ink === c ? "3px solid white" : "none",
                          }}
                        />
                      ))}
                      <button
                        onClick={() =>
                          pad.current
                            ?.getContext("2d")
                            ?.clearRect(0, 0, 800, 460)
                        }
                      >
                        Clear
                      </button>
                    </div>
                    <canvas
                      className="w-full rounded-xl bg-[#090f22] touch-none"
                      ref={pad}
                      width={800}
                      height={460}
                      onPointerDown={(e) => {
                        stroke.current = undefined;
                        if (tool !== "Point") draw(e.clientX, e.clientY);
                      }}
                      onPointerMove={(e) => {
                        if (e.buttons && tool !== "Point")
                          draw(e.clientX, e.clientY);
                      }}
                    />
                    <p>
                      Point with your index finger and pinch thumb to index to
                      select a tool or link. Touch index to middle to switch
                      between draw and erase. The pointer works inside this
                      page.
                    </p>
                  </>
                ) : path === "gaming-mode" ? (
                  <WebRunner input={input} />
                ) : (
                  <Slides input={input} />
                )}
              </section>
            </div>
          </>
        )}
        <div
          hidden
          ref={cursor}
          className="fixed top-0 left-0 pointer-events-none z-50"
        >
          <MousePointer2 size={30} fill="#14b8a6" stroke="white" />
        </div>
      </div>
    </main>
  );
}
