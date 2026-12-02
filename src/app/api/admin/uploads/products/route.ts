import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export const runtime = "nodejs";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MIME_EXTENSIONS: Record<string, string> = {
  "image/avif": "avif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function getStorageConfig() {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)?.replace(/\/+$/, "");
  const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "product-images";
  if (!supabaseUrl || !secretKey) {
    throw new Error("Image uploads require SUPABASE_URL and SUPABASE_SECRET_KEY in the server environment.");
  }
  return { supabaseUrl, secretKey, bucket };
}

async function ensurePublicBucket(config: ReturnType<typeof getStorageConfig>) {
  const headers = {
    apikey: config.secretKey,
    Authorization: `Bearer ${config.secretKey}`,
  };
  const bucketPath = `${config.supabaseUrl}/storage/v1/bucket/${encodeURIComponent(config.bucket)}`;
  const existingBucket = await fetch(bucketPath, { headers });
  if (existingBucket.ok) {
    const bucket = await existingBucket.json() as { public?: boolean };
    if (!bucket.public) throw new Error("The product image storage bucket exists but is private. Make it public in Supabase Storage.");
    return;
  }
  if (existingBucket.status !== 404) {
    throw new Error(`Could not check the product image storage bucket (HTTP ${existingBucket.status}).`);
  }

  const createBucket = await fetch(`${config.supabaseUrl}/storage/v1/bucket`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      id: config.bucket,
      name: config.bucket,
      public: true,
      file_size_limit: MAX_IMAGE_SIZE,
      allowed_mime_types: Object.keys(MIME_EXTENSIONS),
    }),
  });
  if (!createBucket.ok && createBucket.status !== 409) {
    throw new Error("Could not create the product image storage bucket. Check the Supabase secret key and Storage settings.");
  }
}

export async function POST(request: Request) {
  if (!await isAdminAuthenticated()) return NextResponse.json({ error: "Not authorized." }, { status: 401 });

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
      return NextResponse.json({ error: "Choose an image file to upload." }, { status: 400 });
    }
    if (file.size < 1 || file.size > MAX_IMAGE_SIZE) {
      return NextResponse.json({ error: "Image must be larger than 0 bytes and no larger than 5 MB." }, { status: 400 });
    }
    const extension = MIME_EXTENSIONS[file.type];
    if (!extension) {
      return NextResponse.json({ error: "Use a JPEG, PNG, WebP, or AVIF image." }, { status: 400 });
    }

    const config = getStorageConfig();
    await ensurePublicBucket(config);
    const objectName = `${randomUUID()}.${extension}`;
    const uploadUrl = `${config.supabaseUrl}/storage/v1/object/${encodeURIComponent(config.bucket)}/${objectName}`;
    const upload = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        apikey: config.secretKey,
        Authorization: `Bearer ${config.secretKey}`,
        "Content-Type": file.type,
        "x-upsert": "false",
      },
      body: Buffer.from(await file.arrayBuffer()),
    });
    if (!upload.ok) {
      console.error("Supabase product image upload failed:", upload.status, await upload.text());
      return NextResponse.json({ error: "Image upload failed. Check Supabase Storage permissions and try again." }, { status: 502 });
    }

    return NextResponse.json({
      imageUrl: `${config.supabaseUrl}/storage/v1/object/public/${encodeURIComponent(config.bucket)}/${objectName}`,
    }, { status: 201 });
  } catch (error) {
    console.error("Product image upload failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not upload product image." }, { status: 500 });
  }
}
