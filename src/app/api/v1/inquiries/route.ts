import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, requireRole } from "@/lib/admin-auth";
import { createInquirySchema, paginationSchema } from "@/lib/validations";

// POST /api/v1/inquiries - Public: Send inquiry
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createInquirySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const inquiry = await prisma.inquiry.create({
      data: parsed.data,
    });

    return NextResponse.json({ data: inquiry }, { status: 201 });
  } catch (error) {
    console.error("POST /inquiries error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// GET /api/v1/inquiries - Admin: List inquiries
export async function GET(request: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!requireRole(admin, "SUPER_ADMIN", "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = paginationSchema.safeParse(Object.fromEntries(searchParams));

    if (!query.success) {
      return NextResponse.json({ error: "Invalid query" }, { status: 400 });
    }

    const { page, per_page } = query.data;
    const status = searchParams.get("status");
    const skip = (page - 1) * per_page;

    const where = status ? { status: status as "NEW" | "IN_PROGRESS" | "RESOLVED" | "CLOSED" } : {};

    const [inquiries, total] = await Promise.all([
      prisma.inquiry.findMany({
        where,
        skip,
        take: per_page,
        orderBy: { createdAt: "desc" },
      }),
      prisma.inquiry.count({ where }),
    ]);

    return NextResponse.json({
      data: inquiries,
      pagination: {
        page,
        per_page,
        total,
        total_pages: Math.ceil(total / per_page),
      },
    });
  } catch (error) {
    console.error("GET /inquiries error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
