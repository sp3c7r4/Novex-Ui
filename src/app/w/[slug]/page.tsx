import { AuthGuard } from "@/components/AuthGuard";
import { WorkspacePage } from "@/features/workspace/WorkspacePage";

export default function Page() {
  return (
    <AuthGuard>
      <WorkspacePage />
    </AuthGuard>
  );
}
