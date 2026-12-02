import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { categorySlug, parseCategoryInput } from "@/lib/category-input";
import { getPrisma } from "@/lib/prisma";

export async function GET() {
  if (!await isAdminAuthenticated()) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  try {
    const categories = await getPrisma().productCategory.findMany({ orderBy: { name: "asc" } });
    return NextResponse.json({ categories });
  } catch (error) {
    console.error("Admin category list failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load categories." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!await isAdminAuthenticated()) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  try {
    const parsed = parseCategoryInput(await request.json());
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const prisma = getPrisma();
    const baseSlug = categorySlug(parsed.category.name) || `category-${randomUUID()}`;
    let slug = baseSlug;
    let suffix = 2;
    while (await prisma.productCategory.findUnique({ where: { slug }, select: { id: true } })) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const category = await prisma.productCategory.create({ data: { slug, ...parsed.category } });
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    console.error("Admin category creation failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not create category." }, { status: 500 });
  }
}
