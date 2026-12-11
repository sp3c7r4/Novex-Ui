import { getCloudflareContext } from "@opennextjs/cloudflare";
import { type ApiTarget, proxyToApi } from "@/lib/api-proxy";

/* Always live: never cached or prerendered. */
export const dynamic = "force-dynamic";

/* Production: the API Worker through the `API` service binding. Development
   (no binding): the local API at API_ORIGIN, default `wrangler dev`. */
function target(): ApiTarget {
  try {
    const bound = (getCloudflareContext().env as { API?: ApiTarget }).API;
    if (bound) return bound;
  } catch {
    /* not running on Cloudflare */
  }
  const origin = process.env.API_ORIGIN ?? "http://localhost:8787";
  return {
    fetch: (request) => {
      const url = new URL(request.url);
      return fetch(
        new Request(new URL(url.pathname + url.search, origin), request),
      );
    },
  };
}

const handle = (request: Request) => proxyToApi(request, target());

export {
  handle as DELETE,
  handle as GET,
  handle as HEAD,
  handle as OPTIONS,
  handle as PATCH,
  handle as POST,
  handle as PUT,
};
