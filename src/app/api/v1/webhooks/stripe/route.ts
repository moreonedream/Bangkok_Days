import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import Stripe from "stripe";

// POST /api/v1/webhooks/stripe - Stripe webhook handler
export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signature = request.headers.get("stripe-signature");

    if (!signature) {
      return NextResponse.json({ error: "No signature" }, { status: 400 });
    }

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(
        body,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET!
      );
    } catch (err) {
      console.error("Webhook signature verification failed:", err);
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const { placeId, planId } = session.metadata || {};

        if (placeId && planId) {
          await prisma.placeSubscription.upsert({
            where: { placeId },
            create: {
              placeId,
              planId,
              status: "ACTIVE",
              stripeCustomerId: session.customer as string,
              stripeSubId: session.subscription as string,
              startedAt: new Date(),
            },
            update: {
              planId,
              status: "ACTIVE",
              stripeCustomerId: session.customer as string,
              stripeSubId: session.subscription as string,
            },
          });
        }
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice & Record<string, unknown>;
        const subId = (invoice as Record<string, unknown>).subscription as string;

        const subscription = await prisma.placeSubscription.findUnique({
          where: { stripeSubId: subId },
        });

        if (subscription) {
          await prisma.payment.create({
            data: {
              subscriptionId: subscription.id,
              amount: invoice.amount_paid,
              currency: invoice.currency.toUpperCase(),
              status: "SUCCEEDED",
              stripePaymentId: (invoice as Record<string, unknown>).payment_intent as string,
              paidAt: new Date(),
            },
          });
        }
        break;
      }

      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription & Record<string, unknown>;

        await prisma.placeSubscription.updateMany({
          where: { stripeSubId: sub.id },
          data: {
            status: sub.status === "active" ? "ACTIVE" : "PAST_DUE",
            currentPeriodEnd: new Date(((sub as Record<string, unknown>).current_period_end as number) * 1000),
          },
        });
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;

        await prisma.placeSubscription.updateMany({
          where: { stripeSubId: sub.id },
          data: {
            status: "CANCELED",
            canceledAt: new Date(),
          },
        });
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice & Record<string, unknown>;
        const subId = (invoice as Record<string, unknown>).subscription as string;

        const subscription = await prisma.placeSubscription.findUnique({
          where: { stripeSubId: subId },
        });

        if (subscription) {
          await prisma.payment.create({
            data: {
              subscriptionId: subscription.id,
              amount: invoice.amount_due,
              currency: invoice.currency.toUpperCase(),
              status: "FAILED",
              stripePaymentId: (invoice as Record<string, unknown>).payment_intent as string,
            },
          });

          await prisma.placeSubscription.update({
            where: { id: subscription.id },
            data: { status: "PAST_DUE" },
          });
        }
        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }
}
