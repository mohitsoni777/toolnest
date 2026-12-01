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
        <span className="px-3 py-1 text-xs font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-md border border-emerald-200 dark:border-emerald-800">
          Client-Side Security
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight mt-2 mb-4">
          ToolNest Privacy Policy
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
          At ToolNest, privacy is not an afterthought or policy fine print—it is our fundamental technical architecture.
        </p>
      </div>

      <div className="space-y-6 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed bg-white dark:bg-zinc-900 p-6 sm:p-8 rounded-2xl border border-zinc-200 dark:border-zinc-800">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <Lock className="w-5 h-5 text-emerald-500" />
          1. 100% Local Execution
        </h2>
        <p>
          All data processed using ToolNest utilities (including JSON payloads, JWT strings, cryptographic hashes, Base64 strings, and text transformations) is computed entirely inside your browser&apos;s memory via client-side JavaScript APIs.
        </p>

        <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-blue-500" />
          2. No Server Uploads or Databases
        </h2>
        <p>
          ToolNest maintains zero backend databases or server logging infrastructure for user input. Your input data is never transmitted over the internet or saved to remote disks.
        </p>

        <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-purple-500" />
          3. Local Storage Preferences
        </h2>
        <p>
          We only store non-sensitive user preferences (such as your chosen UI theme preference, light/dark mode) locally in your browser&apos;s <code className="font-mono text-xs bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">localStorage</code>.
        </p>
      </div>

    </div>
  );
}
