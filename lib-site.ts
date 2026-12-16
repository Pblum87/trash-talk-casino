export const SITE_NAME = "Trash Talk Casino";
export const GAMES = [
  { slug: "pass-the-trash", game: "trash", name: "Pass the Trash", blurb: "One card each. Keep it or pass it left. Lowest card loses a life; last one standing takes the pot.", suit: "♣" },
  { slug: "poker", game: "holdem", name: "Texas Hold'em", blurb: "Classic poker against friends or computer players, with ranked tables to climb from Bronze to Champion.", suit: "♠" },
  { slug: "blackjack", game: "bj", name: "Blackjack", blurb: "Beat the dealer to 21. Play alone, with friends on one device, or ranked.", suit: "♥" },
  { slug: "baccarat", game: "bac", name: "Baccarat", blurb: "Bet on Player, Banker or Tie and watch the dealer flip. Closest to 9 wins.", suit: "♦" },
] as const;
