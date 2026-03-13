import { useState, useEffect } from "react";
import { useSearch } from "wouter";
import { Layout } from "@/components/layout";
import { DramaCard, DramaCardSkeleton } from "@/components/drama-card";
import {
  useListDramas,
  useGetProviders,
  useGetTags,
  useGetTrendingDramas,
  useGetPopularDramas,
  getGetTrendingDramasQueryKey,
  getGetPopularDramasQueryKey,
  getListDramasQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui-elements";
import { Filter, ChevronLeft, ChevronRight, TrendingUp, Flame, Clock } from "lucide-react";

// Providers that are NOT short dramas
const NON_DRAMA_PROVIDERS = new Set(["moviebox-movies", "moviebox-series", "iqiyi"]);

// Same curated ranking as the home page provider list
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

type SortMode = "trending" | "popular" | "recent" | "default";

function getSortLabel(sort: SortMode) {
  if (sort === "trending") return { label: "Trending Now", icon: TrendingUp, color: "text-orange-500" };
  if (sort === "popular") return { label: "Most Popular", icon: Flame, color: "text-primary" };
  if (sort === "recent") return { label: "Recently Updated", icon: Clock, color: "text-blue-500" };
  return null;
}

export function Browse() {
  const searchStr = useSearch();
  const urlParams = new URLSearchParams(searchStr);
  const urlSort = (urlParams.get("sort") || "default") as SortMode;
  const urlProvider = urlParams.get("provider") || "";

  const [page, setPage] = useState(1);
  const [provider, setProvider] = useState<string>(urlProvider);
  const [tag, setTag] = useState<string>("");
  const [sort, setSort] = useState<SortMode>(urlSort);

  // Sync when URL params change
  useEffect(() => {
    setProvider(urlProvider);
    setSort(urlSort);
    setPage(1);
  }, [urlProvider, urlSort]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [provider, tag, sort]);

  const { data: providersData } = useGetProviders();
  const { data: tagsData } = useGetTags({ per_page: 100 });

  const dramaProviders = sortProviders(
    (providersData?.data || []).filter(
      (p): p is typeof p & { slug: string; name: string } =>
        !!p.slug && !!p.name && !NON_DRAMA_PROVIDERS.has(p.slug)
    )
  );

  // Trending sort — dedicated trending endpoint (page 1 only — API may not paginate)
  const { data: trendingData, isLoading: isLoadingTrending } = useGetTrendingDramas(
    { per_page: 24, provider: provider || undefined },
    { query: { enabled: sort === "trending", queryKey: getGetTrendingDramasQueryKey({ per_page: 24, provider: provider || undefined }) } }
  );

  // Popular sort — dedicated popular endpoint
  const { data: popularApiData, isLoading: isLoadingPopularApi } = useGetPopularDramas(
    { per_page: 24, provider: provider || undefined },
    { query: { enabled: sort === "popular", queryKey: getGetPopularDramasQueryKey({ per_page: 24, provider: provider || undefined }) } }
  );

  // Default / recent sort — standard list endpoint with pagination
  const listParams = {
    page,
    per_page: 24,
    provider: provider || undefined,
    tag: tag || undefined,
    exclude: provider ? undefined : "moviebox-movies,moviebox-series,iqiyi",
    sort_by: sort === "recent" ? "updated_at" : sort === "popular" ? "chapter_count" : undefined,
    sort_order: (sort === "recent" || sort === "popular") ? "desc" as const : undefined,
  };
  const { data: listData, isLoading: isLoadingList } = useListDramas(
    listParams,
    { query: { enabled: sort !== "trending" && sort !== "popular", queryKey: getListDramasQueryKey(listParams) } }
  );

  // Resolve data based on current sort
  const isLoading = sort === "trending" ? isLoadingTrending : sort === "popular" ? isLoadingPopularApi : isLoadingList;
  const currentData = sort === "trending" ? trendingData?.data : sort === "popular" ? popularApiData?.data : listData?.data;
  const totalPages = sort === "trending" || sort === "popular" ? 1 : listData?.meta?.total_pages || 1;

  const sortInfo = getSortLabel(sort);

  const handleFilterChange = (newProvider: string, newTag: string, newSort: SortMode) => {
    const params = new URLSearchParams();
    if (newSort !== "default") params.set("sort", newSort);
    if (newProvider) params.set("provider", newProvider);
    const qs = params.toString();
    window.history.pushState(null, "", `${window.location.pathname}${qs ? "?" + qs : ""}`);
    setProvider(newProvider);
    setTag(newTag);
    setSort(newSort);
    setPage(1);
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32">

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            {sortInfo ? (
              <div className="flex items-center gap-3 mb-3">
                <sortInfo.icon className={`w-6 h-6 ${sortInfo.color}`} />
                <span className={`text-sm font-medium ${sortInfo.color} uppercase tracking-widest`}>{sortInfo.label}</span>
              </div>
            ) : null}
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">Browse Dramas</h1>
            {provider && providersData?.data && (
              <p className="text-white/60">
                Showing dramas from <span className="text-white font-semibold">
                  {providersData.data.find(p => p.slug === provider)?.name || provider}
                </span>
              </p>
            )}
            {!provider && (
              <p className="text-white/60 max-w-xl">
                Explore our massive collection of short dramas across multiple providers.
              </p>
            )}
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Sort buttons */}
            <div className="flex items-center gap-2 glass-panel rounded-xl p-1.5">
              {(["default", "trending", "popular", "recent"] as SortMode[]).map(s => (
                <button
                  key={s}
                  onClick={() => handleFilterChange(provider, tag, s)}
                  className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-colors ${
                    sort === s
                      ? "bg-primary text-white"
                      : "text-white/50 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {s === "default" ? "Default" : s === "trending" ? "Trending" : s === "popular" ? "Popular" : "Recent"}
                </button>
              ))}
            </div>

            <div className="glass-panel rounded-xl p-1.5 flex items-center gap-2">
              <Filter className="w-4 h-4 text-white/50 ml-2" />

              <select
                value={provider}
                onChange={(e) => handleFilterChange(e.target.value, tag, sort)}
                className="bg-transparent border-none text-sm text-white/80 focus:ring-0 cursor-pointer pr-8 py-2"
              >
                <option value="" className="bg-background text-foreground">All Providers</option>
                {dramaProviders.map(p => (
                  <option key={p.slug} value={p.slug} className="bg-background text-foreground">
                    {p.name}
                  </option>
                ))}
              </select>

              {sort === "default" && (
                <>
                  <div className="w-px h-6 bg-white/10" />
                  <select
                    value={tag}
                    onChange={(e) => handleFilterChange(provider, e.target.value, sort)}
                    className="bg-transparent border-none text-sm text-white/80 focus:ring-0 cursor-pointer pr-8 py-2"
                  >
                    <option value="" className="bg-background text-foreground">All Genres</option>
                    {tagsData?.data?.map(t => (
                      <option key={t.slug} value={t.slug} className="bg-background text-foreground">
                        {t.name}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>

            {(provider || tag || sort !== "default") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleFilterChange("", "", "default")}
                className="text-white/50 hover:text-white"
              >
                Clear
              </Button>
            )}
          </div>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-6">
          {isLoading
            ? Array(24).fill(0).map((_, i) => <DramaCardSkeleton key={i} />)
            : currentData?.map(drama => <DramaCard key={drama.id} drama={drama} />)
          }
        </div>

        {!isLoading && (!currentData || currentData.length === 0) && (
          <div className="w-full py-32 flex flex-col items-center justify-center text-center border border-white/5 rounded-3xl bg-white/5">
            <Filter className="w-12 h-12 text-white/20 mb-4" />
            <h3 className="text-xl font-display font-semibold mb-2">No results found</h3>
            <p className="text-white/50">Try adjusting your filters to find more dramas.</p>
          </div>
        )}

        {/* Pagination — only for list mode */}
        {!isLoading && sort !== "trending" && sort !== "popular" && totalPages > 1 && (
          <div className="mt-16 flex items-center justify-center gap-4">
            <Button
              variant="outline"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-full bg-white/5"
            >
              <ChevronLeft className="w-4 h-4 mr-2" /> Previous
            </Button>
            <span className="text-sm font-medium text-white/50">
              Page <span className="text-white">{page}</span> of {totalPages}
            </span>
            <Button
              variant="outline"
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="rounded-full bg-white/5"
            >
              Next <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        )}

      </div>
    </Layout>
  );
}
