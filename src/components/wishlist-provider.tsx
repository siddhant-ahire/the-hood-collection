"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Product } from "@/lib/types";

interface WishlistContextValue {
  items: Product[];
  open: boolean;
  toggleItem: (product: Product) => void;
  removeItem: (productId: string) => void;
  openWishlist: () => void;
  closeWishlist: () => void;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);
const STORAGE_KEY = "hood-collection-wishlist";
const LEGACY_STORAGE_KEY = "hood-collection-saved-items";

function normalizeProduct(value: unknown): Product | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const product = value as Record<string, unknown>;
  if (
    typeof product.id !== "string"
    || typeof product.slug !== "string"
    || typeof product.name !== "string"
    || typeof product.category !== "string"
    || typeof product.description !== "string"
    || typeof product.price !== "number"
    || typeof product.image_url !== "string"
    || !Array.isArray(product.sizes)
    || !product.sizes.every((size) => typeof size === "string")
    || typeof product.stock !== "number"
    || !Number.isSafeInteger(product.stock)
    || product.stock < 0
  ) return null;

  const sizes = product.sizes as string[];
  const imageUrls = Array.isArray(product.image_urls)
    ? product.image_urls.filter((url): url is string => typeof url === "string" && url.trim().length > 0)
    : [product.image_url];
  const savedStock = product.stock_by_size;
  const validSavedStock = savedStock && typeof savedStock === "object" && !Array.isArray(savedStock)
    ? savedStock as Record<string, unknown>
    : null;
  const hasSavedStock = validSavedStock && sizes.some((size) => Object.prototype.hasOwnProperty.call(validSavedStock, size));
  let remainder = sizes.length ? product.stock % sizes.length : 0;
  const baseStock = sizes.length ? Math.floor(product.stock / sizes.length) : 0;
  const stockBySize = Object.fromEntries(sizes.map((size) => {
    const savedCount = validSavedStock?.[size];
    const count = hasSavedStock
      ? typeof savedCount === "number" && Number.isSafeInteger(savedCount) && savedCount >= 0 ? savedCount : 0
      : baseStock + (remainder > 0 ? 1 : 0);
    if (!hasSavedStock) remainder = Math.max(0, remainder - 1);
    return [size, count];
  }));
  const stock = Object.values(stockBySize).reduce((total, count) => total + count, 0);

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    category: product.category,
    description: product.description,
    price: product.price,
    image_url: product.image_url,
    image_urls: imageUrls.length ? imageUrls : [product.image_url as string],
    sizes,
    stock,
    stock_by_size: stockBySize,
  };
}

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Product[]>([]);
  const [open, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) setItems(parsed.map(normalizeProduct).filter((product): product is Product => product !== null));
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const toggleItem = useCallback((product: Product) => {
    setItems((current) =>
      current.some((item) => item.id === product.id)
        ? current.filter((item) => item.id !== product.id)
        : [...current, product],
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((current) => current.filter((item) => item.id !== productId));
  }, []);

  const value = useMemo(() => ({
    items,
    open,
    toggleItem,
    removeItem,
    openWishlist: () => setOpen(true),
    closeWishlist: () => setOpen(false),
  }), [items, open, toggleItem, removeItem]);

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist(): WishlistContextValue {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used inside WishlistProvider.");
  return context;
}
