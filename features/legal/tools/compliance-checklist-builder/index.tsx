"use client";

import { Alert, Card } from "@/components/ui";
import { ChecklistTool, FieldsForm, bool, defaultValues, str, type FieldDef, type Values } from "@/components/tool-kit";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { oneOf } from "../../_shared/legal-p0-1/types";
import { CATEGORIES, DEFAULT_COMPLIANCE_INPUT as D, buildComplianceChecklist, countItems, type ComplianceInput, type ComplianceRegion, type EntityType } from "./logic";

const REGIONS: readonly ComplianceRegion[] = ["india", "us", "uk", "eu", "global"];
const ENTITIES: readonly EntityType[] = ["sole", "partnership", "company"];

const fields: FieldDef[] = [
  {
    type: "select",
    key: "region",
    label: "Where is your business based?",
    default: D.region,
    options: [
      { value: "india", label: "India" },
      { value: "us", label: "United States" },
      { value: "uk", label: "United Kingdom" },
      { value: "eu", label: "European Union" },
      { value: "global", label: "Other country (general checklist)" },
    ],
  },
  {
    type: "select",
    key: "entity",
    label: "Business structure",
    default: D.entity,
    options: [
      { value: "sole", label: "Sole proprietor or freelancer" },
      { value: "partnership", label: "Partnership or LLP" },
      { value: "company", label: "Company or corporation" },
    ],
  },
  { type: "heading", key: "h-categories", label: "Which categories do you want?" },
  ...CATEGORIES.map<FieldDef>((c) => ({ type: "toggle", key: `cat_${c.value}`, label: c.label, default: D.categories.includes(c.value) })),
  { type: "heading", key: "h-traits", label: "About your business", hint: "Switch on what applies. The checklist shows only the tasks that fit." },
  { type: "toggle", key: "employees", label: "We have employees", default: D.employees },
  { type: "toggle", key: "contractors", label: "We use contractors or freelancers", default: D.contractors },
  { type: "toggle", key: "remote", label: "We have a remote team", default: D.remote },
  { type: "toggle", key: "website", label: "We have a website or app", default: D.website },
  { type: "toggle", key: "personalData", label: "We collect personal data", default: D.personalData },
  { type: "toggle", key: "ecommerce", label: "We sell to consumers online", default: D.ecommerce },
  { type: "toggle", key: "subscriptions", label: "We sell subscriptions", default: D.subscriptions, showIf: (v) => bool(v, "ecommerce") },
  { type: "toggle", key: "payments", label: "We accept card payments", default: D.payments },
  { type: "toggle", key: "children", label: "Children may use our service", default: D.children },
  { type: "toggle", key: "cloud", label: "We rely on cloud and SaaS tools", default: D.cloud },
  { type: "toggle", key: "software", label: "We build software", default: D.software },
];

const DEFAULTS = defaultValues(fields);

function toInput(v: Values): ComplianceInput {
  return {
    region: oneOf(str(v, "region"), REGIONS, "india"),
    entity: oneOf(str(v, "entity"), ENTITIES, "company"),
    categories: CATEGORIES.map((c) => c.value).filter((c) => bool(v, `cat_${c}`)),
    employees: bool(v, "employees"),
    contractors: bool(v, "contractors"),
    remote: bool(v, "remote"),
    website: bool(v, "website"),
    personalData: bool(v, "personalData"),
    ecommerce: bool(v, "ecommerce"),
    subscriptions: bool(v, "subscriptions"),
    payments: bool(v, "payments"),
    children: bool(v, "children"),
    cloud: bool(v, "cloud"),
    software: bool(v, "software"),
  };
}

export default function ComplianceChecklistBuilder() {
  const [values, setValues] = useLocalStorageState<Values>("compliance-checklist:settings", DEFAULTS);
  const v = { ...DEFAULTS, ...values };
  // Cheap to rebuild on every render, so no memoization is needed.
  const groups = buildComplianceChecklist(toInput(v));
  const total = countItems(groups);

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <FieldsForm fields={fields} values={v} onChange={(k, val) => setValues((p) => ({ ...DEFAULTS, ...p, [k]: val }))} />
      </Card>
      {groups.length === 0 ? (
        <Alert tone="info">Switch on at least one category, and at least one thing that applies to your business, to build a checklist.</Alert>
      ) : (
        <>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {total} tasks in {groups.length} groups. Tick them off as you go; your progress is saved on this device.
          </p>
          <ChecklistTool storageKey="compliance-checklist-builder" groups={groups} title="Compliance checklist" />
        </>
      )}
      <Alert tone="warning">
        This checklist is general guidance, not legal, tax or accounting advice. Thresholds, deadlines and rules change and differ by state and sector, so confirm each task with the official source or a qualified adviser.
      </Alert>
    </div>
  );
}
