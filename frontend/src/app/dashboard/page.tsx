"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Upload,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  ArrowRight,
} from "lucide-react";
import { listPolicies, deletePolicy } from "@/lib/api";
import { cn, formatDate } from "@/lib/utils";
import type { PolicyListItem, ProcessingStatus } from "@/lib/types";
import { STATUS_LABELS, POLICY_TYPE_COLORS } from "@/lib/types";

export default function DashboardPage() {
  const [policies, setPolicies] = useState<PolicyListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPolicies = async () => {
    try {
      const data = await listPolicies();
      setPolicies(data);
      setError(null);
    } catch (err) {
      setError("Failed to load policies. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPolicies();
    // Auto-refresh every 5 seconds if any policy is still processing
    const interval = setInterval(() => {
      fetchPolicies();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleDelete = async (id: string, filename: string) => {
    if (!confirm(`Delete "${filename}"? This cannot be undone.`)) return;
    try {
      await deletePolicy(id);
      setPolicies((prev) => prev.filter((p) => p.id !== id));
    } catch {
      alert("Failed to delete policy.");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <LayoutDashboard className="w-8 h-8 text-brand-600" />
            Your Policies
          </h1>
          <p className="mt-1 text-gray-600">
            {policies.length} {policies.length === 1 ? "policy" : "policies"} uploaded
          </p>
        </div>
        <Link
          href="/upload"
          className="flex items-center gap-2 px-5 py-2.5 bg-brand-600 text-white rounded-xl font-medium hover:bg-brand-700 transition-colors"
        >
          <Upload className="w-4 h-4" />
          Upload New
        </Link>
      </div>

      {/* Loading */}
      {loading && (
        <div className="text-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-brand-500 mx-auto mb-4" />
          <p className="text-gray-500">Loading your policies...</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 mb-6">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && policies.length === 0 && (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-200">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No policies yet</h3>
          <p className="text-gray-500 mb-6">Upload your first insurance policy to get started</p>
          <Link
            href="/upload"
            className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 text-white rounded-xl font-medium hover:bg-brand-700 transition-colors"
          >
            <Upload className="w-4 h-4" />
            Upload Policy
          </Link>
        </div>
      )}

      {/* Policy list */}
      {!loading && policies.length > 0 && (
        <div className="space-y-4">
          {policies.map((policy) => (
            <PolicyCard
              key={policy.id}
              policy={policy}
              onDelete={() => handleDelete(policy.id, policy.filename)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Policy Card ──────────────────────────────────────────── */

function PolicyCard({
  policy,
  onDelete,
}: {
  policy: PolicyListItem;
  onDelete: () => void;
}) {
  const isProcessing = !["completed", "failed"].includes(policy.processing_status);
  const isFailed = policy.processing_status === "failed";
  const isReady = policy.processing_status === "completed";

  return (
    <div
      className={cn(
        "bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4 hover:shadow-md transition-shadow",
        isProcessing && "border-brand-200 bg-brand-50/30"
      )}
    >
      {/* Icon */}
      <div
        className={cn(
          "w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0",
          isReady && "bg-green-100",
          isProcessing && "bg-brand-100",
          isFailed && "bg-red-100"
        )}
      >
        {isReady && <CheckCircle2 className="w-6 h-6 text-green-600" />}
        {isProcessing && <Loader2 className="w-6 h-6 text-brand-600 animate-spin" />}
        {isFailed && <AlertCircle className="w-6 h-6 text-red-500" />}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <h3 className="font-semibold text-gray-900 truncate">{policy.filename}</h3>
          {policy.policy_type && (
            <span
              className={cn(
                "px-2 py-0.5 text-xs font-medium rounded-full",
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
            {formatDate(policy.created_at)}
          </span>
          {policy.file_size && <span>{policy.file_size}</span>}
          {policy.page_count && <span>{policy.page_count} pages</span>}
          <span
            className={cn(
              "font-medium",
              isReady && "text-green-600",
              isProcessing && "text-brand-600",
              isFailed && "text-red-600"
            )}
          >
            {STATUS_LABELS[policy.processing_status as ProcessingStatus]}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          onClick={(e) => {
            e.preventDefault();
            onDelete();
          }}
          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
          title="Delete policy"
        >
          <Trash2 className="w-4 h-4" />
        </button>
        <Link
          href={`/policy/${policy.id}`}
          className={cn(
            "flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors",
            isReady
              ? "bg-brand-600 text-white hover:bg-brand-700"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          )}
        >
          {isReady ? "View Analysis" : "View Status"}
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
