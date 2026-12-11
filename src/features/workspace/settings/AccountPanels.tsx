"use client";

import { Laptop, Loader2, Monitor, Smartphone, Tablet } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { DeviceType } from "@/lib/user-agent";
import {
  getNotificationPrefs,
  listSessions,
  revokeOtherSessions,
  revokeSession,
  saveNotificationPrefs,
  startSession,
} from "@/services/account";
import { useAppStore } from "@/store/useAppStore";
import {
  type DeviceSession,
  NOTIFICATION_CATEGORIES,
  type NotificationCategory,
  type NotificationPrefs,
  type User,
} from "@/types";
import { BrowserIcon } from "./BrowserIcon";
import { Toggle } from "./Toggle";

const card = "rounded-xl bg-card/60 ring-1 ring-border/50";

export function ProfilePanel({ user }: { user: User }) {
  const rows = [
    ["Name", `${user.firstName} ${user.lastName}`.trim()],
    ["Username", user.username],
    ["Email", user.email],
  ];
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <div className="flex size-16 items-center justify-center rounded-full bg-secondary text-xl font-semibold">
          {user.firstName.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="truncate text-base font-medium">
            {user.firstName} {user.lastName}
          </p>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
        </div>
      </div>
      <dl className={`${card} divide-y divide-border/40`}>
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-4 px-4 py-3"
          >
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="truncate text-sm">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">
        Editing your profile is not available yet.
      </p>
    </div>
  );
}

function DeviceTypeIcon({ type }: { type: DeviceType }) {
  const Icon =
    type === "mobile" ? Smartphone : type === "tablet" ? Tablet : Laptop;
  return <Icon className="size-3.5" />;
}

function relativeTime(iso: string): string {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

export function DevicesPanel({ user }: { user: User }) {
  const sessionId = useAppStore((state) => state.sessionId);
  const setSessionId = useAppStore((state) => state.setSessionId);
  const [sessions, setSessions] = useState<DeviceSession[] | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  // React StrictMode runs effects twice in dev; without this the browser registers twice.
  const registering = useRef(false);

  const load = useCallback(async () => {
    setSessions(await listSessions(user.id));
  }, [user.id]);

  useEffect(() => {
    // Signed in before sessions existed: register this browser so it can be marked.
    if (!sessionId) {
      if (registering.current) return;
      registering.current = true;
      void startSession(user).then(setSessionId);
      return;
    }
    void load();
  }, [sessionId, user, setSessionId, load]);

  const others = (sessions ?? []).filter((entry) => entry.id !== sessionId);

  const signOutDevice = async (id: string) => {
    setBusy(id);
    try {
      await revokeSession(id);
      setSessions((current) => (current ?? []).filter((e) => e.id !== id));
      toast.success("Device signed out.");
    } catch {
      toast.error("Could not sign that device out.");
    } finally {
      setBusy(null);
    }
  };

  const signOutOthers = async () => {
    if (!sessionId) return;
    setBusy("all");
    try {
      await revokeOtherSessions(user.id, sessionId);
      await load();
      toast.success("Signed out of all other devices.");
    } catch {
      toast.error("Could not sign out the other devices.");
    } finally {
      setBusy(null);
    }
  };

  if (sessions === null) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} className="h-[72px] w-full rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {sessions.length} {sessions.length === 1 ? "device" : "devices"}{" "}
          signed in to your account.
        </p>
        {others.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            disabled={busy !== null}
            onClick={() => void signOutOthers()}
          >
            {busy === "all" && <Loader2 className="animate-spin" />}
            Sign out others
          </Button>
        )}
      </div>

      <ul className="space-y-2">
        {sessions.map((session) => {
          const current = session.id === sessionId;
          const open = expanded === session.id;
          return (
            <li key={session.id} className={`${card} p-4`}>
              <div className="flex items-center gap-3">
                <BrowserIcon
                  browser={session.browser}
                  className="size-8 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {session.browser} on {session.os}
                    {current && <Badge variant="success">This device</Badge>}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <DeviceTypeIcon type={session.deviceType} />
                      <span className="capitalize">{session.deviceType}</span>
                    </span>
                    <span>IP {session.ip}</span>
                    <span>
                      {current
                        ? "Active now"
                        : relativeTime(session.lastActiveAt)}
                    </span>
                  </p>
                </div>
                {!current && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy !== null}
                    onClick={() => void signOutDevice(session.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    {busy === session.id ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      "Sign out"
                    )}
                  </Button>
                )}
              </div>

              <button
                type="button"
                aria-expanded={open}
                onClick={() => setExpanded(open ? null : session.id)}
                className="mt-3 rounded text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {open ? "Hide details" : "Show details"}
              </button>
              {open && (
                <dl className="mt-3 space-y-2 text-xs">
                  <div>
                    <dt className="text-muted-foreground">User agent</dt>
                    <dd className="mt-0.5 break-all font-mono leading-5">
                      {session.userAgent || "Not reported"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Signed in</dt>
                    <dd className="mt-0.5">
                      {new Date(session.createdAt).toLocaleString()}
                    </dd>
                  </div>
                </dl>
              )}
            </li>
          );
        })}
      </ul>

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Monitor className="size-3.5 shrink-0" />
        Signing a device out here is a preview until the server tracks sessions.
      </p>
    </div>
  );
}

export function NotificationsPanel({ user }: { user: User }) {
  const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);

  useEffect(() => {
    void getNotificationPrefs(user.id).then(setPrefs);
  }, [user.id]);

  const change = async (
    key: NotificationCategory,
    channel: "email" | "inApp",
    value: boolean,
  ) => {
    if (!prefs) return;
    const previous = prefs;
    const next = { ...prefs, [key]: { ...prefs[key], [channel]: value } };
    setPrefs(next);
    try {
      await saveNotificationPrefs(user.id, next);
    } catch {
      setPrefs(previous);
      toast.error("Could not save that change.");
    }
  };

  if (!prefs) {
    return (
      <div className="space-y-3">
        {[0, 1, 2, 3].map((key) => (
          <Skeleton key={key} className="h-[68px] w-full rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="hidden grid-cols-[1fr_64px_64px] gap-4 px-4 text-xs text-muted-foreground sm:grid">
        <span />
        <span className="text-center">Email</span>
        <span className="text-center">In app</span>
      </div>
      {NOTIFICATION_CATEGORIES.map((category) => (
        <div
          key={category.key}
          className={`${card} grid grid-cols-[1fr_auto_auto] items-center gap-x-4 gap-y-2 p-4 sm:grid-cols-[1fr_64px_64px]`}
        >
          <div className="col-span-3 min-w-0 sm:col-span-1">
            <p className="text-sm font-medium">{category.label}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {category.hint}
            </p>
          </div>
          <div className="flex items-center gap-2 sm:justify-center">
            <span className="text-xs text-muted-foreground sm:hidden">
              Email
            </span>
            <Toggle
              checked={prefs[category.key].email}
              onChange={(v) => void change(category.key, "email", v)}
              label={`${category.label} by email`}
            />
          </div>
          <div className="flex items-center gap-2 sm:justify-center">
            <span className="text-xs text-muted-foreground sm:hidden">
              In app
            </span>
            <Toggle
              checked={prefs[category.key].inApp}
              onChange={(v) => void change(category.key, "inApp", v)}
              label={`${category.label} in app`}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
