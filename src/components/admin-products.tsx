"use client";

import Image from "next/image";
import { shouldOptimizeImage } from "@/lib/image-utils";
import { useCallback, useEffect, useRef, useState } from "react";
import { CustomDropdown } from "@/components/custom-dropdown";
import type { Product, ProductCategory } from "@/lib/types";
import { formatPrice } from "@/lib/types";

interface ProductForm {
  name: string;
  category: string;
  description: string;
  price: string;
  image_urls: string[];
  stock_by_size: Record<string, string>;
}

const EMPTY_FORM: ProductForm = {
  name: "",
  category: "",
  description: "",
  price: "",
  image_urls: [],
  stock_by_size: {},
};

const FIELD_CLASS = "mt-2 h-11 w-full border border-line bg-white px-3 text-sm";

function moveProduct(products: Product[], sourceId: string, targetId: string): Product[] | null {
  const sourceIndex = products.findIndex((product) => product.id === sourceId);
  const targetIndex = products.findIndex((product) => product.id === targetId);
  if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return null;
  const reordered = [...products];
  const [product] = reordered.splice(sourceIndex, 1);
  reordered.splice(targetIndex, 0, product);
  return reordered;
}

export function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [orderError, setOrderError] = useState("");
  const [orderMessage, setOrderMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const dragSourceId = useRef<string | null>(null);

  const loadProducts = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/admin/products");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load products.");
      setProducts(result.products as Product[]);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load products.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCategories = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/categories");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load categories.");
      setCategories(result.categories as ProductCategory[]);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load categories.");
    }
  }, []);

  useEffect(() => {
    void loadProducts();
    void loadCategories();
  }, [loadCategories, loadProducts]);

  const selectedCategory = categories.find((category) => category.name === form.category);

  function startEditing(product: Product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      category: product.category,
      description: product.description,
      price: String(product.price),
      image_urls: product.image_urls,
      stock_by_size: Object.fromEntries(
        Object.entries(product.stock_by_size).map(([size, stock]) => [size, String(stock)]),
      ),
    });
    setMessage("");
    setError("");
  }

  function cancelEditing() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setMessage("");
  }

  async function saveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.category) {
      setError("Choose a category before saving this product.");
      return;
    }
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(editingId ? `/api/admin/products/${encodeURIComponent(editingId)}` : "/api/admin/products", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          image_urls: form.image_urls.map((url) => url.trim()).filter(Boolean),
          stock_by_size: Object.fromEntries(
            (selectedCategory?.sizes ?? []).map((size) => [size, Number(form.stock_by_size[size] ?? "0")]),
          ),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save product.");
      setMessage(editingId ? "Product updated." : "Product added.");
      setEditingId(null);
      setForm(EMPTY_FORM);
      await loadProducts();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save product.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadImages(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    if (form.image_urls.length + files.length > 10) {
      setError("A product can have up to 10 images.");
      return;
    }

    setUploading(true);
    setError("");
    setMessage("");
    try {
      let uploaded = 0;
      for (const file of files) {
        const data = new FormData();
        data.set("file", file);
        const response = await fetch("/api/admin/uploads/products", { method: "POST", body: data });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not upload image.");
        if (typeof result.imageUrl !== "string") throw new Error("Image upload returned an invalid URL.");
        setForm((current) => ({ ...current, image_urls: [...current.image_urls, result.imageUrl] }));
        uploaded += 1;
      }
      setMessage(`${uploaded} image${uploaded === 1 ? "" : "s"} uploaded. Save the product to publish.`);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Could not upload image.");
    } finally {
      setUploading(false);
    }
  }

  function updateCategory(name: string) {
    const nextCategory = categories.find((category) => category.name === name);
    setForm((current) => ({
      ...current,
      category: name,
      stock_by_size: Object.fromEntries(
        (nextCategory?.sizes ?? []).map((size) => [size, current.stock_by_size[size] ?? "0"]),
      ),
    }));
  }

  function setCoverImage(index: number) {
    setForm((current) => ({
      ...current,
      image_urls: [current.image_urls[index], ...current.image_urls.filter((_, imageIndex) => imageIndex !== index)],
    }));
  }

  function removeImage(index: number) {
    setForm((current) => ({
      ...current,
      image_urls: current.image_urls.filter((_, imageIndex) => imageIndex !== index),
    }));
  }

  async function saveProductOrder(nextProducts: Product[], previousProducts: Product[]) {
    setProducts(nextProducts);
    setOrderError("");
    setOrderMessage("");
    setSavingOrder(true);
    try {
      const response = await fetch("/api/admin/products/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productIds: nextProducts.map((product) => product.id) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save product order.");
      setOrderMessage("Storefront order saved.");
    } catch (saveError) {
      setProducts(previousProducts);
      setOrderError(saveError instanceof Error ? saveError.message : "Could not save product order.");
    } finally {
      setSavingOrder(false);
    }
  }

  function moveProductBy(productId: string, direction: -1 | 1) {
    if (savingOrder) return;
    const sourceIndex = products.findIndex((product) => product.id === productId);
    const targetIndex = sourceIndex + direction;
    if (sourceIndex < 0 || targetIndex < 0 || targetIndex >= products.length) return;
    const nextProducts = [...products];
    const [product] = nextProducts.splice(sourceIndex, 1);
    nextProducts.splice(targetIndex, 0, product);
    void saveProductOrder(nextProducts, products);
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete product.");
      if (editingId === product.id) cancelEditing();
      setMessage("Product deleted.");
      await loadProducts();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete product.");
    }
  }

  return (
    <section className="mt-8 grid gap-10 lg:grid-cols-[minmax(300px,0.8fr)_1.2fr]">
      <form onSubmit={saveProduct} className="h-fit border border-line bg-white p-5 md:p-7">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl tracking-tightest">{editingId ? "Edit product" : "Add a product"}</h2>
          {editingId && <button type="button" onClick={cancelEditing} className="text-[10px] uppercase tracking-[0.12em] underline">Cancel</button>}
        </div>
        <label className="mt-6 block text-xs">Product name
          <input required maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className={FIELD_CLASS} />
        </label>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="block text-xs">
            <span>Category</span>
            <CustomDropdown
              id="product-category"
              value={form.category}
              options={categories.map((category) => ({ value: category.name, label: category.name }))}
              onChange={updateCategory}
              placeholder="Select a category"
              disabled={categories.length === 0}
              className="mt-2"
              triggerClassName="h-11 text-sm"
            />
          </div>
          <label className="block text-xs">Price (₹)
            <input required type="number" min="1" step="1" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} className={FIELD_CLASS} />
          </label>
        </div>
        <p className="mt-3 text-[10px] text-muted">
          {selectedCategory ? `Available sizes: ${selectedCategory.sizes.join(", ")}` : "Add a category and its sizes in the Categories tab first."}
        </p>
        <div className="mt-4">
          <p className="text-xs">Stock by size</p>
          {selectedCategory ? (
            <div className="mt-2 grid grid-cols-2 gap-3">
              {selectedCategory.sizes.map((size) => (
                <label key={size} className="text-xs">{size}
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock_by_size[size] ?? "0"}
                    onChange={(event) => setForm((current) => ({
                      ...current,
                      stock_by_size: { ...current.stock_by_size, [size]: event.target.value },
                    }))}
                    className={FIELD_CLASS}
                  />
                </label>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-[10px] text-muted">Choose a category to enter stock for each size.</p>
          )}
        </div>
        <label className="mt-4 block text-xs">Upload product images
          <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => void uploadImages(event)} disabled={uploading} className={`${FIELD_CLASS} py-2`} />
          <span className="mt-1 block text-[10px] text-muted">Up to 10 images · JPEG, PNG, WebP, or AVIF · maximum 5 MB each</span>
        </label>
        <label className="mt-4 block text-xs">Cover image URL
          <input
            required
            type="url"
            value={form.image_urls[0] ?? ""}
            onChange={(event) => setForm((current) => ({
              ...current,
              image_urls: event.target.value
                ? [event.target.value, ...current.image_urls.slice(1).filter((url) => url !== event.target.value)]
                : current.image_urls.slice(1),
            }))}
            className={FIELD_CLASS}
            placeholder="https://…"
          />
        </label>
        {form.image_urls.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-3">
            {form.image_urls.map((imageUrl, index) => (
              <div key={`${imageUrl}-${index}`} className="min-w-0">
                <div className="relative aspect-[4/5] overflow-hidden bg-line">
                  <Image src={imageUrl} alt={`Product image ${index + 1}`} fill unoptimized={!shouldOptimizeImage(imageUrl)} sizes="120px" className="object-cover" />
                </div>
                <div className="mt-2 flex justify-between gap-2 text-[10px]">
                  {index === 0 ? <span className="text-muted">Cover</span> : <button type="button" onClick={() => setCoverImage(index)} className="underline">Set cover</button>}
                  <button type="button" onClick={() => removeImage(index)} className="text-red-700 underline">Remove</button>
                </div>
              </div>
            ))}
          </div>
        )}
        <label className="mt-4 block text-xs">Description
          <textarea maxLength={2000} rows={4} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="mt-2 w-full border border-line bg-white px-3 py-3 text-sm" />
        </label>
        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="mt-4 text-sm text-green-800">{message}</p>}
        <button disabled={saving || uploading || categories.length === 0} className="mt-5 h-12 w-full bg-ink text-xs uppercase tracking-[0.12em] text-white disabled:opacity-50">
          {saving ? "Saving…" : editingId ? "Save changes" : "Add product"}
        </button>
      </form>

      <div>
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl tracking-tightest">Catalogue <span className="text-sm text-muted">({products.length})</span></h2>
          <button type="button" disabled={savingOrder} onClick={() => void loadProducts()} className="border border-line px-4 py-3 text-[10px] uppercase tracking-[0.12em] disabled:opacity-50">Refresh</button>
        </div>
        <p className="mt-2 text-[10px] text-muted">Drag products to change their storefront order, or use the arrow controls.</p>
        {orderError && <p role="alert" className="mt-3 text-sm text-red-700">{orderError}</p>}
        {orderMessage && <p role="status" className="mt-3 text-sm text-green-800">{orderMessage}</p>}
        {savingOrder && <p role="status" className="mt-3 text-xs text-muted">Saving product order…</p>}
        {loading ? (
          <div className="mt-5 h-48 animate-pulse bg-line" />
        ) : products.length === 0 ? (
          <p className="mt-5 border-y border-line py-12 text-center text-sm text-muted">No products yet. Add your first product using the form.</p>
        ) : (
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {products.map((product, index) => (
              <li
                key={product.id}
                onDragOver={(event) => {
                  if (dragSourceId.current && !savingOrder) event.preventDefault();
                }}
                onDragEnter={() => {
                  if (dragSourceId.current && dragSourceId.current !== product.id) setDropTargetId(product.id);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const sourceId = dragSourceId.current;
                  dragSourceId.current = null;
                  setDraggingId(null);
                  setDropTargetId(null);
                  if (!sourceId || savingOrder) return;
                  const nextProducts = moveProduct(products, sourceId, product.id);
                  if (nextProducts) void saveProductOrder(nextProducts, products);
                }}
                className={`flex gap-4 py-4 ${draggingId === product.id ? "opacity-45" : ""} ${dropTargetId === product.id ? "bg-neutral-50" : ""}`}
              >
                <div className="flex shrink-0 flex-col items-center gap-1">
                  <button
                    type="button"
                    draggable={!savingOrder}
                    onDragStart={(event) => {
                      dragSourceId.current = product.id;
                      setDraggingId(product.id);
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", product.id);
                    }}
                    onDragEnd={() => {
                      dragSourceId.current = null;
                      setDraggingId(null);
                      setDropTargetId(null);
                    }}
                    disabled={savingOrder}
                    aria-label={`Drag ${product.name} to reorder`}
                    title="Drag to reorder"
                    className="cursor-grab px-2 py-1 text-sm text-muted active:cursor-grabbing disabled:cursor-not-allowed"
                  >
                    ↕
                  </button>
                  <button type="button" onClick={() => moveProductBy(product.id, -1)} disabled={savingOrder || index === 0} aria-label={`Move ${product.name} up`} className="px-2 text-xs text-muted hover:text-ink disabled:opacity-30">↑</button>
                  <button type="button" onClick={() => moveProductBy(product.id, 1)} disabled={savingOrder || index === products.length - 1} aria-label={`Move ${product.name} down`} className="px-2 text-xs text-muted hover:text-ink disabled:opacity-30">↓</button>
                </div>
                <div className="relative h-24 w-20 shrink-0 overflow-hidden bg-[#eae9e3]">
                  <Image src={product.image_url} alt={product.name} fill unoptimized={!shouldOptimizeImage(product.image_url)} sizes="80px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{product.name}</p>
                  <p className="mt-1 text-xs text-muted">{product.category} · {formatPrice(product.price)}</p>
                  <p className="mt-1 text-[10px] text-muted">
                    Stock: {product.sizes.map((size) => `${size} ${product.stock_by_size[size] ?? 0}`).join(" · ")}
                  </p>
                  <p className="mt-1 text-[10px] text-muted">{product.sizes.join(", ")}</p>
                  <div className="mt-3 flex gap-4 text-[10px] uppercase tracking-[0.1em]">
                    <button type="button" onClick={() => startEditing(product)} className="underline">Edit</button>
                    <button type="button" onClick={() => void deleteProduct(product)} className="text-red-700 underline">Delete</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
