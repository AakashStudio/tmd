"use client";

import React, { useState, useRef, useEffect } from "react";
import { Play, Pause, Mic, Volume2 } from "lucide-react";

interface VoiceNotePlayerProps {
  url: string;
  durationSeconds?: number | null;
  candidateName?: string;
  className?: string;
  compact?: boolean;
}

export const VoiceNotePlayer: React.FC<VoiceNotePlayerProps> = ({
  url,
  durationSeconds,
  candidateName,
  className = "",
  compact = false,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(durationSeconds || 0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    setIsPlaying(false);
    setCurrentTime(0);

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handleLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration) && isFinite(audio.duration)) {
        setTotalDuration(Math.round(audio.duration));
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    const handleError = () => {
      console.warn("Audio element error on URL:", url);
      setIsPlaying(false);
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
    };
  }, [url]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      if (audio.ended || (audio.duration && Math.abs(audio.currentTime - audio.duration) < 0.2)) {
        audio.currentTime = 0;
      }
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch((err) => {
          console.warn("Audio play prevented:", err);
          setIsPlaying(false);
        });
    }
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${mins}:${s < 10 ? "0" : ""}${s}`;
  };

  const progressPercent = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;

  if (compact) {
    return (
      <div
        onClick={togglePlay}
        className={`group relative flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#191816]/90 hover:bg-[#22201d] backdrop-blur-md border border-[#FFC629]/40 hover:border-[#FFC629] text-[#F5F4F2] shadow-md transition-all active:scale-[0.98] cursor-pointer select-none overflow-hidden ${className}`}
      >
        <audio ref={audioRef} src={url} preload="metadata" />

        {/* Subtle background progress fill when playing */}
        {isPlaying && (
          <div
            className="absolute inset-0 bg-gradient-to-r from-amber-500/20 to-transparent pointer-events-none transition-all duration-150"
            style={{ width: `${progressPercent}%` }}
          />
        )}

        <div className="flex items-center gap-2 z-10 min-w-0">
          <div className="w-6 h-6 rounded-md bg-[#FFC629] text-[#121110] flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition">
            {isPlaying ? (
              <Pause className="w-3 h-3 fill-[#121110]" />
            ) : (
              <Play className="w-3 h-3 fill-[#121110] ml-0.5" />
            )}
          </div>

          <span className="text-[11px] font-bold tracking-tight text-[#F5F4F2] whitespace-nowrap truncate flex items-center gap-1">
            <span className="truncate">{isPlaying ? "Playing Voice" : candidateName ? `${candidateName}'s Voice` : "Voice Note"}</span>
            <Mic className="w-2.5 h-2.5 text-[#FFC629] shrink-0" />
          </span>
        </div>

        {/* Right side: Equalizer wave + Time */}
        <div className="flex items-center gap-1.5 z-10 shrink-0 ml-1">
          {isPlaying ? (
            <div className="flex items-center gap-0.5 h-3 px-0.5">
              <span className="w-0.5 h-2.5 bg-[#FFC629] rounded-sm animate-pulse" />
              <span className="w-0.5 h-3.5 bg-[#FFC629] rounded-sm animate-bounce" />
              <span className="w-0.5 h-2 bg-[#FFC629] rounded-sm animate-pulse" />
            </div>
          ) : (
            <div className="flex items-center gap-0.5 opacity-60">
              <span className="w-0.5 h-2 bg-[#959088] rounded-sm" />
              <span className="w-0.5 h-3 bg-[#A8A39B] rounded-sm" />
              <span className="w-0.5 h-2 bg-[#959088] rounded-sm" />
            </div>
          )}

          <span className="text-[10px] font-mono font-semibold text-[#FFC629] bg-amber-400/10 px-1.5 py-0.5 rounded border border-amber-400/20">
            {totalDuration > 0
              ? `${formatSeconds(isPlaying ? currentTime : 0)} / ${formatSeconds(totalDuration)}`
              : "Voice"}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`p-4 rounded-xl bg-[#22201d] border border-[#FFC629]/30 shadow-md select-none ${className}`}
    >
      <audio ref={audioRef} src={url} preload="metadata" />
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-[#FFC629]">
            <Mic className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-bold text-[#F5F4F2] block leading-tight">
              {candidateName ? `${candidateName}'s Voice Note` : "Voice Note"}
            </span>
            <span className="text-[10px] text-[#FFC629]/85 font-medium">Audio Bio • Real Voice Intro</span>
          </div>
        </div>

        <span className="text-[11px] font-mono font-bold text-[#FFC629]">
          {formatSeconds(currentTime)} / {formatSeconds(totalDuration || 15)}
        </span>
      </div>

      {/* Progress & Waveform Slider */}
      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={togglePlay}
          className="w-10 h-10 rounded-full bg-[#FFC629] hover:bg-[#ffcf47] text-[#121110] flex items-center justify-center shrink-0 shadow-sm active:scale-95 transition cursor-pointer"
          aria-label={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? <Pause className="w-4 h-4 fill-[#121110]" /> : <Play className="w-4 h-4 fill-[#121110] ml-0.5" />}
        </button>

        {/* Progress Bar / Waveform track */}
        <div
          onClick={(e) => {
            const audio = audioRef.current;
            if (!audio || !totalDuration) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const clickPos = (e.clientX - rect.left) / rect.width;
            audio.currentTime = clickPos * totalDuration;
          }}
          className="flex-1 h-2 bg-[#141311] border border-[#2e2c28] rounded-sm overflow-hidden relative cursor-pointer"
        >
          <div
            className="h-full bg-[#FFC629] transition-all duration-100"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <Volume2 className="w-4 h-4 text-[#959088] shrink-0" />
      </div>
    </div>
  );
};
