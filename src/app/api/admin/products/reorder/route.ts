import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getPrisma } from "@/lib/prisma";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_PRODUCTS = 5000;

export async function POST(request: Request) {
  if (!await isAdminAuthenticated()) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  try {
    const body: unknown = await request.json();
    const productIds = typeof body === "object" && body !== null && "productIds" in body
      ? body.productIds
      : undefined;
    if (
      !Array.isArray(productIds)
      || productIds.length > MAX_PRODUCTS
      || productIds.some((id) => typeof id !== "string" || !UUID_PATTERN.test(id))
      || new Set(productIds).size !== productIds.length
    ) {
      return NextResponse.json({ error: "Provide a unique ordered list of valid product IDs." }, { status: 400 });
    }

    const prisma = getPrisma();
    const existing = await prisma.product.findMany({ select: { id: true } });
    const submittedIds = new Set(productIds);
    if (
      existing.length !== productIds.length
      || existing.some(({ id }) => !submittedIds.has(id))
    ) {
      return NextResponse.json({ error: "The product list changed. Refresh and try again." }, { status: 409 });
    }

    await prisma.$transaction(
      productIds.map((id, displayOrder) => prisma.product.update({
        where: { id },
        data: { displayOrder },
        select: { id: true },
      })),
    );
    return NextResponse.json({ saved: true });
  } catch (error) {
    console.error("Admin product ordering failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not save product order." }, { status: 500 });
  }
}
