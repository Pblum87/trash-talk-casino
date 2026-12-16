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

function netlifyStore(): RoomStore {
  // strong consistency: every player polls about once a second and must see the latest move right away
  const s = getStore({ name: "ptt-room", consistency: "strong" });
  return {
    get: async <T>(key: string) => {
      const e = (await s.get(key, { type: "json" })) as { v: T; exp: number } | null;
      if (!e || typeof e !== "object") return null;
      if (e.exp && e.exp < Date.now()) { s.delete(key).catch(() => {}); return null; }
      return e.v ?? null;
    },
    set: async (key, value, { ttl }) => { await s.setJSON(key, { v: value, exp: Date.now() + ttl * 1000 }); },
    delete: async (key) => { await s.delete(key); },
  };
}

export const roomStore = (): RoomStore => (onVercel ? vercelStore() : netlifyStore());
