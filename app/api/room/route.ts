import { roomStore, setBlobMode } from "@/lib-room-store";

/* Online lobbies. A table is a "room" named ptt-XXXX (the 4-letter code). Every player (one browser tab) owns one
   record in short-lived storage (Vercel Runtime Cache, or Netlify Blobs on the Netlify copy): their presence (name, look, role, last move) and their last few messages. A
   player only ever writes their own record, so two phones never overwrite each other. Everyone polls GET about
   once a second, which is plenty for turn-based card games. Rooms expire on their own a few hours after they go quiet. */

export const dynamic = "force-dynamic";

const ROOM = /^ptt-(?:[a-z]{4}|hall)$/; // a 4-letter table, or the hall where public lobbies are listed
const PEER = /^[a-z0-9]{12,24}$/;
const TTL = 4 * 3600; // seconds a quiet room is kept
const GONE = 15000; // ms without a heartbeat before a player counts as gone
const KEEP = 40; // messages kept per player
const MAX_BODY = 120_000;

type Msg = { seq: number; topic: string; data: unknown; to?: string };
type Rec = { presence: Record<string, unknown>; seen: number; seq: number; msgs: Msg[] };

const cache = roomStore;
const recKey = (r: string, p: string) => `${r}:u:${p}`;
const listKey = (r: string) => `${r}:peers`;
const json = (d: unknown, status = 200) =>
  Response.json(d, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(req: Request) {
  const u = new URL(req.url);
  setBlobMode(u.searchParams.get("dbg") === "e" ? "eventual" : "strong");
  const r = u.searchParams.get("r") || "", me = u.searchParams.get("p") || "";
  if (!ROOM.test(r) || !PEER.test(me)) return json({ error: "bad room or player" }, 400);
  let since: Record<string, number> = {};
  try { since = JSON.parse(u.searchParams.get("since") || "{}") || {}; } catch { since = {}; }
  const c = cache(), now = Date.now();
  const ids = (await c.get<string[]>(listKey(r))) || [];
  const recs = await Promise.all(ids.map((id) => c.get<Rec>(recKey(r, id))));
  const peers: { peer: string; presence: Record<string, unknown> }[] = [];
  const msgs: { peer: string; seq: number; topic: string; data: unknown }[] = [];
  const seqs: Record<string, number> = {};
  ids.forEach((id, i) => {
    const rec = recs[i];
    if (!rec || now - rec.seen > GONE) return;
    peers.push({ peer: id, presence: rec.presence || {} });
    seqs[id] = rec.seq;
    if (id === me) return;
    const from = +since[id] || 0;
    for (const m of rec.msgs || []) {
      if (m.seq <= from) continue;
      if (m.to && m.to !== me) continue; // private messages (a player's hidden cards) only reach that player
      msgs.push({ peer: id, seq: m.seq, topic: m.topic, data: m.data });
    }
  });
  return json({ peers, msgs, seqs, now });
}

export async function POST(req: Request) {
  const text = await req.text();
  if (text.length > MAX_BODY) return json({ error: "too large" }, 413);
  let b: { r?: string; p?: string; presence?: Record<string, unknown>; emit?: { topic?: string; data?: unknown }; leave?: boolean };
  try { b = JSON.parse(text); } catch { return json({ error: "bad json" }, 400); }
  const r = String(b.r || ""), p = String(b.p || "");
  if (!ROOM.test(r) || !PEER.test(p)) return json({ error: "bad room or player" }, 400);
  const c = cache(), now = Date.now();

  if (b.leave) {
    await c.delete(recKey(r, p));
    const ids = (await c.get<string[]>(listKey(r))) || [];
    await c.set(listKey(r), ids.filter((x) => x !== p), { ttl: TTL });
    return json({ ok: true });
  }

  const rec: Rec = (await c.get<Rec>(recKey(r, p))) || { presence: {}, seen: 0, seq: 0, msgs: [] };
  if (b.presence && typeof b.presence === "object" && !Array.isArray(b.presence)) rec.presence = { ...rec.presence, ...b.presence };
  if (b.emit && typeof b.emit.topic === "string" && /^[a-z]{1,16}$/.test(b.emit.topic)) {
    const topic = b.emit.topic, data = b.emit.data;
    const to = data && typeof data === "object" && typeof (data as { to?: unknown }).to === "string" ? (data as { to: string }).to : undefined;
    rec.seq += 1;
    // a table "state" message is a full snapshot, so only the newest one is worth keeping
    if (topic === "state") rec.msgs = rec.msgs.filter((m) => m.topic !== "state");
    rec.msgs.push({ seq: rec.seq, topic, data, ...(to ? { to } : {}) });
    if (rec.msgs.length > KEEP) rec.msgs = rec.msgs.slice(-KEEP);
  }
  rec.seen = now;
  await c.set(recKey(r, p), rec, { ttl: TTL });

  // keep this player listed in the room (and drop anyone long gone)
  const ids = (await c.get<string[]>(listKey(r))) || [];
  if (!ids.includes(p) || ids.length > 12) {
    const recs = await Promise.all(ids.map((id) => (id === p ? Promise.resolve(rec) : (c.get<Rec>(recKey(r, id))))));
    const keep = ids.filter((id, i) => recs[i] && now - (recs[i] as Rec).seen < 10 * 60_000);
    if (!keep.includes(p)) keep.push(p);
    await c.set(listKey(r), keep.slice(-12), { ttl: TTL });
  }
  return json({ ok: true, seq: rec.seq });
}
