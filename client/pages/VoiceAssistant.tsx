import WebStudio from "@/WebStudio";
import { hosted, openControls } from "@/browserMode";
import { Button } from "@/components/ui/button";
import {
  Mic,
  ArrowRight,
  Check,
  Volume2,
  Brain,
  Zap,
  Globe,
} from "lucide-react";
import { useEffect, useState } from "react";

export default function VoiceAssistant() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [speech, setSpeech] = useState({ heard: "", reply: "" });
  useEffect(() => {
    if (import.meta.env.MODE === "hosted") return;
    let closed = false;
    async function sync() {
      try {
        const response = await fetch("/api/voice/status", {
          headers: { "X-GestureWave": "voice" },
        });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (closed || (!data.active && !isVoiceActive)) return;
        setIsVoiceActive(data.active);
        setSpeech({ heard: data.heard, reply: data.reply });
        setStatusMessage(data.status);
      } catch {
        if (!closed && isVoiceActive)
          setStatusMessage("Connection lost. Check the local server.");
      }
    }
    sync();
    const timer = window.setInterval(sync, 600);
    return () => {
      closed = true;
      window.clearInterval(timer);
    };
  }, [isVoiceActive]);
  const [statusMessage, setStatusMessage] = useState(
    "Ready to start voice assistant",
  );

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const startVoiceControl = async () => {
    try {
      setStatusMessage("Starting voice assistant...");
      const response = await fetch("/api/voice/start", {
        method: "POST",
        headers: {
          "X-GestureWave": "voice",
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (data.success) {
        setIsVoiceActive(true);
        setStatusMessage("Starting microphone...");
      } else {
        setStatusMessage(`Error: ${data.message}`);
      }
    } catch (error) {
      console.error("Error starting voice control:", error);
      setStatusMessage("Error: Failed to start voice assistant");
    }
  };

  const stopVoiceControl = async () => {
    try {
      setStatusMessage("Stopping voice assistant...");
      const response = await fetch("/api/voice/stop", {
        method: "POST",
        headers: {
          "X-GestureWave": "voice",
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (data.success) {
        setIsVoiceActive(false);
        setSpeech({ heard: "", reply: "" });
        setStatusMessage("Voice assistant stopped");
      } else {
        setStatusMessage(`Error: ${data.message}`);
      }
    } catch (error) {
      console.error("Error stopping voice control:", error);
      setStatusMessage("Error: Failed to stop voice assistant");
    }
  };

  // Browser voice: recognition + synthesis
  const [isBrowserListening, setIsBrowserListening] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);

  const speakText = (text: string) => {
    try {
      const utter = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find(
          (v) => /en/i.test(v.lang) && /male|david|mark/i.test(v.name),
        ) || voices.find((v) => /en/i.test(v.lang));
      if (preferred) utter.voice = preferred;
      utter.rate = 1.0;
      utter.pitch = 1.0;
      utter.volume = 1.0;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
    } catch (e) {
      console.error("TTS error:", e);
    }
  };

  useEffect(() => {
    if (hosted) return;
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-US";

    rec.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          const transcript = event.results[i][0].transcript
            .toLowerCase()
            .trim();

          // Wake word detection in the browser
          if (
            transcript.includes("hello jarvis") ||
            transcript.includes("hey jarvis") ||
            transcript.includes("jarvis")
          ) {
            setStatusMessage(`Wake word detected: "${transcript}"`);
            speakText("Yes sir. How may I help?");
          }
        }
      }
    };

    rec.onerror = (e: any) => {
      console.error("Speech recognition error:", e);
      setStatusMessage("Speech recognition error in browser");
    };

    rec.onend = () => setIsBrowserListening(false);
    setRecognition(rec);

    // Ensure voices are loaded
    const onVoicesChanged = () => {
      // Forces voice list to be populated
      window.speechSynthesis.getVoices();
    };
    window.speechSynthesis.addEventListener?.("voiceschanged", onVoicesChanged);

    return () => {
      window.speechSynthesis.removeEventListener?.(
        "voiceschanged",
        onVoicesChanged,
      );
      try {
        rec.stop();
      } catch {}
    };
  }, []);

  const startBrowserListening = () => {
    if (!recognition) {
      setStatusMessage("Browser voice not supported");
      return;
    }
    try {
      recognition.start();
      setIsBrowserListening(true);
      setStatusMessage("Browser listening... say 'Hello Jarvis'");
    } catch (e) {
      console.error("Recognition start error:", e);
      setStatusMessage("Failed to start browser listening");
    }
  };

  const stopBrowserListening = () => {
    if (!recognition) return;
    try {
      recognition.stop();
      setIsBrowserListening(false);
      setStatusMessage("Browser listening stopped");
    } catch (e) {
      console.error("Recognition stop error:", e);
    }
  };

  const handleTryVoiceAssistant = () => {
    if (isVoiceActive) {
      stopVoiceControl();
    } else {
      startVoiceControl();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white overflow-hidden">
      {/* Header */}
      <header
        className={`fixed top-0 w-full z-50 transition-all duration-300 ${
          isScrolled
            ? "bg-slate-950/80 backdrop-blur-md border-b border-blue-500/20"
            : "bg-transparent"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Mic className="w-6 h-6" />
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              GestureWave
            </span>
          </a>
          <nav className="hidden md:flex items-center gap-8">
            <a href="/" className="text-gray-300 hover:text-white transition">
              Home
            </a>
            <a
              href="#features"
              className="text-gray-300 hover:text-white transition"
            >
              Features
            </a>
            <Button onClick={hosted ? openControls : undefined} className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white border-0">
              Get Started
            </Button>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div className="space-y-8">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/10 border border-purple-500/30 rounded-full w-fit">
                  <Mic className="w-4 h-4 text-purple-400" />
                  <span className="text-sm text-purple-300">
                    Voice-Powered Control
                  </span>
                </div>
                <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-tight">
                  Control with Your
                  <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                    {" "}
                    Voice
                  </span>
                </h1>
                <p className="text-xl text-gray-300 max-w-lg">
                  Advanced natural language processing for intuitive voice
                  commands. Simply speak and your PC responds.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <Button
                  size="lg"
                  className={`${
                    isVoiceActive
                      ? "bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700"
                      : "bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                  } text-white border-0 text-lg h-12`}
                  onClick={hosted ? openControls : handleTryVoiceAssistant}
                disabled={isBrowserListening}
                >
                  {isVoiceActive
                    ? "Stop Voice Assistant"
                    : "Try Voice Assistant"}
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>

              {!hosted && (<>
                {/* New: Browser Voice Toggle */}
                <Button
                  size="lg"
                  variant="outline"
                  disabled={!recognition || isVoiceActive}
                  className={`border-gray-600 text-white hover:bg-gray-900 text-lg h-12 ${
                    isBrowserListening ? "border-green-500" : ""
                  }`}
                  onClick={() =>
                    isBrowserListening
                      ? stopBrowserListening()
                      : startBrowserListening()
                  }
                >
                  {isBrowserListening
                    ? "Stop wake word test"
                    : "Test wake word"}
                </Button>
              </>)}
              </div>

              {!hosted && (<>
              {/* Status Message */}
              <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                <p role="status" className="text-sm text-gray-200">
                  <span className="font-medium">Status:</span> {statusMessage}
                </p>
                {speech.heard && (
                  <p className="mt-3 break-words text-purple-200">
                    You · {speech.heard}
                  </p>
                )}
                {speech.reply && (
                  <p className="mt-2 break-words text-teal-200">
                    Jarvis · {speech.reply}
                  </p>
                )}
                <p className="mt-3 text-sm text-gray-300">
                  Say “Hey Jarvis, open Calculator” or “Hey Jarvis, what time is
                  it?” You can ask follow-ups for 30 seconds. Say “Stop
                  listening” during that window to finish.
                </p>
                <p className="mt-2 text-xs text-gray-400">
                  While active, speech goes to Google for recognition, including
                  speech before the wake word.
                </p>
              </div>
              </>)}

              <div className="space-y-3 text-sm text-gray-300">
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-purple-400" />
                  <span>English voice commands</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-purple-400" />
                  <span>Real-time voice recognition</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-purple-400" />
                  <span>Custom voice commands</span>
                </div>
              </div>
            </div>

            {/* Right Visual */}
            <div className="relative h-96 lg:h-full">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-600/20 to-pink-600/20 rounded-2xl blur-3xl"></div>
              <div className="relative h-full rounded-2xl border border-purple-500/30 bg-gradient-to-br from-purple-500/10 to-pink-500/10 backdrop-blur-sm flex items-center justify-center overflow-hidden">
                <div
                  className="relative w-full h-full flex items-center justify-center"
                  style={{
                    backgroundImage:
                      "url(https://cdn.builder.io/api/v1/image/assets%2Fef058f0f19cc49bd8983f8a3693cbc00%2F0b6e1a53adb34d2391b910801849bc3a)",
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "center",
                    backgroundSize: "cover",
                  }}
                >
                  <div className="absolute w-48 h-48 bg-purple-500 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse"></div>
                  <div className="absolute w-40 h-40 bg-pink-500 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse"></div>
                  <Mic className="w-32 h-32 text-purple-400 drop-shadow-2xl animate-bounce" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {hosted && <WebStudio />}

      {/* Key Capabilities */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-900/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-bold mb-4">
              Key Capabilities
            </h2>
            <p className="text-xl text-gray-400">
              Everything you need for voice-controlled computing
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Capability 1 */}
            <div className="group relative p-8 rounded-xl border border-purple-500/20 bg-purple-500/5 hover:bg-purple-500/10 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-pink-600/0 group-hover:from-purple-600/10 group-hover:to-pink-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Brain className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-semibold mb-3">
                  Natural Language Processing
                </h3>
                <p className="text-gray-400 mb-4">
                  Understands context and intent, not just keywords. Say
                  commands naturally and the system interprets correctly.
                </p>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-purple-400" />
                    <span>Context-aware commands</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-purple-400" />
                    <span>Accent-independent</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-purple-400" />
                    <span>Intelligent learning</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Capability 2 */}
            <div className="group relative p-8 rounded-xl border border-blue-500/20 bg-blue-500/5 hover:bg-blue-500/10 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600/0 to-cyan-600/0 group-hover:from-blue-600/10 group-hover:to-cyan-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Volume2 className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-semibold mb-3">
                  Real-Time Recognition
                </h3>
                <p className="text-gray-400 mb-4">
                  Instant voice processing with minimal latency. Commands are
                  recognized and executed in milliseconds.
                </p>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-blue-400" />
                    <span>&lt;100ms latency</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-blue-400" />
                    <span>Continuous listening</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-blue-400" />
                    <span>Noise cancellation</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Capability 3 */}
            <div className="group relative p-8 rounded-xl border border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-600/0 to-cyan-600/0 group-hover:from-emerald-600/10 group-hover:to-cyan-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-cyan-600 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Zap className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-semibold mb-3">Custom Commands</h3>
                <p className="text-gray-400 mb-4">
                  Define your own voice commands for maximum personalization.
                  Set up complex multi-step operations.
                </p>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Unlimited custom commands</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Macro support</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Action sequences</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-bold mb-4">Perfect For</h2>
            <p className="text-xl text-gray-400">Real-world applications</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-8 rounded-xl border border-purple-500/20 bg-purple-500/5">
              <h3 className="text-2xl font-semibold mb-3">Accessibility</h3>
              <p className="text-gray-300">
                Empower users with mobility challenges to control their PC
                hands-free with voice commands alone.
              </p>
            </div>
            <div className="p-8 rounded-xl border border-blue-500/20 bg-blue-500/5">
              <h3 className="text-2xl font-semibold mb-3">Productivity</h3>
              <p className="text-gray-300">
                Keep your hands free for other tasks while controlling your PC
                entirely through voice. Perfect for multitasking.
              </p>
            </div>
            <div className="p-8 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
              <h3 className="text-2xl font-semibold mb-3">Gaming</h3>
              <p className="text-gray-300">
                Use voice commands for team communication, strategy calls, or
                hands-free control in games.
              </p>
            </div>
            <div className="p-8 rounded-xl border border-pink-500/20 bg-pink-500/5">
              <h3 className="text-2xl font-semibold mb-3">Professional</h3>
              <p className="text-gray-300">
                Streamline workflows in professional environments with
                voice-activated shortcuts and commands.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="relative rounded-2xl border border-purple-500/30 bg-gradient-to-br from-purple-600/10 via-pink-600/10 to-red-600/10 p-12 text-center overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600/0 via-pink-600/20 to-red-600/0 blur-3xl"></div>
            <div className="relative z-10">
              <h2 className="text-4xl font-bold mb-4">
                Ready to Talk to Your PC?
              </h2>
              <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
                Start using voice commands to control your PC today. It's
                intuitive, powerful, and truly hands-free.
              </p>
              <Button onClick={hosted ? openControls : undefined}
                size="lg"
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white border-0 text-lg h-12"
              >
                Get Started Now
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 sm:px-6 lg:px-8 border-t border-blue-500/10">
        <div className="max-w-7xl mx-auto text-center text-gray-400">
          <p>&copy; 2024 GestureWave. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
