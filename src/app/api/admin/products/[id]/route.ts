import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { toProduct } from "@/lib/db-mappers";
import { parseProductInput, productSlug, resolveStockBySize } from "@/lib/product-input";
import { getPrisma } from "@/lib/prisma";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await isAdminAuthenticated()) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  try {
    const { id } = await params;
    if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });

    const parsed = parseProductInput(await request.json());
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const prisma = getPrisma();
    const current = await prisma.product.findUnique({ where: { id } });
    if (!current) return NextResponse.json({ error: "Product not found." }, { status: 404 });

    const category = await prisma.productCategory.findUnique({ where: { name: parsed.value.category } });
    if (!category) return NextResponse.json({ error: "Choose an existing category before saving this product." }, { status: 400 });
    const sizeStocks = resolveStockBySize(category.sizes, parsed.value.stockBySize, parsed.value.legacyStock);
    if (!sizeStocks) return NextResponse.json({ error: "Stock was provided for a size not in the selected category." }, { status: 400 });
    const stock = Object.values(sizeStocks).reduce((total, count) => total + count, 0);
    if (!Number.isSafeInteger(stock)) return NextResponse.json({ error: "Combined stock exceeds the supported limit." }, { status: 400 });

    const baseSlug = productSlug(parsed.value.name);
    if (!baseSlug) return NextResponse.json({ error: "Product name must include letters or numbers." }, { status: 400 });

    let slug = baseSlug;
    let suffix = 2;
    while (true) {
      const conflictingProduct = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
      if (!conflictingProduct || conflictingProduct.id === id) break;
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const product = await prisma.product.update({
      where: { id },
      data: {
        slug,
        name: parsed.value.name,
        category: parsed.value.category,
        description: parsed.value.description,
        price: parsed.value.price,
        imageUrl: parsed.value.imageUrls[0],
        imageUrls: parsed.value.imageUrls,
        sizes: category.sizes,
        stock,
        sizeStocks,
      },
    });
    return NextResponse.json({ product: toProduct(product) });
  } catch (error) {
    console.error("Admin product update failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not update product." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await isAdminAuthenticated()) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  try {
    const { id } = await params;
    if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });

    const prisma = getPrisma();
    const product = await prisma.product.findUnique({ where: { id }, select: { id: true } });
    if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });

    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Admin product deletion failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not delete product." }, { status: 500 });
  }
}
