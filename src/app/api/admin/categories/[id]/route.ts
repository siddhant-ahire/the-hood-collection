import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { categorySlug, parseCategoryInput } from "@/lib/category-input";
import { getPrisma } from "@/lib/prisma";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await isAdminAuthenticated()) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  try {
    const { id } = await params;
    if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: "Invalid category ID." }, { status: 400 });

    const parsed = parseCategoryInput(await request.json());
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const prisma = getPrisma();
    const current = await prisma.productCategory.findUnique({ where: { id } });
    if (!current) return NextResponse.json({ error: "Category not found." }, { status: 404 });

    const conflictingCategory = await prisma.productCategory.findUnique({ where: { name: parsed.category.name } });
    if (conflictingCategory && conflictingCategory.id !== id) {
      return NextResponse.json({ error: "A category with this name already exists." }, { status: 409 });
    }

    const baseSlug = categorySlug(parsed.category.name) || `category-${randomUUID()}`;
    let slug = baseSlug;
    let suffix = 2;
    while (true) {
      const conflictingSlug = await prisma.productCategory.findUnique({ where: { slug }, select: { id: true } });
      if (!conflictingSlug || conflictingSlug.id === id) break;
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const updated = await prisma.$transaction(async (transaction) => {
      const category = await transaction.productCategory.update({
        where: { id },
        data: { slug, ...parsed.category },
      });
      if (current.name !== category.name || current.sizes.join("\u0000") !== category.sizes.join("\u0000")) {
        await transaction.product.updateMany({
          where: { category: current.name },
          data: { category: category.name, sizes: category.sizes },
        });
      }
      return category;
    });

    return NextResponse.json({ category: updated });
  } catch (error) {
    console.error("Admin category update failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not update category." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await isAdminAuthenticated()) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  try {
    const { id } = await params;
    if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: "Invalid category ID." }, { status: 400 });

    const prisma = getPrisma();
    const category = await prisma.productCategory.findUnique({ where: { id } });
    if (!category) return NextResponse.json({ error: "Category not found." }, { status: 404 });
    const productCount = await prisma.product.count({ where: { category: category.name } });
    if (productCount > 0) {
      return NextResponse.json({ error: "Move or delete this category's products before deleting the category." }, { status: 409 });
    }
    await prisma.productCategory.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Admin category deletion failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not delete category." }, { status: 500 });
  }
}
