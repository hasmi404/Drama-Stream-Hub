import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";

export function usePlayer(url: string | undefined) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !url) return;

    let hls: Hls | null = null;
    let destroyed = false;
    setError(null);
    setIsPlaying(false);

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => setIsPlaying(false);
    const handleTimeUpdate = () => setProgress(video.currentTime);
    const handleLoadedMetadata = () => setDuration(video.duration);
    const handleError = () => {
      if (!destroyed) setError("Failed to load video stream.");
    };

    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);
    video.addEventListener("ended", handleEnded);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("error", handleError);

    // Safe play — swallows AbortError that fires on navigation / cleanup
    const safePlay = () => {
      if (destroyed) return;
      const p = video.play();
      if (p !== undefined) {
        p.catch((err: Error) => {
          if (err.name !== "AbortError" && !destroyed) {
            setError("Playback failed. Tap play to try again.");
          }
        });
      }
    };

    if (url.includes(".m3u8") && Hls.isSupported()) {
      hls = new Hls({ maxMaxBufferLength: 30 });
      hls.loadSource(url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (!destroyed) safePlay();
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal && !destroyed) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls?.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls?.recoverMediaError();
              break;
            default:
              hls?.destroy();
              setError("Fatal streaming error occurred.");
              break;
          }
        }
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Native HLS support (Safari)
      video.src = url;
      video.load();
      video.addEventListener("canplay", safePlay, { once: true });
    } else {
      // Standard MP4 — wait for canplay before attempting autoplay
      video.src = url;
      video.load();
      video.addEventListener("canplay", safePlay, { once: true });
    }

    return () => {
      destroyed = true;
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("ended", handleEnded);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("error", handleError);
      // Pause before teardown to cancel any in-flight play() promise
      try { video.pause(); } catch { /* ignore */ }
      video.removeAttribute("src");
      video.load();
      if (hls) {
        hls.destroy();
        hls = null;
      }
    };
  }, [url]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      const p = video.play();
      if (p !== undefined) {
        p.catch((err: Error) => {
          if (err.name !== "AbortError") {
            setError("Playback failed. Tap play to try again.");
          }
        });
      }
    } else {
      video.pause();
    }
  };

  const seek = (time: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
    }
  };

  return { videoRef, isPlaying, progress, duration, error, togglePlay, seek };
}
