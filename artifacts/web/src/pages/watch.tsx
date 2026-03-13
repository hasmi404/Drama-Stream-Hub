import { useState, useEffect, useRef } from "react";
import { useRoute, Link, useLocation } from "wouter";
import { useGetDramaDetail, getGetDramaDetailQueryKey } from "@workspace/api-client-react";
import { usePlayer } from "@/hooks/use-player";
import { Button } from "@/components/ui-elements";
import { ArrowLeft, SkipBack, SkipForward, Play, AlertCircle, ChevronDown } from "lucide-react";

const EPISODE_STALE_MS = 45 * 60 * 1000;

export function Watch() {
  const [, params] = useRoute("/watch/:id/:ep");
  const dramaId = params?.id ? parseInt(params.id, 10) : 0;
  const epNumber = params?.ep ? parseInt(params.ep, 10) : 0;

  const [, navigate] = useLocation();
  const { data, isLoading, refetch } = useGetDramaDetail(dramaId, {
    query: {
      enabled: !!dramaId,
      queryKey: getGetDramaDetailQueryKey(dramaId),
      staleTime: EPISODE_STALE_MS,
      gcTime: EPISODE_STALE_MS + 5 * 60 * 1000,
      refetchOnWindowFocus: true,
    },
  });

  const loadedAtRef = useRef<number>(Date.now());
  useEffect(() => {
    if (data) loadedAtRef.current = Date.now();
  }, [data]);

  useEffect(() => {
    if (!dramaId) return;
    if (Date.now() - loadedAtRef.current > EPISODE_STALE_MS) refetch();
  }, [epNumber, dramaId, refetch]);

  const episodes = data?.data?.episodes || [];
  const currentEp = episodes.find(e => e.episode_index === epNumber);

  const qualities = currentEp?.qualities ?? {};
  const qualityOptions = Object.keys(qualities);
  const [selectedQuality, setSelectedQuality] = useState<string>("");

  useEffect(() => {
    if (qualityOptions.length > 0) {
      const isValid = selectedQuality && qualityOptions.includes(selectedQuality);
      if (!isValid) {
        const best = qualityOptions.includes("1080p") ? "1080p"
          : qualityOptions.includes("720p") ? "720p"
          : qualityOptions[0];
        setSelectedQuality(best);
      }
    }
  }, [epNumber, qualityOptions.join(",")]);

  const rawVideoUrl = selectedQuality
    ? (qualities[selectedQuality] ?? currentEp?.video_url)
    : currentEp?.video_url;

  // Upgrade HTTP → HTTPS to prevent mixed-content blocking on HTTPS sites
  const videoUrl = rawVideoUrl
    ? rawVideoUrl.replace(/^http:\/\//i, "https://")
    : undefined;

  const { videoRef, isPlaying, error, togglePlay } = usePlayer(videoUrl);

  const prevEp = episodes.find(e => e.episode_index === epNumber - 1);
  const nextEp = episodes.find(e => e.episode_index === epNumber + 1);

  if (isLoading) {
    return (
      <div className="w-full h-screen bg-black flex items-center justify-center text-white/50">
        Loading player...
      </div>
    );
  }

  if (!currentEp) {
    return (
      <div className="w-full h-screen bg-black flex flex-col items-center justify-center text-white gap-4">
        <AlertCircle className="w-12 h-12 text-destructive" />
        <h2 className="text-2xl font-bold">Episode not found</h2>
        <Link href={`/drama/${dramaId}`}><Button>Back to Drama</Button></Link>
      </div>
    );
  }

  const dramaTitle = data?.data?.drama?.title ?? "";
  const epTitle = currentEp.episode_name || `Episode ${epNumber}`;

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">

      {/* ── Video section ───────────────────────────────────────── */}
      <div className="relative w-full bg-black">
        {/* Always-visible top bar on mobile, hover-visible on desktop */}
        <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-3 py-3 sm:px-5 sm:py-4 bg-gradient-to-b from-black/80 to-transparent sm:opacity-0 sm:group-hover:opacity-100 sm:transition-opacity">
          <Link
            href={`/drama/${dramaId}`}
            className="flex items-center gap-2 text-white/90 hover:text-white active:scale-95 transition-all"
          >
            <div className="w-8 h-8 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center">
              <ArrowLeft className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium line-clamp-1 max-w-[180px] sm:max-w-xs hidden xs:block">{dramaTitle}</span>
          </Link>
          <div className="text-xs font-semibold px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-sm">
            Ep {epNumber}
          </div>
        </div>

        {/* Video + play overlay */}
        {!videoUrl ? (
          <div className="w-full aspect-video flex flex-col items-center justify-center gap-3 bg-black text-center px-6">
            <AlertCircle className="w-10 h-10 text-yellow-500" />
            <p className="text-white/70 text-sm">Video tidak tersedia untuk episode ini.</p>
            <p className="text-white/30 text-xs">Provider mungkin tidak menyediakan link video.</p>
          </div>
        ) : error ? (
          <div className="w-full aspect-video flex flex-col items-center justify-center gap-3 bg-black text-center px-6">
            <AlertCircle className="w-10 h-10 text-destructive" />
            <p className="text-white/70 text-sm">{error}</p>
          </div>
        ) : (
          <div className="w-full aspect-video relative bg-black group sm:group">
            <video
              ref={videoRef}
              className="w-full h-full object-contain"
              playsInline
              controls
            />
            {!isPlaying && (
              <div
                className="absolute inset-0 flex items-center justify-center cursor-pointer"
                onClick={togglePlay}
              >
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-primary/90 flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition-transform">
                  <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-white ml-1" />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Info + Controls bar ──────────────────────────────────── */}
      <div className="bg-zinc-950 border-t border-white/5 px-4 py-4 sm:px-6 sm:py-5">

        {/* Episode title & drama name */}
        <div className="mb-4">
          <h1 className="text-lg sm:text-2xl font-display font-bold leading-tight line-clamp-2">
            {epTitle}
          </h1>
          <p className="text-xs sm:text-sm text-white/50 mt-0.5 line-clamp-1">{dramaTitle}</p>
        </div>

        {/* Controls row */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          {/* Quality selector */}
          {qualityOptions.length > 1 ? (
            <div className="relative">
              <select
                value={selectedQuality}
                onChange={(e) => setSelectedQuality(e.target.value)}
                className="appearance-none bg-white/10 border border-white/10 rounded-lg pl-3 pr-8 py-2 text-sm focus:outline-none cursor-pointer"
              >
                {qualityOptions.map(q => (
                  <option key={q} value={q} className="bg-zinc-900">{q}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none text-white/50" />
            </div>
          ) : (
            <div />
          )}

          {/* Prev / Next */}
          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            <Button
              variant="outline"
              disabled={!prevEp}
              onClick={() => prevEp && navigate(`/watch/${dramaId}/${prevEp.episode_index}`)}
              className="bg-white/5 border-white/10 text-sm px-3 sm:px-4"
            >
              <SkipBack className="w-3.5 h-3.5 mr-1.5" /> Prev
            </Button>
            <Button
              variant="primary"
              disabled={!nextEp}
              onClick={() => nextEp && navigate(`/watch/${dramaId}/${nextEp.episode_index}`)}
              className="text-sm px-3 sm:px-4"
            >
              Next <SkipForward className="w-3.5 h-3.5 ml-1.5" />
            </Button>
          </div>
        </div>

      </div>

      {/* ── Episode list (mobile quick-nav) ─────────────────────── */}
      {episodes.length > 1 && (
        <div className="bg-zinc-950 border-t border-white/5 px-4 pb-6 pt-2">
          <p className="text-xs text-white/40 uppercase tracking-wide mb-3 font-semibold">
            Episodes ({episodes.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {episodes.map(ep => (
              <button
                key={ep.id}
                onClick={() => ep.episode_index !== undefined && navigate(`/watch/${dramaId}/${ep.episode_index}`)}
                className={`w-10 h-10 rounded-lg text-sm font-bold transition-all ${
                  ep.episode_index === epNumber
                    ? "bg-primary text-white"
                    : "bg-white/10 text-white/70 hover:bg-white/20"
                }`}
              >
                {ep.episode_index}
              </button>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
