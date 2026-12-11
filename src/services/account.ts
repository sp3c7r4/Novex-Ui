import { api } from "@/lib/api-client";
import { parseUserAgent } from "@/lib/user-agent";
import type { DeviceSession, NotificationPrefs, User } from "@/types";

/* @info - Sessions are recorded by the server at sign-in (backend/src/modules
   /account); the browser and OS labels are read from the stored user agent. */

interface ServerSession {
  id: string;
  userId: string;
  userAgent: string;
  ip: string;
  createdAt: string;
  lastActiveAt: string;
  current: boolean;
}

const fetchSessions = async () =>
  (await api.get<{ sessions: ServerSession[] }>("/account/sessions")).sessions;

/* The session the server opened for this sign-in, so the Devices list can
   mark "this device". */
export async function startSession(_user: User): Promise<string | null> {
  return (await fetchSessions()).find((s) => s.current)?.id ?? null;
}

export async function listSessions(_userId: string): Promise<DeviceSession[]> {
  return (await fetchSessions()).map(({ current: _current, ...s }) => ({
    ...s,
    ...parseUserAgent(s.userAgent),
  }));
}

export async function revokeSession(sessionId: string): Promise<void> {
  await api.delete(`/account/sessions/${sessionId}`);
}

export async function revokeOtherSessions(
  _userId: string,
  _keepSessionId: string,
): Promise<void> {
  await api.delete("/account/sessions");
}

export async function getNotificationPrefs(
  _userId: string,
): Promise<NotificationPrefs> {
  return (
    await api.get<{ prefs: NotificationPrefs }>(
      "/account/notification-preferences",
    )
  ).prefs;
}

export async function saveNotificationPrefs(
  _userId: string,
  prefs: NotificationPrefs,
): Promise<void> {
  await api.put("/account/notification-preferences", prefs);
}
