import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "hood_admin";

function sessionToken(password: string): string {
  return createHmac("sha256", password).update("the-hood-admin-session").digest("hex");
}

export function validAdminPassword(value: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const actualBuffer = Buffer.from(value);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

export function getAdminCookie(): { name: string; value: string } {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) throw new Error("ADMIN_PASSWORD is not configured.");
  return { name: COOKIE_NAME, value: sessionToken(password) };
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return false;
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return false;
  const actualBuffer = Buffer.from(token);
  const expectedBuffer = Buffer.from(sessionToken(password));
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}
