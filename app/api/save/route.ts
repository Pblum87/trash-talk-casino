import { auth, clerkClient } from "@clerk/nextjs/server";
import { clerkOn } from "@/lib-clerk";

/* Each player's save (chips, items, streak, rank, look, name) lives in their own Clerk account's private metadata. */
export async function GET() {
  if (!clerkOn) return new Response(null, { status: 503 });
  const { userId } = await auth();
  if (!userId) return new Response(null, { status: 401 });
  const u = await (await clerkClient()).users.getUser(userId);
  return Response.json({ save: (u.privateMetadata as { save?: unknown }).save ?? null });
}

export async function PUT(req: Request) {
  if (!clerkOn) return new Response(null, { status: 503 });
  const { userId } = await auth();
  if (!userId) return new Response(null, { status: 401 });
  const text = await req.text();
  if (text.length > 6000) return new Response("too large", { status: 413 });
  let save: unknown;
  try { save = JSON.parse(text); } catch { return new Response("bad json", { status: 400 }); }
  if (!save || typeof save !== "object" || Array.isArray(save)) return new Response("bad save", { status: 400 });
  await (await clerkClient()).users.updateUserMetadata(userId, { privateMetadata: { save } });
  return Response.json({ ok: true });
}
