"use client";
import React, { useEffect, useRef, useState, useCallback } from "react";
import { Progress } from "@/components/ui/progress";
import {
  Loader2,
  Volume2,
  CheckCircle2,
  Play,
  Square,
  Headphones,
} from "lucide-react";
import { useExamStore } from "@/store";
import { useSectionTimer } from "../hooks/useSectionTimer";
import SectionTimerDisplay from "../ui/SectionTimerDisplay";
import RetryNotice from "../ui/RetryNotice";

export default function AudioToMCQ({
  name = "",
  audioSrc,
  output,
  prepSeconds = 5,
  type = "l_mc_multiple",
  options = [],
  subsection = "Listening: Multiple Choice",
  questionId,
  text,
}) {
  const setPhase = useExamStore((s) => s.setPhase);
  const setAnswerKey = useExamStore((s) => s.setAnswerKey);

  const mainSrc = audioSrc || output || "";
  const audioRef = useRef(null);
  const optionPlayersRef = useRef(new Map());

  const [status, setStatus] = useState("LOADING");
  const [prepLeft, setPrepLeft] = useState(prepSeconds);
  const [progress, setProgress] = useState(0);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [elapsed, setElapsed] = useState(0); // seconds elapsed
  const [totalDuration, setTotalDuration] = useState(0); // total seconds

  const { formattedTime, isExpired: isSectionExpired } = useSectionTimer();

  const handleCanPlay = useCallback(() => {
    if (status === "LOADING") setStatus("PREP");
  }, [status]);

  const handleAudioEnd = () => setStatus("FINISHED");

  const reloadAudio = () => {
    setStatus("LOADING");
    audioRef.current?.load();
  };

  const handleTimeUpdate = () => {
    const el = audioRef.current;
    if (el && el.duration) {
      setProgress((el.currentTime / el.duration) * 100);
      // <-- NEW: keep track of how many seconds have played
      setElapsed(el.currentTime);
    }
  };

  useEffect(() => {
    if (status !== "PREP") return;
    if (prepLeft <= 0) {
      setStatus("PLAYING");
      audioRef.current
        ?.play()
        .catch((err) => console.warn("Autoplay blocked", err));
      return;
    }
    const timer = setTimeout(() => setPrepLeft((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [prepLeft, status]);

  const handleSelection = (id) => {
    if (isSectionExpired) return;
    const isSingleSelect = [
      "highlight_correct_summary",
      "l_mc_single",
      "select_missing_word",
    ].includes(type);

    if (isSingleSelect) {
      setSelectedIds(new Set([id]));
    } else {
      const newSet = new Set(selectedIds);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      setSelectedIds(newSet);
    }
  };

  const pauseAllOptionAudios = () => {
    optionPlayersRef.current.forEach((player) => {
      try {
        player.pause();
        player.currentTime = 0;
      } catch (e) {}
    });
  };

  useEffect(() => {
    setAnswerKey("answer", Array.from(selectedIds).join(","));

    if (isSectionExpired) {
      setPhase("finished");
    } else if (status === "FINISHED" || status === "ERROR") {
      // After an audio error Next must stay usable, but "finished" would auto-submit.
      setPhase("writing");
    } else {
      setPhase("prep");
    }
  }, [selectedIds, isSectionExpired, status, setPhase, setAnswerKey]);

  // --------------------------------------------------------------
  // Helper: format time (MM:SS)
  // --------------------------------------------------------------
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4 md:space-y-6 max-w-full overflow-hidden">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b pb-3 md:pb-4 gap-3">
        <div className="flex items-center gap-2 text-sky-700">
          <Headphones className="w-5 h-5 shrink-0" />
          <h2 className="text-lg md:text-xl font-bold uppercase tracking-tight truncate">
            {name}
          </h2>
        </div>
        <SectionTimerDisplay
          formattedTime={formattedTime}
          isExpired={isSectionExpired}
        />
      </div>

      {/* AUDIO PLAYER CARD */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm flex flex-col items-center justify-center min-h-[140px] space-y-4">
        {text && <p>{text}</p>}
        {status === "LOADING" && (
          <div className="flex flex-col items-center space-y-3">
            <Loader2 className="h-8 w-8 text-sky-500 animate-spin" />
            <p className="text-gray-400 font-bold text-xs uppercase">
              Buffering...
            </p>
          </div>
        )}

        {status === "PREP" && (
          <>
            <div className="w-full max-w-xs md:max-w-md text-center space-y-3">
              <div className="flex justify-between text-[10px] md:text-xs font-black text-amber-600 uppercase">
                <span>Starting in</span>
                <span>{prepLeft}s</span>
              </div>
              <Progress
                value={(prepLeft / prepSeconds) * 100}
                className="h-2 bg-amber-50"
              />
            </div>
          </>
        )}

        {status === "PLAYING" && (
          <>
            <div className="w-full max-w-xs md:max-w-md space-y-3">
              <div className="flex justify-between items-center text-sky-600 font-bold text-[10px] md:text-xs uppercase">
                <span className="flex items-center gap-2">
                  <Volume2 className="h-4 w-4 animate-pulse" /> Audio Playing
                </span>
                {/* Updated: show elapsed time instead of % */}
                <span>{formatTime(elapsed)} / {formatTime(totalDuration)}</span>
              </div>
              <Progress value={progress} className="h-2 bg-sky-50" />
            </div>
          </>
        )}

        {status === "ERROR" && !isSectionExpired && (
          <RetryNotice
            message="The audio could not be loaded. Check your connection and reload it."
            actionLabel="Reload audio"
            onRetry={reloadAudio}
          />
        )}

        {status === "FINISHED" && (
          <div className="flex flex-col items-center space-y-2 text-green-600 animate-in fade-in zoom-in duration-300">
            <CheckCircle2 className="h-8 w-8 md:h-10 md:w-10" />
            <p className="font-black uppercase text-[10px] md:text-xs tracking-widest">
              Playback Complete
            </p>
          </div>
        )}

        <audio
          ref={audioRef}
          src={mainSrc}
          onCanPlayThrough={handleCanPlay}
          onTimeUpdate={() => {
              if (audioRef.current) {
                const current = audioRef.current.currentTime;
                const total = audioRef.current.duration || 0;
                setProgress((current / total) * 100);
                setElapsed(current);
                setTotalDuration(total);
              }
            }}
          onEnded={handleAudioEnd}
          onError={() => setStatus("ERROR")}
          onPlay={pauseAllOptionAudios}
          className="hidden"
          preload="auto"
        />
      </div>

      {/* OPTIONS */}
      <div className="grid gap-3">
        {/* HELP TEXT FOR USER EXPERIENCE */}
        {status !== "FINISHED" && status !== "ERROR" && !isSectionExpired && (
          <p className="text-[11px] text-center text-amber-600 font-bold uppercase tracking-wider animate-pulse">
            Next button will unlock after audio ends
          </p>
        )}

        {options.map((opt) => {
          const isChecked = selectedIds.has(opt.id);
          const isSingle = [
            "highlight_correct_summary",
            "l_mc_single",
            "select_missing_word",
          ].includes(type);

          return (
            <label
              key={opt.id}
              className={`group flex items-start gap-4 rounded-xl border-2 p-4 md:p-5 cursor-pointer transition-all
                ${isChecked ? "border-sky-500 bg-sky-50" : "border-gray-100 bg-white hover:border-sky-100"}`}
            >
              <div className="pt-0.5">
                <input
                  type={isSingle ? "radio" : "checkbox"}
                  checked={isChecked}
                  onChange={() => handleSelection(opt.id)}
                  className="h-5 w-5 text-sky-600"
                />
              </div>
              <p
                className={`text-sm md:text-base ${
                  isChecked ? "text-sky-900 font-semibold" : "text-gray-700 font-medium"
                }`}
              >
                {opt.option_text}
              </p>
            </label>
          );
        })}
      </div>
    </div>
  );
}