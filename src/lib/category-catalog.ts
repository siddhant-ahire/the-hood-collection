import { getPrisma } from "@/lib/prisma";
import type { ProductCategory } from "@/lib/types";

export async function getProductCategories(): Promise<ProductCategory[]> {
  const categories = await getPrisma().productCategory.findMany({ orderBy: { name: "asc" } });
  return categories.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    sizes: category.sizes,
  }));
}
