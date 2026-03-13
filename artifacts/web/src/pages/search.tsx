import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { DramaCard, DramaCardSkeleton } from "@/components/drama-card";
import { useSearchDramas, useGetProviders, useGetTags, getSearchDramasQueryKey } from "@workspace/api-client-react";
import { Input, Button } from "@/components/ui-elements";
import { Search as SearchIcon, Loader2, Filter, X } from "lucide-react";

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "zh", label: "Chinese" },
  { code: "ko", label: "Korean" },
  { code: "ja", label: "Japanese" },
  { code: "th", label: "Thai" },
  { code: "id", label: "Indonesian" },
  { code: "es", label: "Spanish" },
  { code: "hi", label: "Hindi" },
  { code: "tl", label: "Filipino" },
  { code: "pt", label: "Portuguese" },
];

export function Search() {
  const [query, setQuery] = useState("");
  const [provider, setProvider] = useState("");
  const [language, setLanguage] = useState("");
  const [tag, setTag] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const debouncedQuery = useDebounce(query, 500);

  const { data: providersData } = useGetProviders();
  const { data: tagsData } = useGetTags({ per_page: 100 });

  const hasFilters = !!provider || !!language || !!tag;
  const canSearch = debouncedQuery.length > 1;

  const { data, isLoading } = useSearchDramas(
    {
      q: debouncedQuery,
      per_page: 24,
      provider: provider || undefined,
      language: language || undefined,
      tag: tag || undefined,
    },
    { query: { enabled: canSearch, queryKey: getSearchDramasQueryKey({ q: debouncedQuery, per_page: 24, provider: provider || undefined, language: language || undefined, tag: tag || undefined }) } }
  );

  const clearFilters = () => {
    setProvider("");
    setLanguage("");
    setTag("");
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32">

        <div className="max-w-3xl mx-auto mb-12 text-center">
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-8">What do you want to watch?</h1>
          <div className="relative">
            <SearchIcon className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-white/40" />
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, keyword, or actor..."
              className="h-16 pl-14 pr-14 rounded-2xl text-lg bg-white/5 border-white/10 focus:bg-white/10 shadow-2xl"
            />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
              {isLoading && canSearch && (
                <Loader2 className="w-5 h-5 text-primary animate-spin" />
              )}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`p-1.5 rounded-lg transition-colors ${showFilters || hasFilters ? "text-primary bg-primary/10" : "text-white/40 hover:text-white/60"}`}
              >
                <Filter className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {showFilters && (
          <div className="max-w-3xl mx-auto mb-10">
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-white/70 uppercase tracking-wider">Filters</h3>
                {hasFilters && (
                  <button
                    onClick={clearFilters}
                    className="text-xs text-white/50 hover:text-white flex items-center gap-1 transition-colors"
                  >
                    <X className="w-3 h-3" /> Clear all
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-white/50 mb-1.5 ml-1">Provider</label>
                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white/80 focus:ring-1 focus:ring-primary/50 focus:border-primary/30 cursor-pointer"
                  >
                    <option value="" className="bg-background text-foreground">All Providers</option>
                    {providersData?.data?.map(p => (
                      <option key={p.slug} value={p.slug} className="bg-background text-foreground">
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-white/50 mb-1.5 ml-1">Genre / Tag</label>
                  <select
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white/80 focus:ring-1 focus:ring-primary/50 focus:border-primary/30 cursor-pointer"
                  >
                    <option value="" className="bg-background text-foreground">All Genres</option>
                    {tagsData?.data?.map(t => (
                      <option key={t.slug} value={t.slug} className="bg-background text-foreground">
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-white/50 mb-1.5 ml-1">Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white/80 focus:ring-1 focus:ring-primary/50 focus:border-primary/30 cursor-pointer"
                  >
                    <option value="" className="bg-background text-foreground">All Languages</option>
                    {LANGUAGES.map(lang => (
                      <option key={lang.code} value={lang.code} className="bg-background text-foreground">
                        {lang.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {hasFilters && !showFilters && (
          <div className="max-w-3xl mx-auto mb-8 flex items-center gap-2 justify-center">
            {provider && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm border border-primary/20">
                {providersData?.data?.find(p => p.slug === provider)?.name || provider}
                <button onClick={() => setProvider("")}><X className="w-3 h-3" /></button>
              </span>
            )}
            {tag && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm border border-primary/20">
                {tagsData?.data?.find(t => t.slug === tag)?.name || tag}
                <button onClick={() => setTag("")}><X className="w-3 h-3" /></button>
              </span>
            )}
            {language && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm border border-primary/20">
                {LANGUAGES.find(l => l.code === language)?.label || language}
                <button onClick={() => setLanguage("")}><X className="w-3 h-3" /></button>
              </span>
            )}
            <button
              onClick={() => setShowFilters(true)}
              className="text-xs text-white/40 hover:text-white/60 transition-colors underline"
            >
              Edit filters
            </button>
          </div>
        )}

        {!canSearch ? (
          <div className="py-20 text-center text-white/40 flex flex-col items-center">
            <SearchIcon className="w-16 h-16 mb-4 opacity-20" />
            <p className="text-lg">Type at least 2 characters to start searching</p>
          </div>
        ) : (
          <div>
            <h2 className="text-xl font-medium mb-6 text-white/80">
              Results for &ldquo;{debouncedQuery}&rdquo;
              {hasFilters && <span className="text-white/40 text-base ml-2">(filtered)</span>}
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-6">
              {isLoading
                ? Array(12).fill(0).map((_, i) => <DramaCardSkeleton key={i} />)
                : data?.data?.map(drama => <DramaCard key={drama.id} drama={drama} />)
              }
            </div>

            {!isLoading && data?.data?.length === 0 && (
              <div className="py-20 text-center text-white/40">
                <p className="text-lg">No dramas found matching your search.</p>
                {hasFilters && (
                  <button onClick={clearFilters} className="mt-3 text-primary hover:underline text-sm">
                    Try clearing filters
                  </button>
                )}
              </div>
            )}
          </div>
        )}

      </div>
    </Layout>
  );
}
