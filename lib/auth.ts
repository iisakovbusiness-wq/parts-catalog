import "server-only";

import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";

import * as schema from "@/db/schema";

import { db } from "./db";

/** Used through auth.api only. No route exposes it, so its own endpoints cannot be called. */
export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true, disableSignUp: true },
  user: {
    additionalFields: {
      // input: false keeps the role out of everything a user can send.
      role: { type: [...schema.role.enumValues], required: true, input: false },
    },
  },
  // A page cannot write cookies, so a session is not extended while in use. It lasts a working day.
  session: { expiresIn: 10 * 60 * 60, disableSessionRefresh: true },
  plugins: [nextCookies()],
});
