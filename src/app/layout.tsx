import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { WishlistProvider } from "@/components/wishlist-provider";
import { SiteHeader } from "@/components/site-header";
import { getStorefrontContent } from "@/lib/storefront-content";
import { shouldOptimizeImage } from "@/lib/image-utils";
import "./globals.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getStorefrontContent();
  return {
    title: content.metaTitle,
    description: content.metaDescription,
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const content = await getStorefrontContent();

  return (
    <html lang="en-IN" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <WishlistProvider>
          <SiteHeader content={content} />
          {children}
          <footer className="mt-12 bg-ink px-5 py-10 text-paper md:px-10 md:py-14">
            <div className="mx-auto max-w-[1440px]">
              <div className="flex flex-col justify-between gap-8 border-b border-white/20 pb-8 sm:flex-row sm:items-end">
                <div>
                  <div className="flex items-center gap-3">
                    {content.brandLogoUrl && (
                      <span className="relative h-10 w-16 shrink-0 bg-white p-1">
                        <Image src={content.brandLogoUrl} alt="" fill unoptimized={!shouldOptimizeImage(content.brandLogoUrl)} sizes="64px" className="object-contain" />
                      </span>
                    )}
                  <p className="text-lg font-semibold">{content.brandName}</p>
                  </div>
                  <p className="mt-2 max-w-sm text-xs leading-5 text-white/65">{content.footerTagline}</p>
                </div>
                <Link href="/#shop" className="group flex items-center gap-3 self-start text-[10px] uppercase tracking-[0.15em] text-white/80 transition-colors hover:text-white sm:self-auto">
                  Explore the collection <span className="transition-transform group-hover:translate-x-1">↗</span>
                </Link>
              </div>
              <div className="flex flex-col justify-between gap-2 pt-5 text-[9px] uppercase tracking-[0.13em] text-white/50 sm:flex-row">
                <span>© {new Date().getFullYear()} {content.brandName}</span>
                <span>Made for everyday</span>
              </div>
            </div>
          </footer>
        </WishlistProvider>
      </body>
    </html>
  );
}
