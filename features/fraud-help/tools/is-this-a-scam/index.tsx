"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, PhoneCall } from "lucide-react";
import { Alert, Badge, Button, Card, Checkbox, Field, SectionTitle, Select } from "@/components/ui";
import { SCAMS, assess, type Risk } from "./logic";

const RISK: Record<Risk, { tone: "info" | "warning" | "error" | "success"; title: string; body: string }> = {
  none: { tone: "info", title: "Tick the signs that match", body: "Even with no red flags, verify the person or company with the official links below before you pay." },
  caution: { tone: "warning", title: "Be careful", body: "One warning sign. Verify with the official links before you share details or pay anything." },
  likely: { tone: "error", title: "This looks like a scam", body: "Several warning signs together are a common scam pattern. Stop, do not pay, and verify independently." },
  scam: { tone: "error", title: "Very likely a scam — stop now", body: "At least one sign you ticked is almost never seen in genuine offers. Do not pay, do not share OTPs, and report it." },
};

export default function IsThisAScam() {
  const [typeId, setTypeId] = useState(SCAMS[0].id);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const type = SCAMS.find((s) => s.id === typeId) ?? SCAMS[0];
  const { risk, count } = assess(type, ticked);
  const r = RISK[risk];

  const toggle = (id: string, on: boolean) =>
    setTicked((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <Field label="What kind of offer, call or message is it?" htmlFor="scam-type">
          <Select
            id="scam-type"
            value={typeId}
            onChange={(v) => {
              setTypeId(v);
              setTicked(new Set());
            }}
            options={SCAMS.map((s) => ({ value: s.id, label: s.name }))}
          />
        </Field>
      </Card>

      <Card>
        <SectionTitle aside={<Badge tone={count ? "amber" : "neutral"}>{count} ticked</Badge>}>Which of these are true?</SectionTitle>
        <ul className="flex flex-col gap-2.5">
          {type.flags.map((f) => (
            <li key={f.id} className="flex items-start gap-2">
              <Checkbox checked={ticked.has(f.id)} onChange={(on) => toggle(f.id, on)} label={<span className="text-sm leading-snug">{f.text}</span>} />
            </li>
          ))}
        </ul>
        {count > 0 && (
          <Button variant="ghost" size="sm" className="mt-3" onClick={() => setTicked(new Set())}>
            Clear ticks
          </Button>
        )}
      </Card>

      <Alert tone={r.tone} title={r.title}>
        {r.body}
        <p className="mt-2 font-medium">{type.truth}</p>
      </Alert>

      <Card>
        <SectionTitle>Verify on official sites</SectionTitle>
        <ul className="flex flex-col gap-3">
          {type.verify.map((l) => (
            <li key={l.label} className="text-sm">
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline dark:text-blue-400">
                {l.label}
                <ExternalLink className="size-3.5" aria-hidden />
              </a>
              <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">{l.how}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <div className="flex items-start gap-3">
          <PhoneCall className="mt-0.5 size-5 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden />
          <div className="text-sm">
            <p className="font-medium text-zinc-900 dark:text-zinc-100">Already paid?</p>
            <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">
              Call <strong>1930</strong> right away or report at cybercrime.gov.in, then make your step-by-step plan with the{" "}
              <Link href="/fraud-help/cyber-fraud-money-back" className="text-blue-600 hover:underline dark:text-blue-400">
                Cyber Fraud Money-Back Plan
              </Link>
              .
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
