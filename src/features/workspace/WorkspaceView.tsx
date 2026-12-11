"use client";

import { useState } from "react";
import { useChat } from "@/hooks/useChat";
import { useWorkspaceFiles } from "@/hooks/useWorkspaceFiles";
import type { User, Workspace, WorkspaceFile } from "@/types";
import { ChatPanel } from "./ChatPanel";
import { FilePreviewDialog } from "./FilePreviewDialog";
import { SettingsModal } from "./settings/SettingsModal";
import { WorkspaceRail } from "./WorkspaceRail";
import { WorkspaceSidebar } from "./WorkspaceSidebar";

/* @info - Everything that belongs to one open workspace. The page renders it with
   key={workspaceId}, so files, chat and composer state reset on a switch. The chat
   state lives here (not in ChatPanel) because the sidebar History tab reads it. */
export function WorkspaceView({
  workspace,
  user,
  rail,
  workspaces,
  railLoading,
  onWorkspaceUpdated,
}: {
  workspace: Workspace;
  user: User;
  rail: React.ReactNode;
  workspaces: Workspace[];
  railLoading: boolean;
  onWorkspaceUpdated: () => void;
}) {
  const {
    files,
    loading: filesLoading,
    error: filesError,
    pending: pendingUploads,
    upload,
    remove,
  } = useWorkspaceFiles(workspace.workspaceId);
  const chat = useChat(workspace.workspaceId, user.id);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState<WorkspaceFile | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [highlightedFileId, setHighlightedFileId] = useState<string | null>(
    null,
  );
  const [composerValue, setComposerValue] = useState("");
  const [mentionFileId, setMentionFileId] = useState<string | null>(null);

  const openFile = (fileId: string) => {
    const file = files.find((entry) => entry.id === fileId);
    if (!file) return;
    setPreviewFile(file);
    setPreviewOpen(true);
    setHighlightedFileId(fileId);
  };

  const askAboutFile = (file: WorkspaceFile) => {
    setMentionFileId(file.id);
    setComposerValue(`@${file.name} `);
  };

  const sidebarProps = {
    workspace,
    files,
    pending: pendingUploads,
    filesLoading,
    filesError,
    highlightedFileId,
    threads: chat.threads,
    threadsLoading: chat.loading,
    threadsCursor: chat.threadsCursor,
    onLoadMoreThreads: () => void chat.loadMoreThreads(),
    activeThreadId: chat.activeThreadId,
    viewerId: user.id,
    onUpload: (incoming: File[]) => void upload(incoming),
  };

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      {rail}
      <WorkspaceSidebar
        {...sidebarProps}
        onOpenFile={(file) => openFile(file.id)}
        onOpenThread={(id) => void chat.openThread(id)}
        onNewChat={chat.newChat}
        onOpenSettings={() => {
          setSettingsOpen(true);
        }}
        className="hidden lg:flex"
      />

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close sidebar"
            className="absolute inset-0 bg-black/40 dark:bg-black/60"
            onClick={() => setSidebarOpen(false)}
          />
          {/* @info - Same layout as desktop: the vertical rail (Novex mark, workspaces,
              account) beside the sidebar. */}
          <div className="absolute inset-y-0 left-0 flex w-[min(352px,92vw)] bg-background pt-[env(safe-area-inset-top)]">
            <WorkspaceRail
              workspaces={workspaces}
              loading={railLoading}
              activeSlug={workspace.slug}
              onNavigate={() => setSidebarOpen(false)}
            />
            <WorkspaceSidebar
              {...sidebarProps}
              onOpenFile={(file) => {
                openFile(file.id);
                setSidebarOpen(false);
              }}
              onOpenThread={(id) => {
                void chat.openThread(id);
                setSidebarOpen(false);
              }}
              onNewChat={() => {
                chat.newChat();
                setSidebarOpen(false);
              }}
              onOpenSettings={() => {
                setSidebarOpen(false);
                setSettingsOpen(true);
              }}
              onClose={() => setSidebarOpen(false)}
              className="flex w-auto min-w-0 flex-1"
            />
          </div>
        </div>
      )}

      <ChatPanel
        workspace={workspace}
        files={files}
        chat={chat}
        composerValue={composerValue}
        onComposerValueChange={setComposerValue}
        mentionFileId={mentionFileId}
        onMentionChange={setMentionFileId}
        onOpenFile={openFile}
        onOpenSidebar={() => setSidebarOpen(true)}
        viewerId={user.id}
      />

      <FilePreviewDialog
        file={previewFile}
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        onAskAbout={askAboutFile}
        onReupload={
          workspace.role === "admin"
            ? async (old, file) => {
                await upload([file]);
                await remove(old.id);
              }
            : undefined
        }
      />

      <SettingsModal
        workspace={workspace}
        user={user}
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        onUpdated={onWorkspaceUpdated}
      />
    </div>
  );
}
