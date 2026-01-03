import { RequestHandler } from "express";
import { spawn, ChildProcess } from "child_process";
import path from "path";

let gestureProcess: ChildProcess | null = null;

export const startGestureControl: RequestHandler = (req, res) => {
  try {
    // If already running, stop it first
    if (gestureProcess) {
      gestureProcess.kill();
      gestureProcess = null;
    }

    // Path to the Python script
    const pythonScriptPath = path.join(process.cwd(), "mouse.py");
    
    // Use Python 3.10 specifically to ensure MediaPipe is available
    const pythonCommand = "py";
    const pythonArgs = ["-3.10", pythonScriptPath];
    
    console.log(`Using Python command: ${pythonCommand} ${pythonArgs.join(' ')}`);
    
    // Spawn the Python process
    gestureProcess = spawn(pythonCommand, pythonArgs);
    
    gestureProcess.stdout?.on("data", (data) => {
      console.log(`Python stdout: ${data}`);
    });
    
    gestureProcess.stderr?.on("data", (data) => {
      console.error(`Python stderr: ${data}`);
    });
    
    gestureProcess.on("error", (error) => {
      console.error(`Python process error: ${error.message}`);
      gestureProcess = null;
    });
    
    gestureProcess.on("close", (code) => {
      console.log(`Python process exited with code ${code}`);
      gestureProcess = null;
    });
    
    res.status(200).json({ 
      success: true, 
      message: "Gesture control started successfully using Python 3.10" 
    });
  } catch (error) {
    console.error("Error starting gesture control:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to start gesture control: " + (error instanceof Error ? error.message : String(error))
    });
  }
};

export const stopGestureControl: RequestHandler = (req, res) => {
  try {
    if (gestureProcess) {
      gestureProcess.kill();
      gestureProcess = null;
      res.status(200).json({ 
        success: true, 
        message: "Gesture control stopped successfully" 
      });
    } else {
      res.status(200).json({ 
        success: true, 
        message: "Gesture control was not running" 
      });
    }
  } catch (error) {
    console.error("Error stopping gesture control:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to stop gesture control: " + (error instanceof Error ? error.message : String(error))
    });
  }
};