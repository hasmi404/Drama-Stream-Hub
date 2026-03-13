import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { useEffect, useState, useRef, useCallback } from "react";
import { ShoppingBag, X, ExternalLink } from "lucide-react";

import { Home } from "./pages/home";
import { Browse } from "./pages/browse";
import { Search } from "./pages/search";
import { DramaDetail } from "./pages/drama-detail";
import { Watch } from "./pages/watch";
import { Admin } from "./pages/admin";
import NotFound from "./pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// ── Scroll to top on every route change ─────────────────────────────────────
function ScrollToTop() {
  const [location] = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location]);
  return null;
}

// ── Shopee Affiliate Redirect Modal ──────────────────────────────────────────
interface AffiliateConfig {
  url: string;
  intervalMinutes: number;
  enabled: boolean;
}

function AffiliateRedirect() {
  const [config, setConfig] = useState<AffiliateConfig | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Fetch config once on mount
  useEffect(() => {
    fetch("/api/public/affiliate-config")
      .then(r => r.json())
      .then((d: AffiliateConfig) => {
        if (d.enabled && d.url) setConfig(d);
      })
      .catch(() => {});
  }, []);

  const openAffiliate = useCallback((url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  }, []);

  const dismissModal = useCallback(() => {
    setShowModal(false);
    if (countdownRef.current) clearInterval(countdownRef.current);
    setCountdown(5);
    // Restart the interval timer after dismiss
    if (config) {
      timerRef.current = setTimeout(() => setShowModal(true), config.intervalMinutes * 60 * 1000);
    }
  }, [config]);

  // Start the interval timer once config is loaded
  useEffect(() => {
    if (!config) return;
    timerRef.current = setTimeout(() => setShowModal(true), config.intervalMinutes * 60 * 1000);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [config]);

  // Countdown timer when modal is shown
  useEffect(() => {
    if (!showModal || !config) return;
    setCountdown(5);
    countdownRef.current = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countdownRef.current!);
          openAffiliate(config.url);
          // Keep modal open so user knows what happened
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [showModal, config, openAffiliate]);

  if (!showModal || !config) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-4 sm:p-6">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={dismissModal}
      />

      {/* Modal */}
      <div className="relative w-full max-w-sm rounded-3xl bg-zinc-900 border border-white/10 shadow-2xl overflow-hidden">
        {/* Orange accent top bar */}
        <div className="h-1 w-full bg-gradient-to-r from-orange-500 to-amber-400" />

        <div className="p-6">
          <button
            onClick={dismissModal}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/20 flex items-center justify-center">
              <ShoppingBag className="w-6 h-6 text-orange-400" />
            </div>
            <div>
              <p className="font-display font-bold text-white">Dukung DramaLordz!</p>
              <p className="text-xs text-white/50">Belanja di Shopee via link kami</p>
            </div>
          </div>

          <p className="text-sm text-white/70 mb-5 leading-relaxed">
            Dapatkan penawaran terbaik di Shopee — setiap klik membantu kami terus menyediakan konten drama gratis untuk kamu! 🎉
          </p>

          <div className="flex gap-3">
            <button
              onClick={dismissModal}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium text-white/50 hover:text-white hover:bg-white/10 transition-colors"
            >
              Nanti saja
            </button>
            <button
              onClick={() => { openAffiliate(config.url); dismissModal(); }}
              className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-orange-500 hover:bg-orange-400 text-white transition-colors flex items-center justify-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              {countdown > 0 ? `Shopee (${countdown}s)` : "Buka Shopee"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/browse" component={Browse} />
      <Route path="/search" component={Search} />
      <Route path="/drama/:id" component={DramaDetail} />
      <Route path="/watch/:id/:ep" component={Watch} />
      <Route path="/admin" component={Admin} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <ScrollToTop />
        <Router />
        <AffiliateRedirect />
      </WouterRouter>
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
