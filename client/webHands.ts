import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
export type Action = "left" | "right" | "up" | "down" | "pinch";
export class Motion {
  points: number[][] = [];
  guard = [0, 0];
  last = [-Infinity, -Infinity];
  origin = [0, 0];
  held = false;
  open = false;
  seen = -Infinity;
  reset() {
    this.points = [];
    this.open = false;
    this.held = false;
    this.guard = [0, 0];
  }
  read(hand: NormalizedLandmark[], now: number, level: number) {
    const gap = (a: number, b: number) =>
      Math.hypot((hand[a].x - hand[b].x) * 1.33, hand[a].y - hand[b].y);
    const span = Math.max(0.02, gap(5, 17), gap(0, 9) * 0.85);
    const pinch = gap(4, 8) / span,
      right = gap(8, 12) / span;
    if (now - this.seen > 170) this.reset();
    this.seen = now;
    const x = 1 - hand[8].x,
      y = hand[8].y;
    let click = "",
      action: Action | null = null;
    if (pinch > 0.48 && right > 0.32) {
      this.open = true;
      this.held = false;
    }
    if (this.open && !this.held && (pinch < 0.3 || right < 0.18)) {
      this.held = true;
      click = pinch < 0.3 ? "left" : "right";
      if (click === "left") action = "pinch";
    }
    const p = [0, 5, 9, 13, 17].map((i) => hand[i]);
    const pos = [
      1 - p.reduce((s, m) => s + m.x, 0) / 5,
      p.reduce((s, m) => s + m.y, 0) / 5,
    ];
    this.points = this.points.filter((v) => now - v[2] < 160);
    for (let i = 0; i < 2; i++) {
      if (
        now - this.last[i] > 950 ||
        (pos[i] - this.origin[i]) * this.guard[i] < -0.055
      )
        this.guard[i] = 0;
    }
    if (!action && pinch > 0.33) {
      for (const v of this.points) {
        const d = pos.map((n, i) => n - v[i]);
        const axis = Math.abs(d[0]) > Math.abs(d[1]) ? 0 : 1;
        const delta = d[axis],
          dir = Math.sign(delta);
        if (
          Math.abs(delta) < 0.099 - 0.0006 * level ||
          Math.abs(delta) < 1.25 * Math.abs(d[1 - axis])
        )
          continue;
        if (this.guard[axis] === -dir) continue;
        if (now - this.last[axis] < 140) continue;
        if (this.guard[axis] === dir && now - this.last[axis] < 300) continue;
        this.guard[axis] = dir;
        this.last[axis] = now;
        this.origin[axis] = v[axis];
        action = axis ? (dir > 0 ? "down" : "up") : dir > 0 ? "right" : "left";
        break;
      }
    }
    if (action) this.points = [];
    this.points.push([...pos, now]);
    return { x, y, click, action, lock: this.held || pinch < 0.43 };
  }
}
export async function camera(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  onFrame: (hand: NormalizedLandmark[] | undefined, now: number) => void,
  fail: (e: Error) => void,
  progress: (message: string) => void,
  clock: Window = window,
) {
  if (!navigator.mediaDevices?.getUserMedia)
    throw new Error(
      "Camera unavailable. Open this HTTPS page directly in Chrome or Edge.",
    );
  let timer: number;
  const stage = (message: string, seconds: number, recovery: string) => {
    if (signal.aborted) return;
    clock.clearTimeout(timer);
    progress(message);
    timer = clock.setTimeout(() => fail(new Error(recovery)), seconds * 1000);
  };
  signal.addEventListener("abort", () => clock.clearTimeout(timer), {
    once: true,
  });
  stage(
    "Allow camera access in your browser...",
    30,
    "Camera permission timed out. Allow camera access in site settings and retry in Chrome or Edge.",
  );
  async function startVideo() {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        facingMode: "user",
      },
    });
    const stop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (video.srcObject === stream) video.srcObject = null;
    };
    if (signal.aborted) return stop();
    signal.addEventListener("abort", stop, { once: true });
    stream.getVideoTracks()[0].onended = () =>
      fail(new Error("Camera disconnected."));
    stage(
      "Starting video...",
      10,
      "No video received. Close other camera apps and retry.",
    );
    video.muted = true;
    video.srcObject = stream;
    await video.play();
    stage(
      "Camera on - Loading hand tracker...",
      60,
      "Tracker timed out. Check your connection and retry with hardware acceleration enabled.",
    );
  }
  async function loadTracker() {
    const [vision, model] = await Promise.all([
      import("@mediapipe/tasks-vision"),
      fetch("/hand_landmarker.task", { signal }).then(async (response) => {
        if (
          !response.ok ||
          response.headers.get("content-type")?.includes("text/html")
        )
          throw new Error("Hand model unavailable. Refresh and retry.");
        return new Uint8Array(await response.arrayBuffer());
      }),
    ]);
    signal.throwIfAborted();
    const files = await vision.FilesetResolver.forVisionTasks("/vision");
    signal.throwIfAborted();
    const tracker = await vision.HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetBuffer: model, delegate: "CPU" },
      runningMode: "VIDEO",
      numHands: 1,
    });
    if (signal.aborted) tracker.close();
    else
      signal.addEventListener("abort", () => tracker.close(), { once: true });
    return { tracker, vision };
  }
  const [
    ,
    {
      tracker,
      vision: { DrawingUtils, HandLandmarker },
    },
  ] = await Promise.all([startVideo(), loadTracker()]);
  if (signal.aborted) return;
  stage(
    "Starting hand detection...",
    10,
    "Camera frames stalled. Stop other video apps and retry.",
  );
  const ctx = canvas.getContext("2d")!,
    draw = new DrawingUtils(ctx);
  let id = 0,
    last = -1;
  signal.addEventListener(
    "abort",
    () => {
      clock.cancelAnimationFrame(id);
      ctx.clearRect(0, 0, 320, 240);
    },
    { once: true },
  );
  function loop(now: number) {
    if (signal.aborted) return;
    try {
      if (video.readyState >= 2 && last !== video.currentTime) {
        if (last === -1) clock.clearTimeout(timer);
        last = video.currentTime;
        const hand = tracker.detectForVideo(video, now).landmarks[0];
        ctx.clearRect(0, 0, 320, 240);
        if (hand) {
          draw.drawConnectors(hand, HandLandmarker.HAND_CONNECTIONS, {
            color: "#5eead4",
            lineWidth: 2,
          });
          draw.drawLandmarks(hand, {
            radius: 2,
            color: "white",
            fillColor: "#a78bfa",
          });
        }
        onFrame(hand, now);
      }
      if (!signal.aborted) id = clock.requestAnimationFrame(loop);
    } catch (e) {
      fail(e as Error);
    }
  }
  id = clock.requestAnimationFrame(loop);
}
