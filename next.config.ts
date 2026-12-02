import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseImageSettings = (() => {
  if (!supabaseUrl) return { host: "", remotePatterns: [] };
  const url = new URL(supabaseUrl);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Supabase image URLs must use HTTP or HTTPS.");
  }
  return {
    host: url.hostname,
    remotePatterns: [{
      protocol: url.protocol.slice(0, -1) as "http" | "https",
      hostname: url.hostname,
      pathname: "/storage/v1/object/public/**",
    }],
  };
})();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_SUPABASE_IMAGE_HOST: supabaseImageSettings.host,
  },
  images: {
    remotePatterns: [
      ...supabaseImageSettings.remotePatterns,
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
};

export default nextConfig;
