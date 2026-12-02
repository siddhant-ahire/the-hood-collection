export function shouldOptimizeImage(source: string): boolean {
  try {
    const url = new URL(source);
    const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_IMAGE_HOST;
    return url.hostname === supabaseHost
      && url.pathname.startsWith("/storage/v1/object/public/");
  } catch {
    return false;
  }
}
