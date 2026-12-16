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

function vercelStore(): RoomStore {
  const c = getCache({ namespace: "ptt-room" });
  return {
    get: async <T>(key: string) => ((await c.get(key)) as T | null) ?? null,
    set: async (key, value, { ttl }) => { await c.set(key, value, { ttl }); },
    delete: async (key) => { await c.delete(key); },
  };
}

/* Netlify Blobs talks to its storage with fetch. This uses the runtime's own fetch (not the copy Next.js wraps),
   reads every response in full (a half-read response kept the function from finishing, so every room call timed
   out), and logs failed or slow calls (host and status only) to the function logs. */
const blobFetch: typeof fetch = async (input, init) => {
  const host = (() => { try { return new URL(String(input instanceof Request ? input.url : input)).host; } catch { return "?"; } })();
  try {
    // use the runtime's own fetch, not the copy Next.js wraps for its data cache
    const raw = ((globalThis.fetch as unknown as { _nextOriginalFetch?: typeof fetch })._nextOriginalFetch) || globalThis.fetch;
    const t0 = Date.now();
    const slow = setTimeout(() => console.error(`[room-store] ${init?.method || "GET"} ${host} still waiting after 8s`), 8000);
    const got = await raw(input, init).finally(() => clearTimeout(slow));
    // read the whole body right away, so no half-read connection keeps the function from finishing
    const body = got.status === 204 || got.status === 304 || (init?.method || "").toUpperCase() === "HEAD" ? null : await got.arrayBuffer();
    const res = new Response(body, { status: got.status, statusText: got.statusText, headers: got.headers });
    if (Date.now() - t0 > 3000) console.error(`[room-store] ${init?.method || "GET"} ${host} took ${Date.now() - t0}ms`);
    if (!res.ok && res.status !== 404) console.error(`[room-store] ${init?.method || "GET"} ${host} -> ${res.status}`);
    return res;
  } catch (e) {
    console.error(`[room-store] ${init?.method || "GET"} ${host} failed: ${(e as Error)?.message}`);
    throw e;
  }
};

/* A do-nothing span: the blobs library then skips the platform's tracing wrapper, one less moving part per call. */
const noSpan = { setAttributes: () => noSpan } as never;

function netlifyStore(): RoomStore {
  // strong consistency: every player polls about once a second and must see the latest move right away
  const s = getStore({ name: "ptt-room", consistency: "strong", fetch: blobFetch });
  return {
    get: async <T>(key: string) => {
      const e = (await s.get(key, { type: "json", span: noSpan })) as { v: T; exp: number } | null;
      if (!e || typeof e !== "object") return null;
      if (e.exp && e.exp < Date.now()) { await s.delete(key).catch(() => {}); return null; }
      return e.v ?? null;
    },
    set: async (key, value, { ttl }) => { await s.setJSON(key, { v: value, exp: Date.now() + ttl * 1000 }, { span: noSpan }); },
    delete: async (key) => { await s.delete(key); },
  };
}

export const roomStore = (): RoomStore => (onVercel ? vercelStore() : netlifyStore());
