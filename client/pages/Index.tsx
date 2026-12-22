import { Button } from "@/components/ui/button";
import { ArrowRight, Hand, Mic, Keyboard, Gamepad2, Presentation, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { hosted } from "@/browserMode";
import { useNavigate } from "react-router-dom";

export default function Index() {
  const [isScrolled, setIsScrolled] = useState(false);
  const navigate = useNavigate();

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
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Hand className="w-6 h-6" />
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              GestureWave
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-gray-300 hover:text-white transition">Features</a>
            <a href="#use-cases" className="text-gray-300 hover:text-white transition">Use Cases</a>
            <Button onClick={() => document.getElementById("features")?.scrollIntoView()} className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white border-0">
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
                  <Sparkles className="w-4 h-4 text-blue-400" />
                  <span className="text-sm text-blue-300">AI-Powered Control</span>
                </div>
                <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-tight">
                  Control Your PC with a
                  <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent"> Gesture</span>
                </h1>
                <p className="text-xl text-gray-300 max-w-lg">
                  Experience hands-free computing with AI-powered gesture recognition, voice commands, and intelligent virtual tools.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <Button onClick={() => document.getElementById("features")?.scrollIntoView()} size="lg" className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white border-0 text-lg h-12">
                  Explore Features
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
                <Button onClick={() => navigate(hosted ? "/presentation-mode#controls" : "/presentation-mode")} size="lg" variant="outline" className="border-gray-600 text-white hover:bg-gray-900 text-lg h-12">
                  Try Demo
                </Button>
              </div>

              <div className="flex items-center gap-6 text-sm text-gray-400">
                <div>✓ No subscription</div>
                <div>✓ {hosted ? "Runs in your browser" : "Works offline"}</div>
                <div>✓ Fast & reliable</div>
              </div>
            </div>

            {/* Right Visual */}
            <div className="relative h-96 lg:h-full">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 to-purple-600/20 rounded-2xl blur-3xl"></div>
              <div className="relative h-full rounded-2xl border border-blue-500/30 bg-gradient-to-br from-blue-500/10 to-purple-500/10 backdrop-blur-sm flex items-center justify-center overflow-hidden">
                {/* Animated Hand Gesture */}
                <div
                  className="relative w-full h-full flex items-center justify-center"
                  style={{
                    backgroundImage: "url(https://cdn.builder.io/api/v1/image/assets%2Fef058f0f19cc49bd8983f8a3693cbc00%2F0d28740db7c84c369b805b95b0dc375c)",
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "center",
                    backgroundSize: "cover",
                  }}
                >
                  <div className="absolute w-48 h-48 bg-blue-500 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse"></div>
                  <div className="absolute w-48 h-48 bg-purple-500 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-pulse"></div>
                  <Hand className="w-32 h-32 text-blue-400 drop-shadow-2xl animate-bounce" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-900/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-bold mb-4">Powerful Features</h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Everything you need for seamless, hands-free control
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Feature 1 */}
            <a href="/voice-assistant" className="group relative p-6 rounded-xl border border-purple-500/20 bg-purple-500/5 hover:bg-purple-500/10 transition-all duration-300 cursor-pointer">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-pink-600/0 group-hover:from-purple-600/10 group-hover:to-pink-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Mic className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Voice Assistant</h3>
                <p className="text-gray-400">
                  Natural language commands for a truly hands-free experience
                </p>
              </div>
            </a>

            {/* Feature 3 */}
            <a href="/virtual-keyboard" className="group relative p-6 rounded-xl border border-cyan-500/20 bg-cyan-500/5 hover:bg-cyan-500/10 transition-all duration-300 cursor-pointer">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-600/0 to-blue-600/0 group-hover:from-cyan-600/10 group-hover:to-blue-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Keyboard className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Virtual Keyboard</h3>
                <p className="text-gray-400">
                  Type and input text without touching your physical keyboard
                </p>
              </div>
            </a>

            {/* Feature 4 */}
            <a href="/virtual-mouse" className="group relative p-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 transition-all duration-300 cursor-pointer">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-600/0 to-cyan-600/0 group-hover:from-emerald-600/10 group-hover:to-cyan-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-cyan-600 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Hand className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Virtual Mouse</h3>
                <p className="text-gray-400">
                  Precise pointer control with gesture-based interactions
                </p>
              </div>
            </a>

            {/* Feature 5 */}
            <a href="/presentation-mode" className="group relative p-6 rounded-xl border border-blue-500/20 bg-blue-500/5 hover:bg-blue-500/10 transition-all duration-300 cursor-pointer">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600/0 to-cyan-600/0 group-hover:from-blue-600/10 group-hover:to-cyan-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Presentation className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Presentation Mode</h3>
                <p className="text-gray-400">
                  Control presentations with gesture-based slide navigation
                </p>
              </div>
            </a>

            {/* Feature 6 */}
            <a href="/gaming-mode" className="group relative p-6 rounded-xl border border-purple-500/20 bg-purple-500/5 hover:bg-purple-500/10 transition-all duration-300 cursor-pointer">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 to-pink-600/0 group-hover:from-purple-600/10 group-hover:to-pink-600/10 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Gamepad2 className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Gaming Mode</h3>
                <p className="text-gray-400">
                  Immersive gesture-based controls for a new dimension of gaming
                </p>
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* Use Cases Section */}
      <section id="use-cases" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-bold mb-4">Perfect For</h2>
            <p className="text-xl text-gray-400">
              Designed for professionals and enthusiasts
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Presentations */}
            <div className="relative group overflow-hidden rounded-2xl border border-blue-500/30 bg-gradient-to-br from-blue-500/5 to-purple-500/5 p-8 hover:border-blue-500/50 transition-all duration-300">
              <div className="absolute top-0 right-0 w-40 h-40 bg-blue-600/20 rounded-full mix-blend-screen blur-3xl -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-300"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl flex items-center justify-center mb-6">
                  <Presentation className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-semibold mb-3">Presentations</h3>
                <p className="text-gray-300 mb-4">
                  Control your slides and navigate with natural hand gestures. Perfect for boardrooms and conferences.
                </p>
                <a href="/presentation-mode" className="flex items-center text-blue-400 font-medium">
                  Learn more <ArrowRight className="w-4 h-4 ml-2" />
                </a>
              </div>
            </div>

            {/* Gaming */}
            <div className="relative group overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-br from-purple-500/5 to-pink-500/5 p-8 hover:border-purple-500/50 transition-all duration-300">
              <div className="absolute top-0 right-0 w-40 h-40 bg-purple-600/20 rounded-full mix-blend-screen blur-3xl -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-300"></div>
              <div className="relative">
                <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center mb-6">
                  <Gamepad2 className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-semibold mb-3">Gaming</h3>
                <p className="text-gray-300 mb-4">
                  Move your hand to jump, slide, or switch lanes. {hosted ? "Play Orbit Dash in this tab." : "Customize the keys for your game."}
                </p>
                <a href="/gaming-mode" className="flex items-center text-purple-400 font-medium">
                  Open Gaming Mode <ArrowRight className="w-4 h-4 ml-2" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="relative rounded-2xl border border-blue-500/30 bg-gradient-to-br from-blue-600/10 via-purple-600/10 to-pink-600/10 p-12 text-center overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600/0 via-purple-600/20 to-pink-600/0 blur-3xl"></div>
            <div className="relative z-10">
              <h2 className="text-4xl font-bold mb-4">Ready to Transform Your Workflow?</h2>
              <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
                Choose a tool to get started with hands-free controls.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button onClick={() => document.getElementById("features")?.scrollIntoView()} size="lg" className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white border-0 text-lg h-12">
                  Explore Features
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
                <Button asChild size="lg" variant="outline" className="border-gray-600 text-white hover:bg-white/10 text-lg h-12">
                <a href="https://github.com/GiteshRao/Gesture-Waves">View on GitHub</a>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 sm:px-6 lg:px-8 border-t border-blue-500/10">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition">Features</a></li>
                <li><a href="#" className="hover:text-white transition">Pricing</a></li>
                <li><a href="#" className="hover:text-white transition">Security</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition">About</a></li>
                <li><a href="#" className="hover:text-white transition">Blog</a></li>
                <li><a href="#" className="hover:text-white transition">Careers</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Resources</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition">Docs</a></li>
                <li><a href="#" className="hover:text-white transition">Support</a></li>
                <li><a href="#" className="hover:text-white transition">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Follow</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition">Twitter</a></li>
                <li><a href="#" className="hover:text-white transition">GitHub</a></li>
                <li><a href="#" className="hover:text-white transition">LinkedIn</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-blue-500/10 pt-8 flex flex-col sm:flex-row justify-between items-center text-gray-400">
            <div className="flex items-center gap-2 mb-4 sm:mb-0">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Hand className="w-5 h-5" />
              </div>
              <span className="font-semibold">GestureWave</span>
            </div>
            <p>&copy; 2024 GestureWave. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
