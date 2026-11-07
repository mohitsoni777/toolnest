"use client";

import { useState } from "react";
import { Check, LockOpen, X } from "lucide-react";
import { Alert, Button, Card, Checkbox, Field, KeyValueList, SectionTitle } from "@/components/ui";
import { baseName, sanitizeFilename } from "@/lib/files";
import { decryptPdf, inspectEncryption, PERMISSION_LABELS, type EncryptionInfo } from "@/features/pdf/_shared/pdf-p0-1/security";
import { ActionRow, FileSummary, JobStatus, LoadingCard, PasswordInput, PdfDrop, ResultPanel, type OutputFile } from "@/features/pdf/_shared/pdf-p0-1/ui";
import { pdfBlob } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { useJob } from "@/features/pdf/_shared/pdf-p0-1/use-job";
import { isWeakCipher, restrictedActions, unlockCase, unlockProblem } from "./logic";

interface Loaded {
  file: File;
  bytes: Uint8Array;
  info: EncryptionInfo;
}

function SecuritySummary({ info }: { info: EncryptionInfo }) {
  const kind = unlockCase(info);
  return (
    <Card>
      <SectionTitle>Security of this file</SectionTitle>
      <KeyValueList
        items={[
          { label: "Encryption", value: info.encrypted ? `${info.cipher}${isWeakCipher(info.cipher) ? " (weak, outdated)" : ""}` : "None" },
          { label: "Password to open", value: kind === "password" || kind === "unsupported" ? "Required" : "Not required" },
          { label: "Restricted actions", value: info.permissions ? restrictedActions(info.permissions).length || "None" : kind === "plain" ? "None" : "Unknown" },
        ]}
      />
      {info.permissions && (
        <ul className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
          {PERMISSION_LABELS.map((l) => {
            const ok = info.permissions?.[l.key];
            return (
              <li key={l.key} className="flex items-center gap-1.5">
                {ok ? <Check className="size-4 text-emerald-600" aria-hidden /> : <X className="size-4 text-red-600" aria-hidden />}
                <span className={ok ? "text-zinc-700 dark:text-zinc-300" : "text-zinc-900 dark:text-zinc-100"}>
                  {l.label}
                  <span className="sr-only">{ok ? ": allowed" : ": not allowed"}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

export default function UnlockPdf() {
  const job = useJob();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [opening, setOpening] = useState<File | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [outputs, setOutputs] = useState<OutputFile[]>([]);

  const reset = () => {
    job.cancel();
    job.setError(null);
    setLoaded(null);
    setOpening(null);
    setOpenError(null);
    setPassword("");
    setOwnerPassword("");
    setConfirmed(false);
    setOutputs([]);
  };

  const open = async (file: File) => {
    reset();
    setOpening(file);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const info = await inspectEncryption(bytes);
      setLoaded({ file, bytes, info });
    } catch (e) {
      setOpenError(e instanceof Error ? e.message : "This file could not be read as a PDF.");
    } finally {
      setOpening(null);
    }
  };

  if (!loaded) {
    return (
      <div className="flex flex-col gap-4">
        {opening ? <LoadingCard label="Checking the file's security…" /> : <PdfDrop onFiles={(f) => void open(f[0])} hint="Unlock a PDF with its password, or remove printing and copying restrictions." />}
        {openError && <Alert tone="error">{openError}</Alert>}
      </div>
    );
  }

  const kind = unlockCase(loaded.info);
  const problem = unlockProblem(kind, password, confirmed);
  const base = sanitizeFilename(baseName(loaded.file.name)) || "document";

  const run = async () => {
    setOutputs([]);
    const pw = kind === "password" ? password : ownerPassword;
    const res = await job.run(async ({ progress }) => {
      progress(20, "Decrypting");
      const out = await decryptPdf(loaded.bytes, pw);
      progress(80, "Checking the result");
      const after = await inspectEncryption(out);
      if (after.encrypted) throw new Error("The file is still encrypted after unlocking. It may use an unusual security setup.");
      return out;
    });
    if (res) setOutputs([{ name: `${base}-unlocked.pdf`, blob: pdfBlob(res), note: kind === "password" ? "password removed" : "restrictions removed" }]);
  };

  return (
    <div className="flex flex-col gap-4">
      <FileSummary file={loaded.file} encrypted={loaded.info.encrypted} onClear={reset} disabled={job.busy} />
      <SecuritySummary info={loaded.info} />

      {kind === "plain" && <Alert tone="success" title="Nothing to unlock">This PDF has no password and no restrictions. You can use it as it is.</Alert>}
      {kind === "unsupported" && (
        <Alert tone="warning" title="Certificate security">
          This file is encrypted for specific recipients&apos; digital IDs rather than with a password, so it can only be opened with that ID in Acrobat or a similar reader.
        </Alert>
      )}

      {kind === "password" && (
        <Card>
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!problem && !job.busy) void run();
            }}
          >
            <Field label="Password to open the PDF" htmlFor="unlock-pw" hint="Passwords are case-sensitive. It's only used here in your browser.">
              <PasswordInput id="unlock-pw" value={password} onChange={(v) => { setPassword(v); job.setError(null); }} autoComplete="current-password" placeholder="Password" />
            </Field>
            <ActionRow>
              <Button type="submit" icon={<LockOpen />} loading={job.busy} disabled={Boolean(problem) || job.busy}>
                Unlock PDF
              </Button>
            </ActionRow>
          </form>
        </Card>
      )}

      {kind === "restrictions" && (
        <Card className="flex flex-col gap-4">
          <p className="text-sm text-zinc-700 dark:text-zinc-300">
            This PDF opens without a password but restricts what you can do with it. Removing the restrictions saves a copy without them.
          </p>
          <Field label="Permissions password (optional)" htmlFor="unlock-owner" hint="If you know it, it's checked before the restrictions are removed.">
            <PasswordInput id="unlock-owner" value={ownerPassword} onChange={(v) => { setOwnerPassword(v); job.setError(null); }} autoComplete="current-password" placeholder="Leave empty if you don't have it" />
          </Field>
          <Checkbox checked={confirmed} onChange={setConfirmed} label="I own this document or have the owner's permission to remove its restrictions." />
          <ActionRow>
            <Button icon={<LockOpen />} onClick={run} loading={job.busy} disabled={Boolean(problem) || job.busy}>
              Remove restrictions
            </Button>
          </ActionRow>
        </Card>
      )}

      <JobStatus job={job} />
      <ResultPanel files={outputs} />
    </div>
  );
}
