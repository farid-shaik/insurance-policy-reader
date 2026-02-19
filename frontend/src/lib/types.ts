/**
 * TypeScript types matching the backend Pydantic schemas.
 */

export interface PolicyListItem {
  id: string;
  filename: string;
  policy_type: string | null;
  processing_status: ProcessingStatus;
  file_size: string | null;
  page_count: string | null;
  created_at: string;
  updated_at: string;
}

export interface PolicyDetail extends PolicyListItem {
  raw_text: string | null;
  structured_data: StructuredPolicyData | null;
  plain_english_summary: string | null;
  error_message: string | null;
}

export interface StructuredPolicyData {
  policy_type?: string;
  policy_holder?: string;
  insurance_company?: string;
  policy_number?: string;
  effective_date?: string;
  expiration_date?: string;
  coverage_sections?: CoverageSection[];
  exclusions?: string[];
  deductibles?: Deductible[];
  copays?: Copay[];
  out_of_pocket_maximum?: string;
  premium?: string;
  key_benefits?: string[];
  important_phone_numbers?: PhoneNumber[];
  // Fallback for parse errors
  raw_response?: string;
  parse_error?: boolean;
}

export interface CoverageSection {
  name: string;
  description: string;
  limit: string | null;
}

export interface Deductible {
  type: string;
  amount: string;
}

export interface Copay {
  service: string;
  amount: string;
}

export interface PhoneNumber {
  name: string;
  number: string;
}

export interface UploadResponse {
  id: string;
  filename: string;
  processing_status: string;
  message: string;
}

export interface AskResponse {
  question: string;
  answer: string;
  sources: string[];
}

export type ProcessingStatus =
  | "pending"
  | "extracting_text"
  | "classifying"
  | "extracting_data"
  | "generating_summary"
  | "creating_embeddings"
  | "completed"
  | "failed";

/** Human-friendly labels for processing statuses */
export const STATUS_LABELS: Record<ProcessingStatus, string> = {
  pending: "Waiting to start...",
  extracting_text: "Reading PDF...",
  classifying: "Identifying policy type...",
  extracting_data: "Extracting key details...",
  generating_summary: "Writing summary...",
  creating_embeddings: "Building search index...",
  completed: "Ready",
  failed: "Processing failed",
};

/** Policy type display config */
export const POLICY_TYPE_COLORS: Record<string, string> = {
  Health: "bg-green-100 text-green-800",
  Auto: "bg-blue-100 text-blue-800",
  Home: "bg-amber-100 text-amber-800",
  Life: "bg-purple-100 text-purple-800",
  Dental: "bg-teal-100 text-teal-800",
  Vision: "bg-indigo-100 text-indigo-800",
  Disability: "bg-rose-100 text-rose-800",
  Travel: "bg-cyan-100 text-cyan-800",
  Pet: "bg-orange-100 text-orange-800",
  Renters: "bg-yellow-100 text-yellow-800",
  Other: "bg-gray-100 text-gray-800",
};
