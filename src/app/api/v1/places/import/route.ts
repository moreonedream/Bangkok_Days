import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, requireRole } from "@/lib/admin-auth";
import { createAuditLog } from "@/lib/audit";
import { fetchPlaceDetails, searchPlaces } from "@/lib/google-places";
import slugify from "slugify";

// POST /api/v1/places/import - Admin: Bulk import from Google Places
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!requireRole(admin, "SUPER_ADMIN", "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { query, placeIds } = body as {
      query?: string;
      placeIds?: string[];
    };

    let idsToImport: string[] = [];

    if (placeIds && placeIds.length > 0) {
      idsToImport = placeIds;
    } else if (query) {
      const results = await searchPlaces(query);
      idsToImport = results.map((r) => r.placeId);
    } else {
      return NextResponse.json(
        { error: "Provide either 'query' or 'placeIds'" },
        { status: 400 }
      );
    }

    const imported: string[] = [];
    const skipped: string[] = [];
    const errors: Array<{ placeId: string; error: string }> = [];

    // Get default category and area
    let defaultCategory = await prisma.category.findFirst();
    if (!defaultCategory) {
      defaultCategory = await prisma.category.create({
        data: {
          slug: "restaurant",
          translations: {
            create: [
              { locale: "en", name: "Restaurant" },
              { locale: "ja", name: "レストラン" },
              { locale: "th", name: "ร้านอาหาร" },
            ],
          },
        },
      });
    }

    let defaultArea = await prisma.area.findFirst();
    if (!defaultArea) {
      defaultArea = await prisma.area.create({
        data: {
          slug: "bangkok",
          translations: {
            create: [
              { locale: "en", name: "Bangkok" },
              { locale: "ja", name: "バンコク" },
              { locale: "th", name: "กรุงเทพฯ" },
            ],
          },
        },
      });
    }

    for (const placeId of idsToImport) {
      try {
        // Check if already imported (cache check)
        const existing = await prisma.place.findUnique({
          where: { googlePlaceId: placeId },
        });

        if (existing) {
          skipped.push(placeId);
          continue;
        }

        const details = await fetchPlaceDetails(placeId);
        const slug = slugify(details.name, { lower: true, strict: true });

        // Ensure unique slug
        let uniqueSlug = slug;
        let counter = 1;
        while (await prisma.place.findUnique({ where: { slug: uniqueSlug } })) {
          uniqueSlug = `${slug}-${counter}`;
          counter++;
        }

        const place = await prisma.place.create({
          data: {
            slug: uniqueSlug,
            categoryId: defaultCategory.id,
            areaId: defaultArea.id,
            latitude: details.lat,
            longitude: details.lng,
            phone: details.phone,
            website: details.website,
            businessHours: details.openingHours
              ? { schedule: details.openingHours }
              : undefined,
            googlePlaceId: placeId,
            status: "DRAFT",
            translations: {
              create: [
                {
                  locale: "en",
                  name: details.name,
                  description: `${details.name} located at ${details.address}`,
                  address: details.address,
                },
                {
                  locale: "ja",
                  name: details.name,
                  description: `${details.name} - ${details.address}`,
                  address: details.address,
                },
                {
                  locale: "th",
                  name: details.name,
                  description: `${details.name} - ${details.address}`,
                  address: details.address,
                },
              ],
            },
            images: details.photos.length > 0
              ? {
                  create: details.photos.map((url, index) => ({
                    url,
                    sortOrder: index,
                    isCover: index === 0,
                  })),
                }
              : undefined,
          },
        });

        imported.push(place.id);
      } catch (err) {
        errors.push({
          placeId,
          error: err instanceof Error ? err.message : "Unknown error",
        });
      }
    }

    await createAuditLog({
      adminId: admin.id,
      action: "IMPORT",
      entity: "place",
      details: {
        imported: imported.length,
        skipped: skipped.length,
        errors: errors.length,
      },
    });

    return NextResponse.json({
      success: true,
      imported: imported.length,
      skipped: skipped.length,
      errors,
    });
  } catch (error) {
    console.error("POST /places/import error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
