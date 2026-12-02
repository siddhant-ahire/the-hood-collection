"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWishlist } from "@/components/wishlist-provider";
import { CustomDropdown } from "@/components/custom-dropdown";
import { ProductReactions, ProductReactionsBatchProvider } from "@/components/product-reactions";
import { shouldOptimizeImage } from "@/lib/image-utils";
import type { Product, ProductCategory, ProductSortOrder } from "@/lib/types";
import { formatPrice } from "@/lib/types";
import type { StorefrontContent } from "@/lib/storefront-content-types";

const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "price-low", label: "Price: low to high" },
  { value: "price-high", label: "Price: high to low" },
  { value: "most-liked", label: "Most liked" },
] as const satisfies readonly { value: ProductSortOrder; label: string }[];

function ProductImageCarousel({ images, name, href, priority }: { images: string[]; name: string; href: string; priority: boolean }) {
  const touchStartX = useRef<number | null>(null);
  const swiped = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const galleryImages = images.length ? images : [];

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (galleryImages.length < 2 || paused || reducedMotion) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setActiveIndex((current) => (current + 1) % galleryImages.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [activeIndex, galleryImages.length, paused, reducedMotion]);

  function scrollToImage(index: number) {
    const nextIndex = (index + galleryImages.length) % galleryImages.length;
    setActiveIndex(nextIndex);
  }

  return (
    <div
      className="group relative aspect-[4/5] overflow-hidden bg-[#f2f2f2]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget;
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) setPaused(false);
      }}
      onPointerDown={(event) => {
        if (event.pointerType !== "mouse") setPaused(true);
      }}
      onPointerUp={(event) => {
        if (event.pointerType !== "mouse") setPaused(false);
      }}
      onPointerCancel={(event) => {
        if (event.pointerType !== "mouse") setPaused(false);
      }}
      onTouchStart={(event) => {
        swiped.current = false;
        touchStartX.current = event.touches[0]?.clientX ?? null;
        setPaused(true);
      }}
      onTouchEnd={(event) => {
        const startX = touchStartX.current;
        const endX = event.changedTouches[0]?.clientX;
        touchStartX.current = null;
        if (startX !== null && endX !== undefined && Math.abs(startX - endX) > 35) {
          swiped.current = true;
          scrollToImage(activeIndex + (startX > endX ? 1 : -1));
          window.setTimeout(() => { swiped.current = false; }, 350);
        }
        setPaused(false);
      }}
      role="region"
      aria-label={`${name} images`}
      aria-roledescription="carousel"
    >
      <Link
        href={href}
        prefetch={false}
        onClick={(event) => {
          if (swiped.current) event.preventDefault();
        }}
        className="absolute inset-0"
        aria-label={`View ${name}, image ${activeIndex + 1} of ${galleryImages.length}`}
      >
        <Image
          key={galleryImages[activeIndex]}
          src={galleryImages[activeIndex]}
          alt={`${name}, image ${activeIndex + 1}`}
          fill
          unoptimized={!shouldOptimizeImage(galleryImages[activeIndex])}
          priority={priority && activeIndex === 0}
          sizes="(max-width: 640px) 48vw, (max-width: 1200px) 31vw, 24vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
        />
      </Link>
      {galleryImages.length > 1 && (
        <>
          <button type="button" onClick={() => scrollToImage(activeIndex - 1)} aria-label="Previous product image" className="absolute left-2 top-1/2 z-10 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-sm">
            ‹
          </button>
          <button type="button" onClick={() => scrollToImage(activeIndex + 1)} aria-label="Next product image" className="absolute right-2 top-1/2 z-10 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-sm">
            ›
          </button>
          <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 gap-1.5 rounded-full bg-white/90 px-2 py-1.5">
            {galleryImages.map((imageUrl, index) => (
              <button
                key={`${imageUrl}-dot-${index}`}
                type="button"
                onClick={() => scrollToImage(index)}
                aria-label={`Show product image ${index + 1}`}
                aria-pressed={activeIndex === index}
                className={`h-1.5 rounded-full transition-all ${activeIndex === index ? "w-4 bg-ink" : "w-1.5 bg-neutral-400"}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

type ListingFilters = {
  query: string;
  category: string;
  sort: ProductSortOrder;
  page: number;
};

export function ProductGrid({
  products,
  categories,
  content,
  filters,
  totalProducts,
  totalPages,
  pageSize,
}: {
  products: Product[];
  categories: ProductCategory[];
  content: StorefrontContent;
  filters: ListingFilters;
  totalProducts: number;
  totalPages: number;
  pageSize: number;
}) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState(filters.query);
  const { items, toggleItem } = useWishlist();
  useEffect(() => { setSearchTerm(filters.query); }, [filters.query]);
  useEffect(() => {
    const root = document.documentElement;
    const previousModality = root.dataset.inputModality;
    const onPointerDown = () => { root.dataset.inputModality = "pointer"; };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Tab") root.dataset.inputModality = "keyboard";
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
      if (previousModality === undefined) delete root.dataset.inputModality;
      else root.dataset.inputModality = previousModality;
    };
  }, []);

  function updateListingParams(updates: Partial<Record<"q" | "category" | "sort" | "page", string | null>>) {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") url.searchParams.delete(key);
      else if (value !== undefined) url.searchParams.set(key, value);
    }
    router.push(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
  }

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateListingParams({ q: searchTerm.trim() || null, page: null });
  }

  function pageHref(page: number) {
    const params = new URLSearchParams();
    if (filters.query) params.set("q", filters.query);
    if (filters.category) params.set("category", filters.category);
    if (filters.sort !== "featured") params.set("sort", filters.sort);
    if (page > 1) params.set("page", String(page));
    const queryString = params.toString();
    return `/${queryString ? `?${queryString}` : ""}#shop`;
  }

  const selectedCategory = categories.find((item) => item.name === filters.category);
  const firstProduct = totalProducts === 0 ? 0 : (filters.page - 1) * pageSize + 1;
  const lastProduct = Math.min(filters.page * pageSize, totalProducts);
  const hasActiveFilters = Boolean(
    searchTerm.trim()
    || filters.query
    || filters.category
    || filters.sort !== "featured"
    || filters.page > 1,
  );

  return (
    <section id="shop" className="scroll-mt-24 bg-paper px-4 pb-20 pt-9 sm:px-6 md:px-10 md:pb-28 md:pt-12">
      <div className="mx-auto max-w-[1440px]">
        <div className="collection-intro flex flex-col justify-between gap-5 border-b border-line pb-7 md:flex-row md:items-end md:pb-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted">{content.collectionEyebrow}</p>
            <h1 className="mt-2 max-w-4xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl md:text-5xl">{content.collectionTitle}</h1>
            {selectedCategory?.description && (
              <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
                {selectedCategory.description}
              </p>
            )}
          </div>
          <p className="text-xs text-muted">Showing <span className="text-ink">{firstProduct}–{lastProduct}</span> of {totalProducts} products</p>
        </div>

        <div className="flex flex-col gap-4 border-b border-line py-5 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by category">
            {[{ id: "all", name: "All pieces", value: null as string | null }, ...categories.map((item) => ({ id: item.id, name: item.name, value: item.name }))].map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => updateListingParams({ q: searchTerm.trim() || null, category: filter.value, page: null })}
                className={`shrink-0 border px-3 py-2 text-xs transition-colors duration-200 ${filters.category === filter.value ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:text-ink"}`}
                aria-pressed={filters.category === filter.value}
              >
                {filter.name}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <form onSubmit={submitSearch} role="search" className="relative block w-full sm:w-56">
              <label>
                <span className="sr-only">Search products</span>
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search pieces"
                  maxLength={120}
                  className="h-10 w-full border border-line bg-white px-3 pr-10 text-sm outline-none placeholder:text-muted"
                />
              </label>
              <button type="submit" aria-label="Search products" className="absolute right-0 top-0 grid h-10 w-10 place-items-center text-lg text-muted hover:text-ink">⌕</button>
            </form>
            <CustomDropdown
              id="product-sort"
              value={filters.sort}
              options={SORT_OPTIONS}
              onChange={(sort) => updateListingParams({
                q: searchTerm.trim() || null,
                sort: sort === "featured" ? null : sort,
                page: null,
              })}
              placeholder="Sort products"
              prefix="Sort"
              className="sm:w-56"
              triggerClassName="h-10"
            />
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  updateListingParams({ q: null, category: null, sort: null, page: null });
                }}
                className="h-10 self-end px-1 text-xs text-muted underline underline-offset-4 hover:text-ink sm:self-center"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
        {products.length === 0 ? (
          <div className="my-12 border-y border-line px-6 py-16 text-center">
            <p className="text-3xl font-semibold tracking-tightest">Nothing found.</p>
            <p className="mt-2 text-sm text-muted">Try another search or category.</p>
            {(filters.query || filters.category) && (
              <button type="button" onClick={() => { setSearchTerm(""); updateListingParams({ q: null, category: null, page: null }); }} className="mt-5 border-b border-ink pb-1 text-[10px] uppercase tracking-[0.13em]">
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <ProductReactionsBatchProvider slugs={products.map((product) => product.slug)}>
            <div className="mt-7 grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-4 sm:gap-y-8 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
              {products.map((product, index) => (
                <article key={product.id} className="product-card-enter group/card" style={{ animationDelay: `${Math.min(index, 10) * 55}ms` }}>
                  <ProductImageCarousel images={product.image_urls.length ? product.image_urls : [product.image_url]} name={product.name} href={`/product/${product.slug}`} priority={index < 2} />
                  <Link href={`/product/${product.slug}`} prefetch={false} className="block">
                    <div className="flex items-start justify-between gap-2 pt-3">
                      <div>
                        <h2 className="text-sm font-medium leading-5 sm:text-base">{product.name}</h2>
                        <p className="mt-1 text-xs text-muted">{product.category}</p>
                      </div>
                      <span className="whitespace-nowrap pt-0.5 text-sm">{formatPrice(product.price)}</span>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleItem(product)}
                    aria-pressed={items.some((item) => item.id === product.id)}
                    className="mt-2 text-xs text-muted underline underline-offset-4 transition-colors hover:text-ink active:scale-[0.98]"
                  >
                    {items.some((item) => item.id === product.id) ? "In wishlist · remove" : "Add to wishlist"}
                  </button>
                  <div className="pb-1 pt-2">
                    <ProductReactions slug={product.slug} compact />
                  </div>
                </article>
              ))}
            </div>
          </ProductReactionsBatchProvider>
        )}
        {totalPages > 1 && (
          <nav aria-label="Product pages" className="mt-10 flex items-center justify-between border-t border-line pt-5">
            <p className="text-xs text-muted">Page {filters.page} of {totalPages}</p>
            <div className="flex gap-2">
              {filters.page > 1 ? (
                <Link href={pageHref(filters.page - 1)} className="border border-line bg-white px-4 py-2 text-xs hover:border-ink">Previous</Link>
              ) : (
                <span className="border border-line px-4 py-2 text-xs text-muted opacity-50">Previous</span>
              )}
              {filters.page < totalPages ? (
                <Link href={pageHref(filters.page + 1)} className="border border-line bg-white px-4 py-2 text-xs hover:border-ink">Next</Link>
              ) : (
                <span className="border border-line px-4 py-2 text-xs text-muted opacity-50">Next</span>
              )}
            </div>
          </nav>
        )}
      </div>
    </section>
  );
}
