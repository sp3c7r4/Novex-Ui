/* @info - Mirrors backend/src/modules/file/file.rules.ts. The server is still
   the rule; this copy exists so an oversized file is refused before the
   request starts, with the real limit. Without it a big upload dies mid-flight
   and the browser can only report a dropped connection. */

export type UploadKind = "pdf" | "docx" | "pptx" | "md" | "txt";

const MB = 1024 * 1024;

export const MAX_BYTES: Record<UploadKind, number> = {
  pdf: 25 * MB,
  docx: 25 * MB,
  pptx: 25 * MB,
  md: 10 * MB,
  txt: 10 * MB,
};

export const BAD_TYPE =
  "Upload a PDF, Word (.docx), PowerPoint (.pptx), Markdown or text file.";
export const TOO_BIG_RICH =
  "PDF, Word and PowerPoint files can be at most 25 MB.";
export const TOO_BIG_TEXT = "Markdown and text files can be at most 10 MB.";

export const kindOf = (name: string): UploadKind | null => {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  /* hasOwn, not `in`: "toString" or "constructor" must not pass as a type. */
  return Object.hasOwn(MAX_BYTES, ext) ? (ext as UploadKind) : null;
};

/* The message to show, or null when the file may be sent. */
export const checkUpload = (name: string, size: number): string | null => {
  const kind = kindOf(name);
  if (!kind) return BAD_TYPE;
  if (size === 0) return "This file is empty.";
  if (size > MAX_BYTES[kind])
    return kind === "md" || kind === "txt" ? TOO_BIG_TEXT : TOO_BIG_RICH;
  return null;
};
