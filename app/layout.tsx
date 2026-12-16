import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkOn } from "@/lib-clerk";

export const metadata: Metadata = {
  title: "Trash Talk Casino",
  description: "Trash Talk Casino: Pass the Trash, Texas Hold'em and Blackjack in a 3D card room, with computer players who talk trash. Pretend chips only.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0c2419" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#0c2419" }}>
        {clerkOn ? <ClerkProvider>{children}</ClerkProvider> : children}
      </body>
    </html>
  );
}
