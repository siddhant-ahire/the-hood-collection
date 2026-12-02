"use client";

import { useCallback, useEffect, useState } from "react";
import type { ProductCategory } from "@/lib/types";

interface CategoryForm {
  name: string;
  description: string;
  sizes: string[];
}

const EMPTY_FORM: CategoryForm = { name: "", description: "", sizes: [""] };
const FIELD_CLASS = "mt-2 h-11 w-full border border-line bg-white px-3 text-sm";

export function AdminCategories() {
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [form, setForm] = useState<CategoryForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/admin/categories");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load categories.");
      setCategories(result.categories as ProductCategory[]);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load categories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadCategories(); }, [loadCategories]);

  function startEditing(category: ProductCategory) {
    setEditingId(category.id);
    setForm({
      name: category.name,
      description: category.description,
      sizes: [...category.sizes],
    });
    setError("");
    setMessage("");
  }

  function cancelEditing() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setMessage("");
  }

  async function saveCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(editingId ? `/api/admin/categories/${encodeURIComponent(editingId)}` : "/api/admin/categories", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          sizes: form.sizes.map((size) => size.trim()).filter(Boolean),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save category.");
      setMessage(editingId ? "Category updated. Its products now use the updated sizes." : "Category added.");
      setEditingId(null);
      setForm(EMPTY_FORM);
      await loadCategories();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save category.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(category: ProductCategory) {
    if (!window.confirm(`Delete category "${category.name}"?`)) return;
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/categories/${encodeURIComponent(category.id)}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete category.");
      if (editingId === category.id) cancelEditing();
      setMessage("Category deleted.");
      await loadCategories();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete category.");
    }
  }

  return (
    <section className="mt-8 grid gap-10 lg:grid-cols-[minmax(300px,0.8fr)_1.2fr]">
      <form onSubmit={saveCategory} className="h-fit border border-line bg-white p-5 md:p-7">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl tracking-tightest">{editingId ? "Edit category" : "Add a category"}</h2>
          {editingId && <button type="button" onClick={cancelEditing} className="text-[10px] uppercase tracking-[0.12em] underline">Cancel</button>}
        </div>
        <label className="mt-6 block text-xs">Category name
          <input required maxLength={60} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className={FIELD_CLASS} />
        </label>
        <fieldset className="mt-4">
          <legend className="text-xs">Available sizes</legend>
          <div className="mt-2 space-y-2">
            {form.sizes.map((size, index) => (
              <div key={index} className="flex gap-2">
                <input
                  required
                  maxLength={40}
                  aria-label={`Size ${index + 1}`}
                  value={size}
                  onChange={(event) => setForm({
                    ...form,
                    sizes: form.sizes.map((current, currentIndex) => currentIndex === index ? event.target.value : current),
                  })}
                  className="h-11 min-w-0 flex-1 border border-line bg-white px-3 text-sm"
                  placeholder="For example: Medium or UK 8"
                />
                <button
                  type="button"
                  disabled={form.sizes.length === 1}
                  onClick={() => setForm({ ...form, sizes: form.sizes.filter((_, currentIndex) => currentIndex !== index) })}
                  aria-label={`Remove size ${index + 1}`}
                  className="w-11 border border-line text-lg disabled:opacity-40"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setForm({ ...form, sizes: [...form.sizes, ""] })} className="mt-3 border-b border-ink pb-0.5 text-[10px] uppercase tracking-[0.12em]">
            Add size +
          </button>
        </fieldset>
        <label className="mt-4 block text-xs">Category description
          <textarea rows={3} maxLength={1000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="mt-2 w-full border border-line bg-white px-3 py-3 text-sm" />
        </label>
        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="mt-4 text-sm text-green-800">{message}</p>}
        <button disabled={saving} className="mt-5 h-12 w-full bg-ink text-xs uppercase tracking-[0.12em] text-white disabled:opacity-50">
          {saving ? "Saving…" : editingId ? "Save category" : "Add category"}
        </button>
      </form>

      <div>
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl tracking-tightest">Categories <span className="text-sm text-muted">({categories.length})</span></h2>
          <button type="button" onClick={() => void loadCategories()} className="border border-line px-4 py-3 text-[10px] uppercase tracking-[0.12em]">Refresh</button>
        </div>
        {loading ? (
          <div className="mt-5 h-48 animate-pulse bg-line" />
        ) : categories.length === 0 ? (
          <p className="mt-5 border-y border-line py-12 text-center text-sm text-muted">No categories yet. Add one with the sizes you sell.</p>
        ) : (
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {categories.map((category) => (
              <li key={category.id} className="py-4">
                <p className="text-sm">{category.name}</p>
                <p className="mt-1 text-xs text-muted">Sizes: {category.sizes.join(", ")}</p>
                {category.description && <p className="mt-1 text-xs text-muted">{category.description}</p>}
                <div className="mt-3 flex gap-4 text-[10px] uppercase tracking-[0.1em]">
                  <button type="button" onClick={() => startEditing(category)} className="underline">Edit</button>
                  <button type="button" onClick={() => void deleteCategory(category)} className="text-red-700 underline">Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
