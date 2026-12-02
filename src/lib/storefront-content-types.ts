export interface StorefrontContent {
  brandName: string;
  brandLogoUrl: string;
  contactPhone: string;
  storeAddress: string;
  storeMapUrl: string;
  metaTitle: string;
  metaDescription: string;
  shopLabel: string;
  aboutLabel: string;
  bagLabel: string;
  heroEyebrow: string;
  heroTitlePrimary: string;
  heroTitleSecondary: string;
  heroDescription: string;
  heroCtaLabel: string;
  heroImageUrl: string;
  heroImageAlt: string;
  heroBadge: string;
  benefitOne: string;
  benefitTwo: string;
  benefitThree: string;
  collectionEyebrow: string;
  collectionTitle: string;
  aboutEyebrow: string;
  aboutTitle: string;
  aboutDescription: string;
  footerTagline: string;
}

export const STOREFRONT_CONTENT_FIELDS = [
  "brandName",
  "brandLogoUrl",
  "contactPhone",
  "storeAddress",
  "storeMapUrl",
  "metaTitle",
  "metaDescription",
  "shopLabel",
  "aboutLabel",
  "bagLabel",
  "heroEyebrow",
  "heroTitlePrimary",
  "heroTitleSecondary",
  "heroDescription",
  "heroCtaLabel",
  "heroImageUrl",
  "heroImageAlt",
  "heroBadge",
  "benefitOne",
  "benefitTwo",
  "benefitThree",
  "collectionEyebrow",
  "collectionTitle",
  "aboutEyebrow",
  "aboutTitle",
  "aboutDescription",
  "footerTagline",
] as const satisfies readonly (keyof StorefrontContent)[];

export const DEFAULT_STOREFRONT_CONTENT: StorefrontContent = {
  brandName: "The Hood Collection",
  brandLogoUrl: "",
  contactPhone: "",
  storeAddress: "",
  storeMapUrl: "",
  metaTitle: "The Hood Collection — Everyday pieces, considered.",
  metaDescription: "Thoughtful everyday apparel and accessories. Made for wherever you're headed.",
  shopLabel: "Shop",
  aboutLabel: "Our approach",
  bagLabel: "Wishlist",
  heroEyebrow: "Everyday, with intention",
  heroTitlePrimary: "Good things.",
  heroTitleSecondary: "On repeat.",
  heroDescription: "Considered essentials for wherever the day takes you. Easy to wear, made to last, always in rotation.",
  heroCtaLabel: "Explore the collection",
  heroImageUrl: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1500&q=90",
  heroImageAlt: "A relaxed everyday outfit from The Hood Collection",
  heroBadge: "New season · No. 01",
  benefitOne: "Thoughtful everyday design",
  benefitTwo: "Made for real life",
  benefitThree: "Shipping across India",
  collectionEyebrow: "The collection",
  collectionTitle: "Made to move with you.",
  aboutEyebrow: "Our approach",
  aboutTitle: "Less, but better. Pieces that earn their place.",
  aboutDescription: "We believe getting dressed should be the easy part. That’s why we make useful, considered essentials with thoughtful details and everyday comfort at their core.",
  footerTagline: "Everyday pieces, considered.",
};
