import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ slug: string }> };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function getSummary(productId: string, visitorId: string) {
  const prisma = getPrisma();
  const [counts, current] = await Promise.all([
    prisma.productReaction.groupBy({
      by: ["reaction"],
      where: { productId },
      _count: { _all: true },
    }),
    prisma.productReaction.findUnique({
      where: { productId_visitorId: { productId, visitorId } },
      select: { reaction: true },
    }),
  ]);
  return {
    likes: counts.find((item) => item.reaction === "LIKE")?._count._all ?? 0,
    dislikes: counts.find((item) => item.reaction === "DISLIKE")?._count._all ?? 0,
    reaction: current?.reaction === "LIKE" || current?.reaction === "DISLIKE" ? current.reaction : null,
  };
}

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const visitorId = new URL(request.url).searchParams.get("visitorId");
    if (!visitorId || !UUID_PATTERN.test(visitorId)) {
      return NextResponse.json({ error: "A valid visitor ID is required." }, { status: 400 });
    }

    const { slug } = await params;
    const product = await getPrisma().product.findUnique({ where: { slug }, select: { id: true } });
    if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });

    return NextResponse.json(await getSummary(product.id, visitorId));
  } catch (error) {
    console.error("Product reaction load failed:", error);
    return NextResponse.json({ error: "Could not load product reactions." }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Enter a valid reaction." }, { status: 400 });
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Enter a valid reaction." }, { status: 400 });
    }

    const { visitorId, reaction } = body as { visitorId?: unknown; reaction?: unknown };
    if (typeof visitorId !== "string" || !UUID_PATTERN.test(visitorId)
      || (reaction !== "LIKE" && reaction !== "DISLIKE")) {
      return NextResponse.json({ error: "Choose Like or Dislike." }, { status: 400 });
    }

    const { slug } = await params;
    const prisma = getPrisma();
    const product = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
    if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });

    await prisma.productReaction.upsert({
      where: { productId_visitorId: { productId: product.id, visitorId } },
      create: { productId: product.id, visitorId, reaction },
      update: { reaction },
    });

    return NextResponse.json(await getSummary(product.id, visitorId));
  } catch (error) {
    console.error("Product reaction submission failed:", error);
    return NextResponse.json({ error: "Could not save your reaction." }, { status: 500 });
  }
}
