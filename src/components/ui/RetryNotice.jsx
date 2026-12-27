"use client";
import { useEffect, useRef } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * @description Tells the candidate that something failed to load and lets them try again.
 * @param {{ message: string, actionLabel?: string, onRetry: () => void, disabled?: boolean }} props
 * @returns {JSX.Element}
 */
export default function RetryNotice({
  message,
  actionLabel = "Try again",
  onRetry,
  disabled = false,
}) {
  const noticeRef = useRef(null);

  // It can appear below the fold, for example when a section timer runs out.
  useEffect(() => {
    noticeRef.current?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <div
      ref={noticeRef}
      role="alert"
      className="flex w-full flex-col items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="flex items-start gap-2 font-medium">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        {message}
      </p>
      <Button
        type="button"
        variant="outline"
        onClick={onRetry}
        disabled={disabled}
        className="shrink-0"
      >
        {actionLabel}
      </Button>
    </div>
  );
}
