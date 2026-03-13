import { useRoute, Link } from "wouter";
import { Layout } from "@/components/layout";
import { useGetDramaDetail, getGetDramaDetailQueryKey } from "@workspace/api-client-react";
import { Button, Badge } from "@/components/ui-elements";
import { Play, Calendar, Globe, MonitorPlay, ArrowLeft } from "lucide-react";
import { format } from "date-fns";

export function DramaDetail() {
  const [, params] = useRoute("/drama/:id");
  const id = params?.id ? parseInt(params.id, 10) : 0;
  
  const { data, isLoading, error } = useGetDramaDetail(id, {
    query: { enabled: !!id, queryKey: getGetDramaDetailQueryKey(id) }
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="w-full h-screen animate-pulse bg-white/5" />
      </Layout>
    );
  }

  if (error || !data?.data?.drama) {
    return (
      <Layout>
        <div className="py-32 text-center">
          <h2 className="text-2xl font-bold">Drama not found</h2>
          <Link href="/"><Button className="mt-4">Go Home</Button></Link>
        </div>
      </Layout>
    );
  }

  const { drama, tags, episodes } = data.data;

  return (
    <Layout>
      {/* Banner Header */}
      <div className="relative w-full h-[60vh] min-h-[400px]">
        <div className="absolute inset-0">
          <img 
            src={drama.banner_url || drama.cover_url || "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1920&q=80"}
            alt="Banner"
            className="w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
        </div>

        <div className="absolute inset-0 flex items-end pb-12">
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">
            <Link href="/browse" className="inline-flex items-center text-sm font-medium text-white/50 hover:text-white mb-6 transition-colors">
              <ArrowLeft className="w-4 h-4 mr-2" /> Back to browse
            </Link>

            <div className="flex flex-col md:flex-row gap-8 items-end">
              {/* Cover Image */}
              <div className="w-40 md:w-56 shrink-0 rounded-2xl overflow-hidden shadow-2xl shadow-black border border-white/10 hidden md:block">
                <img 
                  src={drama.cover_url || "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80"}
                  alt={drama.title}
                  className="w-full aspect-[2/3] object-cover"
                />
              </div>

              {/* Info */}
              <div className="flex-1 pb-4">
                <div className="flex flex-wrap gap-2 mb-4">
                  {drama.provider_name && (
                    <Badge variant="primary">{drama.provider_name}</Badge>
                  )}
                  {drama.status && (
                    <Badge variant="outline" className="bg-white/5">{drama.status}</Badge>
                  )}
                </div>

                <h1 className="text-4xl md:text-6xl font-display font-bold text-white mb-4 leading-tight">
                  {drama.title}
                </h1>
                
                <div className="flex flex-wrap items-center gap-6 text-sm text-white/60 mb-6">
                  {drama.total_episodes && (
                    <span className="flex items-center gap-1.5"><MonitorPlay className="w-4 h-4" /> {drama.total_episodes} Episodes</span>
                  )}
                  {drama.language && (
                    <span className="flex items-center gap-1.5"><Globe className="w-4 h-4" /> {new Intl.DisplayNames(['en'], { type: 'language' }).of(drama.language)}</span>
                  )}
                  {drama.created_at && (
                    <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" /> {format(new Date(drama.created_at), 'MMM yyyy')}</span>
                  )}
                </div>

                {episodes && episodes.length > 0 && (
                  <Link href={`/watch/${drama.id}/${episodes[0].episode_index}`}>
                    <Button size="lg" className="rounded-full px-8 shadow-primary/30">
                      <Play className="w-5 h-5 mr-2 fill-current" />
                      Watch Episode 1
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-12">
          <section>
            <h2 className="text-2xl font-display font-bold mb-4">Synopsis</h2>
            <p className="text-lg text-white/70 leading-relaxed whitespace-pre-wrap">
              {drama.description || "No description available for this drama."}
            </p>
          </section>

          <section>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-display font-bold">Episodes</h2>
              <span className="text-white/50">{episodes?.length || 0} available</span>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {episodes?.map((ep) => (
                <Link 
                  key={ep.id}
                  href={`/watch/${drama.id}/${ep.episode_index}`}
                  className="flex items-center justify-between p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-lg bg-black/40 flex items-center justify-center font-display font-bold text-lg text-white/80 group-hover:text-primary transition-colors">
                      {ep.episode_index}
                    </div>
                    <div>
                      <h4 className="font-medium text-white/90 line-clamp-1">{ep.episode_name || `Episode ${ep.episode_index}`}</h4>
                      <div className="text-xs text-white/40 mt-1 flex gap-2">
                        {ep.qualities && Object.keys(ep.qualities).map(q => (
                          <span key={q} className="bg-white/10 px-1.5 py-0.5 rounded text-[10px] uppercase">{q}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <Play className="w-5 h-5 text-white/20 group-hover:text-primary transition-colors" />
                </Link>
              ))}
            </div>
            
            {episodes?.length === 0 && (
              <div className="py-12 text-center text-white/40 border border-white/5 rounded-2xl bg-white/5">
                No episodes available yet.
              </div>
            )}
          </section>
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          <div className="p-6 rounded-2xl bg-white/5 border border-white/5">
            <h3 className="font-display font-bold text-lg mb-4">Genres & Tags</h3>
            <div className="flex flex-wrap gap-2">
              {tags?.map(t => (
                <Link key={t.id} href={`/browse?tag=${t.slug}`}>
                  <Badge variant="secondary" className="bg-white/10 hover:bg-white/20 cursor-pointer text-sm py-1.5">
                    {t.name}
                  </Badge>
                </Link>
              ))}
              {(!tags || tags.length === 0) && <span className="text-white/40">None specified</span>}
            </div>
          </div>
          
          <div className="p-6 rounded-2xl bg-white/5 border border-white/5">
            <h3 className="font-display font-bold text-lg mb-4">Details</h3>
            <dl className="space-y-4 text-sm">
              <div className="flex justify-between border-b border-white/5 pb-2">
                <dt className="text-white/50">Provider</dt>
                <dd className="font-medium">{drama.provider_name || '-'}</dd>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-2">
                <dt className="text-white/50">Status</dt>
                <dd className="font-medium">{drama.status || '-'}</dd>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-2">
                <dt className="text-white/50">Added</dt>
                <dd className="font-medium">{drama.created_at ? format(new Date(drama.created_at), 'MMM d, yyyy') : '-'}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </Layout>
  );
}
