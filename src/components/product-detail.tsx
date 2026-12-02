"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useWishlist } from "@/components/wishlist-provider";
import { ProductReactions } from "@/components/product-reactions";
import { shouldOptimizeImage } from "@/lib/image-utils";
import { formatPrice, type Product } from "@/lib/types";

export function ProductDetail({ product }: { product: Product }) {
  const { items, toggleItem } = useWishlist();
  const imageUrls = product.image_urls.length ? product.image_urls : [product.image_url];
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const isSaved = items.some((item) => item.id === product.id);

  useEffect(() => {
    if (!zoomOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setZoomOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [zoomOpen]);

  return (
    <main className="bg-paper px-4 py-6 sm:px-6 md:px-10 md:py-10">
      <div className="mx-auto max-w-[1440px]">
        <Link href="/#shop" className="group inline-flex items-center gap-2 text-xs text-muted transition-colors hover:text-ink">
          <span className="transition-transform group-hover:-translate-x-1" aria-hidden="true">←</span> Collection
        </Link>
        <div className="mt-7 grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div className="product-media-enter grid gap-3 md:grid-cols-[72px_minmax(0,1fr)]">
            <div className="group relative order-1 aspect-[4/5] max-h-[780px] overflow-hidden bg-[#f2f2f2] md:col-start-2 md:row-start-1">
              <button
                type="button"
                onClick={() => { setZoomed(false); setZoomOpen(true); }}
                aria-label={`Zoom ${product.name} image`}
                className="absolute inset-0 z-10 h-full w-full cursor-zoom-in"
              >
                <Image
                  src={imageUrls[activeImageIndex]}
                  alt={`${product.name} image ${activeImageIndex + 1}`}
                  fill
                  unoptimized={!shouldOptimizeImage(imageUrls[activeImageIndex])}
                  priority
                  sizes="(max-width: 768px) 100vw, 55vw"
                  className="object-cover"
                />
                <span className="absolute bottom-3 right-3 bg-white/90 px-3 py-2 text-xs text-ink">Click to zoom</span>
              </button>
            </div>
            {imageUrls.length > 1 && (
              <div className="order-2 flex gap-2 overflow-x-auto md:col-start-1 md:row-start-1 md:flex-col md:overflow-y-auto">
                {imageUrls.map((imageUrl, index) => (
                  <button
                    key={`${imageUrl}-${index}`}
                    type="button"
                    onClick={() => setActiveImageIndex(index)}
                    aria-label={`Show product image ${index + 1}`}
                    aria-pressed={activeImageIndex === index}
                    className={`relative aspect-[4/5] w-16 shrink-0 overflow-hidden bg-[#f2f2f2] ${activeImageIndex === index ? "ring-2 ring-inset ring-ink" : "opacity-70 hover:opacity-100"}`}
                  >
                    <Image src={imageUrl} alt="" fill unoptimized={!shouldOptimizeImage(imageUrl)} sizes="64px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="product-copy-enter flex flex-col justify-center py-3 sm:py-6 lg:sticky lg:top-28 lg:h-fit" style={{ animationDelay: "120ms" }}>
            <p className="text-xs text-muted">{product.category}</p>
            <h1 className="mt-4 text-3xl font-medium leading-tight tracking-tight sm:text-4xl">{product.name}</h1>
            <p className="mt-4 text-lg">{formatPrice(product.price)}</p>
            <div className="mt-6 border-y border-line py-4">
              <ProductReactions slug={product.slug} compact />
            </div>
            <p className="mt-6 max-w-lg text-sm leading-7 text-muted">{product.description}</p>

            <div className="mt-8">
              <p className="mb-3 text-xs font-medium">Stock by size</p>
              <div className="grid grid-cols-2 gap-2">
                {product.sizes.map((size) => {
                  const stock = product.stock_by_size[size] ?? 0;
                  return (
                    <div key={size} className={`flex min-h-12 items-center justify-between gap-3 border border-line px-3 text-xs ${stock > 0 ? "" : "bg-neutral-50 text-muted"}`}>
                      <span className="font-medium">{size}</span>
                      <span>{stock > 0 ? `${stock} available` : "Sold out"}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleItem(product)}
              aria-pressed={isSaved}
              className="mt-8 flex h-12 w-full items-center justify-center gap-3 bg-ink text-sm font-medium text-white transition-colors hover:bg-neutral-700 active:scale-[0.99]"
            >
              <span aria-hidden="true" className="text-lg">{isSaved ? "♥" : "♡"}</span>
              {isSaved ? "Remove from wishlist" : "Add to wishlist"}
            </button>
            <p className="mt-3 text-center text-[10px] text-muted">Your wishlist is saved on this device.</p>
          </div>
        </div>
      </div>
      {zoomOpen && (
        <div className="fixed inset-0 z-[60] bg-black/90 p-4 text-white sm:p-6" role="dialog" aria-modal="true" aria-label={`${product.name} image viewer`}>
          <button type="button" className="absolute inset-0 h-full w-full cursor-default" aria-label="Close image viewer" onClick={() => setZoomOpen(false)} />
          <div className="relative z-10 flex h-full flex-col">
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setZoomed((current) => !current)}
                aria-pressed={zoomed}
                className="border border-white/50 px-4 py-2 text-sm"
              >
                {zoomed ? "Fit image" : "Zoom in"}
              </button>
              <button type="button" autoFocus onClick={() => setZoomOpen(false)} className="grid h-10 w-10 place-items-center border border-white/50 text-xl" aria-label="Close image viewer">×</button>
            </div>
            <div className="mt-4 flex min-h-0 flex-1 items-center justify-center overflow-auto">
              <Image
                src={imageUrls[activeImageIndex]}
                alt={`${product.name} enlarged`}
                width={1600}
                height={2000}
                unoptimized={!shouldOptimizeImage(imageUrls[activeImageIndex])}
                sizes="90vw"
                onClick={() => setZoomed((current) => !current)}
                className={`h-auto transition-transform duration-200 ${zoomed ? "w-[150vw] max-w-none cursor-zoom-out" : "max-h-[85vh] w-auto max-w-[90vw] cursor-zoom-in"}`}
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
