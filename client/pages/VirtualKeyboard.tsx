import WebStudio from "@/WebStudio";
import { hosted, openControls } from "@/browserMode";
import { Button } from "@/components/ui/button";
import { Keyboard, ArrowRight, Check, Zap, Eye, Shield, Code, MousePointer } from "lucide-react";
import { useEffect, useState } from "react";
import { VirtualKeyboardComponent } from "@/components/VirtualKeyboardComponent";

export default function VirtualKeyboard() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white overflow-hidden">
      {/* Header */}
      <header className={`fixed top-0 w-full z-50 transition-all duration-300 ${
        isScrolled ? "bg-slate-950/80 backdrop-blur-md border-b border-blue-500/20" : "bg-transparent"
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Keyboard className="w-6 h-6" />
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
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500/10 border border-cyan-500/30 rounded-full w-fit">
                  <Keyboard className="w-4 h-4 text-cyan-400" />
                  <span className="text-sm text-cyan-300">Gesture-Based Typing</span>
                </div>
                <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-tight">
                  Type Without
                  <span className="bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent"> Touching</span>
                </h1>
                <p className="text-xl text-gray-300 max-w-lg">
                  Virtual keyboard powered by gesture recognition. Type fast and accurately using hand movements.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <Button

                  onClick={() => {
                    if (hosted) return openControls();
                    setShowKeyboard(true);
                    // Call API to open Notepad
                    fetch("/api/keyboard/openNotepad", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                      },
                    })
                    .catch(error => console.error("Error opening Notepad:", error));
                  }}
                  size="lg"
                  className="bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white border-0 text-lg h-12"
                >
                  Try Virtual Keyboard
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
                <Button onClick={() => location.hash = "features"} size="lg" variant="outline" className="border-gray-600 text-white hover:bg-gray-900 text-lg h-12">
                  View Docs
                </Button>
              </div>

              <div className="space-y-3 text-sm text-gray-300">
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-cyan-400" />
                  <span>High-speed typing support</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-cyan-400" />
                  <span>Gesture-based input</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-cyan-400" />
                  <span>Multi-language support</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-cyan-400" />
                  <span>Hand gesture control with webcam</span>
                </div>
              </div>
            </div>

            {/* Right Visual */}
            <div className="relative h-96 lg:h-full">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-600/20 to-blue-600/20 rounded-2xl blur-3xl"></div>
              <div className="relative h-full rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/10 to-blue-500/10 backdrop-blur-sm flex items-center justify-center overflow-hidden">
                <div
                  className="relative w-full h-full flex items-center justify-center"
                  style={{
                    backgroundImage: "url(https://cdn.builder.io/api/v1/image/assets%2Fef058f0f19cc49bd8983f8a3693cbc00%2F6d7b9bb4100944adbd3055aeebb5ef82)",
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "center",
                    backgroundSize: "cover",
                  }}
                >
                  <div className="absolute w-48 h-48 bg-cyan-500 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse"></div>
                  <div className="absolute w-40 h-40 bg-blue-500 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse"></div>
                  <Keyboard className="w-32 h-32 text-cyan-400 drop-shadow-2xl animate-bounce" />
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
            <p className="text-xl text-gray-400">Advanced typing without a physical keyboard</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="group relative p-8 rounded-xl border border-cyan-500/20 bg-cyan-500/5 hover:bg-cyan-500/10 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-600/0 to-blue-600/0 group-hover:from-cyan-600/10 group-hover:to-blue-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Zap className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-semibold mb-3">Lightning Fast</h3>
                <p className="text-gray-400 mb-4">
                  Type at incredible speeds with gesture-based input. No lag, no delays.
                </p>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" />
                    <span>50+ WPM capable</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" />
                    <span>Zero latency</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-cyan-400" />
                    <span>Accuracy optimized</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="group relative p-8 rounded-xl border border-blue-500/20 bg-blue-500/5 hover:bg-blue-500/10 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600/0 to-purple-600/0 group-hover:from-blue-600/10 group-hover:to-purple-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Eye className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-semibold mb-3">Visual Feedback</h3>
                <p className="text-gray-400 mb-4">
                  Real-time visual feedback for every keystroke. See exactly what you're typing.
                </p>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-blue-400" />
                    <span>On-screen keyboard</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-blue-400" />
                    <span>Gesture preview</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-blue-400" />
                    <span>Confidence indicators</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="group relative p-8 rounded-xl border border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-600/0 to-cyan-600/0 group-hover:from-emerald-600/10 group-hover:to-cyan-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-cyan-600 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <MousePointer className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-semibold mb-3">Gesture Control</h3>
                <p className="text-gray-400 mb-4">
                  Type using hand gestures detected by your webcam. No physical keyboard needed.
                </p>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Index finger tracking</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Pinch gesture for key press</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Special gesture for space/backspace</span>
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
            <p className="text-xl text-gray-400">Perfect for many scenarios</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-8 rounded-xl border border-cyan-500/20 bg-cyan-500/5">
              <h3 className="text-2xl font-semibold mb-3">Accessibility</h3>
              <p className="text-gray-300">Enable users with hand/arm impairments to type naturally and independently.</p>
            </div>
            <div className="p-8 rounded-xl border border-blue-500/20 bg-blue-500/5">
              <h3 className="text-2xl font-semibold mb-3">Presentations</h3>
              <p className="text-gray-300">Control presentations hands-free while standing or presenting to an audience.</p>
            </div>
            <div className="p-8 rounded-xl border border-purple-500/20 bg-purple-500/5">
              <h3 className="text-2xl font-semibold mb-3">Clean Workspace</h3>
              <p className="text-gray-300">Keep your desk tidy without a physical keyboard. Perfect for minimalist setups.</p>
            </div>
            <div className="p-8 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
              <h3 className="text-2xl font-semibold mb-3">Hygiene & Safety</h3>
              <p className="text-gray-300">Reduce surface contact in shared spaces or sterile environments.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="relative rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-600/10 via-blue-600/10 to-purple-600/10 p-12 text-center overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-600/0 via-blue-600/20 to-purple-600/0 blur-3xl"></div>
            <div className="relative z-10">
              <h2 className="text-4xl font-bold mb-4">Start Typing with Gestures</h2>
              <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
                Experience the future of typing. Fast, accurate, and completely hands-free.
              </p>
              <Button onClick={hosted ? openControls : undefined} size="lg" className="bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white border-0 text-lg h-12">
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

      {/* Virtual Keyboard Modal */}
      {showKeyboard && (
        <VirtualKeyboardComponent onClose={() => setShowKeyboard(false)} />
      )}
    </div>
  );
}
