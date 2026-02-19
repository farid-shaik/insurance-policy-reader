"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  Shield,
  MessageSquare,
  Loader2,
  AlertCircle,
  Trash2,
  Clock,
} from "lucide-react";
import { getPolicy, deletePolicy } from "@/lib/api";
import { cn, formatDate } from "@/lib/utils";
import type { PolicyDetail } from "@/lib/types";
import { STATUS_LABELS, POLICY_TYPE_COLORS, ProcessingStatus } from "@/lib/types";
import PolicySummary from "@/components/PolicySummary";
import CoverageExplorer from "@/components/CoverageExplorer";
import AskAI from "@/components/AskAI";
import ProcessingStatusComponent from "@/components/ProcessingStatus";

type Tab = "summary" | "coverage" | "ask";

export default function PolicyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const policyId = params.id as string;

  const [policy, setPolicy] = useState<PolicyDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("summary");

  // Fetch policy data
  const fetchPolicy = async () => {
    try {
      const data = await getPolicy(policyId);
      setPolicy(data);
      setError(null);
    } catch (err: any) {
      if (err?.response?.status === 404) {
        setError("Policy not found.");
      } else {
        setError("Failed to load policy. Is the backend running?");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPolicy();
    // Auto-refresh while processing
    const interval = setInterval(() => {
      fetchPolicy();
    }, 3000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [policyId]);

  // Stop polling once completed or failed
  useEffect(() => {
    if (policy && ["completed", "failed"].includes(policy.processing_status)) {
      // Final fetch then stop
    }
  }, [policy]);

  const handleDelete = async () => {
    if (!policy || !confirm(`Delete "${policy.filename}"? This cannot be undone.`)) return;
    try {
      await deletePolicy(policyId);
      router.push("/dashboard");
    } catch {
      alert("Failed to delete policy.");
    }
  };

  const isCompleted = policy?.processing_status === "completed";

  // ── Loading state ──────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-brand-500 mx-auto mb-4" />
          <p className="text-gray-500">Loading policy details...</p>
        </div>
      </div>
    );
  }

  // ── Error state ────────────────────────────────────────────
  if (error || !policy) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">{error || "Something went wrong"}</h2>
        <Link href="/dashboard" className="text-brand-600 hover:text-brand-700 font-medium">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  // ── Main content ───────────────────────────────────────────
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Back button + header */}
      <div className="mb-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-gray-900">{policy.filename}</h1>
              {policy.policy_type && (
                <span
                  className={cn(
                    "px-3 py-1 text-sm font-medium rounded-full",
                    POLICY_TYPE_COLORS[policy.policy_type] || POLICY_TYPE_COLORS.Other
                  )}
                >
                  {policy.policy_type}
                </span>
              )}
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                Uploaded {formatDate(policy.created_at)}
              </span>
              {policy.file_size && <span>{policy.file_size}</span>}
              {policy.page_count && <span>{policy.page_count} pages</span>}
            </div>
          </div>

          <button
            onClick={handleDelete}
            className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors text-sm font-medium"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
        </div>
      </div>

      {/* Processing status (shown while processing) */}
      {!isCompleted && (
        <div className="mb-8">
          <ProcessingStatusComponent
            status={policy.processing_status as ProcessingStatus}
            errorMessage={policy.error_message}
          />
        </div>
      )}

      {/* Tabs (shown when completed) */}
      {isCompleted && (
        <>
          <div className="flex gap-1 mb-8 bg-gray-100 rounded-xl p-1 w-fit">
            <TabButton
              active={activeTab === "summary"}
              onClick={() => setActiveTab("summary")}
              icon={FileText}
              label="Summary"
            />
            <TabButton
              active={activeTab === "coverage"}
              onClick={() => setActiveTab("coverage")}
              icon={Shield}
              label="Coverage Details"
            />
            <TabButton
              active={activeTab === "ask"}
              onClick={() => setActiveTab("ask")}
              icon={MessageSquare}
              label="Ask AI"
            />
          </div>

          {/* Tab content */}
          {activeTab === "summary" && (
            <PolicySummary summary={policy.plain_english_summary} policyType={policy.policy_type} />
          )}
          {activeTab === "coverage" && <CoverageExplorer data={policy.structured_data} />}
          {activeTab === "ask" && (
            <AskAI policyId={policyId} policyType={policy.policy_type} />
          )}
        </>
      )}
    </div>
  );
}

/* ── Tab Button ───────────────────────────────────────────── */

function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all",
        active ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
      )}
    >
      <Icon className="w-4 h-4" />
      {label}
    </button>
  );
}
