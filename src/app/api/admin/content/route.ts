import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { parseStorefrontContent, getStorefrontContent } from "@/lib/storefront-content";
import { getPrisma } from "@/lib/prisma";

export async function GET() {
  if (!await isAdminAuthenticated()) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  try {
    return NextResponse.json({ content: await getStorefrontContent() });
  } catch (error) {
    console.error("Admin storefront content load failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load storefront content." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  if (!await isAdminAuthenticated()) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  try {
    const parsed = parseStorefrontContent(await request.json());
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

    await getPrisma().storefrontContent.upsert({
      where: { id: "storefront" },
      create: { id: "storefront", ...parsed.content },
      update: parsed.content,
    });
    return NextResponse.json({ content: parsed.content });
  } catch (error) {
    console.error("Admin storefront content save failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not save storefront content." }, { status: 500 });
  }
}
