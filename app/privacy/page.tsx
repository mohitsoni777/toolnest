import type { Metadata } from "next";
import { ShieldCheck, Lock, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Read how ToolNest handles browser processing, user input and local storage preferences.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      
      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight mt-2 mb-4">
          ToolNest Privacy Policy
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Tool input, local preferences and information collected when you visit a page are handled separately.
        </p>
      </div>

      <div className="space-y-6 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed bg-white dark:bg-zinc-900 p-6 sm:p-8 rounded-2xl border border-zinc-200 dark:border-zinc-800">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <Lock className="w-5 h-5 text-emerald-500" />
          Input processed in your browser
        </h2>
        <p>
          Tools marked “Runs in your browser” process the text, files or numbers you enter on your device. For example, merging PDFs and formatting JSON take place in your browser.
        </p>

        <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-blue-500" />
          Tools that use a conversion server
        </h2>
        <p>
          When the Publisher converter is available and you choose Convert, it uploads the selected .pub files to a conversion server to produce PowerPoint or PDF files.
        </p>

        <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-purple-500" />
          Data saved on your device
        </h2>
        <p>
          Your browser can remember your theme, favorites, recently opened tools and, for tools that support it, inputs or drafts. Clearing this site’s data in your browser removes those local records.
        </p>

        <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">Site analytics and advertising</h2>
        <p>
          ToolNest uses Vercel Web Analytics to measure page visits and loads Google AdSense for advertising. Google may receive the page URL and your IP address and may use cookies when providing its services.
          {" "}<a className="underline" href="https://vercel.com/docs/analytics/privacy-policy">Vercel Web Analytics privacy information</a>
          {" · "}<a className="underline" href="https://policies.google.com/technologies/partner-sites">How Google uses data on partner sites</a>
        </p>
      </div>

    </div>
  );
}
