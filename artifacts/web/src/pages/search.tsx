import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { DramaCard, DramaCardSkeleton } from "@/components/drama-card";
import { useSearchDramas } from "@workspace/api-client-react";
import { Input } from "@/components/ui-elements";
import { Search as SearchIcon, Loader2 } from "lucide-react";
import { useLocation } from "wouter";

// Simple debounce hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

export function Search() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 500);
  
  const { data, isLoading } = useSearchDramas(
    { q: debouncedQuery, per_page: 24 },
    { query: { enabled: debouncedQuery.length > 1 } }
  );

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
        
        <div className="max-w-3xl mx-auto mb-16 text-center">
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-8">What do you want to watch?</h1>
          <div className="relative">
            <SearchIcon className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-white/40" />
            <Input 
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, keyword, or actor..."
              className="h-16 pl-14 pr-4 rounded-2xl text-lg bg-white/5 border-white/10 focus:bg-white/10 shadow-2xl"
            />
            {isLoading && query.length > 1 && (
              <Loader2 className="absolute right-5 top-1/2 -translate-y-1/2 w-5 h-5 text-primary animate-spin" />
            )}
          </div>
        </div>

        {debouncedQuery.length <= 1 ? (
          <div className="py-20 text-center text-white/40 flex flex-col items-center">
            <SearchIcon className="w-16 h-16 mb-4 opacity-20" />
            <p className="text-lg">Type at least 2 characters to start searching</p>
          </div>
        ) : (
          <div>
            <h2 className="text-xl font-medium mb-6 text-white/80">
              Results for "{debouncedQuery}"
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
              </div>
            )}
          </div>
        )}

      </div>
    </Layout>
  );
}
