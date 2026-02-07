import { NextRequest, NextResponse } from "next/server";
import { put, del } from "@vercel/blob";
import { getAdminSession, requireRole } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

// POST /api/v1/upload - Upload image via Vercel Blob
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!requireRole(admin, "SUPER_ADMIN", "ADMIN", "EDITOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const placeId = formData.get("placeId") as string | null;
    const isCover = formData.get("isCover") === "true";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Allowed: JPEG, PNG, WebP, AVIF" },
        { status: 400 }
      );
    }

    // Validate file size (max 4MB)
    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File too large. Maximum size: 4MB" },
        { status: 400 }
      );
    }

    // Upload to Vercel Blob
    const blob = await put(`bangkok-days/${Date.now()}-${file.name}`, file, {
      access: "public",
      addRandomSuffix: true,
    });

    // Save to media table
    const media = await prisma.media.create({
      data: {
        url: blob.url,
        filename: file.name,
        mimeType: file.type,
        size: file.size,
      },
    });

    // If placeId provided, also create place image record
    if (placeId) {
      const maxSort = await prisma.placeImage.findFirst({
        where: { placeId },
        orderBy: { sortOrder: "desc" },
        select: { sortOrder: true },
      });

      await prisma.placeImage.create({
        data: {
          placeId,
          url: blob.url,
          sortOrder: (maxSort?.sortOrder || 0) + 1,
          isCover,
        },
      });
    }

    return NextResponse.json({
      data: {
        id: media.id,
        url: blob.url,
        filename: file.name,
      },
    });
  } catch (error) {
    console.error("POST /upload error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE /api/v1/upload/[id] - Delete image
export async function DELETE(request: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!requireRole(admin, "SUPER_ADMIN", "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Image ID required" }, { status: 400 });
    }

    const media = await prisma.media.findUnique({ where: { id } });
    if (!media) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    // Delete from Vercel Blob
    await del(media.url);

    // Delete from database
    await prisma.media.delete({ where: { id } });

    // Also delete any place_images referencing this URL
    await prisma.placeImage.deleteMany({ where: { url: media.url } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /upload error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
