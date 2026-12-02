import type { Category } from "@/lib/types";

export interface ProductInput {
  name: string;
  category: Category;
  description: string;
  price: number;
  imageUrls: string[];
  stockBySize: Record<string, number> | null;
  legacyStock: number;
}

export type ProductInputResult =
  | { ok: true; value: ProductInput }
  | { ok: false; error: string };

export function parseProductInput(value: unknown): ProductInputResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, error: "Product details are required." };
  }

  const body = value as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const inputImages = Array.isArray(body.image_urls) ? body.image_urls : [body.image_url];
  const imageUrls = inputImages
    .filter((image): image is string => typeof image === "string")
    .map((image) => image.trim())
    .filter(Boolean);
  const category = typeof body.category === "string" ? body.category.trim() : "";

  if (!name || name.length > 120) {
    return { ok: false, error: "Product name must be between 1 and 120 characters." };
  }
  if (!category || category.length > 60) {
    return { ok: false, error: "Choose a category with a name of 1 to 60 characters." };
  }
  if (description.length > 2000) {
    return { ok: false, error: "Description must be 2000 characters or fewer." };
  }
  if (typeof body.price !== "number" || !Number.isSafeInteger(body.price) || body.price < 1) {
    return { ok: false, error: "Price must be a whole number greater than zero." };
  }
  if (imageUrls.length < 1 || imageUrls.length > 10 || imageUrls.length !== inputImages.length) {
    return { ok: false, error: "Add between 1 and 10 valid product images." };
  }
  for (const imageUrl of imageUrls) {
    try {
      const parsedUrl = new URL(imageUrl);
      if (!["http:", "https:"].includes(parsedUrl.protocol)) throw new Error("invalid protocol");
    } catch {
      return { ok: false, error: "Enter valid HTTP or HTTPS product image URLs." };
    }
  }

  let stockBySize: Record<string, number> | null = null;
  if (body.stock_by_size !== undefined) {
    if (!body.stock_by_size || typeof body.stock_by_size !== "object" || Array.isArray(body.stock_by_size)) {
      return { ok: false, error: "Enter stock for each available size." };
    }
    const entries = Object.entries(body.stock_by_size);
    stockBySize = Object.fromEntries(entries);
    if (entries.some(([size, count]) => !size.trim() || typeof count !== "number" || !Number.isSafeInteger(count) || count < 0)) {
      return { ok: false, error: "Stock by size must use whole numbers and cannot be negative." };
    }
  }

  const legacyStock = body.stock === undefined ? 0 : body.stock;
  if (typeof legacyStock !== "number" || !Number.isSafeInteger(legacyStock) || legacyStock < 0) {
    return { ok: false, error: "Stock must be a whole number and cannot be negative." };
  }

  return {
    ok: true,
    value: {
      name,
      category,
      description,
      price: body.price,
      imageUrls,
      stockBySize,
      legacyStock,
    },
  };
}

export function resolveStockBySize(
  sizes: string[],
  stockBySize: Record<string, number> | null,
  legacyStock: number,
): Record<string, number> | null {
  if (!stockBySize) {
    const base = sizes.length ? Math.floor(legacyStock / sizes.length) : 0;
    let remainder = sizes.length ? legacyStock % sizes.length : 0;
    return Object.fromEntries(sizes.map((size) => {
      const count = base + (remainder > 0 ? 1 : 0);
      remainder = Math.max(0, remainder - 1);
      return [size, count];
    }));
  }

  const unknownSizes = Object.keys(stockBySize).filter((size) => !sizes.includes(size));
  if (unknownSizes.length) return null;
  return Object.fromEntries(sizes.map((size) => [size, stockBySize[size] ?? 0]));
}

export function productSlug(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
