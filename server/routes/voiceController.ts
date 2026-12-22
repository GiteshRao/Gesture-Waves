import { RequestHandler } from "express";
import { ChildProcess } from "child_process";
import { spawnPythonScript } from "../pythonRuntime";
import { createInterface } from "node:readline";

let voiceProcess: ChildProcess | null = null;
const empty = { status: "Voice assistant stopped", heard: "", reply: "" };
let state = { ...empty };

export const localVoice: RequestHandler = (req, res, next) => {
  const host = req.get("host");
  if (
    !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host || "") ||
    !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
      req.socket.remoteAddress,
    ) ||
    (req.get("origin") && req.get("origin") !== req.protocol + "://" + host) ||
    req.get("X-GestureWave") !== "voice"
  ) {
    res.sendStatus(403);
    return;
  }
  next();
};

export const voiceStatus: RequestHandler = (_req, res) => {
  res
    .set("Cache-Control", "no-store")
    .json({ ...state, active: !!voiceProcess });
};

function stopProcess() {
  state = { ...empty };
  if (!voiceProcess) return false;
  console.log("Stopping voice process with PID:", voiceProcess.pid);
  voiceProcess.kill();
  voiceProcess = null;
  return true;
}

export const startVoiceControl: RequestHandler = async (_req, res) => {
  try {
    // If already running, stop it first
    stopProcess();

    const child = await spawnPythonScript("voice.py", [], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    voiceProcess = child;
    state = { ...empty, status: "Starting microphone" };

    console.log("Python process spawned with PID:", child.pid);

    createInterface({ input: child.stdout }).on("line", (line) => {
      if (voiceProcess !== child || !line.startsWith("@voice ")) return;
      try {
        const event = JSON.parse(line.slice(7));
        state = { ...state, ...event };
      } catch {
        /* Ignore incomplete output during shutdown. */
      }
    });

    child.stderr?.on("data", (data) => {
      const error = data.toString();
      console.error(`Python stderr: ${error}`);
    });

    child.on("error", (error) => {
      console.error(`Python process error: ${error.message}`);
      if (voiceProcess === child) {
        voiceProcess = null;
        state = { ...empty, status: "Voice process failed to start" };
      }
    });

    child.on("close", (code) => {
      console.log(`Python process exited with code ${code}`);
      if (voiceProcess === child) {
        voiceProcess = null;
        state = {
          ...empty,
          status: code
            ? state.status.startsWith("Starting")
              ? "Check Python voice dependencies"
              : state.status
            : empty.status,
        };
      }
    });

    res.status(200).json({
      success: true,
      message: `Voice control started (python pid ${child.pid})`,
    });
  } catch (error) {
    voiceProcess = null;
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error starting voice control:", message);
    res.status(500).json({
      success: false,
      message: "Failed to start voice control: " + message,
    });
  }
};

export const stopVoiceControl: RequestHandler = (_req, res) => {
  try {
    const wasRunning = stopProcess();
    res.status(200).json({
      success: true,
      message: wasRunning
        ? "Voice control stopped successfully"
        : "Voice control was not running",
    });
  } catch (error) {
    console.error("Error stopping voice control:", error);
    res.status(500).json({
      success: false,
      message:
        "Failed to stop voice control: " +
        (error instanceof Error ? error.message : String(error)),
    });
  }
};
