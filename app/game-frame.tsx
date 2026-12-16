"use client";
import { useEffect, useRef } from "react";
import { useClerk, useUser } from "@clerk/nextjs";

/* The game runs as a static page in a full-screen frame. This page keeps the Clerk session fresh and opens
   Clerk's sign-in and account windows when the game asks for them. */
function Frame({ onMsg, reloadKey, src }: { onMsg: (t: string) => void; reloadKey: string; src: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const h = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== ref.current?.contentWindow) return;
      const t = e.data && typeof e.data === "object" ? e.data.ptt : null;
      if (typeof t === "string") onMsg(t);
    };
    addEventListener("message", h);
    return () => removeEventListener("message", h);
  }, [onMsg]);
  return (
    <iframe key={reloadKey} ref={ref} src={src} title="Game" allow="fullscreen"
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", border: 0, display: "block" }} />
  );
}

function WithClerk({ src }: { src: string }) {
  const clerk = useClerk();
  const { isLoaded, user } = useUser();
  if (!isLoaded) return <div style={{ position: "fixed", inset: 0, background: "#0c2419" }} />;
  return <Frame src={src} reloadKey={"u:" + (user?.id ?? "")} onMsg={(t) => {
    if (t === "signin") clerk.openSignIn({});
    else if (t === "account") clerk.openUserProfile({});
  }} />;
}

export default function GameFrame({ clerk, game }: { clerk: boolean; game: string }) {
  const src = "/game/index.html" + (game ? "?game=" + encodeURIComponent(game) : "");
  if (clerk) return <WithClerk src={src} />;
  return <Frame src={src} reloadKey="local" onMsg={(t) => { if (t === "signin") alert("Sign-in isn't switched on for this site yet."); }} />;
}
