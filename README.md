# Trash Talk Casino

Source of the game live at https://trash-talk-casino.vercel.app (Vercel project `pass-the-trash`), taken from production deployment `dpl_6XF8VceAdRXsY8NAeM21kFasoeUJ`, the one that added the online lobbies.

Next.js app (`app/`) that serves the game from `public/game/`. Online rooms use `app/api/room`, ranked play uses `app/api/ranked`, and saves use `app/api/save` and `app/api/me`.

## Not in this repo
- **Keys and passwords.** These are set as Vercel environment variables: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` and `DEV_EMAILS`. Online rooms use the Vercel Runtime Cache, which needs no key.
- **Voice clips** (`public/game/vox/en_US-*/`, about 5,460 MP3s). `public/game/vox/index.json` is still here.
- **Videos** (`marketing/*.mp4`).

## Run
```
npm install
npm run dev
```
