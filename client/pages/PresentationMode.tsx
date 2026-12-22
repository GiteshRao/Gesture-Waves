import WebStudio from "@/WebStudio";
import { hosted, openControls } from "@/browserMode";
import { Button } from "@/components/ui/button";
import { Presentation, ArrowRight, Check, Zap, Eye, Shield, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";

export default function PresentationMode() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isPresentationActive, setIsPresentationActive] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Ready to start presentation control");

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const startPresentationControl = async () => {
    try {
      setStatusMessage("Opening PowerPoint and starting presentation control...");

      const [controlResponse, appResponse] = await Promise.all([
        fetch("/api/presentation/start", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        }),
        fetch("/api/presentation/openApp", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        }),
      ]);

      const data = await controlResponse.json();
      const appData = await appResponse.json();

      if (data.success) {
        setIsPresentationActive(true);
        setStatusMessage(
          appData.success
            ? "Presentation control active and PowerPoint opened! Swipe to change slides, hold an open hand to stop."
            : `Presentation control active, but PowerPoint could not be opened: ${appData.message}`,
        );
      } else {
        setStatusMessage(`Error: ${data.message}`);
      }
    } catch (error) {
      console.error("Error starting presentation control:", error);
      setStatusMessage("Error: Failed to start presentation control");
    }
  };

  const stopPresentationControl = async () => {
    try {
      setStatusMessage("Stopping presentation control...");
      const response = await fetch("/api/presentation/stop", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (data.success) {
        setIsPresentationActive(false);
        setStatusMessage("Presentation control stopped");
      } else {
        setStatusMessage(`Error: ${data.message}`);
      }
    } catch (error) {
      console.error("Error stopping presentation control:", error);
      setStatusMessage("Error: Failed to stop presentation control");
    }
  };

  const handleTogglePresentation = () => {
    if (isPresentationActive) {
      stopPresentationControl();
    } else {
      startPresentationControl();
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
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg flex items-center justify-center">
              <Presentation className="w-6 h-6" />
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              GestureWave
            </span>
          </a>
          <nav className="hidden md:flex items-center gap-8">
            <a href="/" className="text-gray-300 hover:text-white transition">Home</a>
            <a href="#features" className="text-gray-300 hover:text-white transition">Features</a>
            <Button onClick={hosted ? openControls : undefined} className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white border-0">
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
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 border border-blue-500/30 rounded-full w-fit">
                  <Presentation className="w-4 h-4 text-blue-400" />
                  <span className="text-sm text-blue-300">Gesture-Based Control</span>
                </div>
                <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-tight">
                  Present with
                  <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent"> Confidence</span>
                </h1>
                <p className="text-xl text-gray-300 max-w-lg">
                  Control your presentations with natural hand gestures. Navigate slides, highlight content, and engage your audience hands-free.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <Button
                  onClick={hosted ? openControls : handleTogglePresentation}

                  size="lg"
                  className={`${
                    isPresentationActive
                      ? "bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700"
                      : "bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
                  } text-white border-0 text-lg h-12`}
                >
                  {isPresentationActive ? "Stop Presentation Control" : "Start Presentation Control"}
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </div>

              {!hosted && (<>
              {/* Status Message */}
              <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
                <p className="text-sm text-gray-200">
                  <span className="font-medium">Status:</span> {statusMessage}
                </p>
              </div>
              </>)}

              {/* Gesture Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm text-gray-300">
                <div className="p-3 rounded-lg border border-blue-500/20 bg-blue-500/5">
                  <p className="font-semibold text-white">Swipe Right</p>
                  <p className="text-gray-400">Next slide</p>
                </div>
                <div className="p-3 rounded-lg border border-cyan-500/20 bg-cyan-500/5">
                  <p className="font-semibold text-white">Swipe Left</p>
                  <p className="text-gray-400">Previous slide</p>
                </div>
                <div className="p-3 rounded-lg border border-red-500/20 bg-red-500/5">
                  <p className="font-semibold text-white">{hosted ? "Pinch" : "Hold Open Hand"}</p>
                  <p className="text-gray-400">{hosted ? "Exit fullscreen" : "Stop / exit presentation"}</p>
                </div>
              </div>

              <div className="space-y-3 text-sm text-gray-300">
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-blue-400" />
                  <span>Gesture-based slide navigation</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-blue-400" />
                  <span>Hands-free pointer control</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-blue-400" />
                  <span>Real-time audience engagement</span>
                </div>
              </div>
            </div>

            {/* Right Visual */}
            <div className="relative h-96 lg:h-full">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 to-cyan-600/20 rounded-2xl blur-3xl"></div>
              <div className="relative h-full rounded-2xl border border-blue-500/30 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 backdrop-blur-sm flex items-center justify-center overflow-hidden">
                <div
                  className="relative w-full h-full flex items-center justify-center"
                  style={{
                    backgroundImage: "url(https://cdn.builder.io/api/v1/file/assets%2Fef058f0f19cc49bd8983f8a3693cbc00%2F9eed019d187341298ca1e80829b90369)",
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "center",
                    backgroundSize: "cover",
                  }}
                >
                  <div className="absolute w-48 h-48 bg-blue-500 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse"></div>
                  <div className="absolute w-48 h-48 bg-cyan-500 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse"></div>
                  <Presentation className="w-32 h-32 text-blue-400 drop-shadow-2xl animate-bounce" />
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
            <h2 className="text-4xl sm:text-5xl font-bold mb-4">Key Features</h2>
            <p className="text-xl text-gray-400">Control your presentations like never before</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="group relative p-8 rounded-xl border border-blue-500/20 bg-blue-500/5 hover:bg-blue-500/10 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600/0 to-cyan-600/0 group-hover:from-blue-600/10 group-hover:to-cyan-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Zap className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-semibold mb-3">Seamless Navigation</h3>
                <p className="text-gray-400 mb-4">
                  Navigate slides with simple gestures. Swipe right to advance, left to go back.
                </p>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-blue-400" />
                    <span>Gesture shortcuts</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-blue-400" />
                    <span>Smooth transitions</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-blue-400" />
                    <span>Instant response</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="group relative p-8 rounded-xl border border-cyan-500/20 bg-cyan-500/5 hover:bg-cyan-500/10 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-600/0 to-purple-600/0 group-hover:from-cyan-600/10 group-hover:to-purple-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Eye className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-semibold mb-3">Pointer Control</h3>
                <p className="text-gray-400 mb-4">
                  Point to key areas on your slides to emphasize important information naturally.
                </p>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" />
                    <span>Precise positioning</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" />
                    <span>Visual indicators</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" />
                    <span>Highlight zones</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="group relative p-8 rounded-xl border border-purple-500/20 bg-purple-500/5 hover:bg-purple-500/10 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-pink-600/0 group-hover:from-purple-600/10 group-hover:to-pink-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Volume2 className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-semibold mb-3">Voice Integration</h3>
                <p className="text-gray-400 mb-4">
                  Combine voice commands with gestures for complete presentation control.
                </p>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-purple-400" />
                    <span>Natural language</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-purple-400" />
                    <span>Custom commands</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-purple-400" />
                    <span>Always listening</span>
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
            <h2 className="text-4xl sm:text-5xl font-bold mb-4">Use Cases</h2>
            <p className="text-xl text-gray-400">Perfect for any presentation scenario</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-8 rounded-xl border border-blue-500/20 bg-blue-500/5">
              <h3 className="text-2xl font-semibold mb-3">Corporate Meetings</h3>
              <p className="text-gray-300">Impress stakeholders with professional, hands-free presentations in boardrooms and conference halls.</p>
            </div>
            <div className="p-8 rounded-xl border border-cyan-500/20 bg-cyan-500/5">
              <h3 className="text-2xl font-semibold mb-3">Educational Settings</h3>
              <p className="text-gray-300">Engage students with interactive, gesture-controlled presentations that enhance learning experiences.</p>
            </div>
            <div className="p-8 rounded-xl border border-purple-500/20 bg-purple-500/5">
              <h3 className="text-2xl font-semibold mb-3">Conferences & Webinars</h3>
              <p className="text-gray-300">Deliver compelling talks while maintaining natural movement and audience engagement.</p>
            </div>
            <div className="p-8 rounded-xl border border-pink-500/20 bg-pink-500/5">
              <h3 className="text-2xl font-semibold mb-3">Product Demos</h3>
              <p className="text-gray-300">Showcase products and features dynamically with gesture-based controls that captivate audiences.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="relative rounded-2xl border border-blue-500/30 bg-gradient-to-br from-blue-600/10 via-cyan-600/10 to-purple-600/10 p-12 text-center overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 via-cyan-600/20 to-purple-600/0 blur-3xl"></div>
            <div className="relative z-10">
              <h2 className="text-4xl font-bold mb-4">Ready for Your Next Presentation?</h2>
              <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
                Transform the way you present with gesture and voice control. Engage your audience like never before.
              </p>
              <Button
                onClick={hosted ? openControls : handleTogglePresentation}

                size="lg"
                className={`${
                  isPresentationActive
                    ? "bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700"
                    : "bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
                } text-white border-0 text-lg h-12`}
              >
                {isPresentationActive ? "Stop Presentation Mode" : "Try Presentation Mode Now"}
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
