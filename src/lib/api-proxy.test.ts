import { describe, expect, it, vi } from "vitest";
import { forwardedRequest, isApiPath, proxyToApi } from "./api-proxy";

const fake = (respond: (req: Request) => Response | Promise<Response>) => {
  const seen: Request[] = [];
  return {
    seen,
    fetch: vi.fn(async (req: Request) => {
      seen.push(req);
      return respond(req);
    }),
  };
};

describe("api proxy", () => {
  it("only forwards /api/v1 paths", async () => {
    expect(isApiPath("/api/v1")).toBe(true);
    expect(isApiPath("/api/v1/auth/me")).toBe(true);
    expect(isApiPath("/api/v10/x")).toBe(false);
    expect(isApiPath("/dashboard")).toBe(false);
    const target = fake(() => new Response("x"));
    const res = await proxyToApi(
      new Request("https://novex.example.com/admin"),
      target,
    );
    expect(res.status).toBe(404);
    expect(target.fetch).not.toHaveBeenCalled();
  });

  it("keeps the public URL, method, body and the Cloudflare client IP header", async () => {
    const target = fake(() => new Response("ok"));
    await proxyToApi(
      new Request("https://novex.example.com/api/v1/auth/login?x=1", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "cf-connecting-ip": "203.0.113.9",
          host: "novex.example.com",
          cookie: "nvx_rt=abc",
        },
        body: JSON.stringify({ a: 1 }),
      }),
      target,
    );
    const sent = target.seen[0] as Request;
    expect(sent.url).toBe("https://novex.example.com/api/v1/auth/login?x=1");
    expect(sent.method).toBe("POST");
    expect(sent.headers.get("cf-connecting-ip")).toBe("203.0.113.9");
    expect(sent.headers.get("cookie")).toBe("nvx_rt=abc");
    expect(sent.headers.get("host")).toBeNull();
    expect(await sent.json()).toEqual({ a: 1 });
  });

  it("sends no body for GET", () => {
    const sent = forwardedRequest(
      new Request("https://n.example.com/api/v1/x"),
    );
    expect(sent.body).toBeNull();
  });

  it("returns every Set-Cookie and adds no-store when the API sent no cache rule", async () => {
    const headers = new Headers({ "content-type": "application/json" });
    headers.append("set-cookie", "a=1; Path=/api/v1/auth; HttpOnly");
    headers.append("set-cookie", "b=2; Path=/; HttpOnly");
    const res = await proxyToApi(
      new Request("https://n.example.com/api/v1/auth/login", {
        method: "POST",
        body: "{}",
      }),
      fake(() => new Response("{}", { status: 201, headers })),
    );
    expect(res.status).toBe(201);
    expect(res.headers.getSetCookie()).toHaveLength(2);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });

  it("streams an event-stream response through without buffering it", async () => {
    const enc = new TextEncoder();
    const body = new ReadableStream({
      async start(c) {
        c.enqueue(enc.encode("event: token\ndata: {}\n\n"));
        c.enqueue(enc.encode("event: done\ndata: {}\n\n"));
        c.close();
      },
    });
    const res = await proxyToApi(
      new Request("https://n.example.com/api/v1/x", {
        method: "POST",
        body: "{}",
      }),
      fake(
        () =>
          new Response(body, {
            headers: { "content-type": "text/event-stream" },
          }),
      ),
    );
    expect(res.headers.get("content-type")).toBe("text/event-stream");
    expect(await res.text()).toContain("event: done");
  });

  it("answers a clean 502 in the API's envelope when the API is unreachable", async () => {
    const res = await proxyToApi(
      new Request("https://n.example.com/api/v1/x"),
      {
        fetch: async () => {
          throw new Error("connection refused");
        },
      },
    );
    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({
      success: false,
      status: 502,
      error: { message: expect.stringContaining("Could not reach") },
    });
  });

  it("passes the client's abort signal on, so the stop button stops the API", () => {
    const controller = new AbortController();
    const sent = forwardedRequest(
      new Request("https://n.example.com/api/v1/x", {
        signal: controller.signal,
      }),
    );
    controller.abort();
    expect(sent.signal.aborted).toBe(true);
  });
});
