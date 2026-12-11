import type { ChatMessage, Citation } from "@/types";
import { slugify } from "./slug";

/* @info - Plain functions shared by every export (Markdown, Word, print). They take
   saved messages and return text, so they are testable without React. */

export interface ExportEntry {
  /** the source message id, stable as a list key */
  id: string;
  role: "user" | "assistant";
  /** markdown body with [[n]] citations turned into [n] */
  text: string;
  /** the file a question was scoped to */
  about?: string;
  /** numbered source labels, in citation order */
  sources: string[];
  /** true when there is no answer at all: nothing in the files matched */
  ungrounded: boolean;
  /** true for a direct reply that is not from the files (no sources) */
  general: boolean;
}

export const GENERAL_NOTE = "Not from your workspace files.";

export function citationLabel(citation: Citation): string {
  const page = citation.page ? `, page ${citation.page}` : "";
  const section = citation.section ? ` (${citation.section})` : "";
  return `${citation.fileName}${page}${section}`;
}

export function exportEntries(messages: ChatMessage[]): ExportEntry[] {
  return messages
    .filter((m) => m.status !== "streaming")
    .filter((m) => m.role === "user" || m.content.trim() || !m.grounded)
    .map((m) => {
      const text = m.content.replace(/\[\[(\d+)\]\]/g, "[$1]").trim();
      const answer = m.role === "assistant";
      return {
        id: m.id,
        role: m.role,
        text,
        about: m.scope?.title,
        sources: answer ? m.citations.map(citationLabel) : [],
        ungrounded: answer && !m.grounded && !text,
        general: answer && !m.grounded && text.length > 0,
      };
    });
}

export function exportDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function chatToMarkdown(input: {
  title: string;
  workspaceName: string;
  exportedAt: Date;
  messages: ChatMessage[];
}): string {
  const out = [
    `# ${input.title}`,
    "",
    `${input.workspaceName} · Exported ${exportDate(input.exportedAt)}`,
  ];
  for (const entry of exportEntries(input.messages)) {
    out.push("", `## ${entry.role === "user" ? "You" : "Novex"}`, "");
    if (entry.about) out.push(`_About: ${entry.about}_`, "");
    if (entry.ungrounded) {
      out.push("_Not found in the workspace files._");
      continue;
    }
    out.push(entry.text);
    if (entry.general) out.push("", `_${GENERAL_NOTE}_`);
    if (entry.sources.length > 0) {
      out.push("", "**Sources**", "");
      entry.sources.forEach((label, i) => {
        out.push(`${i + 1}. ${label}`);
      });
    }
  }
  return `${out.join("\n")}\n`;
}

export function exportFileName(title: string, extension: string): string {
  return `${slugify(title) || "novex-chat"}.${extension}`;
}

/* @info - Lightweight reading of the assistant's markdown for formats that are not
   markdown (Word): one item per line, with the kind and the text without markers. */
export type ExportLine =
  | { kind: "heading"; text: string }
  | { kind: "bullet"; text: string }
  | { kind: "numbered"; text: string }
  | { kind: "paragraph"; text: string };

export function markdownLines(text: string): ExportLine[] {
  const lines: ExportLine[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (
      !line ||
      line.startsWith("```") ||
      /^\|?[\s:-]+\|[\s|:-]*$/.test(line)
    ) {
      continue;
    }
    const clean = (s: string) =>
      s
        .replace(/\*\*(.+?)\*\*/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .trim();
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    const bullet = line.match(/^[-*]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (heading) lines.push({ kind: "heading", text: clean(heading[1]) });
    else if (bullet) lines.push({ kind: "bullet", text: clean(bullet[1]) });
    else if (numbered)
      lines.push({ kind: "numbered", text: clean(numbered[1]) });
    else
      lines.push({
        kind: "paragraph",
        text: clean(
          line
            .replace(/^\|(.*)\|$/, "$1")
            .split("|")
            .map((cell) => cell.trim())
            .join(" · "),
        ),
      });
  }
  return lines;
}
