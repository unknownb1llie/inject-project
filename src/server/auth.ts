import "server-only";
import { nextCookies } from "better-auth/next-js";
import { io } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { serverEnv } from "@/lib/env";
import { createAuth, type Auth } from "@/server/auth-core";
import { db } from "@/server/db/client";

let instance: Auth | null = null;

export function auth(): Auth {
  if (instance) return instance;
  const env = serverEnv();
  instance = createAuth({ db: db(), baseURL: env.auth.url, secret: env.auth.secret, plugins: [nextCookies()] });
  return instance;
}

export type SessionUser = { id: string; name: string; email: string };

/** Current user for this request, or null. Reads cookies: render it inside a Suspense boundary. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const requestHeaders = await headers();
  // Better Auth reads the clock while checking the session: mark that as request-time IO.
  await io();
  const session = await auth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  return { id: session.user.id, name: session.user.name, email: session.user.email };
});

export async function requireUser(next: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  return user;
}
