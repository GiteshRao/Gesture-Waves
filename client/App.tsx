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
