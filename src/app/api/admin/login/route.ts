import { NextResponse } from "next/server";
import { getAdminCookie, validAdminPassword } from "@/lib/admin-auth";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { password?: unknown };
    if (typeof body.password !== "string" || !validAdminPassword(body.password)) {
      return NextResponse.json({ error: "Incorrect admin password." }, { status: 401 });
    }
    const cookie = getAdminCookie();
    const response = NextResponse.json({ authenticated: true });
    response.cookies.set(cookie.name, cookie.value, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
    return response;
  } catch (error) {
    console.error("Admin login failed:", error);
    return NextResponse.json({ error: "Unable to sign in." }, { status: 500 });
  }
}
