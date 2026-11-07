import { DEFAULT_COMPLIANCE_INPUT, buildComplianceChecklist, type ComplianceRegion } from "../compliance-checklist-builder/logic";

export interface ChecklistGroupDef {
  title: string;
  items: string[];
}

export interface WorkspaceChecklist {
  id: string;
  title: string;
  description: string;
  groups: ChecklistGroupDef[];
}

export function complianceRegion(jurisdiction: string): ComplianceRegion {
  if (jurisdiction === "india") return "india";
  if (jurisdiction.startsWith("us-")) return "us";
  if (jurisdiction === "uk-england") return "uk";
  return "global";
}

const STATIC: WorkspaceChecklist[] = [
  {
    id: "contract-review",
    title: "Contract review",
    description: "Check a contract before you sign it.",
    groups: [
      {
        title: "Parties and authority",
        items: [
          "Legal names, addresses and registration numbers of every party are correct",
          "The person signing has authority to bind their company",
          "You have checked that the other party exists and is in good standing",
        ],
      },
      {
        title: "Scope and money",
        items: [
          "Scope, deliverables and timelines are specific and measurable",
          "Price, taxes, invoicing and payment dates are clear",
          "Late payment, expenses and price changes are covered",
          "The review or acceptance process is defined",
        ],
      },
      {
        title: "Risk and protection",
        items: [
          "Liability limits and indemnities are reasonable, and mutual where possible",
          "Insurance requirements are met",
          "Confidentiality and data protection terms fit what will be shared",
          "Ownership of intellectual property and licenses match the deal",
          "Termination rights, notice periods and renewal terms are clear",
          "Governing law and dispute resolution are acceptable",
        ],
      },
      {
        title: "Before signing",
        items: [
          "All blanks, annexes and schedules are completed and attached",
          "Dates, numbers and names are consistent throughout",
          "A lawyer has reviewed anything high-value or unusual",
          "Stamp duty, notarization or registration needs have been checked",
        ],
      },
    ],
  },
  {
    id: "contract-signing",
    title: "Signing and filing",
    description: "Sign a contract properly and keep track of it afterwards.",
    groups: [
      {
        title: "Signing",
        items: [
          "The final version has been agreed and no unapproved changes were made",
          "Every party signs and dates in the right place, with witnesses where required",
          "Electronic signatures keep an audit trail, and the contract type allows them",
          "Each party receives a fully signed copy",
        ],
      },
      {
        title: "After signing",
        items: [
          "The signed copy is stored in the agreed folder with the original kept safely",
          "The contract is recorded in your register with its dates and parties",
          "Reminders are set for notice, renewal and expiry dates",
          "Finance and the people doing the work know the key obligations and deadlines",
          "The contract is reviewed before it renews",
        ],
      },
    ],
  },
  {
    id: "policy-rollout",
    title: "Policy rollout",
    description: "Approve, announce and maintain a company policy.",
    groups: [
      {
        title: "Draft and approve",
        items: ["The draft has been reviewed by HR and, where needed, a lawyer", "Management has approved the policy", "The policy has an owner, a version number and an effective date"],
      },
      {
        title: "Communicate",
        items: ["The policy has been announced to everyone it covers", "Managers and staff have had a briefing or training", "Acknowledgments have been collected and filed", "The policy is published where everyone can find it"],
      },
      {
        title: "Maintain",
        items: ["A review date is in the calendar", "Exceptions and incidents are recorded", "Old versions are archived, not deleted"],
      },
    ],
  },
  {
    id: "records",
    title: "Records and filing",
    description: "Keep legal documents organized, safe and easy to find.",
    groups: [
      {
        title: "Organize",
        items: ["Documents follow a consistent naming pattern", "One central place holds the signed originals and copies", "Confidential documents are labeled and access is limited", "A register lists every contract, policy and agreement with its dates"],
      },
      {
        title: "Protect",
        items: ["Digital documents are backed up", "A retention schedule says how long each type is kept", "There is a process to pause deletion when a dispute is possible"],
      },
      {
        title: "Review",
        items: ["The register is checked every quarter for renewals and expiries", "Expired or replaced documents are archived", "Staff who leave have their access to documents removed"],
      },
    ],
  },
];

/** The workspace's checklists. The compliance checklist follows the governing law chosen in the profile. */
export function buildChecklists(jurisdiction: string): WorkspaceChecklist[] {
  const groups = buildComplianceChecklist({ ...DEFAULT_COMPLIANCE_INPUT, region: complianceRegion(jurisdiction) }).map((g) => ({ title: g.title, items: g.items }));
  return [...STATIC, { id: "compliance", title: "Business compliance basics", description: "Registration, tax, HR, data and security tasks for your country.", groups }];
}

export function checkKey(listId: string, group: string, item: string): string {
  return `${listId}::${group}::${item}`;
}

export const CUSTOM_GROUP = "Your own items";

export interface ChecklistProgress {
  done: number;
  total: number;
}

export function listProgress(list: WorkspaceChecklist, checks: Record<string, boolean>, custom: readonly string[]): ChecklistProgress {
  let done = 0;
  let total = 0;
  for (const g of list.groups) {
    for (const item of g.items) {
      total += 1;
      if (checks[checkKey(list.id, g.title, item)]) done += 1;
    }
  }
  for (const item of custom) {
    total += 1;
    if (checks[checkKey(list.id, CUSTOM_GROUP, item)]) done += 1;
  }
  return { done, total };
}

export function overallProgress(lists: readonly WorkspaceChecklist[], checks: Record<string, boolean>, customItems: Record<string, string[]>): ChecklistProgress {
  return lists.reduce<ChecklistProgress>(
    (sum, l) => {
      const p = listProgress(l, checks, customItems[l.id] ?? []);
      return { done: sum.done + p.done, total: sum.total + p.total };
    },
    { done: 0, total: 0 },
  );
}
