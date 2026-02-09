import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, requireRole } from "@/lib/admin-auth";
import { createAuditLog } from "@/lib/audit";
import { createCategorySchema } from "@/lib/validations";

// GET /api/v1/categories - Public
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get("locale") || "en";

    const categories = await prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        translations: { where: { locale } },
        _count: { select: { places: { where: { status: "PUBLISHED" } } } },
      },
    });

    return NextResponse.json({ data: categories });
  } catch (error) {
    console.error("GET /categories error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/v1/categories - Admin
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!requireRole(admin, "SUPER_ADMIN", "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    // Normalize translations: accept both array [{locale,name}] and object {en,ja,th} formats
    let normalizedBody = { ...body };
    if (Array.isArray(body.translations)) {
      const transObj: Record<string, string> = {};
      for (const t of body.translations) {
        if (t.locale && t.name) transObj[t.locale] = t.name;
      }
      normalizedBody.translations = transObj;
    }

    // Auto-generate slug from English name if not provided
    if (!normalizedBody.slug && normalizedBody.translations?.en) {
      normalizedBody.slug = normalizedBody.translations.en
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    }

    const parsed = createCategorySchema.safeParse(normalizedBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { translations, ...data } = parsed.data;

    const category = await prisma.category.create({
      data: {
        ...data,
        translations: {
          create: Object.entries(translations).map(([locale, name]) => ({
            locale,
            name: name as string,
          })),
        },
      },
      include: { translations: true },
    });

    await createAuditLog({
      adminId: admin.id,
      action: "CREATE",
      entity: "category",
      entityId: category.id,
    });

    return NextResponse.json({ data: category }, { status: 201 });
  } catch (error) {
    console.error("POST /categories error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
