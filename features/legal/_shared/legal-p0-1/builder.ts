import type { DocBlock } from "@/lib/doc-blocks";

/**
 * One item inside a numbered clause.
 * - a string becomes a numbered sub-clause ("5.1 ...")
 * - `{ bullets }` adds a bullet list under the previous sub-clause
 * - `{ plain }` adds an unnumbered paragraph
 * - `{ subheading }` adds a small heading inside the clause
 * - falsy values are skipped, so optional text can be written as `condition && "text"`.
 */
export type ClauseItem = string | { bullets: string[] } | { plain: string } | { subheading: string } | false | null | undefined;

export interface SignatureParty {
  /** Heading above the signature lines, e.g. "For Acme Pvt Ltd (the Client)". */
  heading: string;
  name?: string;
  title?: string;
}

/** Builds a contract-style document with automatically numbered clauses. */
export class DocBuilder {
  readonly blocks: DocBlock[] = [];
  private clauseNumber = 0;

  /** Number of numbered clauses added so far. */
  get clauses(): number {
    return this.clauseNumber;
  }

  title(text: string): this {
    this.blocks.push({ type: "h1", text });
    return this;
  }

  /** "(1) ...; and (2) ...." list of the parties at the top of an agreement. */
  partyList(lines: string[]): this {
    lines.forEach((line, i) => {
      const end = i === lines.length - 1 ? "." : i === lines.length - 2 ? "; and" : ";";
      this.blocks.push({ type: "p", text: `(${i + 1}) ${line}${end}` });
    });
    return this;
  }

  /** Unnumbered section heading. */
  heading(text: string): this {
    this.blocks.push({ type: "h2", text });
    return this;
  }

  subheading(text: string): this {
    this.blocks.push({ type: "h3", text });
    return this;
  }

  p(text: string): this {
    this.blocks.push({ type: "p", text });
    return this;
  }

  small(text: string): this {
    this.blocks.push({ type: "small", text });
    return this;
  }

  bullets(items: string[]): this {
    for (const text of items) this.blocks.push({ type: "li", text });
    if (items.length > 0) this.blocks.push({ type: "spacer", size: 6 });
    return this;
  }

  kv(label: string, value: string): this {
    this.blocks.push({ type: "kv", label, value });
    return this;
  }

  rule(): this {
    this.blocks.push({ type: "hr" });
    return this;
  }

  spacer(size = 12): this {
    this.blocks.push({ type: "spacer", size });
    return this;
  }

  /**
   * Adds "N. Heading" followed by its items. Returns the clause number, or 0 when
   * every item was empty (in which case nothing is added and the numbering is untouched).
   * Pass `{ subNumbers: false }` to leave the sub-clauses unnumbered (policy-style documents).
   */
  clause(heading: string, items: ClauseItem[], opts: { subNumbers?: boolean } = {}): number {
    type Item = Exclude<ClauseItem, false | null | undefined | "">;
    const content = items.filter((x): x is Item => Boolean(x));
    const visible = content.filter((x) => {
      if (typeof x === "string") return x.trim() !== "";
      if ("bullets" in x) return x.bullets.length > 0;
      if ("plain" in x) return x.plain.trim() !== "";
      return x.subheading.trim() !== "";
    });
    if (visible.length === 0) return 0;
    this.clauseNumber += 1;
    const n = this.clauseNumber;
    this.blocks.push({ type: "h2", text: `${n}. ${heading}` });
    const numbered = opts.subNumbers === false ? 0 : visible.filter((x) => typeof x === "string").length;
    const resolve = (text: string) => text.replace(/\{n\}/g, String(n));
    let k = 0;
    for (const item of visible) {
      if (typeof item === "string") {
        k += 1;
        this.blocks.push({ type: "p", text: resolve(numbered > 1 ? `${n}.${k} ${item}` : item) });
      } else if ("bullets" in item) {
        for (const text of item.bullets) this.blocks.push({ type: "li", text: resolve(text) });
        // A little space so the list does not run into the next paragraph or heading.
        this.blocks.push({ type: "spacer", size: 6 });
      } else if ("plain" in item) {
        this.blocks.push({ type: "p", text: resolve(item.plain) });
      } else {
        this.blocks.push({ type: "h3", text: resolve(item.subheading) });
      }
    }
    return n;
  }

  /** Signature blocks with blank lines for anything the user did not fill in. */
  signatures(parties: SignatureParty[], opts: { intro?: string; witnesses?: boolean } = {}): this {
    const line = "______________________";
    this.spacer(16);
    this.p(opts.intro ?? "IN WITNESS WHEREOF, the Parties have signed this Agreement as of the Effective Date.");
    for (const party of parties) {
      this.spacer(12);
      this.subheading(party.heading);
      this.kv("Signature", "______________________________");
      this.kv("Name", party.name?.trim() || line);
      if (party.title !== undefined) this.kv("Title", party.title.trim() || line);
      this.kv("Date", line);
    }
    if (opts.witnesses) {
      this.spacer(12);
      this.subheading("Witnesses");
      this.kv("Witness 1 (name and signature)", "______________________________");
      this.kv("Witness 2 (name and signature)", "______________________________");
    }
    return this;
  }
}

/** All numbered clause headings ("1. Purpose") in a block list, for tests and tables of contents. */
export function clauseHeadings(blocks: DocBlock[]): string[] {
  return blocks.filter((b): b is { type: "h2"; text: string } => b.type === "h2").map((b) => b.text);
}

/** The plain text of every block, joined, for quick content checks. */
export function plainText(blocks: DocBlock[]): string {
  return blocks
    .map((b) => {
      if (b.type === "kv") return `${b.label}: ${b.value}`;
      if (b.type === "hr" || b.type === "spacer") return "";
      return b.text;
    })
    .join("\n");
}
