import type { BrowserName, DeviceType } from "@/lib/user-agent";

/* TODO(backend): the server records these at sign-in, including the real IP from
   the request. The browser can only report its own user agent. */
export interface DeviceSession {
  id: string;
  userId: string;
  browser: BrowserName;
  os: string;
  deviceType: DeviceType;
  userAgent: string;
  ip: string;
  createdAt: string;
  lastActiveAt: string;
}

export type NotificationCategory = "invites" | "files" | "members" | "security";

export type NotificationPrefs = Record<
  NotificationCategory,
  { email: boolean; inApp: boolean }
>;

export const NOTIFICATION_CATEGORIES: {
  key: NotificationCategory;
  label: string;
  hint: string;
}[] = [
  {
    key: "invites",
    label: "Workspace invites",
    hint: "Someone invites you to a workspace.",
  },
  {
    key: "files",
    label: "File processing",
    hint: "A file you uploaded finishes or fails.",
  },
  {
    key: "members",
    label: "New members",
    hint: "Someone joins a workspace you manage.",
  },
  {
    key: "security",
    label: "New device sign-ins",
    hint: "Your account is signed in somewhere new.",
  },
];

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  invites: { email: true, inApp: true },
  files: { email: false, inApp: true },
  members: { email: false, inApp: true },
  security: { email: true, inApp: true },
};
