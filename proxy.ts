import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { clerkOn } from "./lib-clerk";

export default clerkOn ? clerkMiddleware() : () => NextResponse.next();

export const config = {
  matcher: ["/((?!_next|game/|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|txt|webmanifest)).*)", "/(api)(.*)"],
};
