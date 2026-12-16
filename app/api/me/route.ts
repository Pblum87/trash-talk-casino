import { auth, currentUser } from "@clerk/nextjs/server";
import { clerkOn } from "@/lib-clerk";

export async function GET() {
  if (!clerkOn) return Response.json({ signedIn: false, available: false });
  const { userId } = await auth();
  if (!userId) return Response.json({ signedIn: false, available: true });
  const u = await currentUser();
  const name = u?.firstName || u?.username || u?.primaryEmailAddress?.emailAddress?.split("@")[0] || "Player";
  /* the owner's accounts (DEV_EMAILS, a private project setting) get every item and the developer extras */
  const devs = (process.env.DEV_EMAILS || "").toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);
  const dev = !!u?.emailAddresses.some((e) => e.verification?.status === "verified" && devs.includes(e.emailAddress.toLowerCase()));
  return Response.json({ signedIn: true, available: true, id: userId, name, dev });
}
