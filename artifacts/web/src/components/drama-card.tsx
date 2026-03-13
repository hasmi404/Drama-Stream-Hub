import { Link } from "wouter";
import { Play } from "lucide-react";
import type { Drama } from "@workspace/api-client-react";
import { Badge } from "./ui-elements";

export function DramaCard({ drama }: { drama: Drama }) {
  if (!drama.id) return null;
  
  return (
    <Link href={`/drama/${drama.id}`} className="group flex flex-col gap-3">
      <div className="relative aspect-[2/3] w-full rounded-2xl overflow-hidden bg-white/5 border border-white/5">
        <img 
          src={drama.cover_url || drama.banner_url || "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80"} 
          alt={drama.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        
        {/* Gradients */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
        
        {/* Hover Play Button */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 scale-90 group-hover:scale-100">
          <div className="w-14 h-14 rounded-full bg-primary/90 backdrop-blur-sm flex items-center justify-center shadow-2xl shadow-primary/40">
            <Play className="w-6 h-6 text-white fill-white ml-1" />
          </div>
        </div>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {drama.provider_name && (
            <Badge className="bg-black/60 backdrop-blur-md border-white/10 font-medium text-[10px]">
              {drama.provider_name}
            </Badge>
          )}
        </div>
        
        {/* Bottom Info */}
        <div className="absolute bottom-3 right-3">
          {drama.total_episodes && (
            <Badge className="bg-black/80 backdrop-blur-md border-none text-white/90 text-[10px]">
              {drama.total_episodes} EPS
            </Badge>
          )}
        </div>
      </div>

      <div className="px-1">
        <h3 className="font-display font-semibold text-base line-clamp-1 group-hover:text-primary transition-colors">
          {drama.title}
        </h3>
        <p className="text-sm text-white/50 mt-0.5 line-clamp-1">
          {drama.language ? new Intl.DisplayNames(['en'], { type: 'language' }).of(drama.language) : "Unknown"} 
          {drama.status && ` • ${drama.status}`}
        </p>
      </div>
    </Link>
  );
}

export function DramaCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 animate-pulse">
      <div className="aspect-[2/3] w-full rounded-2xl bg-white/5" />
      <div className="px-1 space-y-2">
        <div className="h-5 w-3/4 rounded bg-white/5" />
        <div className="h-4 w-1/2 rounded bg-white/5" />
      </div>
    </div>
  );
}
