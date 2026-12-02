import type { StorefrontContent } from "@/lib/storefront-content-types";

export function ContactStoreSection({ content }: { content: StorefrontContent }) {
  const phoneHref = content.contactPhone.replace(/[^\d+]/g, "");

  return (
    <section className="border-t border-line bg-neutral-50 px-4 py-12 sm:px-6 md:px-10 md:py-16">
      <div className="mx-auto max-w-[1440px]">
        <div className="grid gap-8 md:grid-cols-[1fr_1.2fr] md:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted">Order direct or visit us</p>
            <h2 className="mt-2 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Good products. Fair prices.</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
              Order directly from us or visit our store. You’ll find the same products at the same prices, with no hidden charges.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="border border-line bg-white p-5">
              <h3 className="text-sm font-semibold">Place an order</h3>
              {content.contactPhone ? (
                <>
                  <a href={`tel:${phoneHref}`} className="mt-3 inline-block text-sm underline underline-offset-4">
                    {content.contactPhone}
                  </a>
                  <p className="mt-2 text-xs text-muted">Call us to order directly.</p>
                </>
              ) : (
                <p className="mt-3 text-xs leading-5 text-muted">Contact details will be added soon.</p>
              )}
            </div>
            <div className="border border-line bg-white p-5">
              <h3 className="text-sm font-semibold">Visit our store</h3>
              {content.storeAddress ? (
                <>
                  <p className="mt-3 whitespace-pre-line text-sm leading-5">{content.storeAddress}</p>
                  {content.storeMapUrl && (
                    <a href={content.storeMapUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs underline underline-offset-4">
                      Get directions
                    </a>
                  )}
                </>
              ) : (
                <p className="mt-3 text-xs leading-5 text-muted">Store address will be added soon.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
