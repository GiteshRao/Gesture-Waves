import { useEffect, useRef, useState } from "react";
import type { Action } from "./webHands";
export default function WebRunner({
  input,
}: {
  input: React.MutableRefObject<(a: Action) => void>;
}) {
  const [stage, set] = useState("Ready"),
    [score, points] = useState(0);
  const [view, show] = useState({
    lane: 1,
    obs: 1,
    t: 0,
    jump: 0,
    duck: false,
    gate: false,
  });
  const state = useRef({
    lane: 1,
    obs: 1,
    t: 0,
    jump: 0,
    duck: 0,
    gate: false,
    score: 0,
  });
  function toggle() {
    if (stage === "Running") {
      set("Paused");
      return;
    }
    if (stage !== "Paused") {
      state.current = {
        lane: 1,
        obs: 1,
        t: 0,
        jump: 0,
        duck: 0,
        gate: false,
        score: 0,
      };
      points(0);
    }
    set("Running");
  }
  useEffect(() => {
    function move(a: Action) {
      if (a === "pinch") {
        toggle();
        return;
      }
      if (stage !== "Running") return;
      const s = state.current;
      if (a === "left") s.lane = Math.max(0, s.lane - 1);
      if (a === "right") s.lane = Math.min(2, s.lane + 1);
      if (a === "up" && !s.jump) {
        s.jump = 0.75;
        s.duck = 0;
      }
      if (a === "down") {
        s.duck = 0.72;
        s.jump = 0;
      }
    }
    input.current = move;
    function key(e: KeyboardEvent) {
      const a = (
        {
          ArrowLeft: "left",
          ArrowRight: "right",
          ArrowUp: "up",
          ArrowDown: "down",
          a: "left",
          d: "right",
          w: "up",
          s: "down",
        } as Record<string, Action>
      )[e.key];
      if (a && !e.repeat && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        move(a);
      }
    }
    const pause = () => {
      if (document.hidden && stage === "Running") set("Paused");
    };
    document.addEventListener("visibilitychange", pause);
    window.addEventListener("keydown", key);
    let id = 0,
      last = performance.now();
    function tick(now: number) {
      const s = state.current,
        dt = Math.min(0.07, (now - last) / 1000);
      last = now;
      const prev = s.t;
      s.t += dt * Math.min(1.1, 0.45 + s.score * 0.018);
      s.jump = Math.max(0, s.jump - dt);
      s.duck = Math.max(0, s.duck - dt);
      const height = 90 * 4 * (s.jump / 0.75) * (1 - s.jump / 0.75);
      if (prev < 0.85 && s.t >= 0.85) {
        if (s.lane === s.obs && (s.gate ? !s.duck : height < 27)) {
          set("Game over");
          return;
        }
        points(++s.score);
      }
      if (s.t > 1) {
        s.t = 0;
        s.obs = Math.floor(Math.random() * 3);
        s.gate = Math.random() < 0.5;
      }
      show({ ...s, jump: height, duck: !!s.duck });
      id = requestAnimationFrame(tick);
    }
    if (stage === "Running") id = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
      input.current = () => {};
      document.removeEventListener("visibilitychange", pause);
      window.removeEventListener("keydown", key);
    };
  }, [stage]);
  const x = (i: number, t: number) => 300 + (i - 1) * (48 + 155 * t);
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <b>Orbit Dash · {stage}</b>
        <span>Score {score}</span>
      </div>
      <svg
        viewBox="0 0 600 360"
        className="w-full rounded-2xl bg-[#0d102d]"
        aria-label="Three lane obstacle course"
      >
        <defs>
          <linearGradient id="sky" x2="0" y2="1">
            <stop stopColor="#0b1335" />
            <stop offset="1" stopColor="#8042cd" />
          </linearGradient>
        </defs>
        <rect width="600" height="105" fill="url(#sky)" />
        {Array.from({ length: 50 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 67) % 598}
            cy={(i * i * 7) % 99}
            r="1"
            fill="#c7d2fe"
          />
        ))}
        <circle cx="300" cy="89" r="52" fill="#fb923c" />
        <ellipse
          cx="300"
          cy="82"
          rx="83"
          ry="8"
          stroke="#fecdd3"
          fill="none"
          transform="rotate(-12 300 82)"
        />
        <path d="M225 105H375L610 360H-10Z" fill="#20194b" />
        {[-0.5, 0.5, 1.5, 2.5].map((i) => (
          <line
            key={i}
            x1={x(i, 0)}
            y1="105"
            x2={x(i, 1)}
            y2="360"
            stroke="#a78bfa"
            strokeWidth="2"
          />
        ))}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const t = ((i + view.t * 3) % 6) / 6;
          return (
            <line
              key={i}
              x1={x(-0.5, t)}
              x2={x(2.5, t)}
              y1={105 + t * 255}
              y2={105 + t * 255}
              stroke="#7c65bc"
              opacity=".4"
            />
          );
        })}
        <g
          transform={`translate(${x(view.obs, view.t)} ${105 + 255 * view.t}) scale(${0.36 + view.t * 0.75})`}
        >
          <rect
            x="-55"
            y={view.gate ? -78 : -34}
            width="110"
            height="34"
            rx="6"
            fill={view.gate ? "#fbbf24" : "#fb7185"}
          />
          <text y={view.gate ? -56 : -12} textAnchor="middle" fontWeight="bold">
            {view.gate ? "↓ DUCK" : "↑ JUMP"}
          </text>
        </g>
        <ellipse
          cx={x(view.lane, 0.85)}
          cy="324"
          rx="29"
          ry="6"
          fill="#05081e"
        />
        <g
          transform={`translate(${x(view.lane, 0.85)} ${322 - view.jump}) scale(1 ${view.duck ? 0.45 : 1})`}
        >
          <rect x="-17" y="-53" width="34" height="53" rx="15" fill="#5eead4" />
          <rect x="-12" y="-42" width="24" height="10" rx="5" fill="#163057" />
        </g>
      </svg>
      <div className="flex gap-2 mt-4 flex-wrap">
        {(["left", "up", "down", "right", "pinch"] as Action[]).map((a, i) => (
          <button key={a} onClick={() => input.current(a)}>
            {
              [
                "←",
                "↑",
                "↓",
                "→",
                stage === "Running"
                  ? "Pause"
                  : stage === "Paused"
                    ? "Resume"
                    : "Play",
              ][i]
            }
          </button>
        ))}
      </div>
      <p>
        Change lanes or jump over pink barriers and duck under yellow gates. Use
        swipes, arrow keys or WASD. Pinch to play or pause.
      </p>
    </div>
  );
}
