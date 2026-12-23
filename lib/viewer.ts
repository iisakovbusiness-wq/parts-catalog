import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "./auth";

/** Whoever is signed in, looked up once per request. */
export const getViewer = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user;
});

/** For every page and action: without a session there is nothing to see. */
export async function requireViewer() {
  return (await getViewer()) ?? redirect("/sign-in");
}

/** For everything that writes. A reader gets the answer of a page that does not exist. */
export async function requireEditor() {
  const viewer = await requireViewer();
  return viewer.role === "editor" ? viewer : notFound();
}
