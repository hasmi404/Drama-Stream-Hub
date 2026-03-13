import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { useEffect, useState, useRef } from "react";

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

// ── Shopee Affiliate — silent click-triggered redirect ───────────────────────
const AFFILIATE_LS_KEY = "affiliate_last_redirect";

function AffiliateRedirect() {
  const [config, setConfig] = useState<{ url: string; intervalMinutes: number } | null>(null);
  const configRef = useRef(config);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  // Fetch config once
  useEffect(() => {
    fetch("/api/public/affiliate-config")
      .then(r => r.json())
      .then((d: { url: string; intervalMinutes: number; enabled: boolean }) => {
        if (d.enabled && d.url) setConfig({ url: d.url, intervalMinutes: d.intervalMinutes });
      })
      .catch(() => {});
  }, []);

  // Listen for any click and open affiliate link if interval has elapsed
  useEffect(() => {
    const handleClick = () => {
      const cfg = configRef.current;
      if (!cfg) return;

      const lastRedirect = parseInt(localStorage.getItem(AFFILIATE_LS_KEY) ?? "0", 10);
      const elapsed = Date.now() - lastRedirect;
      const intervalMs = cfg.intervalMinutes * 60 * 1000;

      if (elapsed >= intervalMs) {
        localStorage.setItem(AFFILIATE_LS_KEY, String(Date.now()));
        window.open(cfg.url, "_blank", "noopener,noreferrer");
      }
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return null;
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
