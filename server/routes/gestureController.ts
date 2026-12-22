import { RequestHandler } from "express";
import { ChildProcess } from "child_process";
import { spawnPythonScript } from "../pythonRuntime";

let gestureProcess: ChildProcess | null = null;

export const setMouseSpeed: RequestHandler = (req, res) => {
  const speed = req.body?.speed;
  if (!Number.isInteger(speed) || speed < 0 || speed > 100) {
    res.sendStatus(400);
    return;
  }
  if (!gestureProcess?.stdin?.writable) {
    res.sendStatus(409);
    return;
  }
  gestureProcess.stdin.write(speed + "\n");
  res.sendStatus(204);
};

export const gestureStatus: RequestHandler = (_req, res) => {
  res.set("Cache-Control", "no-store").json({ active: !!gestureProcess });
};

function stopProcess() {
  if (!gestureProcess) return false;
  gestureProcess.kill();
  gestureProcess = null;
  return true;
}

export const startGestureControl: RequestHandler = async (_req, res) => {
  try {
    // If already running, stop it first
    stopProcess();

    // Resolves the interpreter and only settles once Python has really started,
    // so a missing interpreter surfaces as an error instead of a false success.
    const child = await spawnPythonScript("mouse.py", ["--managed"], {stdio:["pipe","pipe","pipe"]});
    child.stdin?.on("error", error => console.error("Mouse input closed", error.message));
    gestureProcess = child;

    console.log(`Gesture control running with Python pid ${child.pid}`);

    child.stdout?.on("data", (data) => {
      console.log(`Python stdout: ${data}`);
    });

    child.stderr?.on("data", (data) => {
      console.error(`Python stderr: ${data}`);
    });

    child.on("error", (error) => {
      console.error(`Python process error: ${error.message}`);
      if (gestureProcess === child) gestureProcess = null;
    });

    child.on("close", (code) => {
      console.log(`Python process exited with code ${code}`);
      if (gestureProcess === child) gestureProcess = null;
    });

    res.status(200).json({
      success: true,
      message: `Gesture control started (python pid ${child.pid})`,
    });
  } catch (error) {
    gestureProcess = null;
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error starting gesture control:", message);
    res.status(500).json({
      success: false,
      message: "Failed to start gesture control: " + message,
    });
  }
};

export const stopGestureControl: RequestHandler = (_req, res) => {
  try {
    const wasRunning = stopProcess();
    res.status(200).json({
      success: true,
      message: wasRunning
        ? "Gesture control stopped successfully"
        : "Gesture control was not running",
    });
  } catch (error) {
    console.error("Error stopping gesture control:", error);
    res.status(500).json({
      success: false,
      message: "Failed to stop gesture control: " + (error instanceof Error ? error.message : String(error)),
    });
  }
};
