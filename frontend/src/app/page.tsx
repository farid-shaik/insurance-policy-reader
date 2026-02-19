import Link from "next/link";
import {
  Upload,
  Brain,
  MessageSquare,
  Shield,
  ChevronRight,
  Zap,
  Lock,
  DollarSign,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="relative">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-brand-50 via-white to-purple-50" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand-200/30 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-200/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-brand-100 text-brand-700 rounded-full text-sm font-medium mb-8">
              <Zap className="w-4 h-4" />
              100% Free & Open Source
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 tracking-tight">
              Understand Your{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-purple-600">
                Insurance Policy
              </span>{" "}
              in Plain English
            </h1>

            <p className="mt-6 text-lg sm:text-xl text-gray-600 leading-relaxed">
              Upload your insurance policy PDF and let AI break it down into simple,
              easy-to-understand language. No more confusing jargon — just clear answers about your
              coverage.
            </p>

            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/upload"
                className="flex items-center gap-2 px-8 py-4 bg-brand-600 text-white rounded-xl font-semibold text-lg hover:bg-brand-700 transition-all hover:shadow-lg hover:shadow-brand-500/25"
              >
                <Upload className="w-5 h-5" />
                Upload Your Policy
                <ChevronRight className="w-5 h-5" />
              </Link>
              <Link
                href="/dashboard"
                className="flex items-center gap-2 px-8 py-4 bg-white text-gray-700 rounded-xl font-semibold text-lg border border-gray-200 hover:bg-gray-50 transition-all"
              >
                View Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-gray-900">How It Works</h2>
          <p className="mt-3 text-gray-600 text-lg">Three simple steps to understand your insurance</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <StepCard
            step={1}
            icon={Upload}
            title="Upload Your PDF"
            description="Drag and drop your insurance policy PDF. We support health, auto, home, life, and more."
          />
          <StepCard
            step={2}
            icon={Brain}
            title="AI Analyzes It"
            description="Our AI reads every page, extracts key details, and generates a plain-English summary."
          />
          <StepCard
            step={3}
            icon={MessageSquare}
            title="Ask Questions"
            description="Chat with AI about your specific coverage. Get instant answers about deductibles, copays, and exclusions."
          />
        </div>
      </section>

      {/* Features */}
      <section className="bg-white border-y border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900">Why PolicyReader?</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <FeatureCard
              icon={DollarSign}
              title="Completely Free"
              description="Uses Groq's free API tier and local open-source models. No hidden costs."
            />
            <FeatureCard
              icon={Lock}
              title="Privacy First"
              description="Your documents are processed on your own machine. Nothing leaves your control."
            />
            <FeatureCard
              icon={Brain}
              title="AI-Powered"
              description="Llama 3.1 understands complex insurance language and explains it simply."
            />
            <FeatureCard
              icon={Shield}
              title="All Policy Types"
              description="Health, auto, home, life, dental, vision, and more — we handle them all."
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
        <div className="max-w-2xl mx-auto bg-gradient-to-r from-brand-600 to-purple-600 rounded-3xl p-12 text-white">
          <h2 className="text-3xl font-bold">Ready to understand your policy?</h2>
          <p className="mt-4 text-brand-100 text-lg">
            Upload your first policy in seconds. It&apos;s free and always will be.
          </p>
          <Link
            href="/upload"
            className="inline-flex items-center gap-2 mt-8 px-8 py-4 bg-white text-brand-700 rounded-xl font-semibold text-lg hover:bg-brand-50 transition-all"
          >
            <Upload className="w-5 h-5" />
            Get Started Now
          </Link>
        </div>
      </section>
    </div>
  );
}

/* ── Sub-components ──────────────────────────────────────── */

function StepCard({
  step,
  icon: Icon,
  title,
  description,
}: {
  step: number;
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <div className="relative bg-white rounded-2xl border border-gray-200 p-8 text-center hover:shadow-lg transition-shadow">
      <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center text-sm font-bold">
        {step}
      </div>
      <div className="w-14 h-14 rounded-xl bg-brand-50 flex items-center justify-center mx-auto mb-4 mt-2">
        <Icon className="w-7 h-7 text-brand-600" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 text-sm leading-relaxed">{description}</p>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <div className="p-6 rounded-2xl bg-gray-50 hover:bg-brand-50 transition-colors">
      <Icon className="w-8 h-8 text-brand-600 mb-3" />
      <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
      <p className="text-sm text-gray-600">{description}</p>
    </div>
  );
}
