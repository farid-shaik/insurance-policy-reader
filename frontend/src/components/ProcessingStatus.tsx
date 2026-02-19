"use client";

import { Loader2, CheckCircle2, XCircle, Clock } from "lucide-react";
import type { ProcessingStatus as StatusType } from "@/lib/types";
import { STATUS_LABELS } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ProcessingStatusProps {
  status: StatusType;
  errorMessage?: string | null;
}

const STEPS: StatusType[] = [
  "extracting_text",
  "classifying",
  "extracting_data",
  "generating_summary",
  "creating_embeddings",
];

const STEP_LABELS: Record<string, string> = {
  extracting_text: "Extract Text",
  classifying: "Classify Type",
  extracting_data: "Extract Details",
  generating_summary: "Generate Summary",
  creating_embeddings: "Build Search Index",
};

export default function ProcessingStatus({ status, errorMessage }: ProcessingStatusProps) {
  if (status === "completed") return null;

  const currentIndex = STEPS.indexOf(status);
  const isFailed = status === "failed";

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6">
      <div className="flex items-center gap-3 mb-6">
        {isFailed ? (
          <XCircle className="w-6 h-6 text-red-500" />
        ) : (
          <Loader2 className="w-6 h-6 text-brand-500 animate-spin" />
        )}
        <div>
          <h3 className="font-semibold text-gray-900">
            {isFailed ? "Processing Failed" : "Processing Your Policy"}
          </h3>
          <p className="text-sm text-gray-500">{STATUS_LABELS[status]}</p>
        </div>
      </div>

      {/* Progress steps */}
      <div className="space-y-3">
        {STEPS.map((step, i) => {
          const isComplete = !isFailed && currentIndex > i;
          const isCurrent = step === status;
          const isPending = !isFailed && currentIndex < i;

          return (
            <div key={step} className="flex items-center gap-3">
              <div
                className={cn(
                  "w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0",
                  isComplete && "bg-green-100",
                  isCurrent && !isFailed && "bg-brand-100",
                  isCurrent && isFailed && "bg-red-100",
                  isPending && "bg-gray-100"
                )}
              >
                {isComplete && <CheckCircle2 className="w-4 h-4 text-green-600" />}
                {isCurrent && !isFailed && <Loader2 className="w-4 h-4 text-brand-600 animate-spin" />}
                {isCurrent && isFailed && <XCircle className="w-4 h-4 text-red-500" />}
                {isPending && <Clock className="w-4 h-4 text-gray-400" />}
              </div>
              <span
                className={cn(
                  "text-sm",
                  isComplete && "text-green-700",
                  isCurrent && "text-gray-900 font-medium",
                  isPending && "text-gray-400"
                )}
              >
                {STEP_LABELS[step]}
              </span>
            </div>
          );
        })}
      </div>

      {/* Error message */}
      {isFailed && errorMessage && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {errorMessage}
        </div>
      )}

      {/* Auto-refresh hint */}
      {!isFailed && (
        <p className="mt-4 text-xs text-gray-400 text-center">
          This page refreshes automatically. Processing may take 1-2 minutes.
        </p>
      )}
    </div>
  );
}
