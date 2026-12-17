import { handleLatest } from "../latest-release.mjs";

interface LatestEvent {
  url: URL;
  req: { method?: string };
}

export default async function latestReleaseMiddleware(event: LatestEvent, next: () => unknown): Promise<unknown> {
  const path = event.url.pathname;
  if (path !== "/api/latest" && path !== "/api/atualizar") return next();
  let payload: { version?: string } = {};
  if (path === "/api/atualizar") {
    try {
      payload = await (event.req as Request).json();
    } catch {
      payload = {};
    }
  }
  const result = await handleLatest(event.req.method, path, payload);
  return new Response(JSON.stringify(result.body), {
    status: result.status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
