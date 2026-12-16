/* Sign-in works once Clerk is connected to this project from the Vercel Marketplace (it adds these keys).
   Until then the game still runs, with progress kept on the device. */
export const clerkOn = !!(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);
