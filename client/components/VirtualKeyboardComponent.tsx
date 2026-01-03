import { useState, useEffect } from "react";
import { X, MousePointer } from "lucide-react";
import { KeyboardControlResponse } from "@shared/api";

export function VirtualKeyboardComponent({ onClose }: { onClose: () => void }) {
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [isGestureMode, setIsGestureMode] = useState(false);
  const [gestureStatus, setGestureStatus] = useState("Gesture control inactive");

  const keyRows = [
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
    ["Z", "X", "C", "V", "B", "N", "M"],
  ];

  const handleKeyPress = async (key: string) => {
    setPressedKey(key);
    try {
      // First, make sure Notepad is focused
      await fetch("/api/keyboard/focusNotepad", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      
      // Then send the key press
      const response = await fetch("/api/keyboard/press", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      
      const data = await response.json();
      if (!data.success) {
        console.error("Error pressing key:", data.message);
      }
    } catch (error) {
      console.error("Error pressing key:", error);
    } finally {
      setTimeout(() => setPressedKey(null), 150);
    }
  };

  const handleBackspace = async () => {
    setPressedKey("Backspace");
    try {
      // First, make sure Notepad is focused
      await fetch("/api/keyboard/focusNotepad", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      
      // Then send the backspace key press
      const response = await fetch("/api/keyboard/press", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "Backspace" }),
      });
      
      const data = await response.json();
      if (!data.success) {
        console.error("Error pressing backspace:", data.message);
      }
    } catch (error) {
      console.error("Error pressing backspace:", error);
    } finally {
      setTimeout(() => setPressedKey(null), 150);
    }
  };

  const handleSpace = async () => {
    setPressedKey("Space");
    try {
      // First, make sure Notepad is focused
      await fetch("/api/keyboard/focusNotepad", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      
      // Then send the space key press
      const response = await fetch("/api/keyboard/press", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "Space" }),
      });
      
      const data = await response.json();
      if (!data.success) {
        console.error("Error pressing space:", data.message);
      }
    } catch (error) {
      console.error("Error pressing space:", error);
    } finally {
      setTimeout(() => setPressedKey(null), 150);
    }
  };

  const startKeyboardControl = async () => {
    try {
      const response = await fetch("/api/keyboard/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });
      
      const data: KeyboardControlResponse = await response.json();
      
      if (data.success) {
        setGestureStatus("Gesture control active! Position your hand over keys and pinch to type.");
      } else {
        setGestureStatus(`Error: ${data.message}`);
      }
    } catch (error) {
      console.error("Error starting keyboard control:", error);
      setGestureStatus("Error: Failed to start gesture control");
    }
  };

  const stopKeyboardControl = async () => {
    try {
      const response = await fetch("/api/keyboard/stop", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });
      
      const data: KeyboardControlResponse = await response.json();
      
      if (data.success) {
        setGestureStatus("Gesture control stopped");
      } else {
        setGestureStatus(`Error: ${data.message}`);
      }
    } catch (error) {
      console.error("Error stopping keyboard control:", error);
      setGestureStatus("Error: Failed to stop gesture control");
    }
  };

  const toggleGestureMode = async () => {
    if (!isGestureMode) {
      await startKeyboardControl();
    } else {
      await stopKeyboardControl();
    }
    setIsGestureMode(!isGestureMode);
  };

  // Clean up when component unmounts
  useEffect(() => {
    return () => {
      if (isGestureMode) {
        stopKeyboardControl();
      }
    };
  }, [isGestureMode]);

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className="bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 rounded-2xl shadow-2xl border border-cyan-500/30 p-6 w-[720px] max-w-[90vw]">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-white">Virtual Keyboard</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-white" />
          </button>
        </div>

        {/* Gesture Control Toggle */}
        <div className="mb-4 flex items-center justify-between">
          <button
            onClick={toggleGestureMode}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition-all ${
              isGestureMode
                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                : "bg-slate-700 hover:bg-slate-600 text-white"
            }`}
          >
            <MousePointer className="w-5 h-5" />
            {isGestureMode ? "Disable Gesture Typing" : "Enable Gesture Typing"}
          </button>
          
          {isGestureMode && (
            <div className="text-sm text-cyan-300 bg-cyan-900/50 px-3 py-1 rounded">
              {gestureStatus}
            </div>
          )}
        </div>

        {/* Keyboard */}
        <div className="space-y-3 mb-6">
          {keyRows.map((row, rowIndex) => (
            <div
              key={rowIndex}
              className="flex gap-2 justify-center"
              style={{ marginLeft: `${rowIndex * 20}px` }}
            >
              {row.map((key) => (
                <button
                  key={key}
                  onClick={() => handleKeyPress(key)}
                  className={`
                    px-4 py-3 rounded-lg font-semibold text-sm transition-all duration-100
                    ${
                      pressedKey === key
                        ? "bg-cyan-500 text-black scale-95 shadow-lg shadow-cyan-500/50"
                        : "bg-gradient-to-b from-slate-700 to-slate-800 text-white hover:from-slate-600 hover:to-slate-700 active:scale-95 border border-cyan-500/30 hover:border-cyan-500/50"
                    }
                  `}
                >
                  {key}
                </button>
              ))}
            </div>
          ))}

          {/* Bottom Row with Special Keys */}
          <div className="flex gap-2 justify-center mt-4">
            <button
              onClick={handleBackspace}
              className={`
                px-6 py-3 rounded-lg font-semibold transition-all duration-100
                ${
                  pressedKey === "Backspace"
                    ? "bg-red-500 text-white scale-95 shadow-lg shadow-red-500/50"
                    : "bg-gradient-to-b from-red-700 to-red-800 text-white hover:from-red-600 hover:to-red-700 active:scale-95 border border-red-500/30 hover:border-red-500/50"
                }
              `}
            >
              Backspace
            </button>
            <button
              onClick={handleSpace}
              className={`
                flex-1 max-w-sm px-6 py-3 rounded-lg font-semibold transition-all duration-100
                ${
                  pressedKey === "Space"
                    ? "bg-cyan-500 text-black scale-95 shadow-lg shadow-cyan-500/50"
                    : "bg-gradient-to-b from-slate-700 to-slate-800 text-white hover:from-slate-600 hover:to-slate-700 active:scale-95 border border-cyan-500/30 hover:border-cyan-500/50"
                }
              `}
            >
              Space
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-4">
          <button
            onClick={onClose}
            className="flex-1 px-6 py-3 rounded-lg font-semibold bg-gradient-to-r from-gray-700 to-gray-800 text-white hover:from-gray-600 hover:to-gray-700 transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}