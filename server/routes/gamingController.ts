import type { RequestHandler } from "express";
import { createInterface } from "node:readline";
import { randomUUID } from "node:crypto";
import { actions, allowedKeys, runner } from "../../shared/gaming";
import { spawnPythonScript } from "../pythonRuntime";

let busy = false;
let active:
  | { id: string; input: NodeJS.WritableStream; revision: number }
  | undefined;
export const gamingSession: RequestHandler = async (req, res) => {
  const host = req.get("host");
  if (
    !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host || "") ||
    !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
      req.socket.remoteAddress,
    ) ||
    req.get("origin") !== req.protocol + "://" + host ||
    !req.is("application/json")
  ) {
    res.status(403).send("Use the local GestureWave dashboard.");
    return;
  }
  const {
    keys,
    practice,
    sensitivity = 50,
    horizontal = sensitivity,
    vertical = sensitivity,
    revision,
    gameTitle = "",
  } = req.body ?? {};
  if (
    ![horizontal, vertical].every(
      (v) => Number.isInteger(v) && v >= 0 && v <= 100,
    )
  ) {
    res.status(400).send("Sensitivity must be between 0 and 100.");
    return;
  }
  if (req.method === "PATCH") {
    if (
      !active ||
      active.id !== req.get("X-Gaming-Session") ||
      !Number.isSafeInteger(revision)
    ) {
      res.sendStatus(409);
      return;
    }
    if (revision > active.revision) {
      active.input.write(Buffer.from([horizontal, vertical]));
      active.revision = revision;
    }
    res.sendStatus(204);
    return;
  }
  if (
    typeof practice !== "boolean" ||
    typeof gameTitle !== "string" ||
    gameTitle.length > 120 ||
    (gameTitle.trim() && gameTitle.trim().length < 3) ||
    !actions.every((a) => allowedKeys.includes(keys?.[a]))
  ) {
    res.status(400).send("Choose a supported key for every gesture.");
    return;
  }
  if (busy) {
    res.status(409).send("Another gaming session is active.");
    return;
  }
  busy = true;
  try {
    const config = {
      practice,
      horizontal,
      vertical,
      gameTitle: gameTitle.trim(),
      fast: req.body.fast !== false,
      overlay: req.body.overlay !== false,
      poki:
        !practice &&
        ["Subway Surfers", "Temple Run 2"].includes(req.body.poki) &&
        actions.every((a) => keys[a] === runner[a])
          ? req.body.poki
          : null,
      keys: Object.fromEntries(actions.map((a) => [a, keys[a]])),
    };
    const child = await spawnPythonScript(
      "gaming_controller.py",
      [JSON.stringify(config)],
      { stdio: ["pipe", "pipe", "inherit"] },
    );
    const id = randomUUID();
    active = { id, input: child.stdin, revision: 0 };
    const stop = () => {
      active = undefined;
      child.stdin.end();
      setTimeout(() => {
        if (child.exitCode === null && !child.signalCode) child.kill();
      }, 2500).unref();
    };
    child.stdin.on("error", () => child.kill());
    child.once("close", (code) => {
      active = undefined;
      busy = false;
      if (!res.destroyed) {
        if (code)
          res.write(
            JSON.stringify({
              error: "Controller exited. Check camera and Python setup.",
            }) + "\n",
          );
        res.end();
      }
    });
    res.on("close", () => {
      if (!res.writableEnded) stop();
    });
    if (res.destroyed) {
      stop();
      return;
    }
    res.set({
      "X-Gaming-Session": id,
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-store",
    });
    res.flushHeaders();
    // A background browser may stop reading. Keep draining Python so a
    // stalled preview cannot block camera capture or the next key press.
    const frames = createInterface({
      input: child.stdout,
      crlfDelay: Infinity,
    });
    frames.on("line", (line) => {
      if (res.destroyed || res.writableEnded) return;
      if (!res.writableNeedDrain || line.startsWith('{"error":')) {
        res.write(line + "\n");
      }
    });
  } catch {
    busy = false;
    res.status(500).send("Could not launch Python. Check the bundled runtime.");
  }
};
