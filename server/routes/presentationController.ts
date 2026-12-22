import { RequestHandler } from "express";
import { ChildProcess, spawn, spawnSync } from "child_process";
import { spawnPythonScript } from "../pythonRuntime";

let presentationProcess: ChildProcess | null = null;

function stopProcess() {
  if (!presentationProcess) return false;
  presentationProcess.kill();
  presentationProcess = null;
  return true;
}

export const startPresentationControl: RequestHandler = async (_req, res) => {
  try {
    // If already running, stop it first
    stopProcess();

    const child = await spawnPythonScript("presentation_gesture.py");
    presentationProcess = child;

    console.log(`Presentation control running with Python pid ${child.pid}`);

    child.stdout?.on("data", (data) => {
      console.log(`Python stdout: ${data}`);
    });

    child.stderr?.on("data", (data) => {
      console.error(`Python stderr: ${data}`);
    });

    child.on("error", (error) => {
      console.error(`Python process error: ${error.message}`);
      if (presentationProcess === child) presentationProcess = null;
    });

    child.on("close", (code) => {
      console.log(`Python process exited with code ${code}`);
      if (presentationProcess === child) presentationProcess = null;
    });

    res.status(200).json({
      success: true,
      message: `Presentation control started (python pid ${child.pid})`,
    });
  } catch (error) {
    presentationProcess = null;
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error starting presentation control:", message);
    res.status(500).json({
      success: false,
      message: "Failed to start presentation control: " + message,
    });
  }
};

export const stopPresentationControl: RequestHandler = (_req, res) => {
  try {
    const wasRunning = stopProcess();
    res.status(200).json({
      success: true,
      message: wasRunning
        ? "Presentation control stopped successfully"
        : "Presentation control was not running",
    });
  } catch (error) {
    console.error("Error stopping presentation control:", error);
    res.status(500).json({
      success: false,
      message:
        "Failed to stop presentation control: " + (error instanceof Error ? error.message : String(error)),
    });
  }
};

/**
 * Resolves an executable through the Windows "App Paths" registry keys, which
 * is how the shell locates apps like PowerPoint that are not on PATH.
 */
function resolveAppPath(exeName: string): string | null {
  const keys = [
    `HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\${exeName}`,
    `HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\App Paths\\${exeName}`,
    `HKCU\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\${exeName}`,
  ];

  for (const key of keys) {
    const result = spawnSync("reg", ["query", key, "/ve"], {
      encoding: "utf8",
      windowsHide: true,
    });
    if (result.status === 0 && result.stdout) {
      const match = result.stdout.match(/REG_SZ\s+(.+)$/m);
      if (match) return match[1].trim();
    }
  }
  return null;
}

export const openPresentationApp: RequestHandler = (_req, res) => {
  const respond = (payload: { success: boolean; message: string }, status = 200) => {
    if (!res.headersSent) res.status(status).json(payload);
  };

  try {
    // Prefer an explicitly resolved path so a missing PowerPoint surfaces as an
    // error instead of silently doing nothing. Fall back to the shell, which
    // resolves "powerpnt" via the same App Paths mechanism.
    const exePath = resolveAppPath("POWERPNT.EXE");
    const command = exePath ?? "cmd";
    const args = exePath ? [] : ["/c", "start", "", "powerpnt"];

    const child = spawn(command, args, {
      detached: true,
      stdio: "ignore",
      windowsHide: exePath === null,
    });

    child.once("error", (error) => {
      console.error("Error opening PowerPoint:", error);
      respond(
        { success: false, message: "Failed to open Microsoft PowerPoint: " + error.message },
        500
      );
    });

    child.once("spawn", () => {
      child.unref();
      console.log(`Microsoft PowerPoint launched (${exePath ?? "via shell"})`);
      respond({ success: true, message: "Microsoft PowerPoint opened successfully" });
    });
  } catch (error) {
    console.error("Error opening PowerPoint:", error);
    respond(
      {
        success: false,
        message:
          "Failed to open Microsoft PowerPoint: " +
          (error instanceof Error ? error.message : String(error)),
      },
      500
    );
  }
};
