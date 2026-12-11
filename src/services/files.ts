import { api } from "@/lib/api-client";
import type { WorkspaceFile } from "@/types";

/* @info - Files live in R2 behind the API (backend/src/modules/file). A new
   file is "processing" until the server's queue has checked it; the hook
   polls while any file is processing. */

export async function listFiles(workspaceId: string): Promise<WorkspaceFile[]> {
  return (
    await api.get<{ files: WorkspaceFile[] }>(
      `/workspaces/${workspaceId}/files`,
    )
  ).files;
}

/* One request per file, so one bad file does not sink the rest. */
export async function uploadFiles(
  workspaceId: string,
  incoming: File[],
): Promise<{
  uploaded: WorkspaceFile[];
  failed: { name: string; reason: string }[];
}> {
  const uploaded: WorkspaceFile[] = [];
  const failed: { name: string; reason: string }[] = [];
  for (const file of incoming) {
    const form = new FormData();
    form.set("file", file);
    try {
      const { file: saved } = await api.upload<{ file: WorkspaceFile }>(
        `/workspaces/${workspaceId}/files`,
        form,
      );
      uploaded.push(saved);
    } catch (error) {
      failed.push({
        name: file.name,
        reason: error instanceof Error ? error.message : "Upload failed.",
      });
    }
  }
  return { uploaded, failed };
}

export async function deleteFile(
  workspaceId: string,
  fileId: string,
): Promise<void> {
  await api.delete(`/workspaces/${workspaceId}/files/${fileId}`);
}

export async function downloadFile(file: WorkspaceFile): Promise<Blob> {
  return api.blob(`/workspaces/${file.workspaceId}/files/${file.id}/content`);
}
