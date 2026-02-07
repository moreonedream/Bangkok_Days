import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { getAdminSession, requireRole } from "@/lib/admin-auth";
import { createAuditLog } from "@/lib/audit";
import { createSubscriptionSchema } from "@/lib/validations";

// POST /api/v1/subscriptions - Start a store subscription
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!requireRole(admin, "SUPER_ADMIN", "ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createSubscriptionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { placeId, planId } = parsed.data;

    // Check place exists
    const place = await prisma.place.findUnique({
      where: { id: placeId },
      include: { translations: { where: { locale: "en" } } },
    });
    if (!place) {
      return NextResponse.json({ error: "Place not found" }, { status: 404 });
    }

    // Check plan exists
    const plan = await prisma.subscriptionPlan.findUnique({
      where: { id: planId },
    });
    if (!plan) {
      return NextResponse.json({ error: "Plan not found" }, { status: 404 });
    }

    // If plan has a Stripe price, create Stripe checkout
    if (plan.stripePriceId && plan.price > 0) {
      const placeName = place.translations[0]?.name || place.slug;

      const customer = await stripe.customers.create({
        metadata: { placeId, planId },
        description: `Store: ${placeName}`,
      });

      const checkoutSession = await stripe.checkout.sessions.create({
        customer: customer.id,
        line_items: [{ price: plan.stripePriceId, quantity: 1 }],
        mode: "subscription",
        success_url: `${process.env.NEXT_PUBLIC_APP_URL}/admin/subscriptions?success=true&place=${placeId}`,
        cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/admin/subscriptions?canceled=true`,
        metadata: { placeId, planId },
      });

      return NextResponse.json({ checkoutUrl: checkoutSession.url });
    }

    // Free plan - create subscription directly
    const subscription = await prisma.placeSubscription.create({
      data: {
        placeId,
        planId,
        status: "ACTIVE",
        startedAt: new Date(),
      },
      include: { plan: true, place: true },
    });

    await createAuditLog({
      adminId: admin.id,
      action: "CREATE",
      entity: "subscription",
      entityId: subscription.id,
      details: { placeId, planId, type: "free" },
    });

    return NextResponse.json({ data: subscription }, { status: 201 });
  } catch (error) {
    console.error("POST /subscriptions error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
