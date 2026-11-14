"use client";

import { FileTool, processEachFile, str, type FieldDef, type FileResult } from "@/components/tool-kit";
import { Alert } from "@/components/ui";
import { MAX_MB, apiBase, errorMessage, looksLikePub, outputName, type Target } from "./logic";

const API = apiBase(process.env.NEXT_PUBLIC_PUB_API);

const options: FieldDef[] = [
  {
    type: "segmented",
    key: "to",
    label: "Convert to",
    default: "pptx",
    width: "full",
    options: [
      { value: "pptx", label: "PowerPoint (.pptx) – editable" },
      { value: "pdf", label: "PDF" },
    ],
  },
];

async function convertOne(file: File, to: Target, signal: AbortSignal): Promise<FileResult> {
  if (!API) throw new Error("The conversion server is not set up yet. Please try again later.");
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (!looksLikePub(head)) throw new Error("This is not a Microsoft Publisher (.pub) file.");
  const body = new FormData();
  body.append("file", file, file.name);
  let res: Response;
  try {
    res = await fetch(`${API}/convert?to=${to}`, { method: "POST", body, signal });
  } catch {
    if (signal.aborted) throw new Error("Cancelled.");
    throw new Error("Could not reach the converter. Check your internet connection and try again.");
  }
  if (!res.ok) throw new Error(errorMessage(res.status, await res.text()));
  const blob = await res.blob();
  return { name: outputName(file.name, to), blob, note: to === "pptx" ? "Open in PowerPoint, Google Slides or Canva" : undefined };
}

export default function PublisherToPowerPoint() {
  return (
    <div className="flex flex-col gap-4">
      {!API && <Alert tone="warning">The conversion server is not connected yet, so converting will not work right now.</Alert>}
      <FileTool
        accept=".pub,application/x-mspublisher,application/vnd.ms-publisher"
        multiple
        maxSizeMB={MAX_MB}
        options={options}
        actionLabel="Convert"
        dropLabel="Drop Publisher (.pub) files here"
        dropHint={`Up to ${MAX_MB} MB each. The first conversion can take up to a minute while the server wakes up.`}
        dropPrivacy="Files are sent to our conversion server and deleted right after converting."
        zipName="converted-publisher-files"
        storageKey="publisher-to-powerpoint"
        process={(files, opts, ctx) => processEachFile(files, ctx, (f) => convertOne(f, str(opts, "to") as Target, ctx.signal))}
      />
    </div>
  );
}
