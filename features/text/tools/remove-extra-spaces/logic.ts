import { cleanSpaces, type SpaceOptions } from "../../_shared/text-p0w2-1/lines";

export type { SpaceOptions };

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function removeExtraSpaces(input: string, o: SpaceOptions): { text: string; info: string } {
  const r = cleanSpaces(input, o);
  if (r.text === input.replace(/\r\n?/g, "\n") && r.removedChars === 0) return { text: r.text, info: "Nothing to clean: the spacing was already tidy." };
  const parts = [`Removed ${plural(Math.max(0, r.removedChars), "character")}.`];
  if (r.tabs > 0 && o.tabs !== "keep") parts.push(`Handled ${plural(r.tabs, "tab")}.`);
  if (r.unusual > 0) parts.push(`Replaced ${plural(r.unusual, "unusual space")} with normal spaces.`);
  return { text: r.text, info: parts.join(" ") };
}
