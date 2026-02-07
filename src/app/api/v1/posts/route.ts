import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { paginationSchema } from "@/lib/validations";

// GET /api/v1/posts - Public: Get post list
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = paginationSchema.safeParse(Object.fromEntries(searchParams));

    if (!query.success) {
      return NextResponse.json({ error: "Invalid query" }, { status: 400 });
    }

    const { page, per_page, locale } = query.data;
    const type = searchParams.get("type");
    const skip = (page - 1) * per_page;

    const where: Record<string, unknown> = { isPublished: true };
    if (type) where.type = type;

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        skip,
        take: per_page,
        orderBy: { publishedAt: "desc" },
        include: {
          translations: { where: { locale } },
        },
      }),
      prisma.post.count({ where }),
    ]);

    return NextResponse.json({
      data: posts,
      pagination: {
        page,
        per_page,
        total,
        total_pages: Math.ceil(total / per_page),
      },
    });
  } catch (error) {
    console.error("GET /posts error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
