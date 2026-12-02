import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { toProduct } from "@/lib/db-mappers";
import { parseProductInput, productSlug, resolveStockBySize } from "@/lib/product-input";
import { getPrisma } from "@/lib/prisma";

export async function GET() {
  if (!await isAdminAuthenticated()) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  try {
    const products = await getPrisma().product.findMany({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json({ products: products.map(toProduct) });
  } catch (error) {
    console.error("Admin product list failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load products." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!await isAdminAuthenticated()) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  try {
    const parsed = parseProductInput(await request.json());
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const prisma = getPrisma();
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
    while (await prisma.product.findUnique({ where: { slug }, select: { id: true } })) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const lastOrderedProduct = await prisma.product.findFirst({
      orderBy: [{ displayOrder: "desc" }, { createdAt: "desc" }],
      select: { displayOrder: true },
    });
    const product = await prisma.product.create({
      data: {
        displayOrder: (lastOrderedProduct?.displayOrder ?? -1) + 1,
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
    return NextResponse.json({ product: toProduct(product) }, { status: 201 });
  } catch (error) {
    console.error("Admin product creation failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not create product." }, { status: 500 });
  }
}
