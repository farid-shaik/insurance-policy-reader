/**
 * API Client
 * ──────────
 * Centralized HTTP client for communicating with the FastAPI backend.
 * Uses the Next.js rewrites proxy (/api/* → localhost:8000/api/*).
 */

import axios from "axios";
import type { PolicyListItem, PolicyDetail, UploadResponse, AskResponse } from "./types";

const api = axios.create({
  baseURL: "/api",
  timeout: 120_000, // 2 minutes — LLM processing can be slow
});

// ── Policies ─────────────────────────────────────────────────

export async function uploadPolicy(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const { data } = await api.post<UploadResponse>("/policies/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function listPolicies(): Promise<PolicyListItem[]> {
  const { data } = await api.get<PolicyListItem[]>("/policies/");
  return data;
}

export async function getPolicy(id: string): Promise<PolicyDetail> {
  const { data } = await api.get<PolicyDetail>(`/policies/${id}`);
  return data;
}

export async function deletePolicy(id: string): Promise<void> {
  await api.delete(`/policies/${id}`);
}

export async function askQuestion(policyId: string, question: string): Promise<AskResponse> {
  const { data } = await api.post<AskResponse>(`/policies/${policyId}/ask`, { question });
  return data;
}

export async function healthCheck(): Promise<boolean> {
  try {
    await api.get("/health");
    return true;
  } catch {
    return false;
  }
}
