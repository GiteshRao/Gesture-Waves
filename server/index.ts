import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { startGestureControl, stopGestureControl } from "./routes/gestureController";
import { startKeyboardControl, stopKeyboardControl, openNotepad, pressKey, focusNotepad } from "./routes/keyboardController";
import { startVoiceControl, stopVoiceControl } from "./routes/voiceController";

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
  
  // Gesture control routes
  app.post("/api/gesture/start", startGestureControl);
  app.post("/api/gesture/stop", stopGestureControl);
  
  // Keyboard control routes
  app.post("/api/keyboard/start", startKeyboardControl);
  app.post("/api/keyboard/stop", stopKeyboardControl);
  app.post("/api/keyboard/openNotepad", openNotepad);
  app.post("/api/keyboard/focusNotepad", focusNotepad);
  app.post("/api/keyboard/press", pressKey);
  
  // Voice control routes
  app.post("/api/voice/start", startVoiceControl);
  app.post("/api/voice/stop", stopVoiceControl);

  return app;
}