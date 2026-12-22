import "dotenv/config";
import { gamingSession } from "./routes/gamingController";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { gestureStatus, setMouseSpeed, startGestureControl, stopGestureControl } from "./routes/gestureController";
import { startKeyboardControl, stopKeyboardControl, openNotepad, pressKey, focusNotepad } from "./routes/keyboardController";
import { startVoiceControl, stopVoiceControl, localVoice, voiceStatus } from "./routes/voiceController";
import { startPresentationControl, stopPresentationControl, openPresentationApp } from "./routes/presentationController";
import { resolvePythonRuntime } from "./pythonRuntime";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Diagnostics: which interpreter will the Python controllers use?
  app.get("/api/python/info", (_req, res) => {
    try {
      const runtime = resolvePythonRuntime();
      res.json({
        success: true,
        runtime: runtime.label,
        command: [runtime.command, ...runtime.prefixArgs].join(" "),
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  });
  
  app.post("/api/gaming/session", gamingSession);
  app.patch("/api/gaming/session", gamingSession);

  // Gesture control routes
  app.post("/api/gesture/start", startGestureControl);
  app.get("/api/gesture/status", gestureStatus);
  app.patch("/api/gesture/speed", setMouseSpeed);
  app.post("/api/gesture/stop", stopGestureControl);
  
  // Keyboard control routes
  app.post("/api/keyboard/start", startKeyboardControl);
  app.post("/api/keyboard/stop", stopKeyboardControl);
  app.post("/api/keyboard/openNotepad", openNotepad);
  app.post("/api/keyboard/focusNotepad", focusNotepad);
  app.post("/api/keyboard/press", pressKey);
  
  // Voice control routes
  app.get("/api/voice/status", localVoice, voiceStatus);
  app.post("/api/voice/start", localVoice, startVoiceControl);
  app.post("/api/voice/stop", localVoice, stopVoiceControl);

  // Presentation control routes
  app.post("/api/presentation/start", startPresentationControl);
  app.post("/api/presentation/stop", stopPresentationControl);
  app.post("/api/presentation/openApp", openPresentationApp);

  return app;
}
