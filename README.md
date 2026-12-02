# The Hood Collection

A minimal Indian apparel storefront built with Next.js App Router and Supabase.

## Local setup

1. Use Node.js 20.19 or newer and install dependencies:

   ```sh
   npm install
   ```

2. Create a Supabase project. In **Connect → Connection string**, copy the PostgreSQL URI into `DATABASE_URL`. URL-encode special characters in the database password before adding it. If using Supabase's pooler for app traffic, set `DATABASE_URL` to the pooler URI and `DIRECT_URL` to the direct connection URI for Prisma CLI operations.
3. Copy `.env.example` to `.env.local` and set `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `ADMIN_PASSWORD`. Prisma connects to PostgreSQL directly; Supabase API keys are only used by server-side image uploads.
4. Create/update the database tables from the Prisma schema. This includes the product reactions table:

   ```sh
   npm run db:push
   ```

5. The app creates a public `product-images` storage bucket on first upload (or uses `SUPABASE_STORAGE_BUCKET` if customized).
6. Start the app:

   ```sh
   npm run dev
   ```

7. Sign in at `/admin` using `ADMIN_PASSWORD`. Use Content to edit homepage copy and brand details, including the optional logo shown beside the brand name in the header and footer, order contact phone, and store address/directions shown below the product listing. Categories manages category descriptions and size lists; Products manages the catalogue, uploads multiple product images, and sets inventory for each size. The catalogue and categories start empty.

The Prisma model definitions in [`prisma/schema.prisma`](./prisma/schema.prisma) are the database source of truth. Prisma manages products, categories, product reactions, and storefront content; Supabase Storage stores uploaded images. The catalogue contains no sample products or categories. Wishlist items and anonymous reaction IDs are stored in the visitor's browser and do not require an account.

The storefront does not process payments or create orders. Legacy orders and reviews tables are retained in the Prisma schema so existing data is not dropped.

## Admin

Set a long, unique `ADMIN_PASSWORD`. Open `/admin` to manage products, categories, and storefront content. The session cookie is HTTP-only, secure in production, and same-site strict.

## Deploy to Vercel

1. Import the project into Vercel and set the environment variables from `.env.example` in the project settings for each environment.
2. Run `npm run db:push` against the production Supabase project.
3. Configure `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `SUPABASE_STORAGE_BUCKET` in Vercel so admin image uploads can write to Supabase Storage.
4. Deploy and add categories/products from `/admin`.

Keep `DATABASE_URL` and `DIRECT_URL` private; the browser never accesses the database directly.
