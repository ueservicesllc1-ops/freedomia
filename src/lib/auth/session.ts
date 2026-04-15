import { cookies } from "next/headers";
import type { User } from "@/types/user";
import { mockUser } from "@/mocks/user";

export const AUTH_COOKIE_NAME = "freedom_ai_session";

export async function getSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const session = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!session) {
    return null;
  }

  return mockUser;
}
