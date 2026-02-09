import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, requireRole } from "@/lib/admin-auth";
import { createAuditLog } from "@/lib/audit";
import { updateCategorySchema } from "@/lib/validations";

// PUT /api/v1/categories/[id]
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!requireRole(admin, "SUPER_ADMIN", "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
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

    const parsed = updateCategorySchema.safeParse(normalizedBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { translations, ...data } = parsed.data;

    const category = await prisma.category.update({
      where: { id },
      data: {
        ...data,
        translations: translations
          ? {
              upsert: Object.entries(translations).map(([locale, name]) => ({
                where: { categoryId_locale: { categoryId: id, locale } },
                create: { locale, name: name as string },
                update: { name: name as string },
              })),
            }
          : undefined,
      },
      include: { translations: true },
    });

    await createAuditLog({
      adminId: admin.id,
      action: "UPDATE",
      entity: "category",
      entityId: id,
    });

    return NextResponse.json({ data: category });
  } catch (error) {
    console.error("PUT /categories/[id] error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE /api/v1/categories/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!requireRole(admin, "SUPER_ADMIN", "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Check if any places use this category
    const placesCount = await prisma.place.count({ where: { categoryId: id } });
    if (placesCount > 0) {
      return NextResponse.json(
        { error: `Cannot delete: ${placesCount} places use this category` },
        { status: 409 }
      );
    }

    await prisma.category.delete({ where: { id } });

    await createAuditLog({
      adminId: admin.id,
      action: "DELETE",
      entity: "category",
      entityId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /categories/[id] error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
