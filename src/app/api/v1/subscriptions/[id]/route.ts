import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, requireRole } from "@/lib/admin-auth";
import { createAuditLog } from "@/lib/audit";
import { updateSubscriptionSchema } from "@/lib/validations";

// GET /api/v1/subscriptions/[id] - Get subscription status
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!requireRole(admin, "SUPER_ADMIN", "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const subscription = await prisma.placeSubscription.findFirst({
      where: { OR: [{ id }, { placeId: id }] },
      include: {
        plan: true,
        place: { include: { translations: { where: { locale: "en" } } } },
        payments: { orderBy: { createdAt: "desc" }, take: 10 },
      },
    });

    if (!subscription) {
      return NextResponse.json({ error: "Subscription not found" }, { status: 404 });
    }

    return NextResponse.json({ data: subscription });
  } catch (error) {
    console.error("GET /subscriptions/[id] error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT /api/v1/subscriptions/[id] - Update subscription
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
    const parsed = updateSubscriptionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const subscription = await prisma.placeSubscription.update({
      where: { id },
      data: parsed.data,
      include: { plan: true, place: true },
    });

    await createAuditLog({
      adminId: admin.id,
      action: "UPDATE",
      entity: "subscription",
      entityId: id,
    });

    return NextResponse.json({ data: subscription });
  } catch (error) {
    console.error("PUT /subscriptions/[id] error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE /api/v1/subscriptions/[id] - Cancel subscription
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

    const subscription = await prisma.placeSubscription.update({
      where: { id },
      data: {
        status: "CANCELED",
        canceledAt: new Date(),
      },
    });

    await createAuditLog({
      adminId: admin.id,
      action: "CANCEL",
      entity: "subscription",
      entityId: id,
    });

    return NextResponse.json({ data: subscription });
  } catch (error) {
    console.error("DELETE /subscriptions/[id] error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
