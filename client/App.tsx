import "./global.css";

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import VoiceAssistant from "./pages/VoiceAssistant";
import VirtualKeyboard from "./pages/VirtualKeyboard";
import VirtualMouse from "./pages/VirtualMouse";
import PresentationMode from "./pages/PresentationMode";
import GamingMode from "./pages/GamingMode";

const queryClient = new QueryClient();

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          {import.meta.env.MODE === "hosted" && (
            <aside className="fixed bottom-3 left-1/2 z-[60] w-max max-w-[94vw] -translate-x-1/2 rounded-xl border border-purple-400/40 bg-slate-950 px-5 py-3 text-center text-sm text-white shadow-xl">
              Dashboard preview · Desktop controls require Windows.{" "}
              <a className="text-teal-300 underline" href="https://github.com/GiteshRao/Gesture-Waves#install-and-run" target="_blank" rel="noopener noreferrer">Install locally</a>
            </aside>
          )}
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/voice-assistant" element={<VoiceAssistant />} />
            <Route path="/virtual-keyboard" element={<VirtualKeyboard />} />
            <Route path="/virtual-mouse" element={<VirtualMouse />} />
            <Route path="/presentation-mode" element={<PresentationMode />} />
            <Route path="/gaming-mode" element={<GamingMode />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
