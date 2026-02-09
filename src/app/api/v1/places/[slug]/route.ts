import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, requireRole } from "@/lib/admin-auth";
import { createAuditLog } from "@/lib/audit";
import { updatePlaceSchema } from "@/lib/validations";

// GET /api/v1/places/[slug] - Public: Get place details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get("locale") || "en";

    const admin = await getAdminSession();
    const isAdmin = requireRole(admin, "SUPER_ADMIN", "ADMIN", "EDITOR");

    const place = await prisma.place.findFirst({
      where: isAdmin
        ? { OR: [{ slug }, { id: slug }] }
        : { slug, status: "PUBLISHED" },
      include: {
        translations: { where: { locale } },
        images: { orderBy: { sortOrder: "asc" } },
        category: {
          include: { translations: { where: { locale } } },
        },
        area: {
          include: { translations: { where: { locale } } },
        },
        tags: {
          include: {
            tag: { include: { translations: { where: { locale } } } },
          },
        },
        subscription: { include: { plan: true } },
      },
    });

    if (!place) {
      return NextResponse.json({ error: "Place not found" }, { status: 404 });
    }

    return NextResponse.json({ data: place });
  } catch (error) {
    console.error("GET /places/[slug] error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT /api/v1/places/[slug] - Admin: Update place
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

    // Normalize field name aliases from frontend
    const normalizedBody = { ...body };
    if (body.lat !== undefined && body.latitude === undefined) {
      normalizedBody.latitude = Number(body.lat);
      delete normalizedBody.lat;
    }
    if (body.lng !== undefined && body.longitude === undefined) {
      normalizedBody.longitude = Number(body.lng);
      delete normalizedBody.lng;
    }

    // Make description and address default to empty if missing
    if (normalizedBody.translations) {
      for (const locale of ["en", "ja", "th"]) {
        if (normalizedBody.translations[locale]) {
          if (!normalizedBody.translations[locale].description) {
            normalizedBody.translations[locale].description = normalizedBody.translations[locale].name || "";
          }
          if (!normalizedBody.translations[locale].address) {
            normalizedBody.translations[locale].address = "";
          }
        }
      }
    }

    const parsed = updatePlaceSchema.safeParse(normalizedBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existing = await prisma.place.findUnique({ where: { slug } });
    if (!existing) {
      return NextResponse.json({ error: "Place not found" }, { status: 404 });
    }

    const { translations, tagIds, ...placeData } = parsed.data;

    const place = await prisma.place.update({
      where: { slug },
      data: {
        phone: placeData.phone,
        website: placeData.website,
        latitude: placeData.latitude,
        longitude: placeData.longitude,
        businessHours: placeData.businessHours ? JSON.parse(JSON.stringify(placeData.businessHours)) : undefined,
        closedDays: placeData.closedDays,
        priceRange: placeData.priceRange,
        isNight: placeData.isNight,
        isFeatured: placeData.isFeatured,
        status: placeData.status,
        googlePlaceId: placeData.googlePlaceId,
        ...(placeData.categoryId ? { category: { connect: { id: placeData.categoryId } } } : {}),
        ...(placeData.areaId ? { area: { connect: { id: placeData.areaId } } } : {}),
        translations: translations
          ? {
              upsert: Object.entries(translations).map(([locale, trans]) => ({
                where: {
                  placeId_locale: { placeId: existing.id, locale },
                },
                create: {
                  locale,
                  name: trans.name,
                  description: trans.description || "",
                  address: trans.address || "",
                },
                update: {
                  name: trans.name,
                  description: trans.description || "",
                  address: trans.address || "",
                },
              })),
            }
          : undefined,
        tags: tagIds
          ? {
              deleteMany: {},
              create: tagIds.map((tagId: string) => ({ tagId })),
            }
          : undefined,
      },
      include: {
        translations: true,
        images: true,
        category: true,
        area: true,
        tags: { include: { tag: true } },
      },
    });

    await createAuditLog({
      adminId: admin.id,
      action: "UPDATE",
      entity: "place",
      entityId: place.id,
      details: { slug: place.slug },
    });

    return NextResponse.json({ data: place });
  } catch (error) {
    console.error("PUT /places/[slug] error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE /api/v1/places/[slug] - Admin: Soft delete (archive)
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

    const place = await prisma.place.update({
      where: { slug },
      data: { status: "ARCHIVED" },
    });

    await createAuditLog({
      adminId: admin.id,
      action: "ARCHIVE",
      entity: "place",
      entityId: place.id,
      details: { slug },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /places/[slug] error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
