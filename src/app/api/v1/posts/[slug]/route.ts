import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, requireRole } from "@/lib/admin-auth";
import { createAuditLog } from "@/lib/audit";
import { updatePostSchema } from "@/lib/validations";

// GET /api/v1/posts/[slug] - Public: Get post details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get("locale") || "en";

    const post = await prisma.post.findUnique({
      where: { slug, isPublished: true },
      include: {
        translations: { where: { locale } },
      },
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    return NextResponse.json({ data: post });
  } catch (error) {
    console.error("GET /posts/[slug] error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT /api/v1/posts/[slug] - Admin: Update post
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!requireRole(admin, "SUPER_ADMIN", "ADMIN", "EDITOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { slug } = await params;
    const body = await request.json();

    // Normalize translations
    const normalizedBody = { ...body };
    if (Array.isArray(body.translations)) {
      const transObj: Record<string, { title: string; content: string; excerpt?: string }> = {};
      for (const t of body.translations) {
        if (t.locale) {
          transObj[t.locale] = { title: t.title || "", content: t.content || "", excerpt: t.excerpt };
        }
      }
      normalizedBody.translations = transObj;
    }

    // Map BLOG to NEWS
    if (normalizedBody.type === "BLOG") {
      normalizedBody.type = "NEWS";
    }

    const parsed = updatePostSchema.safeParse(normalizedBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existing = await prisma.post.findUnique({ where: { slug } });
    if (!existing) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const { translations, ...postData } = parsed.data;

    const post = await prisma.post.update({
      where: { slug },
      data: {
        ...(postData.type ? { type: postData.type } : {}),
        ...(postData.coverImage !== undefined ? { coverImage: postData.coverImage || null } : {}),
        ...(postData.isPublished !== undefined ? {
          isPublished: postData.isPublished,
          publishedAt: postData.isPublished && !existing.publishedAt ? new Date() : existing.publishedAt,
        } : {}),
        translations: translations
          ? {
              upsert: Object.entries(translations).map(([locale, trans]) => ({
                where: { postId_locale: { postId: existing.id, locale } },
                create: {
                  locale,
                  title: trans.title,
                  content: trans.content,
                  excerpt: trans.excerpt || null,
                },
                update: {
                  title: trans.title,
                  content: trans.content,
                  excerpt: trans.excerpt || null,
                },
              })),
            }
          : undefined,
      },
      include: {
        translations: true,
        author: { select: { name: true } },
      },
    });

    await createAuditLog({
      adminId: admin.id,
      action: "UPDATE",
      entity: "post",
      entityId: post.id,
      details: { slug: post.slug },
    });

    return NextResponse.json({ data: post });
  } catch (error) {
    console.error("PUT /posts/[slug] error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE /api/v1/posts/[slug] - Admin: Delete post
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!requireRole(admin, "SUPER_ADMIN", "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { slug } = await params;

    const post = await prisma.post.findUnique({ where: { slug } });
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    await prisma.post.delete({ where: { slug } });

    await createAuditLog({
      adminId: admin.id,
      action: "DELETE",
      entity: "post",
      entityId: post.id,
      details: { slug },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /posts/[slug] error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
