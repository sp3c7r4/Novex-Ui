import { AuthGuard } from "@/components/AuthGuard";
import { WorkspaceEntry } from "@/features/dashboard/WorkspaceEntry";

export default function Page() {
  return (
    <AuthGuard>
      <WorkspaceEntry />
    </AuthGuard>
  );
}
