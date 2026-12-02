"use client";

import Link from "next/link";
import Image from "next/image";
import { useWishlist } from "@/components/wishlist-provider";
import { shouldOptimizeImage } from "@/lib/image-utils";
import { formatPrice } from "@/lib/types";
import type { StorefrontContent } from "@/lib/storefront-content-types";

export function SiteHeader({ content }: { content: StorefrontContent }) {
  const { items, open, openWishlist, closeWishlist, removeItem } = useWishlist();

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-paper px-4 text-ink sm:px-6 md:px-10">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 text-base font-semibold tracking-tight transition-opacity hover:opacity-65 sm:text-lg">
            {content.brandLogoUrl && (
              <span className="relative h-8 w-12 shrink-0">
                <Image src={content.brandLogoUrl} alt="" fill unoptimized={!shouldOptimizeImage(content.brandLogoUrl)} sizes="48px" className="object-contain" />
              </span>
            )}
            {content.brandName}
          </Link>
          <button
            type="button"
            onClick={openWishlist}
            className="group flex items-center gap-2 border border-line px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-ink active:scale-95 sm:px-4 sm:py-2.5"
            aria-label={`Open ${content.bagLabel.toLowerCase()}, ${items.length} items`}
          >
            <span className="text-sm transition-transform group-hover:scale-110" aria-hidden="true">♡</span>
            {content.bagLabel}
            <span key={items.length} className="wishlist-count grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[9px] text-white">{items.length}</span>
          </button>
        </div>
      </header>

      {open && (
        <div className="wishlist-overlay fixed inset-0 z-50">
          <button className="absolute inset-0 bg-black/35" aria-label="Close wishlist" onClick={closeWishlist} />
          <aside className="wishlist-panel absolute right-0 top-0 flex h-full w-full max-w-[470px] flex-col border-l border-line bg-paper shadow-2xl" aria-label="Wishlist">
            <div className="flex items-center justify-between border-b border-line px-6 py-6">
              <div>
                <p className="text-xl font-medium tracking-tight">{content.bagLabel}</p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.13em] text-muted">{items.length} {items.length === 1 ? "piece" : "pieces"}</p>
              </div>
              <button onClick={closeWishlist} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-xl transition-transform hover:rotate-90" aria-label="Close wishlist">×</button>
            </div>
            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <p className="text-2xl tracking-tightest">Your wishlist is empty.</p>
                <Link href="/#shop" onClick={closeWishlist} className="mt-5 border-b border-ink pb-1 text-xs uppercase tracking-[0.12em]">{content.shopLabel}</Link>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto px-6">
                {items.map((product) => (
                  <div key={product.id} className="flex gap-4 border-b border-line py-5 transition-colors hover:bg-white/60">
                    <Link href={`/product/${product.slug}`} onClick={closeWishlist} className="relative h-28 w-24 shrink-0 overflow-hidden bg-[#ecebe6]">
                      <Image src={product.image_url} alt={product.name} fill unoptimized={!shouldOptimizeImage(product.image_url)} sizes="96px" className="object-cover transition-transform duration-500 hover:scale-105" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex justify-between gap-3">
                        <div>
                          <Link href={`/product/${product.slug}`} onClick={closeWishlist} className="text-sm">{product.name}</Link>
                          <p className="mt-1 text-xs text-muted">{product.category}</p>
                        </div>
                        <span className="text-sm">{formatPrice(product.price)}</span>
                      </div>
                      <button onClick={() => removeItem(product.id)} className="mt-auto self-start text-[10px] uppercase tracking-[0.1em] text-muted underline underline-offset-4">Remove from wishlist</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
