import { Link, useLocation } from "wouter";
import { Search, Menu, X, Play, Settings } from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location]);

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/browse", label: "Browse" },
  ];

  return (
    <div className="min-h-screen flex flex-col relative">
      <header 
        className={cn(
          "fixed top-0 w-full z-50 transition-all duration-300 border-b border-transparent",
          isScrolled ? "bg-background/80 backdrop-blur-md border-white/5 shadow-lg" : "bg-gradient-to-b from-black/80 to-transparent"
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20 group-hover:scale-105 transition-transform">
                <Play className="w-5 h-5 text-white fill-white ml-0.5" />
              </div>
              <span className="font-display font-bold text-2xl tracking-tight text-white">
                Drama<span className="text-primary">Box</span>
              </span>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-8">
              {navLinks.map((link) => (
                <Link 
                  key={link.href} 
                  href={link.href}
                  className={cn(
                    "text-sm font-medium transition-colors hover:text-primary",
                    location === link.href ? "text-white" : "text-white/60"
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Actions */}
            <div className="flex items-center gap-4">
              <Link 
                href="/search"
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors text-white/80 hover:text-white"
              >
                <Search className="w-5 h-5" />
              </Link>
              
              <Link 
                href="/admin"
                className="hidden md:flex w-10 h-10 rounded-full items-center justify-center hover:bg-white/10 transition-colors text-white/40 hover:text-white"
                title="Admin Panel"
              >
                <Settings className="w-5 h-5" />
              </Link>

              <button 
                className="md:hidden w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 text-white"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed inset-0 z-40 bg-background/95 backdrop-blur-xl pt-20"
          >
            <div className="flex flex-col p-6 gap-6">
              {navLinks.map((link) => (
                <Link 
                  key={link.href} 
                  href={link.href}
                  className={cn(
                    "text-2xl font-display font-bold",
                    location === link.href ? "text-primary" : "text-white/80"
                  )}
                >
                  {link.label}
                </Link>
              ))}
              <div className="h-px w-full bg-white/10 my-2" />
              <Link 
                href="/admin"
                className="text-lg font-medium text-white/60 flex items-center gap-3"
              >
                <Settings className="w-5 h-5" />
                Admin Panel
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1 w-full">
        {children}
      </main>

      <footer className="border-t border-white/5 bg-black py-12 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-6 opacity-50">
            <Play className="w-6 h-6 fill-current" />
            <span className="font-display font-bold text-xl tracking-tight">
              DramaBox
            </span>
          </div>
          <p className="text-sm text-white/40">
            &copy; {new Date().getFullYear()} DramaBox Clone. Powered by SDrama API.
          </p>
        </div>
      </footer>
    </div>
  );
}
