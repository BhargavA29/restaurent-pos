import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readSession, SESSION_COOKIE } from "./session";

/** Returns the signed-in owner if a valid session cookie is present, or null. */
export async function getOptionalOwner() {
  const jar = await cookies();
  return readSession(jar.get(SESSION_COOKIE)?.value);
}

/** Use in server components and actions: returns the signed-in owner or sends them to /login. */
export async function requireOwner() {
  const session = await getOptionalOwner();
  if (!session) redirect("/login");
  return session;
}
