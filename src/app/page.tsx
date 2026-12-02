import { getProductListing } from "@/lib/catalog";
import { ProductGrid } from "@/components/product-grid";
import { ContactStoreSection } from "@/components/contact-store-section";
import { getStorefrontContent } from "@/lib/storefront-content";
import { getProductCategories } from "@/lib/category-catalog";
import type { ProductSortOrder } from "@/lib/types";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function HomePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const query = firstParam(params.q).slice(0, 120);
  const category = firstParam(params.category);
  const sortValue = firstParam(params.sort);
  const sort: ProductSortOrder = ["featured", "price-low", "price-high", "most-liked"].includes(sortValue)
    ? sortValue as ProductSortOrder
    : "featured";
  const parsedPage = Number.parseInt(firstParam(params.page), 10);
  const requestedPage = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const [listing, content, categories] = await Promise.all([
    getProductListing({ query, category, sort, page: requestedPage }),
    getStorefrontContent(),
    getProductCategories(),
  ]);
  return (
    <main>
      <ProductGrid
        products={listing.products}
        categories={categories}
        content={content}
        filters={{ query: listing.query, category: listing.category, sort: listing.sort, page: listing.page }}
        totalProducts={listing.totalProducts}
        totalPages={listing.totalPages}
        pageSize={listing.pageSize}
      />
      <ContactStoreSection content={content} />
    </main>
  );
}
