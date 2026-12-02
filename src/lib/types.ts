export type Category = string;
export type ProductSize = string;
export type ProductSortOrder = "featured" | "price-low" | "price-high" | "most-liked";

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  sizes: ProductSize[];
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: Category;
  description: string;
  price: number;
  image_url: string;
  image_urls: string[];
  sizes: ProductSize[];
  stock: number;
  stock_by_size: Record<string, number>;
}

export const formatPrice = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
