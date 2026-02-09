import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, requireRole } from "@/lib/admin-auth";
import { createAuditLog } from "@/lib/audit";
import { createPostSchema, paginationSchema } from "@/lib/validations";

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

// POST /api/v1/posts - Admin: Create a new post
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!requireRole(admin, "SUPER_ADMIN", "ADMIN", "EDITOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    // Normalize translations: accept both array [{locale,title,content}] and object {en:{},ja:{},th:{}} formats
    const normalizedBody = { ...body };

    if (Array.isArray(body.translations)) {
      const transObj: Record<string, { title: string; content: string; excerpt?: string }> = {};
      for (const t of body.translations) {
        if (t.locale) {
          transObj[t.locale] = {
            title: t.title || "",
            content: t.content || "",
            excerpt: t.excerpt,
          };
        }
      }
      // Fill missing locales with the first available
      const first = Object.values(transObj)[0];
      for (const locale of ["en", "ja", "th"]) {
        if (!transObj[locale] && first) {
          transObj[locale] = { ...first };
        }
      }
      normalizedBody.translations = transObj;
    }

    // Ensure all three locales exist in translations
    if (normalizedBody.translations && typeof normalizedBody.translations === "object") {
      const first = normalizedBody.translations.en || normalizedBody.translations.ja || normalizedBody.translations.th;
      for (const locale of ["en", "ja", "th"]) {
        if (!normalizedBody.translations[locale] && first) {
          normalizedBody.translations[locale] = { ...first };
        }
      }
    }

    // Auto-generate slug from English title if not provided
    if (!normalizedBody.slug && normalizedBody.translations?.en?.title) {
      normalizedBody.slug = normalizedBody.translations.en.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    }

    // Validate type - map BLOG to NEWS if needed
    if (normalizedBody.type === "BLOG") {
      normalizedBody.type = "NEWS";
    }

    const parsed = createPostSchema.safeParse(normalizedBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { translations, ...postData } = parsed.data;

    const post = await prisma.post.create({
      data: {
        slug: postData.slug,
        type: postData.type,
        coverImage: postData.coverImage || null,
        isPublished: postData.isPublished,
        publishedAt: postData.isPublished ? new Date() : null,
        authorId: admin.id,
        translations: {
          create: Object.entries(translations).map(([locale, trans]) => ({
            locale,
            title: trans.title,
            content: trans.content,
            excerpt: trans.excerpt || null,
          })),
        },
      },
      include: {
        translations: true,
        author: { select: { name: true } },
      },
    });

    await createAuditLog({
      adminId: admin.id,
      action: "CREATE",
      entity: "post",
      entityId: post.id,
      details: { slug: post.slug },
    });

    return NextResponse.json({ data: post }, { status: 201 });
  } catch (error) {
    console.error("POST /posts error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
