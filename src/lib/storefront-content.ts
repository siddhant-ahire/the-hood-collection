import { getPrisma } from "@/lib/prisma";
import {
  DEFAULT_STOREFRONT_CONTENT,
  STOREFRONT_CONTENT_FIELDS,
  type StorefrontContent,
} from "@/lib/storefront-content-types";

export { DEFAULT_STOREFRONT_CONTENT, STOREFRONT_CONTENT_FIELDS };
export type { StorefrontContent };

export async function getStorefrontContent(): Promise<StorefrontContent> {
  const savedContent = await getPrisma().storefrontContent.findUnique({
    where: { id: "storefront" },
  });
  if (!savedContent) return DEFAULT_STOREFRONT_CONTENT;

  const content = { ...DEFAULT_STOREFRONT_CONTENT };
  for (const field of STOREFRONT_CONTENT_FIELDS) content[field] = savedContent[field];
  if (["Bag", "Saved items"].includes(content.bagLabel)) content.bagLabel = DEFAULT_STOREFRONT_CONTENT.bagLabel;
  return content;
}

export function parseStorefrontContent(value: unknown):
  | { ok: true; content: StorefrontContent }
  | { ok: false; error: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, error: "Storefront content is required." };
  }

  const body = value as Record<string, unknown>;
  const content = {} as StorefrontContent;
  for (const field of STOREFRONT_CONTENT_FIELDS) {
    const fieldValue = body[field];
    if (typeof fieldValue !== "string" || fieldValue.length > 2000) {
      return { ok: false, error: "All content fields must be text with at most 2000 characters." };
    }
    content[field] = fieldValue.trim();
    if (!["heroBadge", "brandLogoUrl", "contactPhone", "storeAddress", "storeMapUrl"].includes(field) && !content[field]) {
      return { ok: false, error: "Required content fields cannot be left blank." };
    }
  }

  for (const [field, label] of [
    ["heroImageUrl", "hero image"],
    ["brandLogoUrl", "brand logo"],
    ["storeMapUrl", "store directions"],
  ] as const) {
    if (!content[field]) continue;
    try {
      const imageUrl = new URL(content[field]);
      if (!["http:", "https:"].includes(imageUrl.protocol)) throw new Error("Invalid image protocol.");
    } catch {
      return { ok: false, error: `Enter a valid ${label} URL${field === "brandLogoUrl" ? " or leave it blank" : ""}.` };
    }
  }

  if (content.contactPhone) {
    const digits = content.contactPhone.replace(/\D/g, "");
    if (!/^\+?[\d\s().-]+$/.test(content.contactPhone) || digits.length < 7 || digits.length > 15) {
      return { ok: false, error: "Enter a valid contact phone number." };
    }
  }

  return { ok: true, content };
}
