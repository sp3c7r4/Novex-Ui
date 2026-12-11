/* @info - Forwards /api/v1 from the frontend Worker to the API Worker.
   In production the target is a service binding (a direct call inside
   Cloudflare), so the browser only ever talks to the frontend's own address:
   no CORS, and the refresh cookie stays first-party. In development the target
   is the local API over HTTP. The request keeps its public URL (so the API
   still sees https and marks the cookie Secure) and its Cloudflare headers
   (cf-connecting-ip: the API's login limits count real people, not this
   Worker). Streams both ways: uploads go in, server-sent events come out, and
   a closed tab aborts the API call (the stop button). */

export interface ApiTarget {
  fetch(request: Request): Promise<Response>;
}

const PREFIX = "/api/v1/";
/* Set by the platform for this hop, not by the caller. */
const DROP = new Set(["host", "connection", "keep-alive", "transfer-encoding"]);

export const isApiPath = (pathname: string) =>
  pathname === "/api/v1" || pathname.startsWith(PREFIX);

export function forwardedRequest(request: Request): Request {
  const headers = new Headers();
  for (const [name, value] of request.headers) {
    if (!DROP.has(name.toLowerCase())) headers.set(name, value);
  }
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  return new Request(request.url, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    redirect: "manual",
    signal: request.signal,
    // @ts-expect-error `duplex` is required for streamed bodies and missing from lib.dom
    duplex: "half",
  });
}

export async function proxyToApi(
  request: Request,
  target: ApiTarget,
): Promise<Response> {
  if (!isApiPath(new URL(request.url).pathname)) {
    return Response.json(
      { success: false, status: 404, error: { message: "Not found" } },
      { status: 404 },
    );
  }
  let upstream: Response;
  try {
    upstream = await target.fetch(forwardedRequest(request));
  } catch (error) {
    if (request.signal.aborted) throw error;
    return Response.json(
      {
        timestamp: new Date().toISOString(),
        status: 502,
        success: false,
        error: { message: "Could not reach Novex. Try again in a moment." },
      },
      { status: 502 },
    );
  }
  const headers = new Headers(upstream.headers);
  if (!headers.has("cache-control"))
    headers.set("cache-control", "private, no-store");
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers,
  });
}
