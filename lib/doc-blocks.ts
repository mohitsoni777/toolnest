import type { DocBlock } from "./pdf";
import { escapeHtml } from "./doc-export";

export type { DocBlock };

export function blocksToText(blocks: DocBlock[]): string {
  const out: string[] = [];
  for (const b of blocks) {
    switch (b.type) {
      case "h1":
        out.push(b.text.toUpperCase(), "");
        break;
      case "h2":
      case "h3":
        out.push(b.text, "");
        break;
      case "p":
      case "small":
        out.push(b.text, "");
        break;
      case "li":
        out.push(`• ${b.text}`);
        break;
      case "kv":
        out.push(`${b.label}: ${b.value}`);
        break;
      case "hr":
        out.push("", "—".repeat(24), "");
        break;
      case "spacer":
        out.push("");
        break;
    }
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function blocksToMarkdown(blocks: DocBlock[]): string {
  const out: string[] = [];
  for (const b of blocks) {
    switch (b.type) {
      case "h1": out.push(`# ${b.text}`, ""); break;
      case "h2": out.push(`## ${b.text}`, ""); break;
      case "h3": out.push(`### ${b.text}`, ""); break;
      case "p": out.push(b.text, ""); break;
      case "small": out.push(`_${b.text}_`, ""); break;
      case "li": out.push(`- ${b.text}`); break;
      case "kv": out.push(`**${b.label}:** ${b.value}  `); break;
      case "hr": out.push("", "---", ""); break;
      case "spacer": out.push(""); break;
    }
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function blocksToHtml(blocks: DocBlock[]): string {
  const out: string[] = [];
  let inList = false;
  const closeList = () => {
    if (inList) {
      out.push("</ul>");
      inList = false;
    }
  };
  const para = (t: string) => escapeHtml(t).replace(/\n/g, "<br>");
  for (const b of blocks) {
    if (b.type !== "li") closeList();
    switch (b.type) {
      case "h1": out.push(`<h1>${para(b.text)}</h1>`); break;
      case "h2": out.push(`<h2>${para(b.text)}</h2>`); break;
      case "h3": out.push(`<h3>${para(b.text)}</h3>`); break;
      case "p": out.push(`<p>${para(b.text)}</p>`); break;
      case "small": out.push(`<p class="muted">${para(b.text)}</p>`); break;
      case "li":
        if (!inList) {
          out.push("<ul>");
          inList = true;
        }
        out.push(`<li>${para(b.text)}</li>`);
        break;
      case "kv": out.push(`<p><strong>${escapeHtml(b.label)}:</strong> ${para(b.value)}</p>`); break;
      case "hr": out.push("<hr>"); break;
      case "spacer": out.push(`<div style="height:${b.size ?? 12}px"></div>`); break;
    }
  }
  closeList();
  return out.join("\n");
}
