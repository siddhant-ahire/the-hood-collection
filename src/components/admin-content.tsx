"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { shouldOptimizeImage } from "@/lib/image-utils";
import {
  DEFAULT_STOREFRONT_CONTENT,
  type StorefrontContent,
} from "@/lib/storefront-content-types";

type ContentField = {
  key: keyof StorefrontContent;
  label: string;
  multiline?: boolean;
  type?: "url" | "tel";
  image?: boolean;
  optional?: boolean;
};

const GROUPS: { title: string; fields: ContentField[] }[] = [
  {
    title: "Brand and navigation",
    fields: [
      { key: "brandName", label: "Brand name" },
      { key: "brandLogoUrl", label: "Brand logo URL", type: "url", image: true, optional: true },
      { key: "shopLabel", label: "Shop link" },
      { key: "bagLabel", label: "Wishlist label" },
      { key: "footerTagline", label: "Footer tagline" },
    ],
  },
  {
    title: "Contact and store",
    fields: [
      { key: "contactPhone", label: "Order/contact phone", type: "tel", optional: true },
      { key: "storeAddress", label: "Store address", multiline: true, optional: true },
      { key: "storeMapUrl", label: "Store directions URL", type: "url", optional: true },
    ],
  },
  {
    title: "Search and social preview",
    fields: [
      { key: "metaTitle", label: "Page title" },
      { key: "metaDescription", label: "Page description", multiline: true },
    ],
  },
  {
    title: "Collection",
    fields: [
      { key: "collectionEyebrow", label: "Eyebrow" },
      { key: "collectionTitle", label: "Heading" },
    ],
  },
];

export function AdminContent() {
  const [content, setContent] = useState<StorefrontContent | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const loadContent = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/admin/content");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load storefront content.");
      setContent(result.content as StorefrontContent);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load storefront content.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadContent(); }, [loadContent]);

  function updateField(key: keyof StorefrontContent, value: string) {
    setContent((current) => current ? { ...current, [key]: value } : current);
    setMessage("");
  }

  async function uploadLogo(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingLogo(true);
    setError("");
    setMessage("");
    try {
      const data = new FormData();
      data.set("file", file);
      const response = await fetch("/api/admin/uploads/products", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not upload brand logo.");
      updateField("brandLogoUrl", result.imageUrl as string);
      setMessage("Logo uploaded. Save storefront content to publish it.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Could not upload brand logo.");
    } finally {
      setUploadingLogo(false);
    }
  }

  async function saveContent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!content) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save storefront content.");
      setContent(result.content as StorefrontContent);
      setMessage("Storefront content saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save storefront content.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-8">
      {loading ? (
        <div className="h-48 animate-pulse bg-line" />
      ) : !content ? (
        <div className="border border-line bg-white p-5 md:p-7">
          <p role="alert" className="text-sm text-red-700">{error || "Could not load storefront content."}</p>
          <button type="button" onClick={() => void loadContent()} className="mt-4 border border-line px-4 py-3 text-[10px] uppercase tracking-[0.12em]">Retry</button>
        </div>
      ) : (
        <form onSubmit={saveContent} className="space-y-7">
          {GROUPS.map((group) => (
            <section key={group.title} className="border border-line bg-white p-5 md:p-7">
              <h2 className="text-xl tracking-tightest">{group.title}</h2>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {group.fields.map((field) => (
                  <label key={field.key} className={`block text-xs ${field.multiline ? "md:col-span-2" : ""}`}>
                    {field.label}
                    {field.multiline ? (
                      <textarea
                        required={!field.optional}
                        maxLength={2000}
                        rows={3}
                        value={content[field.key]}
                        onChange={(event) => updateField(field.key, event.target.value)}
                        className="mt-2 w-full border border-line bg-white px-3 py-3 text-sm"
                      />
                    ) : field.image ? (
                      <>
                        <input
                          aria-label="Brand logo image URL"
                          type="url"
                          value={content[field.key]}
                          onChange={(event) => updateField(field.key, event.target.value)}
                          className="mt-2 h-11 w-full border border-line bg-white px-3 text-sm"
                          placeholder="https://…"
                        />
                        <span className="mt-3 block text-[10px] uppercase tracking-[0.12em] text-muted">Or upload a logo</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          onChange={(event) => void uploadLogo(event)}
                          disabled={uploadingLogo}
                          className="mt-2 h-11 w-full border border-line bg-white px-3 py-2 text-sm disabled:opacity-50"
                        />
                        <span className="mt-1 block text-[10px] text-muted">JPEG, PNG, WebP, or AVIF · maximum 5 MB</span>
                        {content.brandLogoUrl && (
                          <div className="mt-3 flex h-16 w-28 items-center justify-center border border-line bg-white p-2">
                            <Image src={content.brandLogoUrl} alt="Brand logo preview" width={112} height={48} unoptimized={!shouldOptimizeImage(content.brandLogoUrl)} className="h-full w-full object-contain" />
                          </div>
                        )}
                      </>
                    ) : (
                      <input
                        required={!field.optional}
                        type={field.type ?? "text"}
                        maxLength={2000}
                        value={content[field.key]}
                        onChange={(event) => updateField(field.key, event.target.value)}
                        className="mt-2 h-11 w-full border border-line bg-white px-3 text-sm"
                      />
                    )}
                  </label>
                ))}
              </div>
            </section>
          ))}
          {error && <p role="alert" className="border border-amber-300 bg-amber-50 px-4 py-3 text-sm">{error}</p>}
          {message && <p role="status" className="text-sm text-green-800">{message}</p>}
          <div className="flex flex-wrap gap-3">
            <button disabled={saving || uploadingLogo} className="h-12 bg-ink px-6 text-xs uppercase tracking-[0.12em] text-white disabled:opacity-50">
              {saving ? "Saving…" : uploadingLogo ? "Uploading logo…" : "Save storefront content"}
            </button>
            <button type="button" disabled={saving} onClick={() => { setContent(DEFAULT_STOREFRONT_CONTENT); setMessage("Default values loaded. Save to publish them."); }} className="h-12 border border-line px-6 text-xs uppercase tracking-[0.12em] disabled:opacity-50">
              Load defaults
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
