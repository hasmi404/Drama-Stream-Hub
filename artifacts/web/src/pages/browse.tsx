import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { DramaCard, DramaCardSkeleton } from "@/components/drama-card";
import { useListDramas, useGetProviders, useGetTags } from "@workspace/api-client-react";
import { Button, Input } from "@/components/ui-elements";
import { Filter, ChevronLeft, ChevronRight } from "lucide-react";

export function Browse() {
  const [page, setPage] = useState(1);
  const [provider, setProvider] = useState<string>("");
  const [tag, setTag] = useState<string>("");
  
  const { data, isLoading } = useListDramas({
    page,
    per_page: 24,
    provider: provider || undefined,
    tag: tag || undefined,
  });

  const { data: providersData } = useGetProviders();
  const { data: tagsData } = useGetTags({ per_page: 100 });

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [provider, tag]);

  const totalPages = data?.meta?.total_pages || 1;

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
        
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">Browse Dramas</h1>
            <p className="text-white/60 max-w-xl">
              Explore our massive collection of short dramas across multiple providers. Use filters to find exactly what you're looking for.
            </p>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="glass-panel rounded-xl p-1.5 flex items-center gap-2">
              <Filter className="w-4 h-4 text-white/50 ml-2" />
              
              <select 
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="bg-transparent border-none text-sm text-white/80 focus:ring-0 cursor-pointer pr-8 py-2"
              >
                <option value="" className="bg-background text-foreground">All Providers</option>
                {providersData?.data?.map(p => (
                  <option key={p.slug} value={p.slug} className="bg-background text-foreground">
                    {p.name}
                  </option>
                ))}
              </select>

              <div className="w-px h-6 bg-white/10" />

              <select 
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                className="bg-transparent border-none text-sm text-white/80 focus:ring-0 cursor-pointer pr-8 py-2"
              >
                <option value="" className="bg-background text-foreground">All Genres</option>
                {tagsData?.data?.map(t => (
                  <option key={t.slug} value={t.slug} className="bg-background text-foreground">
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            
            {(provider || tag) && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => { setProvider(""); setTag(""); }}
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
            : data?.data?.map(drama => <DramaCard key={drama.id} drama={drama} />)
          }
        </div>

        {!isLoading && data?.data?.length === 0 && (
          <div className="w-full py-32 flex flex-col items-center justify-center text-center border border-white/5 rounded-3xl bg-white/5">
            <Filter className="w-12 h-12 text-white/20 mb-4" />
            <h3 className="text-xl font-display font-semibold mb-2">No results found</h3>
            <p className="text-white/50">Try adjusting your filters to find more dramas.</p>
          </div>
        )}

        {/* Pagination */}
        {!isLoading && totalPages > 1 && (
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
