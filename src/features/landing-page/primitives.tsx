/* @info - Shared by the server mocks and the client sidebar, so neither imports the other. */

export const FILE_TYPES = {
  pdf: { label: "PDF", tint: "bg-destructive/15 text-destructive" },
  docx: { label: "DOCX", tint: "bg-glow/15 text-glow" },
  pptx: { label: "PPTX", tint: "bg-amber-500/15 text-amber-400" },
  md: { label: "MD", tint: "bg-emerald-500/15 text-emerald-400" },
  txt: { label: "TXT", tint: "bg-muted text-muted-foreground" },
} as const;

export type FileType = keyof typeof FILE_TYPES;

/* Placeholders are grey squares with initials, the same as the app. */
export const WORKSPACES = [
  ["B1", "Biology 101", "12 files"],
  ["RM", "Research Methods", "8 files"],
  ["OC", "Organic Chemistry", "21 files"],
  ["WH", "World History", "15 files"],
] as const;

export function WsAvatar({
  initials,
  className = "size-10 rounded-xl text-xs",
}: {
  initials: string;
  className?: string;
}) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center bg-white/[0.08] font-semibold text-foreground ${className}`}
    >
      {initials}
    </span>
  );
}
