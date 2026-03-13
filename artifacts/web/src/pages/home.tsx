import { Link } from "wouter";
import { Play, ArrowRight, Sparkles, TrendingUp, Flame, Tv2 } from "lucide-react";
import { Layout } from "@/components/layout";
import { DramaCard, DramaCardSkeleton } from "@/components/drama-card";
import { useGetTrendingDramas, useListDramas, useGetProviders } from "@workspace/api-client-react";
import { Button } from "@/components/ui-elements";
import { motion } from "framer-motion";

// Providers that are NOT short dramas (movies, anime, series)
const NON_DRAMA_PROVIDERS = new Set(["moviebox-movies", "moviebox-series", "iqiyi"]);

// Preferred display order — matches the API's curated provider ranking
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

function ProviderCard({ name, slug, dramaCount }: { name: string; slug: string; dramaCount?: number }) {
  return (
    <Link href={`/browse?provider=${slug}`}>
      <div className="glass-panel rounded-2xl px-5 py-4 hover:border-primary/30 hover:bg-primary/5 transition-all duration-200 cursor-pointer group flex items-center justify-between gap-3">
        <div>
          <p className="font-display font-bold text-white group-hover:text-primary transition-colors">{name}</p>
          {dramaCount !== undefined && (
            <p className="text-xs text-white/40 mt-0.5">{dramaCount.toLocaleString()} dramas</p>
          )}
        </div>
        <ArrowRight className="w-4 h-4 text-white/20 group-hover:text-primary group-hover:translate-x-1 transition-all" />
      </div>
    </Link>
  );
}

export function Home() {
  const { data: trendingData, isLoading: isLoadingTrending } = useGetTrendingDramas({ per_page: 6 });

  // Most chapters = most content = most "popular" — excludes movies/anime providers
  const { data: popularData, isLoading: isLoadingPopular } = useListDramas({
    per_page: 6,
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
      {/* Hero Section */}
      <section className="relative w-full h-[85vh] min-h-[600px] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
            alt="Cinematic Background"
            className="w-full h-full object-cover opacity-40"
          />
          {heroDrama?.banner_url && (
            <motion.img
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              transition={{ duration: 1 }}
              src={heroDrama.banner_url}
              alt="Hero Banner"
              className="absolute inset-0 w-full h-full object-cover mix-blend-overlay"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/40 to-transparent" />
        </div>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-20">
          <div className="max-w-2xl">
            {heroDrama ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 text-primary border border-primary/20 text-sm font-medium mb-6">
                  <Sparkles className="w-4 h-4" />
                  Featured Top Pick
                </div>
                <h1 className="text-5xl sm:text-6xl md:text-7xl font-display font-black text-white leading-[1.1] mb-6 drop-shadow-2xl">
                  {heroDrama.title}
                </h1>
                <p className="text-lg md:text-xl text-white/70 mb-8 line-clamp-3 leading-relaxed max-w-xl">
                  {heroDrama.description || "Discover the most captivating short dramas. Watch thousands of episodes from top providers, completely free."}
                </p>
                <div className="flex flex-wrap items-center gap-4">
                  <Link href={`/drama/${heroDrama.id}`}>
                    <Button size="lg" className="rounded-full px-8 gap-2">
                      <Play className="w-5 h-5 fill-current" />
                      Watch Now
                    </Button>
                  </Link>
                  <Link href="/browse">
                    <Button variant="outline" size="lg" className="rounded-full px-8 bg-white/5 border-white/10 hover:bg-white/10">
                      Explore More
                    </Button>
                  </Link>
                </div>
              </motion.div>
            ) : (
              <div className="animate-pulse space-y-6">
                <div className="h-8 w-32 bg-white/10 rounded-full" />
                <div className="h-20 w-3/4 bg-white/10 rounded-2xl" />
                <div className="h-24 w-full bg-white/10 rounded-xl" />
                <div className="flex gap-4">
                  <div className="h-14 w-40 bg-white/10 rounded-full" />
                  <div className="h-14 w-40 bg-white/10 rounded-full" />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Content Sections */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-24">

        {/* Trending Section */}
        <section>
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-orange-500" />
              </div>
              <h2 className="text-3xl font-display font-bold">Trending Now</h2>
            </div>
            <Link href="/browse?sort=trending" className="text-sm font-medium text-white/50 hover:text-primary flex items-center gap-1 group">
              View All <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-6">
            {isLoadingTrending
              ? Array(6).fill(0).map((_, i) => <DramaCardSkeleton key={i} />)
              : trendingData?.data?.map(drama => <DramaCard key={drama.id} drama={drama} />)
            }
          </div>
        </section>

        {/* Most Popular (by episode count) */}
        <section>
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                <Flame className="w-5 h-5 text-primary" />
              </div>
              <h2 className="text-3xl font-display font-bold">Most Popular</h2>
            </div>
            <Link href="/browse?sort=popular" className="text-sm font-medium text-white/50 hover:text-primary flex items-center gap-1 group">
              View All <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-6">
            {isLoadingPopular
              ? Array(6).fill(0).map((_, i) => <DramaCardSkeleton key={i} />)
              : popularData?.data?.map(drama => <DramaCard key={drama.id} drama={drama} />)
            }
          </div>
        </section>

        {/* Browse by Provider */}
        <section>
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
                <Tv2 className="w-5 h-5 text-blue-500" />
              </div>
              <h2 className="text-3xl font-display font-bold">Browse by Provider</h2>
            </div>
            <Link href="/browse" className="text-sm font-medium text-white/50 hover:text-primary flex items-center gap-1 group">
              All Dramas <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {isLoadingProviders ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {Array(12).fill(0).map((_, i) => (
                <div key={i} className="h-16 rounded-2xl bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {dramaProviders.map(p => (
                <ProviderCard key={p.slug} name={p.name} slug={p.slug} />
              ))}
            </div>
          )}
        </section>

      </div>
    </Layout>
  );
}
