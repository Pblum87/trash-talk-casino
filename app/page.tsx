import { clerkOn } from "@/lib-clerk";
import GameFrame from "./game-frame";

/* The home page is the game's own main menu: your character, Customize, Shop, wallet and every game.
   /pass-the-trash, /poker and /blackjack open straight to one game. */
export default function Home() {
  return <GameFrame clerk={clerkOn} game="" />;
}
