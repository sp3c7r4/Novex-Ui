"use client";

import {
  Bell,
  Lock,
  MonitorSmartphone,
  SlidersHorizontal,
  UserRound,
  Users,
} from "lucide-react";
import { Tabs } from "radix-ui";
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { User, Workspace } from "@/types";
import {
  DevicesPanel,
  NotificationsPanel,
  ProfilePanel,
} from "./AccountPanels";
import { WorkspacePanels } from "./WorkspacePanels";

type TabDef = {
  value: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
};

const WORKSPACE_TABS: TabDef[] = [
  {
    value: "general",
    label: "General",
    icon: SlidersHorizontal,
    title: "General",
    description: "The name and link people use to find this workspace.",
  },
  {
    value: "members",
    label: "Members",
    icon: Users,
    title: "Members",
    description: "Invite people and manage who can read and chat here.",
  },
  {
    value: "access",
    label: "Access",
    icon: Lock,
    title: "Access",
    description: "Control whether new people can join.",
  },
];

const ACCOUNT_TABS: TabDef[] = [
  {
    value: "profile",
    label: "Profile",
    icon: UserRound,
    title: "Profile",
    description: "How you appear to other people.",
  },
  {
    value: "devices",
    label: "Devices",
    icon: MonitorSmartphone,
    title: "Devices",
    description:
      "Where your account is signed in, with browser, IP and details.",
  },
  {
    value: "notifications",
    label: "Notifications",
    icon: Bell,
    title: "Notifications",
    description: "Choose what reaches you and where.",
  },
];

function NavGroup({ label, tabs }: { label: string; tabs: TabDef[] }) {
  return (
    <>
      <p className="hidden px-3 pb-1 pt-3 text-xs font-medium uppercase tracking-wider text-muted-foreground first:pt-1 sm:block">
        {label}
      </p>
      {tabs.map(({ value, label: text, icon: Icon }) => (
        <Tabs.Trigger
          key={value}
          value={value}
          className={cn(
            "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:bg-muted/60 focus-visible:outline-none",
            "data-[state=active]:bg-muted data-[state=active]:text-foreground",
          )}
        >
          <Icon className="size-4" />
          {text}
        </Tabs.Trigger>
      ))}
    </>
  );
}

/* @info - One settings dialog for two scopes. Workspace sections only appear for an
   admin of the open workspace; account sections (profile, devices, notifications)
   are for everyone and are all that shows when opened from the account menu. The
   service still enforces who may change a workspace, hiding a tab is not the rule. */
export function SettingsModal({
  workspace,
  user,
  open,
  onOpenChange,
  onUpdated,
  initialTab,
}: {
  workspace: Workspace | null;
  user: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated?: () => void;
  /** open on this section instead of the first one */
  initialTab?: string;
}) {
  const isAdmin = workspace?.role === "admin";
  const firstTab = isAdmin ? "general" : "profile";
  const [tab, setTab] = useState(firstTab);

  useEffect(() => {
    if (open) setTab(initialTab ?? firstTab);
  }, [open, firstTab, initialTab]);

  const all = [...(isAdmin ? WORKSPACE_TABS : []), ...ACCOUNT_TABS];
  const current = all.find((item) => item.value === tab) ?? all[0];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* @info - minmax(0,1fr): without it the grid column grows to fit the whole tab
          row and every panel overflows a phone. Below sm it is a full-screen sheet. */}
      <DialogContent className="h-dvh max-w-none grid-cols-[minmax(0,1fr)] gap-0 overflow-hidden rounded-none border-0 p-0 pt-[env(safe-area-inset-top)] sm:h-[min(640px,90dvh)] sm:max-w-[860px] sm:rounded-lg sm:pt-0">
        <DialogTitle className="sr-only">Settings</DialogTitle>
        <DialogDescription className="sr-only">
          Workspace and account settings
        </DialogDescription>

        <Tabs.Root
          value={tab}
          onValueChange={setTab}
          orientation="vertical"
          className="flex h-full min-h-0 min-w-0 flex-col sm:flex-row"
        >
          <p className="flex h-14 shrink-0 items-center px-5 text-base font-semibold sm:hidden">
            Settings
          </p>
          <Tabs.List
            aria-label="Settings sections"
            className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto bg-card/60 px-3 py-2 sm:w-56 sm:flex-col sm:overflow-y-auto sm:p-3"
          >
            {isAdmin && workspace && (
              <NavGroup label={workspace.name} tabs={WORKSPACE_TABS} />
            )}
            <NavGroup label="Account" tabs={ACCOUNT_TABS} />
          </Tabs.List>

          <div className="min-h-0 min-w-0 flex-1 overflow-y-auto [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin] px-5 py-6 sm:px-9 sm:py-8">
            <div className="mb-6 pr-6">
              <h2 className="text-lg font-semibold tracking-tight">
                {current.title}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {current.description}
              </p>
            </div>

            <Tabs.Content value="profile" className="focus:outline-none">
              <ProfilePanel user={user} />
            </Tabs.Content>
            <Tabs.Content value="devices" className="focus:outline-none">
              <DevicesPanel user={user} />
            </Tabs.Content>
            <Tabs.Content value="notifications" className="focus:outline-none">
              <NotificationsPanel user={user} />
            </Tabs.Content>

            {isAdmin && workspace && (
              <WorkspacePanels
                workspace={workspace}
                open={open}
                viewerId={user.id}
                onUpdated={onUpdated}
                onClose={() => onOpenChange(false)}
              />
            )}
          </div>
        </Tabs.Root>
      </DialogContent>
    </Dialog>
  );
}
