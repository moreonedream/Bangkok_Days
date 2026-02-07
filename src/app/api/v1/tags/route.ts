import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, requireRole } from "@/lib/admin-auth";
import { createAuditLog } from "@/lib/audit";
import { createTagSchema } from "@/lib/validations";

// GET /api/v1/tags - Public
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get("locale") || "en";

    const tags = await prisma.tag.findMany({
      include: {
        translations: { where: { locale } },
        _count: { select: { places: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ data: tags });
  } catch (error) {
    console.error("GET /tags error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/v1/tags - Admin
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!requireRole(admin, "SUPER_ADMIN", "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createTagSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { translations, ...data } = parsed.data;

    const tag = await prisma.tag.create({
      data: {
        ...data,
        translations: {
          create: Object.entries(translations).map(([locale, name]) => ({
            locale,
            name,
          })),
        },
      },
      include: { translations: true },
    });

    await createAuditLog({
      adminId: admin.id,
      action: "CREATE",
      entity: "tag",
      entityId: tag.id,
    });

    return NextResponse.json({ data: tag }, { status: 201 });
  } catch (error) {
    console.error("POST /tags error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
