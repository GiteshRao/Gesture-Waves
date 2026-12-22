import { RequestHandler } from "express";
import { ChildProcess, spawn } from "child_process";
import { spawnPython, spawnPythonScript } from "../pythonRuntime";

let keyboardProcess: ChildProcess | null = null;

function stopProcess() {
  if (!keyboardProcess) return false;
  keyboardProcess.kill();
  keyboardProcess = null;
  return true;
}

export const startKeyboardControl: RequestHandler = async (_req, res) => {
  try {
    // If already running, stop it first
    stopProcess();

    const child = await spawnPythonScript("keyboard_gesture.py");
    keyboardProcess = child;

    console.log(`Keyboard control running with Python pid ${child.pid}`);

    child.stdout?.on("data", (data) => {
      console.log(`Python stdout: ${data}`);
    });

    child.stderr?.on("data", (data) => {
      console.error(`Python stderr: ${data}`);
    });

    child.on("error", (error) => {
      console.error(`Python process error: ${error.message}`);
      if (keyboardProcess === child) keyboardProcess = null;
    });

    child.on("close", (code) => {
      console.log(`Python process exited with code ${code}`);
      if (keyboardProcess === child) keyboardProcess = null;
    });

    res.status(200).json({
      success: true,
      message: `Keyboard control started (python pid ${child.pid})`,
    });
  } catch (error) {
    keyboardProcess = null;
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error starting keyboard control:", message);
    res.status(500).json({
      success: false,
      message: "Failed to start keyboard control: " + message,
    });
  }
};

export const stopKeyboardControl: RequestHandler = (_req, res) => {
  try {
    const wasRunning = stopProcess();
    res.status(200).json({
      success: true,
      message: wasRunning
        ? "Keyboard control stopped successfully"
        : "Keyboard control was not running",
    });
  } catch (error) {
    console.error("Error stopping keyboard control:", error);
    res.status(500).json({
      success: false,
      message: "Failed to stop keyboard control: " + (error instanceof Error ? error.message : String(error)),
    });
  }
};

export const openNotepad: RequestHandler = (_req, res) => {
  try {
    // Notepad never exits on its own, so wait for the process to start rather
    // than for it to finish -- waiting for exit would hang this request.
    const child = spawn("notepad.exe", [], {
      detached: true,
      stdio: "ignore",
      windowsHide: false,
    });

    child.once("error", (error) => {
      console.error("Error opening Notepad:", error);
      if (!res.headersSent) {
        res.status(500).json({
          success: false,
          message: "Failed to open Notepad: " + error.message,
        });
      }
    });

    child.once("spawn", () => {
      console.log("Notepad opened successfully");
      child.unref();
      if (!res.headersSent) {
        res.status(200).json({
          success: true,
          message: "Notepad opened successfully",
        });
      }
    });
  } catch (error) {
    console.error("Error opening Notepad:", error);
    res.status(500).json({
      success: false,
      message: "Failed to open Notepad: " + (error instanceof Error ? error.message : String(error)),
    });
  }
};

export const focusNotepad: RequestHandler = async (_req, res) => {
  try {
    const pythonArgs = [
      "-c",
      `
import ctypes
import sys

def focus_notepad():
    user32 = ctypes.windll.user32
    SW_RESTORE = 9
    hwnd = user32.FindWindowW("Notepad", None)
    if hwnd == 0:
        for title in ["Untitled - Notepad", "Notepad"]:
            hwnd = user32.FindWindowW(None, title)
            if hwnd != 0:
                break
    if hwnd != 0:
        user32.ShowWindow(hwnd, SW_RESTORE)
        user32.SetForegroundWindow(hwnd)
        print("OK")
        return True
    print("ERR: Notepad window not found")
    return False

try:
    focused = focus_notepad()
    if not focused:
        sys.exit(1)
except Exception as e:
    print("ERR:" + str(e))
    sys.exit(1)
      `.trim()
    ];

    const child = await spawnPython(pythonArgs);

    let stdoutBuf = "";
    let stderrBuf = "";
    
    child.stdout?.on("data", (d) => (stdoutBuf += d.toString()));
    child.stderr?.on("data", (d) => (stderrBuf += d.toString()));

    child.on("error", (error) => {
      console.error("Python process error:", error);
      if (res.headersSent) return;
      res.status(500).json({
        success: false,
        message: "Python process error: " + error.message,
      });
    });

    child.on("close", (code) => {
      if (res.headersSent) return;
      if (code === 0 && stdoutBuf.includes("OK")) {
        res.status(200).json({
          success: true,
          message: "Notepad focused successfully",
        });
      } else {
        res.status(500).json({
          success: false,
          message: `Failed to focus Notepad: ${stderrBuf || stdoutBuf || "Process exited with error"}`,
        });
      }
    });
  } catch (error) {
    console.error("Error in focusNotepad:", error);
    res.status(500).json({
      success: false,
      message:
        "Failed to focus Notepad: " + (error instanceof Error ? error.message : String(error)),
    });
  }
};

export const pressKey: RequestHandler = async (req, res) => {
  try {
    const keyRaw = req.body?.key;
    const key = typeof keyRaw === "string" ? keyRaw.trim() : "";

    if (!key) {
      return res.status(400).json({
        success: false,
        message: "Missing 'key' in request body",
      });
    }

    const pythonArgs = [
      "-c",
      `
import ctypes, time, sys
import pyautogui

pyautogui.FAILSAFE = False

def focus_notepad():
    user32 = ctypes.windll.user32
    SW_RESTORE = 9
    hwnd = user32.FindWindowW("Notepad", None)
    if hwnd == 0:
        for title in ["Untitled - Notepad", "Notepad"]:
            hwnd = user32.FindWindowW(None, title)
            if hwnd != 0:
                break
    if hwnd != 0:
        user32.ShowWindow(hwnd, SW_RESTORE)
        user32.SetForegroundWindow(hwnd)
        time.sleep(0.15)
        return True
    return False

focused = focus_notepad()
key = sys.argv[1]

try:
    special = {"space":"space","backspace":"backspace","enter":"enter","tab":"tab"}
    if key.lower() in special:
        pyautogui.press(special[key.lower()])
    else:
        pyautogui.typewrite(key)
    print("OK")
except Exception as e:
    print("ERR:" + str(e))
    sys.exit(1)
      `.trim(),
      key,
    ];

    const child = await spawnPython(pythonArgs);

    let stderrBuf = "";
    child.stderr?.on("data", (d) => (stderrBuf += d.toString()));

    child.on("error", (error) => {
      console.error("Python process error:", error);
    });

    child.on("close", (code) => {
      if (res.headersSent) return;
      if (code === 0) {
        res.status(200).json({
          success: true,
          message: `Key '${key}' pressed in Notepad`,
        });
      } else {
        res.status(500).json({
          success: false,
          message: `Failed to press key '${key}': ${stderrBuf || "Process exited with error"}`,
        });
      }
    });
  } catch (error) {
    console.error("Error in pressKey:", error);
    res.status(500).json({
      success: false,
      message:
        "Failed to press key: " + (error instanceof Error ? error.message : String(error)),
    });
  }
};