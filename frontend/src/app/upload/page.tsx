import PolicyUpload from "@/components/PolicyUpload";
import { FileText } from "lucide-react";

export default function UploadPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="text-center mb-10">
        <div className="w-16 h-16 rounded-2xl bg-brand-100 flex items-center justify-center mx-auto mb-4">
          <FileText className="w-8 h-8 text-brand-600" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900">Upload Your Policy</h1>
        <p className="mt-3 text-gray-600 text-lg">
          Upload an insurance policy PDF and our AI will analyze it for you
        </p>
      </div>

      {/* Upload component */}
      <PolicyUpload />

      {/* Tips */}
      <div className="mt-12 max-w-2xl mx-auto">
        <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-4">Tips for best results</h3>
        <ul className="space-y-3 text-sm text-gray-600">
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 flex-shrink-0" />
            Upload the full policy document, not just the summary page
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 flex-shrink-0" />
            Text-based PDFs work best. Scanned/image PDFs may have limited results
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 flex-shrink-0" />
            Supported types: Health, Auto, Home, Life, Dental, Vision, and more
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 flex-shrink-0" />
            Processing typically takes 1-2 minutes depending on document size
          </li>
        </ul>
      </div>
    </div>
  );
}
