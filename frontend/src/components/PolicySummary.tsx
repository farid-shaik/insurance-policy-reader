"use client";

import ReactMarkdown from "react-markdown";
import { FileText } from "lucide-react";

interface PolicySummaryProps {
  summary: string | null;
  policyType: string | null;
}

export default function PolicySummary({ summary, policyType }: PolicySummaryProps) {
  if (!summary) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-gray-500">
        <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
        <p>Summary not available yet. Please wait for processing to complete.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-brand-600 to-brand-700 px-6 py-4">
        <h2 className="text-xl font-semibold text-white flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Plain English Summary
        </h2>
        {policyType && (
          <p className="text-brand-100 text-sm mt-1">{policyType} Insurance Policy</p>
        )}
      </div>

      {/* Markdown content */}
      <div className="p-6 prose prose-sm max-w-none prose-headings:text-gray-900 prose-h2:text-lg prose-h2:font-semibold prose-h2:mt-6 prose-h2:mb-3 prose-h2:border-b prose-h2:border-gray-100 prose-h2:pb-2 prose-p:text-gray-700 prose-li:text-gray-700 prose-strong:text-gray-900 prose-ul:space-y-1">
        <ReactMarkdown>{summary}</ReactMarkdown>
      </div>
    </div>
  );
}
