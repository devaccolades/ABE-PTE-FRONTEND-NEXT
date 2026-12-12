"use client";

// Developer tool: wipes every saved exam key in this browser and reloads, which throws away
// the candidate's place in the exam. Students must never see it, so it only renders when the
// build sets NEXT_PUBLIC_SHOW_CLEAR_EXAM=true (for example in a developer's .env.local).
const SHOW_CLEAR_EXAM = process.env.NEXT_PUBLIC_SHOW_CLEAR_EXAM === "true";

export default function ClearExamButton() {
  if (!SHOW_CLEAR_EXAM) return null;

  const onReset = () => {
    localStorage.clear();
    window.location.reload();
  };

  return (
    <button
      className="fixed bottom-10 right-12 bg-[#f0f9ff] text-[#0084d1] py-2 px-4 rounded-full cursor-pointer shadow-md"
      onClick={onReset}
    >
      Clear Exam
    </button>
  );
}
