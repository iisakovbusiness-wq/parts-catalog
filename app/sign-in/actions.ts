"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { auth } from "@/lib/auth";

const credentials = z.object({ email: z.string().trim(), password: z.string() });

export interface SignInState {
  email: string;
  message?: string;
}

export async function signIn(_: SignInState, formData: FormData): Promise<SignInState> {
  const input = credentials.safeParse(Object.fromEntries(formData));
  if (!input.success) return { email: "", message: "Bitte E-Mail und Passwort eingeben." };
  try {
    await auth.api.signInEmail({ body: input.data });
  } catch (error) {
    // Only an answer about the input is one for the visitor. Anything else is a failure of the app.
    if (!(error instanceof APIError) || error.statusCode >= 500) throw error;
    return { email: input.data.email, message: "E-Mail oder Passwort stimmt nicht." };
  }
  redirect("/");
}

export async function signOut(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/sign-in");
}
