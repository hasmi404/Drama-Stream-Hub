import { Link } from "wouter";
import {
  Play, ArrowRight, Sparkles, TrendingUp, Flame, Tv2, ChevronRight,
} from "lucide-react";
import { Layout } from "@/components/layout";
import { DramaCard, DramaCardSkeleton } from "@/components/drama-card";
import { useGetTrendingDramas, useListDramas, useGetProviders } from "@workspace/api-client-react";
import type { Drama } from "@workspace/api-client-react";
import { Button } from "@/components/ui-elements";
import { motion } from "framer-motion";

const NON_DRAMA_PROVIDERS = new Set(["moviebox-movies", "moviebox-series", "iqiyi"]);

const PROVIDER_ORDER = [
  "melolo", "goodshort", "netshort", "shotshort", "reelshort",
  "dramabox", "shortmax", "dramanow", "dramawave", "fundrama",
  "meloshort", "bilitv", "rapidtv", "dotdrama", "flextv",
  "dramanova", "vigloo", "sodareels", "dramabite",
];

function sortProviders<T extends { slug: string }>(providers: T[]): T[] {
  return [...providers].sort((a, b) => {
    const ai = PROVIDER_ORDER.indexOf(a.slug);
    const bi = PROVIDER_ORDER.indexOf(b.slug);
    if (ai === -1 && bi === -1) return 0;
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });
}

// ── Hero ─────────────────────────────────────────────────────────────────────
function Hero({ drama }: { drama: Drama | undefined }) {
  const coverImg = drama?.cover_url || drama?.banner_url;

  return (
    <section className="relative w-full overflow-hidden">
      {/* ── Background ── */}
      <div className="absolute inset-0 z-0">
        {/* Full-bleed drama cover as blurred background (visible on all sizes) */}
        {coverImg && (
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url(${coverImg})`,
              filter: "blur(28px) brightness(0.25)",
              transform: "scale(1.08)",
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-br from-black/80 via-black/60 to-black/80" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
      </div>

      {/* ── Content ── */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 sm:min-h-[88vh] sm:flex sm:items-center">
        <div className="w-full flex flex-col sm:flex-row items-start sm:items-center gap-8 sm:gap-12 pt-20 pb-12 sm:py-0">

          {/* Left: Text */}
          <div className="flex-1 w-full">
            {drama ? (
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="space-y-5"
              >
                {/* Badge */}
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/20 text-primary border border-primary/30 text-xs font-semibold tracking-wide uppercase">
                  <Sparkles className="w-3.5 h-3.5" />
                  Featured Today
                </div>

                {/* Title */}
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-black text-white leading-[1.05] drop-shadow-2xl">
                  {drama.title}
                </h1>

                {/* Meta row */}
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  {drama.provider_name && (
                    <span className="px-2.5 py-1 rounded-lg bg-white/10 text-white/70 font-medium">
                      {drama.provider_name}
                    </span>
                  )}
                  {drama.total_episodes && (
                    <span className="px-2.5 py-1 rounded-lg bg-white/10 text-white/70 font-medium">
                      {drama.total_episodes} Episodes
                    </span>
                  )}
                  {drama.status && (
                    <span className={`px-2.5 py-1 rounded-lg font-medium ${
                      drama.status === "completed" ? "bg-green-500/20 text-green-400" : "bg-amber-500/20 text-amber-400"
                    }`}>
                      {drama.status.charAt(0).toUpperCase() + drama.status.slice(1)}
                    </span>
                  )}
                </div>

                {/* Description */}
                <p className="text-base text-white/60 line-clamp-3 leading-relaxed max-w-lg">
                  {drama.description || "Discover the most captivating short dramas. Watch thousands of episodes from top providers, completely free."}
                </p>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link href={`/drama/${drama.id}`}>
                    <Button size="lg" className="rounded-full px-7 gap-2 shadow-lg shadow-primary/30">
                      <Play className="w-4 h-4 fill-current" /> Watch Now
                    </Button>
                  </Link>
                  <Link href="/browse">
                    <Button variant="outline" size="lg" className="rounded-full px-7 bg-white/5 border-white/15 hover:bg-white/10">
                      Browse All
                    </Button>
                  </Link>
                </div>
              </motion.div>
            ) : (
              <div className="animate-pulse space-y-5">
                <div className="h-6 w-32 bg-white/10 rounded-full" />
                <div className="h-16 w-4/5 bg-white/10 rounded-2xl" />
                <div className="flex gap-2">
                  <div className="h-7 w-24 bg-white/10 rounded-lg" />
                  <div className="h-7 w-20 bg-white/10 rounded-lg" />
                </div>
                <div className="h-20 w-full bg-white/10 rounded-xl" />
                <div className="flex gap-3">
                  <div className="h-12 w-36 bg-white/10 rounded-full" />
                  <div className="h-12 w-32 bg-white/10 rounded-full" />
                </div>
              </div>
            )}
          </div>

          {/* Right: Drama Poster — only on sm+ */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="hidden sm:block shrink-0 w-56 md:w-64 lg:w-72"
          >
            {drama && coverImg ? (
              <div className="relative aspect-[2/3] rounded-3xl overflow-hidden shadow-2xl shadow-black/60 border border-white/10">
                <img
                  src={coverImg}
                  alt={drama.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
              </div>
            ) : (
              <div className="aspect-[2/3] rounded-3xl bg-white/5 animate-pulse" />
            )}
          </motion.div>

        </div>
      </div>
    </section>
  );
}

// ── Horizontal scroll drama row ───────────────────────────────────────────────
function DramaRow({
  title,
  icon,
  iconColor,
  viewAllHref,
  dramas,
  isLoading,
}: {
  title: string;
  icon: React.ReactNode;
  iconColor: string;
  viewAllHref: string;
  dramas: Drama[] | undefined;
  isLoading: boolean;
}) {
  return (
    <section>
      {/* Header */}
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl ${iconColor} flex items-center justify-center`}>
            {icon}
          </div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-display font-bold">{title}</h2>
        </div>
        <Link href={viewAllHref} className="flex items-center gap-1 text-xs sm:text-sm font-medium text-white/40 hover:text-primary transition-colors">
          See all <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Horizontal scroll on mobile, grid on desktop */}
      <div className="sm:hidden -mx-4 px-4 overflow-x-auto pb-2 no-scrollbar">
        <div className="flex gap-3 w-max">
          {isLoading
            ? Array(8).fill(0).map((_, i) => (
                <div key={i} className="w-32 shrink-0">
                  <DramaCardSkeleton />
                </div>
              ))
            : dramas?.map(drama => (
                <div key={drama.id} className="w-32 shrink-0">
                  <DramaCard drama={drama} />
                </div>
              ))
          }
        </div>
      </div>

      <div className="hidden sm:grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
        {isLoading
          ? Array(6).fill(0).map((_, i) => <DramaCardSkeleton key={i} />)
          : dramas?.map(drama => <DramaCard key={drama.id} drama={drama} />)
        }
      </div>
    </section>
  );
}

// ── Provider chips ────────────────────────────────────────────────────────────
function ProviderChip({ name, slug }: { name: string; slug: string }) {
  return (
    <Link href={`/browse?provider=${slug}`}>
      <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-primary/30 transition-all group cursor-pointer">
        <span className="font-medium text-sm text-white/80 group-hover:text-white transition-colors">{name}</span>
        <ArrowRight className="w-3.5 h-3.5 text-white/20 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
      </div>
    </Link>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export function Home() {
  const { data: trendingData, isLoading: isLoadingTrending } = useGetTrendingDramas({ per_page: 12 });

  const { data: popularData, isLoading: isLoadingPopular } = useListDramas({
    per_page: 12,
    sort_by: "chapter_count",
    sort_order: "desc",
    exclude: "moviebox-movies,moviebox-series,iqiyi",
  });

  const { data: providersData, isLoading: isLoadingProviders } = useGetProviders();

  const dramaProviders = sortProviders(
    (providersData?.data || []).filter(
      (p): p is typeof p & { slug: string; name: string } =>
        !!p.slug && !!p.name && !NON_DRAMA_PROVIDERS.has(p.slug)
    )
  );

  const heroDrama = trendingData?.data?.[0];

  return (
    <Layout>
      <Hero drama={heroDrama} />

      {/* ── Sections ─────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-14 sm:space-y-20">

        <DramaRow
          title="Trending Now"
          icon={<TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500" />}
          iconColor="bg-orange-500/20"
          viewAllHref="/browse?sort=trending"
          dramas={trendingData?.data}
          isLoading={isLoadingTrending}
        />

        <DramaRow
          title="Most Popular"
          icon={<Flame className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />}
          iconColor="bg-primary/20"
          viewAllHref="/browse?sort=popular"
          dramas={popularData?.data}
          isLoading={isLoadingPopular}
        />

        {/* Provider section */}
        <section>
          <div className="flex items-center justify-between mb-4 sm:mb-6">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
                <Tv2 className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
              </div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-display font-bold">Browse by Provider</h2>
            </div>
            <Link href="/browse" className="flex items-center gap-1 text-xs sm:text-sm font-medium text-white/40 hover:text-primary transition-colors">
              All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {isLoadingProviders ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3">
              {Array(12).fill(0).map((_, i) => (
                <div key={i} className="h-12 rounded-2xl bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3">
              {dramaProviders.map(p => (
                <ProviderChip key={p.slug} name={p.name} slug={p.slug} />
              ))}
            </div>
          )}
        </section>

      </div>
    </Layout>
  );
}
