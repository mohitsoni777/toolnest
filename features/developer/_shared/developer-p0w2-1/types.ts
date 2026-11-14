import type { Lang } from "./highlight";

export interface CodeIssue {
  message: string;
  line?: number;
  column?: number;
  hint?: string;
  severity?: "error" | "warning" | "info";
}

export interface CodeResult {
  output: string;
  outputLang?: Lang;
  /** A problem that stops the output (shown in red, with the error line marked). */
  error?: CodeIssue;
  /** Things worth knowing that do not stop the output. */
  issues?: CodeIssue[];
  info?: string;
  stats?: { label: string; value: string }[];
  /** Offered when the input is broken: replaces the input with this text. */
  fix?: { label: string; text: string; note?: string };
  /** Download name that matches this result (overrides the tool default). */
  filename?: string;
  /** Text excerpt with a caret under the error. */
  snippet?: string;
}
