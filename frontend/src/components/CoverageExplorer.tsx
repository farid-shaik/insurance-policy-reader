"use client";

import {
  Shield,
  DollarSign,
  XCircle,
  Phone,
  Star,
  Calendar,
  Hash,
  Building,
  User,
} from "lucide-react";
import type { StructuredPolicyData } from "@/lib/types";

interface CoverageExplorerProps {
  data: StructuredPolicyData | null;
}

export default function CoverageExplorer({ data }: CoverageExplorerProps) {
  if (!data || data.parse_error) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-gray-500">
        <Shield className="w-12 h-12 mx-auto mb-3 text-gray-300" />
        <p>Structured data not available.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Policy info cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <InfoCard icon={Building} label="Insurance Company" value={data.insurance_company} />
        <InfoCard icon={User} label="Policy Holder" value={data.policy_holder} />
        <InfoCard icon={Hash} label="Policy Number" value={data.policy_number} />
        <InfoCard icon={Calendar} label="Effective Date" value={data.effective_date} />
        <InfoCard icon={Calendar} label="Expiration Date" value={data.expiration_date} />
        <InfoCard icon={DollarSign} label="Premium" value={data.premium} />
        <InfoCard icon={DollarSign} label="Out-of-Pocket Max" value={data.out_of_pocket_maximum} />
      </div>

      {/* Coverage sections */}
      {data.coverage_sections && data.coverage_sections.length > 0 && (
        <SectionCard title="Coverage" icon={Shield} color="green">
          <div className="space-y-3">
            {data.coverage_sections.map((section, i) => (
              <div key={i} className="flex justify-between items-start p-3 bg-green-50 rounded-lg">
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{section.name}</p>
                  <p className="text-sm text-gray-600 mt-0.5">{section.description}</p>
                </div>
                {section.limit && (
                  <span className="ml-4 text-sm font-semibold text-green-700 bg-green-100 px-2 py-1 rounded">
                    {section.limit}
                  </span>
                )}
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Deductibles */}
      {data.deductibles && data.deductibles.length > 0 && (
        <SectionCard title="Deductibles" icon={DollarSign} color="blue">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.deductibles.map((d, i) => (
              <div key={i} className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                <span className="text-gray-700">{d.type}</span>
                <span className="font-semibold text-blue-700">{d.amount}</span>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Copays */}
      {data.copays && data.copays.length > 0 && (
        <SectionCard title="Copays" icon={DollarSign} color="purple">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.copays.map((c, i) => (
              <div key={i} className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
                <span className="text-gray-700">{c.service}</span>
                <span className="font-semibold text-purple-700">{c.amount}</span>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Exclusions */}
      {data.exclusions && data.exclusions.length > 0 && (
        <SectionCard title="What's NOT Covered" icon={XCircle} color="red">
          <ul className="space-y-2">
            {data.exclusions.map((ex, i) => (
              <li key={i} className="flex items-start gap-2 text-gray-700">
                <XCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                <span className="text-sm">{ex}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      {/* Key Benefits */}
      {data.key_benefits && data.key_benefits.length > 0 && (
        <SectionCard title="Key Benefits" icon={Star} color="amber">
          <ul className="space-y-2">
            {data.key_benefits.map((b, i) => (
              <li key={i} className="flex items-start gap-2 text-gray-700">
                <Star className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
                <span className="text-sm">{b}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      {/* Phone Numbers */}
      {data.important_phone_numbers && data.important_phone_numbers.length > 0 && (
        <SectionCard title="Important Phone Numbers" icon={Phone} color="teal">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.important_phone_numbers.map((p, i) => (
              <div key={i} className="flex justify-between items-center p-3 bg-teal-50 rounded-lg">
                <span className="text-gray-700">{p.name}</span>
                <span className="font-semibold text-teal-700">{p.number}</span>
              </div>
            ))}
          </div>
        </SectionCard>
      )}
    </div>
  );
}

/* ── Sub-components ──────────────────────────────────────── */

function InfoCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string | null | undefined;
}) {
  if (!value) return null;

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg bg-brand-50 flex items-center justify-center flex-shrink-0">
        <Icon className="w-5 h-5 text-brand-600" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 uppercase tracking-wide">{label}</p>
        <p className="text-sm font-medium text-gray-900 truncate">{value}</p>
      </div>
    </div>
  );
}

const SECTION_COLORS: Record<string, string> = {
  green: "border-green-200",
  blue: "border-blue-200",
  purple: "border-purple-200",
  red: "border-red-200",
  amber: "border-amber-200",
  teal: "border-teal-200",
};

function SectionCard({
  title,
  icon: Icon,
  color,
  children,
}: {
  title: string;
  icon: React.ElementType;
  color: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`bg-white rounded-2xl border ${SECTION_COLORS[color] || "border-gray-200"} overflow-hidden`}>
      <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
        <Icon className="w-5 h-5 text-gray-600" />
        <h3 className="font-semibold text-gray-900">{title}</h3>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}
