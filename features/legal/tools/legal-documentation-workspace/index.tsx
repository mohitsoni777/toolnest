"use client";

import { useState } from "react";
import { Archive, FileSignature, Handshake, LayoutDashboard, ListChecks, ScrollText } from "lucide-react";
import { Tabs } from "@/components/ui";
import { todayISO } from "@/components/tool-kit";
import { useAfterMount } from "@/hooks/useClient";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { randomId } from "@/lib/random";
import { BackupPanel } from "./backup-panel";
import { buildChecklists, overallProgress } from "./checklists";
import { ChecklistsPanel } from "./checklists-panel";
import { INITIAL_STATE, addCustomItem, duplicateDocument, mergeStates, newDocument, normalizeState, removeCustomItem, resetList, setCheck, type ModuleKey, type Profile, type WorkspaceDoc, type WorkspaceState } from "./logic";
import { ModulePanel } from "./module-panel";
import { OverviewPanel } from "./overview";

const STORAGE_KEY = "legal-workspace:v1";

type TabKey = "overview" | ModuleKey | "checklists" | "backup";

const TABS = [
  { value: "overview", label: "Overview", icon: <LayoutDashboard /> },
  { value: "contracts", label: "Contracts", icon: <FileSignature /> },
  { value: "policies", label: "Policies", icon: <ScrollText /> },
  { value: "agreements", label: "Agreements", icon: <Handshake /> },
  { value: "checklists", label: "Checklists", icon: <ListChecks /> },
  { value: "backup", label: "Backup and export", icon: <Archive /> },
] as const;

const isModuleTab = (t: TabKey): t is ModuleKey => t === "contracts" || t === "policies" || t === "agreements";

export default function LegalDocumentationWorkspace() {
  const [stored, setStored, resetStored] = useLocalStorageState<WorkspaceState>(STORAGE_KEY, INITIAL_STATE);
  const state = normalizeState(stored);
  const [tab, setTab] = useState<TabKey>("overview");
  const [selected, setSelected] = useState<Record<ModuleKey, string | null>>({ contracts: null, policies: null, agreements: null });
  // Today's date is only known in the browser, so it is filled in after the first render.
  const [today, setToday] = useState("");
  useAfterMount(() => setToday(todayISO()));

  const update = (fn: (s: WorkspaceState) => WorkspaceState) => setStored((prev) => fn(normalizeState(prev)));
  const lists = buildChecklists(state.profile.jurisdiction);
  const progress = overallProgress(lists, state.checks, state.customItems);

  const openDoc = (module: ModuleKey, id: string) => {
    setSelected((p) => ({ ...p, [module]: id }));
    setTab(module);
  };

  const createDoc = (module: ModuleKey, templateId: string | null) => {
    const doc = newDocument({ id: randomId(10), module, templateId, profile: state.profile, today: todayISO(), now: new Date().toISOString() });
    update((s) => ({ ...s, docs: [doc, ...s.docs] }));
    openDoc(module, doc.id);
  };

  const changeDoc = (id: string, patch: Partial<WorkspaceDoc>) => {
    const now = new Date().toISOString();
    update((s) => ({ ...s, docs: s.docs.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: now } : d)) }));
  };

  const duplicate = (id: string) => {
    const source = state.docs.find((d) => d.id === id);
    if (!source) return;
    const copy = duplicateDocument(source, randomId(10), new Date().toISOString());
    update((s) => ({ ...s, docs: [copy, ...s.docs] }));
    openDoc(copy.module, copy.id);
  };

  const remove = (id: string) => {
    update((s) => ({ ...s, docs: s.docs.filter((d) => d.id !== id) }));
    setSelected((p) => ({
      contracts: p.contracts === id ? null : p.contracts,
      policies: p.policies === id ? null : p.policies,
      agreements: p.agreements === id ? null : p.agreements,
    }));
  };

  const changeProfile = (patch: Partial<Profile>) => update((s) => ({ ...s, profile: { ...s.profile, ...patch } }));

  return (
    <div className="flex flex-col gap-5">
      <Tabs value={tab} onChange={setTab} items={TABS} />

      {tab === "overview" && (
        <OverviewPanel docs={state.docs} profile={state.profile} today={today} checklist={progress} onProfile={changeProfile} onCreate={createDoc} onOpen={openDoc} onOpenChecklists={() => setTab("checklists")} />
      )}

      {isModuleTab(tab) && (
        <ModulePanel
          key={tab}
          module={tab}
          docs={state.docs}
          today={today}
          selectedId={selected[tab]}
          onSelect={(id) => setSelected((p) => ({ ...p, [tab]: id }))}
          onCreate={(templateId) => createDoc(tab, templateId)}
          onChange={changeDoc}
          onDuplicate={duplicate}
          onDelete={remove}
        />
      )}

      {tab === "checklists" && (
        <ChecklistsPanel
          lists={lists}
          checks={state.checks}
          customItems={state.customItems}
          onToggle={(key, done) => update((s) => setCheck(s, key, done))}
          onAddCustom={(listId, text) => update((s) => addCustomItem(s, listId, text))}
          onRemoveCustom={(listId, text) => update((s) => removeCustomItem(s, listId, text))}
          onReset={(listId) => update((s) => resetList(s, listId))}
        />
      )}

      {tab === "backup" && (
        <BackupPanel
          state={state}
          onReplace={(next) => setStored(next)}
          onMerge={(incoming) => update((s) => mergeStates(s, incoming))}
          onClear={() => {
            resetStored();
            setSelected({ contracts: null, policies: null, agreements: null });
          }}
        />
      )}

      <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
        Templates and checklists are general information, not legal advice. Laws differ by country and state, so have a qualified lawyer review important documents before you use them. Everything in this workspace is saved only in this browser.
      </p>
    </div>
  );
}
