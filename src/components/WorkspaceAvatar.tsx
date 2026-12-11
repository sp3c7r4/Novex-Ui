import { cn } from "@/lib/utils";
import { initialsOf } from "@/lib/workspace-avatar";

/* Fills its parent; the parent decides size and shape. */
export function WorkspaceAvatar({
  name,
  logoUrl,
  className,
}: {
  name: string;
  logoUrl?: string;
  className?: string;
}) {
  if (logoUrl) {
    // A background image avoids next/image for a tiny data URL.
    return (
      <span
        aria-hidden="true"
        className={cn("block size-full bg-cover bg-center", className)}
        style={{ backgroundImage: `url("${logoUrl}")` }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-full items-center justify-center bg-secondary font-semibold text-foreground",
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}
