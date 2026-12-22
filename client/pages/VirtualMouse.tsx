import WebStudio from "@/WebStudio";
import { hosted, openControls } from "@/browserMode";
import { Button } from "@/components/ui/button";
import { Hand, ArrowRight, Check, Target, Zap, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";

export default function VirtualMouse() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isGestureActive, setIsGestureActive] = useState(false);
  const [speed, setSpeed] = useState(() => {
    try {
      const saved = Number(localStorage.getItem("gesturewave.mouse.speed") ?? 50);
      if (Number.isInteger(saved) && saved >= 0 && saved <= 100) return saved;
    } catch {}
    return 50;
  });
  const [speedError, setSpeedError] = useState(false);
  useEffect(() => {
    try { localStorage.setItem("gesturewave.mouse.speed", String(speed)); } catch {}
    setSpeedError(false);
    if (!isGestureActive) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/gesture/speed", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ speed }),
          signal: controller.signal,
        });
        if (!response.ok) setSpeedError(true);
      } catch {
        if (!controller.signal.aborted) setSpeedError(true);
      }
    }, 65);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [speed, isGestureActive]);
  const [statusMessage, setStatusMessage] = useState("Ready to start gesture control");

  useEffect(() => {
    if (import.meta.env.MODE === "hosted") return;
    let cancelled = false;
    async function sync() {
      try {
        const response = await fetch("/api/gesture/status");
        if (!response.ok) return;
        const { active } = await response.json();
        if (!cancelled && active !== isGestureActive) {
          setIsGestureActive(active);
          setStatusMessage(active ? "Virtual Mouse running" : "Virtual Mouse stopped. If unexpected, check camera availability.");
        }
      } catch { /* Retry on the next status check. */ }
    }
    sync();
    const timer = window.setInterval(sync, 1500);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [isGestureActive]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const startGestureControl = async () => {
    try {
      setStatusMessage("Starting gesture control...");
      const response = await fetch("/api/gesture/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });
      
      const data = await response.json();
      
      if (data.success) {
        setIsGestureActive(true);
        setStatusMessage("Gesture control active! Show your hand to the camera.");
      } else {
        setStatusMessage(`Error: ${data.message}`);
      }
    } catch (error) {
      console.error("Error starting gesture control:", error);
      setStatusMessage("Error: Failed to start gesture control");
    }
  };

  const stopGestureControl = async () => {
    try {
      setStatusMessage("Stopping gesture control...");
      const response = await fetch("/api/gesture/stop", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });
      
      const data = await response.json();
      
      if (data.success) {
        setIsGestureActive(false);
        setStatusMessage("Gesture control stopped");
      } else {
        setStatusMessage(`Error: ${data.message}`);
      }
    } catch (error) {
      console.error("Error stopping gesture control:", error);
      setStatusMessage("Error: Failed to stop gesture control");
    }
  };

  const handleTryVirtualMouse = () => {
    if (isGestureActive) {
      stopGestureControl();
    } else {
      startGestureControl();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white overflow-hidden">
      {/* Header */}
      <header className={`fixed top-0 w-full z-50 transition-all duration-300 ${
        isScrolled ? "bg-slate-950/80 backdrop-blur-md border-b border-blue-500/20" : "bg-transparent"
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Hand className="w-6 h-6" />
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              GestureWave
            </span>
          </a>
          <nav className="hidden md:flex items-center gap-8">
            <a href="/" className="text-gray-300 hover:text-white transition">Home</a>
            <a href="#features" className="text-gray-300 hover:text-white transition">Features</a>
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
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded-full w-fit">
                  <Hand className="w-4 h-4 text-emerald-400" />
                  <span className="text-sm text-emerald-300">Gesture Pointer Control</span>
                </div>
                <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-tight">
                  Control Your
                  <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent"> Cursor</span>
                </h1>
                <p className="text-xl text-gray-300 max-w-lg">
                  Point with your index finger. Keep it steady while you bring another fingertip to it.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <Button 
                  size="lg" 
                  className={`${
                    isGestureActive 
                      ? "bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700" 
                      : "bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-700 hover:to-cyan-700"
                  } text-white border-0 text-lg h-12`}
                  onClick={hosted ? openControls : handleTryVirtualMouse}

                >
                  {isGestureActive ? "Stop Virtual Mouse" : "Try Virtual Mouse"}
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
                <Button onClick={() => location.hash = "features"} size="lg" variant="outline" className="border-gray-600 text-white hover:bg-gray-900 text-lg h-12">
                  View Docs
                </Button>
              </div>

              {!hosted && (<>
              <div className="rounded-xl border border-purple-400/25 bg-slate-900/70 p-5">
                <label htmlFor="mouse-speed" className="flex justify-between font-semibold">
                  Mouse sensitivity
                  <output className="tabular-nums text-teal-200">{speed}%</output>
                </label>
                <input id="mouse-speed" type="range" min="0" max="100" value={speed}
                  onChange={event => setSpeed(event.target.valueAsNumber)}
                  className="mt-3 w-full cursor-pointer accent-teal-300" />
                <div className="flex justify-between text-sm text-slate-300">
                  <span>Precise</span>
                  <button onClick={() => setSpeed(50)} className="underline">Reset to 50%</button>
                  <span>Fast</span>
                </div>
                <p className="mt-3 text-sm text-slate-300">Raise sensitivity to cross the screen with less hand movement.</p>
                {speedError && <p role="alert" className="text-rose-300">Could not apply speed. Check that the mouse is running.</p>}
              </div>
              <div className="rounded-xl border border-purple-400/25 bg-slate-900/70 p-4 text-sm text-slate-200 space-y-2">
                <p><strong className="text-teal-200">Left click</strong> · Touch your thumb to your index fingertip.</p>
                <p><strong className="text-teal-200">Right click</strong> · Bring your middle fingertip to your index fingertip. Keep your thumb apart.</p>
                <p className="text-slate-400">Spread your fingers before each click. The pointer holds still during the pinch.</p>
              </div>
              {/* Status Message */}
              <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                <p className="text-sm text-gray-200">
                  <span className="font-medium">Status:</span> {statusMessage}
                </p>
                <p className="mt-2 text-sm text-purple-200">
                  F8 pauses or resumes tracking. Drag the floating camera while paused.
                  F9 stops the mouse.
                </p>
              </div>
              </>)}

              <div className="space-y-3 text-sm text-gray-300">
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-emerald-400" />
                  <span>Precise tracking</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-emerald-400" />
                  <span>Multiple click types</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-emerald-400" />
                  <span>Drag & drop support</span>
                </div>
              </div>
            </div>

            {/* Right Visual */}
            <div className="relative h-96 lg:h-full">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-600/20 to-cyan-600/20 rounded-2xl blur-3xl"></div>
              <div className="relative h-full rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-cyan-500/10 backdrop-blur-sm flex items-center justify-center overflow-hidden">
                <div
                  className="relative w-full h-full flex items-center justify-center"
                  style={{
                    backgroundImage: "url(https://cdn.builder.io/api/v1/image/assets%2Fef058f0f19cc49bd8983f8a3693cbc00%2Fa48a843787cd4887a3956923e8d791d3)",
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "center",
                    backgroundSize: "cover",
                  }}
                >
                  <div className="absolute w-48 h-48 bg-emerald-500 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse"></div>
                  <div className="absolute w-40 h-40 bg-cyan-500 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse"></div>
                  <Hand className="w-32 h-32 text-emerald-400 drop-shadow-2xl animate-bounce" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {hosted && <WebStudio />}

      {/* Key Features */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-900/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-bold mb-4">Advanced Pointer Control</h2>
            <p className="text-xl text-gray-400">Everything you need for seamless cursor control</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="group relative p-8 rounded-xl border border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-600/0 to-cyan-600/0 group-hover:from-emerald-600/10 group-hover:to-cyan-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-cyan-600 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Target className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-semibold mb-3">Pixel-Perfect Tracking</h3>
                <p className="text-gray-400 mb-4">
                  Extremely precise cursor control at the pixel level for demanding tasks.
                </p>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Sub-pixel accuracy</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Smooth interpolation</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Acceleration control</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="group relative p-8 rounded-xl border border-cyan-500/20 bg-cyan-500/5 hover:bg-cyan-500/10 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-600/0 to-blue-600/0 group-hover:from-cyan-600/10 group-hover:to-blue-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Zap className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-semibold mb-3">Multiple Click Types</h3>
                <p className="text-gray-400 mb-4">
                  Use two fingertip gestures to select items or open context menus.
                </p>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" />
                    <span>Single & double click</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" />
                    <span>Pointer lock during clicks</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" />
                    <span>Context menus</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="group relative p-8 rounded-xl border border-blue-500/20 bg-blue-500/5 hover:bg-blue-500/10 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600/0 to-purple-600/0 group-hover:from-blue-600/10 group-hover:to-purple-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Smartphone className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-semibold mb-3">Customizable Sensitivity</h3>
                <p className="text-gray-400 mb-4">
                  Adjust cursor speed and acceleration to match your preference.
                </p>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-blue-400" />
                    <span>Speed profiles</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-blue-400" />
                    <span>Acceleration curves</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-blue-400" />
                    <span>Gesture zones</span>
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
            <p className="text-xl text-gray-400">Real-world applications where precision matters</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-8 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
              <h3 className="text-2xl font-semibold mb-3">Accessibility</h3>
              <p className="text-gray-300">Enable users with limited mobility to interact with their computer independently and naturally.</p>
            </div>
            <div className="p-8 rounded-xl border border-cyan-500/20 bg-cyan-500/5">
              <h3 className="text-2xl font-semibold mb-3">Remote Presentations</h3>
              <p className="text-gray-300">Control slides and applications from anywhere without being tied to a mouse.</p>
            </div>
            <div className="p-8 rounded-xl border border-blue-500/20 bg-blue-500/5">
              <h3 className="text-2xl font-semibold mb-3">Design & Creative Work</h3>
              <p className="text-gray-300">Precise pointer control for graphic design, photo editing, and creative applications.</p>
            </div>
            <div className="p-8 rounded-xl border border-purple-500/20 bg-purple-500/5">
              <h3 className="text-2xl font-semibold mb-3">Clean Workspace</h3>
              <p className="text-gray-300">Keep your desk clutter-free with gesture-based pointer control.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="relative rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-600/10 via-cyan-600/10 to-blue-600/10 p-12 text-center overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/0 via-cyan-600/20 to-blue-600/0 blur-3xl"></div>
            <div className="relative z-10">
              <h2 className="text-4xl font-bold mb-4">Control Your Cursor with a Gesture</h2>
              <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
                Experience precise, gesture-based pointer control. Intuitive, responsive, and completely hands-free.
              </p>
              <Button onClick={hosted ? openControls : undefined} size="lg" className="bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-700 hover:to-cyan-700 text-white border-0 text-lg h-12">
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
