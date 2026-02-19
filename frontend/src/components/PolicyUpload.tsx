"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import { Upload, FileText, AlertCircle, Loader2, CheckCircle2 } from "lucide-react";
import { uploadPolicy } from "@/lib/api";
import { cn } from "@/lib/utils";

const MAX_SIZE = 10 * 1024 * 1024; // 10MB

export default function PolicyUpload() {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      setError(null);
      setSuccess(null);

      const file = acceptedFiles[0];
      if (!file) return;

      // Validate
      if (!file.name.toLowerCase().endsWith(".pdf")) {
        setError("Please upload a PDF file.");
        return;
      }
      if (file.size > MAX_SIZE) {
        setError(`File is too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximum is 10MB.`);
        return;
      }

      setUploading(true);
      try {
        const result = await uploadPolicy(file);
        setSuccess(`"${result.filename}" uploaded! Redirecting to dashboard...`);
        setTimeout(() => router.push("/dashboard"), 1500);
      } catch (err: any) {
        const message =
          err?.response?.data?.detail || "Upload failed. Make sure the backend is running.";
        setError(message);
      } finally {
        setUploading(false);
      }
    },
    [router]
  );

  const { getRootProps, getInputProps, isDragActive, acceptedFiles } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
    maxSize: MAX_SIZE,
    disabled: uploading,
  });

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={cn(
          "relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200",
          isDragActive
            ? "border-brand-500 bg-brand-50 scale-[1.02]"
            : "border-gray-300 hover:border-brand-400 hover:bg-gray-50",
          uploading && "pointer-events-none opacity-60"
        )}
      >
        <input {...getInputProps()} />

        {uploading ? (
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-12 h-12 text-brand-500 animate-spin" />
            <p className="text-lg font-medium text-gray-700">Uploading your policy...</p>
            <p className="text-sm text-gray-500">This may take a moment</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-brand-100 flex items-center justify-center">
              {isDragActive ? (
                <FileText className="w-8 h-8 text-brand-600" />
              ) : (
                <Upload className="w-8 h-8 text-brand-600" />
              )}
            </div>
            <div>
              <p className="text-lg font-medium text-gray-700">
                {isDragActive ? "Drop your PDF here" : "Drag & drop your insurance policy PDF"}
              </p>
              <p className="text-sm text-gray-500 mt-1">or click to browse (PDF only, up to 10MB)</p>
            </div>
          </div>
        )}
      </div>

      {/* Status messages */}
      {error && (
        <div className="mt-4 flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {success && (
        <div className="mt-4 flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{success}</p>
        </div>
      )}
    </div>
  );
}
