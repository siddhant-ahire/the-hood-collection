import type { Product } from "@/lib/types";
import type { Prisma } from "@/generated/prisma/client";
import type { ProductSortOrder } from "@/lib/types";

const PAGE_SIZE = 24;

export async function getProductListing({
  query,
  category,
  sort,
  page: requestedPage,
}: {
  query: string;
  category: string;
  sort: ProductSortOrder;
  page: number;
}) {
  const { getPrisma } = await import("@/lib/prisma");
  const { toProduct } = await import("@/lib/db-mappers");
  const prisma = getPrisma();
  const normalizedQuery = query.trim().slice(0, 120);
  const normalizedCategory = category.trim();
  const where: Prisma.ProductWhereInput = {
    ...(normalizedCategory ? { category: normalizedCategory } : {}),
    ...(normalizedQuery ? {
      OR: [
        { name: { contains: normalizedQuery, mode: "insensitive" } },
        { category: { contains: normalizedQuery, mode: "insensitive" } },
        { description: { contains: normalizedQuery, mode: "insensitive" } },
      ],
    } : {}),
  };
  const safeRequestedPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const requestedOffset = (safeRequestedPage - 1) * PAGE_SIZE;
  let totalProducts: number;
  let page: number;
  let products;
  if (sort === "most-liked") {
    const pattern = `%${normalizedQuery}%`;
    const getRanked = (offset: number) => prisma.$queryRaw<{ id: string }[]>`
      SELECT p.id
      FROM products AS p
      LEFT JOIN product_reactions AS r
        ON r.product_id = p.id AND r.reaction = 'LIKE'
      WHERE (${normalizedCategory} = '' OR p.category = ${normalizedCategory})
        AND (
          ${normalizedQuery} = ''
          OR p.name ILIKE ${pattern}
          OR p.category ILIKE ${pattern}
          OR p.description ILIKE ${pattern}
        )
      GROUP BY p.id, p.created_at, p.display_order
      ORDER BY COUNT(r.id) DESC, p.display_order ASC, p.created_at ASC
      LIMIT ${PAGE_SIZE} OFFSET ${offset}
    `;
    const [count, rankedResult] = await Promise.all([
      prisma.product.count({ where }),
      getRanked(requestedOffset),
    ]);
    let ranked = rankedResult;
    totalProducts = count;
    const totalPages = Math.max(1, Math.ceil(totalProducts / PAGE_SIZE));
    page = Math.min(safeRequestedPage, totalPages);
    if (page !== safeRequestedPage) ranked = await getRanked((page - 1) * PAGE_SIZE);
    const records = ranked.length
      ? await prisma.product.findMany({ where: { id: { in: ranked.map((item) => item.id) } } })
      : [];
    const recordsById = new Map(records.map((product) => [product.id, product]));
    products = ranked.flatMap(({ id }) => {
      const product = recordsById.get(id);
      return product ? [product] : [];
    });
  } else {
    const orderBy = sort === "price-low"
      ? [{ price: "asc" as const }, { displayOrder: "asc" as const }, { createdAt: "asc" as const }]
      : sort === "price-high"
        ? [{ price: "desc" as const }, { displayOrder: "asc" as const }, { createdAt: "asc" as const }]
        : [{ displayOrder: "asc" as const }, { createdAt: "asc" as const }];
    const [count, pageProductsResult] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({ where, orderBy, skip: requestedOffset, take: PAGE_SIZE }),
    ]);
    let pageProducts = pageProductsResult;
    totalProducts = count;
    const totalPages = Math.max(1, Math.ceil(totalProducts / PAGE_SIZE));
    page = Math.min(safeRequestedPage, totalPages);
    if (page !== safeRequestedPage) {
      pageProducts = await prisma.product.findMany({ where, orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE });
    }
    products = pageProducts;
  }

  const totalPages = Math.max(1, Math.ceil(totalProducts / PAGE_SIZE));

  return {
    products: products.map(toProduct),
    query: normalizedQuery,
    category: normalizedCategory,
    sort,
    page,
    pageSize: PAGE_SIZE,
    totalProducts,
    totalPages,
  };
}

export async function getProduct(slug: string): Promise<Product | undefined> {
  const { getPrisma } = await import("@/lib/prisma");
  const { toProduct } = await import("@/lib/db-mappers");
  const product = await getPrisma().product.findUnique({ where: { slug } });
  return product ? toProduct(product) : undefined;
}
