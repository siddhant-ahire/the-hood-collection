import type { Product as DbProduct } from "@/generated/prisma/client";
import type { Product } from "@/lib/types";

export function toProduct(product: DbProduct): Product {
  if (!product.category.trim()) throw new Error(`Product ${product.id} has an empty category.`);
  const sizes = product.sizes.filter((size) => typeof size === "string" && size.trim().length > 0);
  if (sizes.length !== product.sizes.length) throw new Error(`Product ${product.id} has an invalid size.`);

  const savedImages = product.imageUrls.filter((url) => typeof url === "string" && url.trim().length > 0);
  if (savedImages.length !== product.imageUrls.length) throw new Error(`Product ${product.id} has an invalid image URL.`);
  const imageUrls = [product.imageUrl, ...savedImages.filter((url) => url !== product.imageUrl)];

  const rawSizeStocks = product.sizeStocks;
  if (!rawSizeStocks || typeof rawSizeStocks !== "object" || Array.isArray(rawSizeStocks)) {
    throw new Error(`Product ${product.id} has invalid stock by size.`);
  }
  const savedStockBySize = rawSizeStocks as Record<string, unknown>;
  const hasSavedStock = sizes.some((size) => Object.prototype.hasOwnProperty.call(savedStockBySize, size));
  const stockBySize = hasSavedStock
    ? Object.fromEntries(sizes.map((size) => {
      const count = savedStockBySize[size] ?? 0;
      if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0) {
        throw new Error(`Product ${product.id} has invalid stock for size ${size}.`);
      }
      return [size, count];
    }))
    : distributeLegacyStock(product.stock, sizes);
  const stock = Object.values(stockBySize).reduce((total, count) => total + count, 0);
  if (!Number.isSafeInteger(stock)) throw new Error(`Product ${product.id} has invalid total stock.`);

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    category: product.category,
    description: product.description,
    price: product.price,
    image_url: imageUrls[0],
    image_urls: imageUrls,
    sizes,
    stock,
    stock_by_size: stockBySize,
  };
}

function distributeLegacyStock(stock: number, sizes: string[]): Record<string, number> {
  const safeStock = Number.isSafeInteger(stock) && stock > 0 ? stock : 0;
  const base = sizes.length ? Math.floor(safeStock / sizes.length) : 0;
  let remainder = sizes.length ? safeStock % sizes.length : 0;
  return Object.fromEntries(sizes.map((size) => {
    const count = base + (remainder > 0 ? 1 : 0);
    remainder = Math.max(0, remainder - 1);
    return [size, count];
  }));
}
