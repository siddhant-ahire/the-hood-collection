import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const visitorId = params.get("visitorId");
    const slugs = [...new Set(params.getAll("slug"))];
    if (!visitorId || !UUID_PATTERN.test(visitorId)) {
      return NextResponse.json({ error: "A valid visitor ID is required." }, { status: 400 });
    }
    if (slugs.length < 1 || slugs.length > 50 || slugs.some((slug) => !slug || slug.length > 160)) {
      return NextResponse.json({ error: "Provide between 1 and 50 valid product slugs." }, { status: 400 });
    }

    const prisma = getPrisma();
    const products = await prisma.product.findMany({
      where: { slug: { in: slugs } },
      select: { id: true, slug: true },
    });
    const productIds = products.map((product) => product.id);
    const [counts, currentReactions] = productIds.length
      ? await Promise.all([
        prisma.productReaction.groupBy({
          by: ["productId", "reaction"],
          where: { productId: { in: productIds } },
          _count: { _all: true },
        }),
        prisma.productReaction.findMany({
          where: { productId: { in: productIds }, visitorId },
          select: { productId: true, reaction: true },
        }),
      ])
      : [[], []];

    const productSlugById = new Map(products.map((product) => [product.id, product.slug]));
    const summaries = Object.fromEntries(products.map((product) => [product.slug, {
      likes: 0,
      dislikes: 0,
      reaction: null as "LIKE" | "DISLIKE" | null,
    }]));
    for (const count of counts) {
      const slug = productSlugById.get(count.productId);
      if (!slug) continue;
      if (count.reaction === "LIKE") summaries[slug].likes = count._count._all;
      if (count.reaction === "DISLIKE") summaries[slug].dislikes = count._count._all;
    }
    for (const current of currentReactions) {
      const slug = productSlugById.get(current.productId);
      if (slug && (current.reaction === "LIKE" || current.reaction === "DISLIKE")) {
        summaries[slug].reaction = current.reaction;
      }
    }

    return NextResponse.json({ summaries });
  } catch (error) {
    console.error("Product reaction batch load failed:", error);
    return NextResponse.json({ error: "Could not load product reactions." }, { status: 500 });
  }
}
