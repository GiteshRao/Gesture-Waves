import { RequestHandler } from "express";
import { spawn, ChildProcess } from "child_process";
import path from "path";

let voiceProcess: ChildProcess | null = null;

export const startVoiceControl: RequestHandler = (req, res) => {
  try {
    // If already running, stop it first
    if (voiceProcess) {
      console.log("Stopping existing voice process");
      voiceProcess.kill();
      voiceProcess = null;
    }

    // Path to the Python script
    const pythonScriptPath = path.join(process.cwd(), "voice.py");
    
    // Use Python 3.10 specifically to ensure all dependencies are available
    const pythonCommand = "py";
    const pythonArgs = ["-3.10", pythonScriptPath];
    
    console.log(`Using Python command: ${pythonCommand} ${pythonArgs.join(' ')}`);
    
    // Spawn the Python process
    voiceProcess = spawn(pythonCommand, pythonArgs, {
      stdio: ['pipe', 'pipe', 'pipe']
    });
    
    console.log("Python process spawned with PID:", voiceProcess.pid);
    
    voiceProcess.stdout?.on("data", (data) => {
      const output = data.toString();
      console.log(`Python stdout: ${output}`);
    });
    
    voiceProcess.stderr?.on("data", (data) => {
      const error = data.toString();
      console.error(`Python stderr: ${error}`);
    });
    
    voiceProcess.on("error", (error) => {
      console.error(`Python process error: ${error.message}`);
      voiceProcess = null;
    });
    
    voiceProcess.on("spawn", () => {
      console.log("Python process spawned successfully");
    });
    
    voiceProcess.on("close", (code) => {
      console.log(`Python process exited with code ${code}`);
      voiceProcess = null;
    });
    
    // Give the process a moment to start
    setTimeout(() => {
      res.status(200).json({ 
        success: true, 
        message: "Voice control started successfully using Python 3.10" 
      });
    }, 1000);
  } catch (error) {
    console.error("Error starting voice control:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to start voice control: " + (error instanceof Error ? error.message : String(error))
    });
  }
};

export const stopVoiceControl: RequestHandler = (req, res) => {
  try {
    if (voiceProcess) {
      console.log("Stopping voice process with PID:", voiceProcess.pid);
      voiceProcess.kill();
      voiceProcess = null;
      res.status(200).json({ 
        success: true, 
        message: "Voice control stopped successfully" 
      });
    } else {
      res.status(200).json({ 
        success: true, 
        message: "Voice control was not running" 
      });
    }
  } catch (error) {
    console.error("Error stopping voice control:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to stop voice control: " + (error instanceof Error ? error.message : String(error))
    });
  }
};