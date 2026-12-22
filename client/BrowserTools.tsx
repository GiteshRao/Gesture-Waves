import { useState, useRef, useEffect } from "react";
import type { Action } from "./webHands";
type Input = { input: React.MutableRefObject<(a: Action) => void> };
export function Slides({ input }: Input) {
  const [page, set] = useState(0),
    [file, load] = useState<File>(),
    [total, count] = useState(3),
    [error, warn] = useState("");
  const screen = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const doc = useRef<import("pdfjs-dist").PDFDocumentProxy>();
  useEffect(() => {
    if (!file) return;
    let gone = false,
      task: import("pdfjs-dist").PDFDocumentLoadingTask;
    async function open() {
      const pdf = await import("pdfjs-dist");
      pdf.GlobalWorkerOptions.workerSrc = (
        await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
      ).default;
      const data = await file.arrayBuffer();
      if (gone) return;
      task = pdf.getDocument({ data, isEvalSupported: false });
      const document = await task.promise;
      if (!gone) {
        doc.current = document;
        count(document.numPages);
      }
    }
    open().catch(() => {
      if (!gone)
        warn("Choose an unlocked PDF. Export a PowerPoint deck as PDF first.");
    });
    return () => {
      gone = true;
      doc.current = undefined;
      task?.destroy();
    };
  }, [file]);
  useEffect(() => {
    if (!doc.current || !total) return;
    let gone = false,
      job: import("pdfjs-dist").RenderTask;
    doc.current
      .getPage(page + 1)
      .then((p) => {
        if (gone) return;
        const viewport = p.getViewport({
          scale: Math.min(2, 1800 / p.getViewport({ scale: 1 }).width),
        });
        const c = canvas.current!;
        c.width = viewport.width;
        c.height = viewport.height;
        job = p.render({ canvas: c, viewport });
        return job.promise;
      })
      .catch(() => {
        if (!gone) warn("Unable to display this page.");
      });
    return () => {
      gone = true;
      job?.cancel();
    };
  }, [page, total, file]);
  useEffect(() => {
    let last = 0;
    input.current = (a) => {
      if (performance.now() - last < 450) return;
      if (a === "left" || a === "right") {
        last = performance.now();
        set((i) =>
          Math.max(0, Math.min(total - 1, i + (a === "right" ? 1 : -1))),
        );
      }
      if (a === "pinch" && document.fullscreenElement)
        document.exitFullscreen();
    };
    return () => {
      input.current = () => {};
    };
  }, [total]);
  return (
    <div>
      <label>
        Open PDF slides
        <input
          className="block my-3 w-full"
          type="file"
          accept="application/pdf"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              set(0);
              load(f);
              count(0);
              warn("");
            }
          }}
        />
      </label>
      <div
        ref={screen}
        className="bg-slate-950 flex flex-col items-center justify-center rounded-xl overflow-hidden"
      >
        {error ? (
          <p>{error}</p>
        ) : file ? (
          <>
            <canvas className="max-h-[80vh] max-w-full" ref={canvas} />
            {!total && "Loading…"}
          </>
        ) : (
          <div className="w-full aspect-video grid place-content-center text-center p-5 bg-gradient-to-br from-indigo-900 to-purple-950">
            <span className="text-teal-200 mb-4">
              GESTUREWAVE / 0{page + 1}
            </span>
            <h2 className="text-3xl font-bold">
              {
                [
                  "Swipe right to advance",
                  "Swipe left to go back",
                  "Open your own PDF above",
                ][page]
              }
            </h2>
          </div>
        )}
        <div className="flex items-center gap-3 p-3">
          <button disabled={!page} onClick={() => set(page - 1)}>
            ←
          </button>
          {total ? page + 1 : 0} / {total}
          <button disabled={page + 1 >= total} onClick={() => set(page + 1)}>
            →
          </button>
          {document.fullscreenEnabled && (
            <button
              onClick={() =>
                document.fullscreenElement
                  ? document.exitFullscreen()
                  : screen.current?.requestFullscreen()
              }
            >
              Fullscreen
            </button>
          )}
        </div>
      </div>
      <p>
        Swipe left or right to navigate. Pinch or press Esc to leave fullscreen.
        Files stay in your browser.
      </p>
    </div>
  );
}

export function Voice({ go }: { go: (s: string) => void }) {
  const [text, write] = useState(""),
    [heard, hear] = useState(""),
    [reply, say] = useState(""),
    [active, set] = useState(false);
  const rec = useRef<any>();
  const Speech =
    (window as any).SpeechRecognition ||
    (window as any).webkitSpeechRecognition;
  function run(raw: string) {
    const q = raw
      .toLowerCase()
      .trim()
      .replace(/^(?:(?:hey|hello|ok) )?jarvis[, ]*/, "")
      .replace(/[.?!]+$/, "");
    hear(raw);
    write("");
    let answer = "Try “open keyboard”, “what time is it” or “roll a die”.";
    const path = Object.entries({
      mouse: "virtual-mouse",
      keyboard: "virtual-keyboard",
      presentation: "presentation-mode",
      slides: "presentation-mode",
      game: "gaming-mode",
      gaming: "gaming-mode",
      home: "",
    }).find(([key]) => q.startsWith("open ") && q.includes(key));
    if (path) {
      go("/" + path[1]);
      return;
    }
    if (/\btime\b/.test(q))
      answer = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    else if (/\b(date|day)\b/.test(q)) answer = new Date().toDateString();
    else if (q.includes("coin"))
      answer = Math.random() < 0.5 ? "Heads" : "Tails";
    else if (q.includes("roll"))
      answer = "You rolled " + (1 + Math.floor(Math.random() * 6));
    else if (q.startsWith("search "))
      answer = "Use the Google link below to see results.";
    else if (!q || q === "hello") answer = "Hello! What would you like to do?";
    say(answer);
    if (window.speechSynthesis) {
      speechSynthesis.cancel();
      speechSynthesis.speak(new SpeechSynthesisUtterance(answer));
    }
  }
  useEffect(
    () => () => {
      rec.current?.abort();
      window.speechSynthesis?.cancel();
    },
    [],
  );
  function listen() {
    if (active) {
      rec.current?.abort();
      return;
    }
    const r = new Speech();
    rec.current = r;
    r.lang = "en-US";
    r.onresult = (e: any) => run(e.results[0][0].transcript);
    r.onend = () => set(false);
    r.onerror = (e: any) => {
      set(false);
      if (e.error !== "aborted")
        say(
          "Speech unavailable (" +
            e.error +
            "). Check microphone access or type below.",
        );
    };
    window.speechSynthesis?.cancel();
    r.start();
    set(true);
  }
  const query = heard.match(/search (?:for )?(.+)/i)?.[1];
  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold">Ask Jarvis</h2>
      <p>
        Tap the microphone for one command. Your browser may send audio to its
        speech service. Typed commands work without a microphone.
      </p>
      {Speech ? (
        <button onClick={listen}>
          {active ? "Listening… Stop" : "Use microphone"}
        </button>
      ) : (
        <p>Speech recognition is unavailable here. Try Chrome or type below.</p>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(text);
        }}
      >
        <input
          className="min-w-0 flex-1 rounded-xl bg-slate-800 p-3"
          aria-label="Command"
          value={text}
          placeholder="Type a command"
          onChange={(e) => write(e.target.value)}
        />
        <button disabled={!text.trim()}>Run</button>
      </form>
      <div aria-live="polite">
        {heard && <p>You · {heard}</p>}
        <strong className="text-teal-200">{reply}</strong>
        {query && reply.startsWith("Use the Google") && (
          <a
            className="block underline"
            target="_blank"
            rel="noreferrer"
            href={
              "https://www.google.com/search?q=" + encodeURIComponent(query)
            }
          >
            Search Google for {query}
          </a>
        )}
      </div>
      <div className="flex gap-2 flex-wrap">
        {[
          "What time is it?",
          "Today's date",
          "Flip a coin",
          "Roll a die",
          "Open keyboard",
          "Open mouse",
          "Open slides",
          "Open gaming",
        ].map((s) => (
          <button key={s} onClick={() => run(s)}>
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
