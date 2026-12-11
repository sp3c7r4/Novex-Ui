import { cn } from "@/lib/utils";

/* @info - Decorative placeholder. aria-hidden so screen readers do not read empty
   boxes; the page announces loading through its own status text where it matters. */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  );
}

export { Skeleton };
