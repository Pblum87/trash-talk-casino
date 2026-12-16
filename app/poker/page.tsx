import type { Metadata } from "next";
import { clerkOn } from "@/lib-clerk";
import { SITE_NAME } from "@/lib-site";
import GameFrame from "../game-frame";

export const metadata: Metadata = { title: "Texas Hold'em · " + SITE_NAME };

export default function Page() {
  return <GameFrame clerk={clerkOn} game="holdem" />;
}
