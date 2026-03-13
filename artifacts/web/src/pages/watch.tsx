import { useState, useEffect, useRef } from "react";
import { useRoute, Link, useLocation } from "wouter";
import { useGetDramaDetail, getGetDramaDetailQueryKey } from "@workspace/api-client-react";
import { usePlayer } from "@/hooks/use-player";
import { Button } from "@/components/ui-elements";
import { ArrowLeft, SkipBack, SkipForward, Play, AlertCircle } from "lucide-react";

const EPISODE_STALE_MS = 45 * 60 * 1000; // 45 min — re-fetch before 1 hr signed URL expiry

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
      refetchOnWindowFocus: true, // Re-fetch if user tabs back after long absence
    },
  });

  // Track how long the episode data has been loaded; re-fetch before URL expiry
  const loadedAtRef = useRef<number>(Date.now());
  useEffect(() => {
    if (data) {
      loadedAtRef.current = Date.now();
    }
  }, [data]);

  // Re-fetch if data is older than 45 min when user switches episode
  useEffect(() => {
    if (!dramaId) return;
    const age = Date.now() - loadedAtRef.current;
    if (age > EPISODE_STALE_MS) {
      refetch();
    }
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
        const best = qualityOptions.includes("1080p") ? "1080p" :
                     qualityOptions.includes("720p") ? "720p" : qualityOptions[0];
        setSelectedQuality(best);
      }
    }
  }, [epNumber, qualityOptions.join(",")]);

  // Use selected quality URL, or fall back to the raw video_url if qualities is null
  const videoUrl = selectedQuality
    ? (qualities[selectedQuality] ?? currentEp?.video_url)
    : currentEp?.video_url;

  const { videoRef, isPlaying, error, togglePlay } = usePlayer(videoUrl);

  const prevEp = episodes.find(e => e.episode_index === epNumber - 1);
  const nextEp = episodes.find(e => e.episode_index === epNumber + 1);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      videoRef.current?.parentElement?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };
  void toggleFullscreen;

  if (isLoading) {
    return <div className="w-full h-screen bg-black flex items-center justify-center text-white/50">Loading player...</div>;
  }

  if (!currentEp) {
    return (
      <div className="w-full h-screen bg-black flex flex-col items-center justify-center text-white">
        <AlertCircle className="w-12 h-12 text-destructive mb-4" />
        <h2 className="text-2xl font-bold mb-4">Episode not found</h2>
        <Link href={`/drama/${dramaId}`}><Button>Back to Drama</Button></Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      {/* Top Nav Overlay */}
      <div className="absolute top-0 w-full p-6 z-20 bg-gradient-to-b from-black/80 to-transparent flex items-center justify-between opacity-0 hover:opacity-100 transition-opacity duration-300">
        <Link href={`/drama/${dramaId}`} className="flex items-center gap-3 text-white/80 hover:text-white">
          <ArrowLeft className="w-6 h-6" />
          <span className="font-medium">{data?.data?.drama?.title}</span>
        </Link>
        <div className="text-sm font-medium px-3 py-1 rounded-md bg-white/10 backdrop-blur-md">
          Episode {epNumber}
        </div>
      </div>

      {/* Main Player Area */}
      <div className="flex-1 flex items-center justify-center bg-black relative group">

        {error ? (
          <div className="text-center">
            <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <p className="text-lg text-white/80">{error}</p>
          </div>
        ) : (
          <div className="w-full max-w-6xl aspect-video relative bg-black shadow-2xl">
            <video
              ref={videoRef}
              className="w-full h-full object-contain"
              onClick={togglePlay}
              playsInline
              controls={true}
            />

            {!isPlaying && (
              <div
                className="absolute inset-0 flex items-center justify-center bg-black/40 cursor-pointer"
                onClick={togglePlay}
              >
                <div className="w-20 h-20 rounded-full bg-primary/90 flex items-center justify-center backdrop-blur-sm hover:scale-105 transition-transform">
                  <Play className="w-8 h-8 fill-white ml-2" />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Controls / Info Bar */}
      <div className="bg-zinc-950 border-t border-white/10 p-6 z-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">

          <div className="flex-1">
            <h1 className="text-2xl font-display font-bold mb-1">
              {currentEp.episode_name || `Episode ${epNumber}`}
            </h1>
            <p className="text-sm text-white/50">{data?.data?.drama?.title}</p>
          </div>

          <div className="flex items-center gap-4">
            {/* Quality Selector */}
            {qualityOptions.length > 1 && (
              <select
                value={selectedQuality}
                onChange={(e) => setSelectedQuality(e.target.value)}
                className="bg-white/10 border border-white/10 rounded-lg px-3 py-2 text-sm focus:ring-0 cursor-pointer outline-none"
              >
                {qualityOptions.map(q => (
                  <option key={q} value={q} className="bg-zinc-900">{q}</option>
                ))}
              </select>
            )}

            <div className="h-8 w-px bg-white/10 mx-2 hidden md:block" />

            {/* Navigation */}
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                disabled={!prevEp}
                onClick={() => prevEp && navigate(`/watch/${dramaId}/${prevEp.episode_index}`)}
                className="bg-white/5 border-white/10"
              >
                <SkipBack className="w-4 h-4 mr-2" /> Prev
              </Button>
              <Button
                variant="primary"
                disabled={!nextEp}
                onClick={() => nextEp && navigate(`/watch/${dramaId}/${nextEp.episode_index}`)}
              >
                Next <SkipForward className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
