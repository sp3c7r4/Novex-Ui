import { Compass } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border/50 bg-card">
        <Compass className="h-5 w-5 text-muted-foreground" />
      </div>
      <div>
        <h1 className="text-lg font-semibold">Page not found</h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          The page you were looking for does not exist or was moved.
        </p>
      </div>
      <Button asChild size="sm">
        <Link href="/dashboard">Back to your workspaces</Link>
      </Button>
    </div>
  );
}
