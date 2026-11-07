"use client";

import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, Field, Input, Select } from "@/components/ui";
import { todayISO } from "@/components/tool-kit";
import { useAfterMount } from "@/hooks/useClient";
import { CURRENCIES, formatCurrency } from "@/lib/format";
import { isMonthKey, shiftMonthKey } from "./ledger";

/** Today's date as yyyy-mm-dd; "" during server rendering and the first client render. */
export function useToday(): string {
  const [today, setToday] = useState("");
  useAfterMount(() => setToday(todayISO()));
  return today;
}

/** Money formatter: whole numbers without decimals, otherwise two decimals. */
export function moneyFormatter(currency: string): (n: number) => string {
  return (n) => formatCurrency(n, currency, { decimals: Math.abs(n - Math.round(n)) < 0.005 ? 0 : 2 });
}

export function CurrencyPicker({ value, onChange, className }: { value: string; onChange: (code: string) => void; className?: string }) {
  return (
    <Field label="Currency" className={className}>
      <Select value={value} onChange={onChange} options={CURRENCIES.map((c) => ({ value: c.code, label: c.label }))} />
    </Field>
  );
}

/** Previous / next buttons around a native month picker. */
export function MonthStepper({ value, onChange, label = "Month" }: { value: string; onChange: (month: string) => void; label?: ReactNode }) {
  const valid = isMonthKey(value);
  return (
    <Field label={label}>
      <div className="flex items-center gap-1.5">
        <Button variant="outline" size="md" aria-label="Previous month" icon={<ChevronLeft />} disabled={!valid} onClick={() => onChange(shiftMonthKey(value, -1))} />
        <Input type="month" aria-label={typeof label === "string" ? label : "Month"} value={valid ? value : ""} onChange={(e) => onChange(e.target.value)} className="min-w-0 flex-1" />
        <Button variant="outline" size="md" aria-label="Next month" icon={<ChevronRight />} disabled={!valid} onClick={() => onChange(shiftMonthKey(value, 1))} />
      </div>
    </Field>
  );
}
