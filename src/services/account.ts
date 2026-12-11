import { parseUserAgent } from "@/lib/user-agent";
import {
  DEFAULT_NOTIFICATION_PREFS,
  type DeviceSession,
  type NotificationPrefs,
  type User,
} from "@/types";
import { newId, readDb, timestamp, wait, writeDb } from "./mock-db";

/* TODO(backend): POST /auth/signin records the session server-side (IP and user
   agent come from the request). Then: GET /me/sessions, DELETE /me/sessions/:id,
   DELETE /me/sessions (all others), GET/PUT /me/notification-preferences. */

const EARLIER_DEVICES = [
  {
    ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
    ip: "203.0.113.24",
    daysAgo: 2,
  },
  {
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0",
    ip: "198.51.100.77",
    daysAgo: 9,
  },
];

const ago = (days: number) =>
  new Date(Date.now() - days * 86_400_000).toISOString();

/* @info - IPs here are from the documentation ranges (RFC 5737), never real. */
export async function startSession(user: User): Promise<string> {
  await wait(80);
  const db = readDb();
  db.sessions ??= [];

  // Demo history so the Devices list is not a single row. Remove with the mock.
  if (!db.sessions.some((entry) => entry.userId === user.id)) {
    for (const device of EARLIER_DEVICES) {
      db.sessions.push({
        id: newId("sess"),
        userId: user.id,
        ...parseUserAgent(device.ua),
        userAgent: device.ua,
        ip: device.ip,
        createdAt: ago(device.daysAgo + 3),
        lastActiveAt: ago(device.daysAgo),
      });
    }
  }

  const userAgent = typeof navigator === "undefined" ? "" : navigator.userAgent;
  const session: DeviceSession = {
    id: newId("sess"),
    userId: user.id,
    ...parseUserAgent(userAgent),
    userAgent,
    ip: "203.0.113.10",
    createdAt: timestamp(),
    lastActiveAt: timestamp(),
  };
  db.sessions.push(session);
  writeDb(db);
  return session.id;
}

export async function listSessions(userId: string): Promise<DeviceSession[]> {
  await wait(200);
  return (readDb().sessions ?? [])
    .filter((entry) => entry.userId === userId)
    .sort((a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt));
}

export async function revokeSession(sessionId: string): Promise<void> {
  await wait(160);
  const db = readDb();
  db.sessions = (db.sessions ?? []).filter((entry) => entry.id !== sessionId);
  writeDb(db);
}

export async function revokeOtherSessions(
  userId: string,
  keepSessionId: string,
): Promise<void> {
  await wait(200);
  const db = readDb();
  db.sessions = (db.sessions ?? []).filter(
    (entry) => entry.userId !== userId || entry.id === keepSessionId,
  );
  writeDb(db);
}

export async function getNotificationPrefs(
  userId: string,
): Promise<NotificationPrefs> {
  await wait(150);
  return readDb().notificationPrefs?.[userId] ?? DEFAULT_NOTIFICATION_PREFS;
}

export async function saveNotificationPrefs(
  userId: string,
  prefs: NotificationPrefs,
): Promise<void> {
  await wait(120);
  const db = readDb();
  db.notificationPrefs = { ...db.notificationPrefs, [userId]: prefs };
  writeDb(db);
}
