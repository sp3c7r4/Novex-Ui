import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, api, setAccessToken } from "./api-client";

const envelope = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify({ timestamp: "t", status, ...body }), {
    status,
    headers: { "Content-Type": "application/json" },
  });

afterEach(() => {
  vi.unstubAllGlobals();
  setAccessToken(null);
});

describe("api client", () => {
  it("returns data and sends the in-memory bearer token", async () => {
    const fetchMock = vi.fn(async () =>
      envelope(200, { success: true, data: { ok: 1 } }),
    );
    vi.stubGlobal("fetch", fetchMock);
    setAccessToken("abc");
    expect(await api.get("/x")).toEqual({ ok: 1 });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("/api/v1/x");
    expect((init.headers as Record<string, string>).Authorization).toBe(
      "Bearer abc",
    );
  });

  it("on a 401, refreshes once and retries with the new token", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        envelope(401, { success: false, error: { message: "Token expired" } }),
      )
      .mockResolvedValueOnce(
        envelope(200, { success: true, data: { accessToken: "new" } }),
      )
      .mockResolvedValueOnce(envelope(200, { success: true, data: { ok: 2 } }));
    vi.stubGlobal("fetch", fetchMock);
    setAccessToken("expired");
    expect(await api.get("/x")).toEqual({ ok: 2 });
    expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/v1/auth/refresh");
    expect((fetchMock.mock.calls[2]?.[1] as RequestInit).headers).toMatchObject(
      {
        Authorization: "Bearer new",
      },
    );
  });

  it("does not loop when the refresh also fails", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        envelope(401, { success: false, error: { message: "Token expired" } }),
      )
      .mockResolvedValueOnce(
        envelope(401, { success: false, error: { message: "Signed out" } }),
      );
    vi.stubGlobal("fetch", fetchMock);
    setAccessToken("expired");
    await expect(api.get("/x")).rejects.toMatchObject({
      status: 401,
      code: "unauthorized",
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("never refreshes for a failed login", async () => {
    const fetchMock = vi.fn(async () =>
      envelope(401, {
        success: false,
        error: { message: "Invalid email or password." },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(api.post("/auth/login", {})).rejects.toThrow(
      "Invalid email or password.",
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("turns field errors into a message plus per-field messages", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        envelope(400, {
          success: false,
          error: { email: "Enter a valid email address" },
        }),
      ),
    );
    const error = (await api
      .post("/auth/signup", {})
      .catch((e) => e)) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.code).toBe("invalid");
    expect(error.message).toBe("Enter a valid email address");
    expect(error.fields).toEqual({ email: "Enter a valid email address" });
  });

  it("after a reload (no token), refreshes once up front for parallel calls", async () => {
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) =>
      url === "/api/v1/auth/refresh"
        ? envelope(200, { success: true, data: { accessToken: "fresh" } })
        : envelope(200, { success: true, data: { ok: 3 } }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await Promise.all([api.get("/a"), api.get("/b"), api.get("/c")]);
    const refreshes = fetchMock.mock.calls.filter(
      ([url]) => url === "/api/v1/auth/refresh",
    );
    const calls = fetchMock.mock.calls.filter(
      ([url]) => url !== "/api/v1/auth/refresh",
    );
    expect(refreshes).toHaveLength(1);
    expect(calls).toHaveLength(3);
    for (const [, init] of calls) {
      expect((init?.headers as Record<string, string>).Authorization).toBe(
        "Bearer fresh",
      );
    }
  });
});
