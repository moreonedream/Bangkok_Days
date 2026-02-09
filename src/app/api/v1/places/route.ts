import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, requireRole } from "@/lib/admin-auth";
import { createAuditLog } from "@/lib/audit";
import { createPlaceSchema, placeQuerySchema } from "@/lib/validations";

// GET /api/v1/places - Public listing with pagination, filtering, search
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = placeQuerySchema.safeParse(Object.fromEntries(searchParams));

    if (!query.success) {
      return NextResponse.json(
        { error: "Invalid query parameters", details: query.error.flatten() },
        { status: 400 }
      );
    }

    const {
      page,
      per_page,
      locale,
      category,
      area,
      tag,
      search,
      is_night,
      is_featured,
      price_range,
      sort,
    } = query.data;

    const skip = (page - 1) * per_page;

    // Build where clause
    const where: Record<string, unknown> = {
      status: "PUBLISHED",
    };

    if (category) where.category = { slug: category };
    if (area) where.area = { slug: area };
    if (is_night !== undefined) where.isNight = is_night;
    if (is_featured !== undefined) where.isFeatured = is_featured;
    if (price_range) where.priceRange = price_range;
    if (tag) {
      where.tags = { some: { tag: { slug: tag } } };
    }
    if (search) {
      where.translations = {
        some: {
          locale,
          OR: [
            { name: { contains: search } },
            { description: { contains: search } },
          ],
        },
      };
    }

    // Build orderBy
    let orderBy: Record<string, string> = {};
    switch (sort) {
      case "name":
        orderBy = { slug: "asc" };
        break;
      case "featured":
        orderBy = { isFeatured: "desc" };
        break;
      default:
        orderBy = { createdAt: "desc" };
    }

    const [places, total] = await Promise.all([
      prisma.place.findMany({
        where,
        skip,
        take: per_page,
        orderBy,
        include: {
          translations: { where: { locale } },
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
          category: {
            include: { translations: { where: { locale } } },
          },
          area: {
            include: { translations: { where: { locale } } },
          },
          tags: {
            include: { tag: { include: { translations: { where: { locale } } } } },
          },
          subscription: {
            include: { plan: true },
          },
        },
      }),
      prisma.place.count({ where }),
    ]);

    return NextResponse.json({
      data: places,
      pagination: {
        page,
        per_page,
        total,
        total_pages: Math.ceil(total / per_page),
      },
    });
  } catch (error) {
    console.error("GET /places error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/v1/places - Admin: Create new place
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!requireRole(admin, "SUPER_ADMIN", "ADMIN", "EDITOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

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

    // Auto-generate slug from English translation name if not provided
    if (!normalizedBody.slug && normalizedBody.translations?.en?.name) {
      normalizedBody.slug = normalizedBody.translations.en.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    }

    // Make description and address optional by providing defaults
    if (normalizedBody.translations) {
      for (const locale of ["en", "ja", "th"]) {
        if (normalizedBody.translations[locale]) {
          if (!normalizedBody.translations[locale].description) {
            normalizedBody.translations[locale].description = normalizedBody.translations[locale].name;
          }
          if (!normalizedBody.translations[locale].address) {
            normalizedBody.translations[locale].address = "";
          }
        }
      }
    }

    const parsed = createPlaceSchema.safeParse(normalizedBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { translations, tagIds, ...placeData } = parsed.data;

    const place = await prisma.place.create({
      data: {
        slug: placeData.slug,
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
        category: { connect: { id: placeData.categoryId } },
        area: { connect: { id: placeData.areaId } },
        translations: {
          create: Object.entries(translations).map(([locale, trans]) => ({
            locale,
            name: trans.name,
            description: trans.description || "",
            address: trans.address || "",
          })),
        },
        tags: tagIds
          ? {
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
      action: "CREATE",
      entity: "place",
      entityId: place.id,
      details: { slug: place.slug },
    });

    return NextResponse.json({ data: place }, { status: 201 });
  } catch (error) {
    console.error("POST /places error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
