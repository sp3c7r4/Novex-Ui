import { ServiceError, type ServiceErrorCode } from "@/services/errors";
import type { ApiResponse } from "@/types";

/* @info - The one door to the backend. Calls go to /api/v1 on this same
   origin (next.config proxies them to the API Worker), so the refresh cookie
   is first-party. The access token lives in this module's memory only: never
   localStorage, never a URL. A 401 triggers one shared refresh, then one
   retry; parallel 401s wait on the same refresh. */

let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

const CODES: Record<number, ServiceErrorCode> = {
  400: "invalid",
  401: "unauthorized",
  403: "forbidden",
  404: "not-found",
  409: "conflict",
  410: "expired",
  423: "locked",
  429: "rate-limited",
};

export class ApiError extends ServiceError {
  readonly status: number;
  /** per-field messages from a validation error */
  readonly fields: Record<string, string>;

  constructor(status: number, error: Record<string, unknown> | undefined) {
    const fields: Record<string, string> = {};
    for (const [key, value] of Object.entries(error ?? {})) {
      if (key !== "message" && typeof value === "string") fields[key] = value;
    }
    const message =
      (typeof error?.message === "string" && error.message) ||
      Object.values(fields)[0] ||
      "Something went wrong. Please try again.";
    super(CODES[status] ?? "server", message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
  }
}

const refresh = () => {
  refreshing ??= fetch("/api/v1/auth/refresh", {
    method: "POST",
    credentials: "same-origin",
  })
    .then(async (res) => {
      const body = (await res.json()) as ApiResponse<{ accessToken: string }>;
      setAccessToken(body.success ? body.data.accessToken : null);
      return body.success;
    })
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
};

/* Sends one request, refreshing once on a 401. FormData goes as multipart;
   anything else as JSON. */
async function send(
  method: string,
  path: string,
  body?: unknown,
  retried = false,
  signal?: AbortSignal,
): Promise<Response> {
  /* Login and signup failures are real 401s, not an expired session. */
  const isAuthCall =
    /^\/auth\/(login|signup|forgot-password|verify-reset-code|reset-password)/.test(
      path,
    );
  /* After a reload the token is gone: restore it from the cookie once, up
     front, so parallel calls do not each fail with a 401 first. */
  if (!accessToken && !isAuthCall && !retried) await refresh();

  const headers: Record<string, string> = { Accept: "application/json" };
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm)
    headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      method,
      headers,
      credentials: "same-origin",
      signal,
      body:
        body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(0, {
      message: "Could not reach Novex. Check your connection and try again.",
    });
  }

  if (res.status === 401 && !retried && !isAuthCall && (await refresh())) {
    return send(method, path, body, true, signal);
  }
  return res;
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await send(method, path, body);
  let parsed: ApiResponse<T>;
  try {
    parsed = (await res.json()) as ApiResponse<T>;
  } catch {
    throw new ApiError(res.status, undefined);
  }
  if (parsed.success === false) throw new ApiError(res.status, parsed.error);
  return parsed.data;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) =>
    request<T>("POST", path, body ?? {}),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  put: <T>(path: string, body: unknown) => request<T>("PUT", path, body),
  delete: <T>(path: string) => request<T>("DELETE", path),
  upload: <T>(path: string, form: FormData) => request<T>("POST", path, form),
  /** an event-stream POST; errors before the stream opens arrive as JSON */
  stream: async (path: string, body: unknown, signal?: AbortSignal) => {
    const res = await send("POST", path, body, false, signal);
    if (!res.ok) {
      const parsed = (await res
        .json()
        .catch(() => null)) as ApiResponse<never> | null;
      throw new ApiError(
        res.status,
        parsed && parsed.success === false ? parsed.error : undefined,
      );
    }
    return res;
  },
  /** raw bytes, for downloads; errors still arrive as the JSON envelope */
  blob: async (path: string) => {
    const res = await send("GET", path);
    if (!res.ok) {
      const parsed = (await res
        .json()
        .catch(() => null)) as ApiResponse<never> | null;
      throw new ApiError(
        res.status,
        parsed && parsed.success === false ? parsed.error : undefined,
      );
    }
    return res.blob();
  },
};
