import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight, Home } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white flex items-center justify-center px-4">
      <div className="max-w-md text-center space-y-6">
        <div>
          <div className="text-9xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-4">
            404
          </div>
          <h1 className="text-4xl font-bold mb-3">Page Not Found</h1>
          <p className="text-gray-400 text-lg mb-8">
            Oops! The page you're looking for doesn't exist. This might be a new feature we're working on.
          </p>
        </div>

        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-6 text-left">
          <p className="text-sm text-gray-300 mb-2">
            <span className="font-semibold">Looking for a specific feature?</span>
          </p>
          <p className="text-sm text-gray-400">
            Let us know what you'd like to see and we can build it out. Head back to home and reach out!
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button
            onClick={() => window.location.href = '/'}
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white border-0"
          >
            <Home className="w-4 h-4 mr-2" />
            Return Home
          </Button>
          <Button variant="outline" className="border-gray-600 text-white hover:bg-white/10">
            Contact Support
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
