import { auth, clerkClient } from "@clerk/nextjs/server";
import { clerkOn } from "@/lib-clerk";

type Ranked = { tro: number; games: number; wins: number; at: number };
const num = (v: unknown) => Math.max(0, Math.floor(Number(v)) || 0);

/* Ranked results live in each account's public metadata; the leaderboard reads the top players from Clerk. */
export async function GET(req: Request) {
  if (!clerkOn) return new Response(null, { status: 503 });
  const cc = await clerkClient();
  if (new URL(req.url).searchParams.get("me")) {
    const { userId } = await auth();
    if (!userId) return new Response(null, { status: 401 });
    const u = await cc.users.getUser(userId);
    return Response.json({ me: (u.publicMetadata as { ranked?: Ranked }).ranked ?? null });
  }
  const { data } = await cc.users.getUserList({ limit: 500, orderBy: "-updated_at" });
  const list = data
    .map((u) => ({ id: u.id, name: u.firstName || u.username || "Player", r: (u.publicMetadata as { ranked?: Ranked }).ranked }))
    .filter((x) => x.r && x.r.games > 0)
    .map((x) => ({ id: x.id, name: x.name, tro: num(x.r!.tro), games: num(x.r!.games), wins: num(x.r!.wins) }))
    .sort((a, b) => b.tro - a.tro)
    .slice(0, 25);
  return Response.json({ list }, { headers: { "cache-control": "s-maxage=30, stale-while-revalidate=60" } });
}

export async function PUT(req: Request) {
  if (!clerkOn) return new Response(null, { status: 503 });
  const { userId } = await auth();
  if (!userId) return new Response(null, { status: 401 });
  let b: Partial<Ranked>;
  try { b = await req.json(); } catch { return new Response("bad json", { status: 400 }); }
  const ranked: Ranked = { tro: Math.min(num(b.tro), 100000), games: num(b.games), wins: num(b.wins), at: Date.now() };
  await (await clerkClient()).users.updateUserMetadata(userId, { publicMetadata: { ranked } });
  return Response.json({ ok: true });
}
