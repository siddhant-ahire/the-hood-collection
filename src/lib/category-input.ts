import type { ProductCategory } from "@/lib/types";

export type CategoryInputResult =
  | { ok: true; category: Omit<ProductCategory, "id" | "slug"> }
  | { ok: false; error: string };

export function parseCategoryInput(value: unknown): CategoryInputResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, error: "Category details are required." };
  }

  const body = value as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (!name || name.length > 60) {
    return { ok: false, error: "Category name must be between 1 and 60 characters." };
  }
  if (description.length > 1000) {
    return { ok: false, error: "Category description must be 1000 characters or fewer." };
  }
  if (!Array.isArray(body.sizes) || body.sizes.length < 1 || body.sizes.length > 50) {
    return { ok: false, error: "Add between 1 and 50 sizes for this category." };
  }

  const sizes: string[] = [];
  const normalizedSizes = new Set<string>();
  for (const entry of body.sizes) {
    if (typeof entry !== "string") return { ok: false, error: "Every size must be text." };
    const size = entry.trim();
    const normalized = size.toLocaleLowerCase();
    if (!size || size.length > 40 || normalizedSizes.has(normalized)) {
      return { ok: false, error: "Sizes must be unique, non-empty values of 40 characters or fewer." };
    }
    sizes.push(size);
    normalizedSizes.add(normalized);
  }

  return { ok: true, category: { name, description, sizes } };
}

export function categorySlug(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
