"use client";

import { FolderOpen, Plus, Settings2, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useFileDrag } from "@/hooks/useFileDrag";
import type { PendingUpload } from "@/hooks/useWorkspaceFiles";
import { kindOf } from "@/lib/file-rules";
import { cn } from "@/lib/utils";
import type { ChatThread, Workspace, WorkspaceFile } from "@/types";
import { ChatHistoryList } from "./ChatHistoryList";
import { CommentsList } from "./CommentsList";
import { FileTile } from "./FileTile";
import { type SidebarTab, SidebarTabs } from "./SidebarTabs";
import { UploadDropZone } from "./UploadDropZone";
import { FileGridSkeleton } from "./WorkspaceSkeleton";

export function WorkspaceSidebar({
  workspace,
  files,
  pending,
  filesLoading,
  filesError,
  highlightedFileId,
  threads,
  threadsLoading,
  threadsCursor,
  onLoadMoreThreads,
  activeThreadId,
  onOpenFile,
  onOpenThread,
  onNewChat,
  viewerId,
  onUpload,
  onOpenSettings,
  onClose,
  className,
}: {
  workspace: Workspace;
  files: WorkspaceFile[];
  pending: PendingUpload[];
  filesLoading: boolean;
  filesError: string | null;
  highlightedFileId: string | null;
  threads: ChatThread[];
  threadsLoading: boolean;
  threadsCursor: string | null;
  onLoadMoreThreads: () => void;
  activeThreadId: string | null;
  onOpenFile: (file: WorkspaceFile) => void;
  onOpenThread: (threadId: string) => void;
  onNewChat: () => void;
  viewerId: string;
  onUpload: (files: File[]) => void;
  onOpenSettings: () => void;
  onClose?: () => void;
  className?: string;
}) {
  const isAdmin = workspace.role === "admin";
  const inputRef = useRef<HTMLInputElement>(null);
  const dragging = useFileDrag();
  const [tab, setTab] = useState<SidebarTab>("files");

  /* @info - Only admins feed the knowledge base. Members never get a drop target
     here, and the service still has to enforce it. */
  const addFiles = (list: File[]) => {
    if (isAdmin && list.length > 0) {
      onUpload(list);
    }
  };

  return (
    <aside
      className={cn(
        "relative flex h-full w-[272px] shrink-0 flex-col border-r border-border/50 bg-card",
        className,
      )}
      aria-label="Workspace files and chat history"
    >
      <div className="flex items-center gap-2 px-4 pt-4">
        <div className="min-w-0 flex-1 px-1">
          <p className="truncate text-[15px] font-medium">{workspace.name}</p>
          <p className="text-xs text-muted-foreground">
            {files.length} {files.length === 1 ? "file" : "files"} ·{" "}
            {workspace.memberCount}{" "}
            {workspace.memberCount === 1 ? "member" : "members"}
          </p>
        </div>
        {onClose && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X className="size-4" />
          </Button>
        )}
      </div>

      <SidebarTabs value={tab} onChange={setTab} />

      {tab === "files" ? (
        <>
          <div className="flex items-center justify-between px-4 pb-1 pt-4">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Files
              <span className="ml-1.5 tabular-nums">{files.length}</span>
            </span>
            {isAdmin && (
              <>
                <input
                  ref={inputRef}
                  type="file"
                  multiple
                  className="sr-only"
                  tabIndex={-1}
                  aria-label="Choose files to upload"
                  onChange={(event) => {
                    addFiles(Array.from(event.target.files ?? []));
                    event.target.value = "";
                  }}
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => inputRef.current?.click()}
                  aria-label="Upload files"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Plus />
                </Button>
              </>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-2">
            {filesLoading ? (
              <FileGridSkeleton />
            ) : filesError ? (
              <p className="px-2 py-3 text-xs text-destructive">{filesError}</p>
            ) : files.length === 0 && pending.length === 0 ? (
              <div className="px-3 py-10 text-center">
                <FolderOpen className="mx-auto size-8 text-muted-foreground/70" />
                <p className="mt-3 text-sm font-medium">No files yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {isAdmin
                    ? "Drop files anywhere on this panel, or use the plus button."
                    : "Ask an admin to upload the material."}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1">
                {pending.map((entry) => (
                  <FileTile
                    key={entry.id}
                    progress={entry.percent}
                    file={{
                      workspaceId: workspace.workspaceId,
                      id: entry.id,
                      name: entry.name,
                      type: kindOf(entry.name) ?? "txt",
                      sizeBytes: entry.sizeBytes,
                      status: "processing",
                      uploadedAt: new Date().toISOString(),
                    }}
                  />
                ))}
                {files.map((file) => (
                  <FileTile
                    key={file.id}
                    file={file}
                    highlighted={highlightedFileId === file.id}
                    onOpen={() => onOpenFile(file)}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      ) : tab === "history" ? (
        <ChatHistoryList
          threads={threads}
          loading={threadsLoading}
          hasMore={Boolean(threadsCursor)}
          onLoadMore={onLoadMoreThreads}
          activeThreadId={activeThreadId}
          onOpen={onOpenThread}
          onNewChat={onNewChat}
        />
      ) : (
        <CommentsList
          workspaceId={workspace.workspaceId}
          viewerId={viewerId}
          isAdmin={isAdmin}
        />
      )}

      {!isAdmin && (
        <p className="px-4 pb-1 pt-3 text-xs text-muted-foreground">
          Members can read and chat, not upload.
        </p>
      )}
      <div className="p-2.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenSettings}
          className="w-full justify-start gap-2 text-xs text-muted-foreground hover:text-foreground"
        >
          <Settings2 className="size-3.5" />
          Settings
        </Button>
      </div>

      {isAdmin && dragging && (
        <UploadDropZone
          variant="panel"
          title="Add to workspace files"
          hint="The assistant will answer from them"
          onFiles={addFiles}
          className="absolute inset-2 z-50"
        />
      )}
    </aside>
  );
}
