import { getCache } from "@vercel/functions";
import { getStore } from "@netlify/blobs";

/* Short-lived key/value storage for online rooms. On Vercel it uses Vercel's Runtime Cache, exactly as before.
   Anywhere else (the Netlify copy) it uses Netlify Blobs, which has no built-in expiry, so each value carries
   its own expiry time and stale values read as missing. */
export type RoomStore = {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, opts: { ttl: number }): Promise<void>;
  delete(key: string): Promise<void>;
};

const onVercel = !!process.env.VERCEL;
let mode: "strong" | "eventual" = "strong";
export const setBlobMode = (m: "strong" | "eventual") => { mode = m; }; // temporary, for checking the Netlify copy

function vercelStore(): RoomStore {
  const c = getCache({ namespace: "ptt-room" });
  return {
    get: async <T>(key: string) => ((await c.get(key)) as T | null) ?? null,
    set: async (key, value, { ttl }) => { await c.set(key, value, { ttl }); },
    delete: async (key) => { await c.delete(key); },
  };
}

/* Netlify Blobs talks to its storage with fetch. Next.js patches the global fetch, so ask for an uncached request
   and log any failed call (host and status only) so problems show up in the function logs. */
const blobFetch: typeof fetch = async (input, init) => {
  const host = (() => { try { return new URL(String(input instanceof Request ? input.url : input)).host; } catch { return "?"; } })();
  console.log(`[room-store] ${init?.method || "GET"} ${host} start`);
  try {
    // use the runtime's own fetch, not the copy Next.js wraps for its data cache
    const raw = ((globalThis.fetch as unknown as { _nextOriginalFetch?: typeof fetch })._nextOriginalFetch) || globalThis.fetch;
    const t0 = Date.now();
    const slow = setTimeout(() => console.log(`[room-store] ${init?.method || "GET"} ${host} still waiting after 8s`), 8000);
    const got = await raw(input, init).finally(() => clearTimeout(slow));
    // read the whole body right away, so no half-read connection keeps the function from finishing
    const body = got.status === 204 || got.status === 304 || (init?.method || "").toUpperCase() === "HEAD" ? null : await got.arrayBuffer();
    const res = new Response(body, { status: got.status, statusText: got.statusText, headers: got.headers });
    if (Date.now() - t0 > 3000) console.log(`[room-store] ${init?.method || "GET"} ${host} took ${Date.now() - t0}ms`);
    console.log(`[room-store] ${init?.method || "GET"} ${host} -> ${res.status} in ${Date.now() - t0}ms`);
    if (!res.ok && res.status !== 404) console.log(`[room-store] ${init?.method || "GET"} ${host} -> ${res.status}`);
    return res;
  } catch (e) {
    console.log(`[room-store] ${init?.method || "GET"} ${host} failed: ${(e as Error)?.message}`);
    throw e;
  }
};

/* Passing our own do-nothing span makes the blobs library skip the platform's tracing wrapper, which kept
   store calls from ever finishing inside the Next.js function. */
const noSpan = { setAttributes: () => noSpan } as never;

let told = false;
function netlifyStore(): RoomStore {
  if (!told) {
    told = true;
    const g = globalThis as { netlifyBlobsContext?: unknown };
    console.log(`[room-store] blobs context: global=${!!g.netlifyBlobsContext} env=${!!process.env.NETLIFY_BLOBS_CONTEXT}`);
  }
  // strong consistency: every player polls about once a second and must see the latest move right away
  const s = getStore({ name: "ptt-room", consistency: mode, fetch: blobFetch });
  return {
    get: async <T>(key: string) => {
      const e = (await s.get(key, { type: "json", span: noSpan })) as { v: T; exp: number } | null;
      if (!e || typeof e !== "object") return null;
      if (e.exp && e.exp < Date.now()) { s.delete(key).catch(() => {}); return null; }
      return e.v ?? null;
    },
    set: async (key, value, { ttl }) => { await s.setJSON(key, { v: value, exp: Date.now() + ttl * 1000 }, { span: noSpan }); },
    delete: async (key) => { await s.delete(key); },
  };
}

export const roomStore = (): RoomStore => (onVercel ? vercelStore() : netlifyStore());
