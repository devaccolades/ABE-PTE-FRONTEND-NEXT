"use client";
import { useCallback, useEffect, useState, useMemo } from "react";
import { Textarea } from "@/components/ui/textarea";
import { useExamStore } from "@/store";

// Hooks & UI Components
import IndividualQuestionTimer from "../ui/IndividualQuestionTimer";

const SUMMARY_SECONDS = 600;
const DEFAULT_ESSAY_SECONDS = 1200;

/**
 * Writing tasks (Summarize Written Text and Write Essay) each run on their own timer.
 * When it runs out, the task is submitted and the next task opens, like pressing Next.
 * Writing has no section timer, so no section-skip request is sent from here.
 */
export default function WriteEssay({
  name = "",
  promptText, subsection, answeringSeconds }) {
  const setPhase = useExamStore((s) => s.setPhase);
  const phase = useExamStore((s) => s.phase);
  const setAnswerKey = useExamStore((s) => s.setAnswerKey);

  const [localText, setLocalText] = useState("");
  const [isTimeUp, setIsTimeUp] = useState(false);

  const wordLimit = useMemo(() => {
    if (subsection === "summarize_written_text") return 75;
    if (subsection === "write_essay") return 300;
    return 500;
  }, [subsection]);

  const questionSeconds =
    subsection === "write_essay"
      ? Number.isFinite(answeringSeconds) && answeringSeconds > 0
        ? answeringSeconds
        : DEFAULT_ESSAY_SECONDS
      : SUMMARY_SECONDS;

  const handleTimeUp = useCallback(() => {
    setIsTimeUp(true);
    // The shell submits a finished question and opens the next one.
    setPhase("finished");
  }, [setPhase]);

  useEffect(() => {
    setPhase("prep");
  }, [setPhase]);

  // Counts like the backend: a lone punctuation mark (e.g. "word .") is not a word.
  const getWordCount = (text) =>
    text.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;

  const currentCount = getWordCount(localText);

  const handleTextChange = (e) => {
    const newText = e.target.value;
    setLocalText(newText);
    setAnswerKey("answer", newText);

    if (newText.length > 0 && phase === "prep") {
      setPhase("writing");
    } else if (newText.length === 0 && phase === "writing") {
      setPhase("prep");
    }
  };

  return (
    <div className="space-y-4 md:space-y-6 max-w-full overflow-hidden">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b pb-3 md:pb-4 gap-3">
        <h2 className="text-lg md:text-xl font-bold text-gray-800 tracking-tight uppercase">
            {name}
          </h2>
        <div className="flex flex-col items-end gap-1">
          <IndividualQuestionTimer
            durationSeconds={questionSeconds}
            onExpired={handleTimeUp}
          />
        </div>
      </div>

      <div className="rounded-lg border border-gray-200 p-4 md:p-5 bg-gray-50 text-gray-900 shadow-sm max-h-[200px] md:max-h-none overflow-y-auto">
        <RichTextDisplay htmlContent={promptText} />
      </div>

      <div className="relative">
        <Textarea
          value={localText}
          onChange={handleTextChange}
          placeholder="Write your response here..."
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          autoComplete="off"
          disabled={isTimeUp}
          rows={12}
          className="text-sm md:text-base leading-relaxed p-3 md:p-4 resize-none focus:ring-2 min-h-[300px] md:min-h-[400px] border-gray-300 transition-all focus:ring-sky-500"
        />

        {isTimeUp && (
          <div className="absolute inset-0 bg-gray-100/40 backdrop-blur-[1px] rounded-md flex items-center justify-center p-4">
            <div className="bg-white px-4 py-2 md:px-6 md:py-3 rounded-full shadow-xl border border-gray-200 font-bold text-gray-500 text-xs md:text-sm text-center">
              Time Expired - Editing Disabled
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col md:flex-row justify-between items-center gap-3 text-xs md:text-sm px-1">
        {/* Simplified Word Count Display */}
        <div className="px-4 py-2 rounded-full border border-slate-900 bg-slate-800 text-white w-full md:w-auto text-center font-medium shadow-sm">
          Word count:{" "}
          <span className="font-bold text-base ml-1">{currentCount}</span>
          <span className="opacity-70 ml-1"></span>
        </div>

        {/* Dynamic Instructional Text */}
        {!isTimeUp && phase === "prep" && (
          <span className="text-gray-500 italic font-medium text-center">
            Start typing to enable the "Next" button...
          </span>
        )}
      </div>
    </div>
  );
}

function RichTextDisplay({ htmlContent }) {
  return (
    <div
      className="prose prose-sm md:prose-base max-w-none text-gray-800 select-none"
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  );
}
