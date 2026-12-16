import type { Metadata } from "next";
import { SITE_NAME } from "@/lib-site";

export const metadata: Metadata = { title: "Terms of Service · " + SITE_NAME };

const UPDATED = "December 11, 2026";

export default function Terms() {
  return (
    <main style={{ minHeight: "100dvh", background: "#0c2419", color: "#f2efe6", font: "16px/1.65 system-ui, sans-serif", padding: "28px clamp(16px,5vw,56px) 56px" }}>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <p><a href="/" style={{ color: "#efc04a" }}>← Back to the game</a></p>
        <h1 style={{ color: "#efc04a", fontSize: 34, margin: "8px 0 4px" }}>Terms of Service</h1>
        <p style={{ color: "#a9bdb2", marginTop: 0 }}>Last updated {UPDATED}</p>

        <p>These terms cover your use of {SITE_NAME} (the &ldquo;game&rdquo;), including its website, games and accounts. By playing, you agree to them. If you don&rsquo;t agree, please don&rsquo;t use the game.</p>

        <h2>1. Who can play</h2>
        <p>You must be at least 18 years old. The game has a casino theme, crude language and mature humor.</p>

        <h2>2. Pretend chips only: this is not gambling</h2>
        <p>Chips, ranked chips, pots, stacks and winnings in the game are pretend. They have no cash value, can&rsquo;t be bought, sold, traded or cashed out, and can&rsquo;t be exchanged for anything of value inside or outside the game. You may not use the game to bet real money, settle debts, or arrange payments between players. We may reset or adjust chip balances at any time.</p>

        <h2>3. Your account</h2>
        <p>You can play without an account. If you sign in (for example with Google), your progress, items, streak and rank are saved to your account. Keep your sign-in details secure; you&rsquo;re responsible for activity on your account. We may suspend or delete accounts that break these terms.</p>

        <h2>4. Virtual items and purchases</h2>
        <p>Outfits, accessories and other cosmetic items are a limited license to use them in the game. They have no cash value and aren&rsquo;t your property. If we offer items for real money, the price and any purchase terms will be shown before you pay. Purchases are final except where the law requires a refund. Paid items never include chips or anything that affects who wins.</p>

        <h2>5. Computer players and chat</h2>
        <p>Computer players &ldquo;talk trash&rdquo; and use profanity as part of the game. Their lines are for fun and aren&rsquo;t the views of anyone. In table chat and whispers, don&rsquo;t harass, threaten or abuse other people, post hateful or sexual content, share other people&rsquo;s personal information, or spam.</p>

        <h2>6. Fair play</h2>
        <p>Don&rsquo;t cheat, exploit bugs, use bots or scripts, interfere with the game or its servers, or try to access other people&rsquo;s accounts. We may remove results, chips, items or ranks gained unfairly.</p>

        <h2>7. Your information</h2>
        <p>If you sign in, we store your name, email address and game progress so your account works across devices. Without an account, progress is stored only on your device. We don&rsquo;t sell your personal information.</p>

        <h2>8. Changes and availability</h2>
        <p>The game is provided as-is and may change, pause or stop at any time. We may update these terms; the date above shows the latest version, and continuing to play means you accept the changes.</p>

        <h2>9. Limits on liability</h2>
        <p>To the extent the law allows, the game is provided without warranties, and we aren&rsquo;t liable for indirect or incidental losses, lost progress, or anything arising from your use of the game.</p>

        <h2>10. Credits</h2>
        <p>Face skin from &ldquo;Infinite, 3D Head Scan&rdquo; by Lee Perry-Smith (triplegangers.com), licensed CC BY 3.0, modified. Studio lighting from Poly Haven (CC0).</p>
        <p>Computer players and dealers on this website use avatars from the Microsoft Rocketbox Avatar Library, Copyright (c) 2020 Microsoft, used under the MIT License (<a href="/game/rb/LICENSE.txt">full license text</a>), converted and posed for the game.</p>
      </div>
    </main>
  );
}
