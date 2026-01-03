import { RequestHandler } from "express";
import { spawn, ChildProcess, exec } from "child_process";
import path from "path";

let keyboardProcess: ChildProcess | null = null;

export const startKeyboardControl: RequestHandler = (req, res) => {
  try {
    // If already running, stop it first
    if (keyboardProcess) {
      keyboardProcess.kill();
      keyboardProcess = null;
    }

    // Path to the Python script
    const pythonScriptPath = path.join(process.cwd(), "keyboard_gesture.py");
    
    // Use Python 3.10 specifically to ensure MediaPipe is available
    const pythonCommand = "py";
    const pythonArgs = ["-3.10", pythonScriptPath];
    
    console.log(`Using Python command: ${pythonCommand} ${pythonArgs.join(' ')}`);
    
    // Spawn the Python process
    keyboardProcess = spawn(pythonCommand, pythonArgs);
    
    keyboardProcess.stdout?.on("data", (data) => {
      console.log(`Python stdout: ${data}`);
    });
    
    keyboardProcess.stderr?.on("data", (data) => {
      console.error(`Python stderr: ${data}`);
    });
    
    keyboardProcess.on("error", (error) => {
      console.error(`Python process error: ${error.message}`);
      keyboardProcess = null;
    });
    
    keyboardProcess.on("close", (code) => {
      console.log(`Python process exited with code ${code}`);
      keyboardProcess = null;
    });
    
    res.status(200).json({ 
      success: true, 
      message: "Keyboard control started successfully using Python 3.10" 
    });
  } catch (error) {
    console.error("Error starting keyboard control:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to start keyboard control: " + (error instanceof Error ? error.message : String(error))
    });
  }
};

export const stopKeyboardControl: RequestHandler = (req, res) => {
  try {
    if (keyboardProcess) {
      keyboardProcess.kill();
      keyboardProcess = null;
      res.status(200).json({ 
        success: true, 
        message: "Keyboard control stopped successfully" 
      });
    } else {
      res.status(200).json({ 
        success: true, 
        message: "Keyboard control was not running" 
      });
    }
  } catch (error) {
    console.error("Error stopping keyboard control:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to stop keyboard control: " + (error instanceof Error ? error.message : String(error))
    });
  }
};

export const openNotepad: RequestHandler = (req, res) => {
  try {
    // Open Notepad
    exec('notepad.exe', (error) => {
      if (error) {
        console.error("Error opening Notepad:", error);
        res.status(500).json({ 
          success: false, 
          message: "Failed to open Notepad: " + error.message 
        });
      } else {
        console.log("Notepad opened successfully");
        res.status(200).json({ 
          success: true, 
          message: "Notepad opened successfully" 
        });
      }
    });
  } catch (error) {
    console.error("Error opening Notepad:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to open Notepad: " + (error instanceof Error ? error.message : String(error))
    });
  }
};

export const focusNotepad: RequestHandler = (req, res) => {
  try {
    const pythonCommand = "py";
    const pythonArgs = [
      "-3.10",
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

    const child = spawn(pythonCommand, pythonArgs);

    let stdoutBuf = "";
    let stderrBuf = "";
    
    child.stdout?.on("data", (d) => (stdoutBuf += d.toString()));
    child.stderr?.on("data", (d) => (stderrBuf += d.toString()));

    child.on("error", (error) => {
      console.error("Python process error:", error);
      res.status(500).json({
        success: false,
        message: "Python process error: " + error.message,
      });
    });

    child.on("close", (code) => {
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

export const pressKey: RequestHandler = (req, res) => {
  try {
    const keyRaw = req.body?.key;
    const key = typeof keyRaw === "string" ? keyRaw.trim() : "";

    if (!key) {
      return res.status(400).json({
        success: false,
        message: "Missing 'key' in request body",
      });
    }

    const pythonCommand = "py";
    const pythonArgs = [
      "-3.10",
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

    const child = spawn(pythonCommand, pythonArgs);

    let stderrBuf = "";
    child.stderr?.on("data", (d) => (stderrBuf += d.toString()));

    child.on("error", (error) => {
      console.error("Python process error:", error);
    });

    child.on("close", (code) => {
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