"use client";

import { Fragment } from "react";
import type { DocBlock } from "@/lib/doc-blocks";

function BlockView({ b }: { b: DocBlock }) {
  switch (b.type) {
    case "h1":
      return <h2 className="mb-3 text-xl font-semibold text-zinc-900">{b.text}</h2>;
    case "h2":
      return <h3 className="mb-1.5 mt-4 text-base font-semibold text-zinc-900">{b.text}</h3>;
    case "h3":
      return <h4 className="mb-1 mt-3 text-sm font-semibold text-zinc-900">{b.text}</h4>;
    case "p":
      return <p className="mb-2.5 whitespace-pre-line text-sm leading-relaxed text-zinc-800">{b.text}</p>;
    case "small":
      return <p className="mb-2 whitespace-pre-line text-xs leading-relaxed text-zinc-500">{b.text}</p>;
    case "li":
      return <li className="ml-5 list-disc text-sm leading-relaxed text-zinc-800">{b.text}</li>;
    case "kv":
      return (
        <p className="mb-1 text-sm text-zinc-800">
          <strong>{b.label}:</strong> {b.value}
        </p>
      );
    case "hr":
      return <hr className="my-4 border-zinc-200" />;
    case "spacer":
      return <div style={{ height: b.size ?? 12 }} />;
  }
}

/** A paper-style preview of a document's blocks. */
export function DocPreview({ blocks }: { blocks: DocBlock[] }) {
  if (blocks.length === 0) {
    return <p className="rounded-xl border border-dashed border-zinc-200 p-6 text-center text-sm text-zinc-500 dark:border-zinc-700">This document is empty. Switch to Edit and add some text.</p>;
  }
  return (
    <div data-nosnippet="" className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-zinc-700">
      {blocks.map((b, i) => (
        <Fragment key={i}>
          <BlockView b={b} />
        </Fragment>
      ))}
    </div>
  );
}
