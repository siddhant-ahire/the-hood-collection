"use client";

import { useState } from "react";
import { AdminProducts } from "@/components/admin-products";
import { AdminContent } from "@/components/admin-content";
import { AdminCategories } from "@/components/admin-categories";

export function AdminDashboard() {
  const [section, setSection] = useState<"products" | "categories" | "content">("products");

  return (
    <main className="min-h-[70vh] px-5 py-10 md:px-10 md:py-14">
      <div className="mx-auto max-w-[1440px]">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><p className="eyebrow">Store admin</p><h1 className="mt-3 text-5xl tracking-tightest">{section === "products" ? "Products" : section === "categories" ? "Categories" : "Content"}</h1></div>
        </div>
        <nav aria-label="Admin sections" className="mt-8 flex gap-5 border-b border-line">
          {(["products", "categories", "content"] as const).map((tab) => (
            <button key={tab} type="button" onClick={() => setSection(tab)} aria-current={section === tab ? "page" : undefined} className={`pb-3 text-xs uppercase tracking-[0.12em] ${section === tab ? "border-b border-ink" : "text-muted"}`}>
              {tab}
            </button>
          ))}
        </nav>
        {section === "products" ? <AdminProducts /> : section === "categories" ? <AdminCategories /> : <AdminContent />}
      </div>
    </main>
  );
}
