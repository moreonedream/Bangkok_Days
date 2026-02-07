import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, requireRole } from "@/lib/admin-auth";

// GET /api/v1/dashboard/stats - Admin dashboard statistics
export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!requireRole(admin, "SUPER_ADMIN", "ADMIN", "EDITOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [
      totalPlaces,
      publishedPlaces,
      draftPlaces,
      featuredPlaces,
      totalCategories,
      totalAreas,
      activeSubscriptions,
      totalInquiries,
      pendingInquiries,
      totalPosts,
      publishedPosts,
      recentPayments,
    ] = await Promise.all([
      prisma.place.count(),
      prisma.place.count({ where: { status: "PUBLISHED" } }),
      prisma.place.count({ where: { status: "DRAFT" } }),
      prisma.place.count({ where: { isFeatured: true } }),
      prisma.category.count(),
      prisma.area.count(),
      prisma.placeSubscription.count({ where: { status: "ACTIVE" } }),
      prisma.inquiry.count(),
      prisma.inquiry.count({ where: { status: "NEW" } }),
      prisma.post.count(),
      prisma.post.count({ where: { isPublished: true } }),
      prisma.payment.findMany({
        where: { status: "SUCCEEDED" },
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          subscription: {
            include: {
              place: {
                include: { translations: { where: { locale: "en" } } },
              },
              plan: true,
            },
          },
        },
      }),
    ]);

    // Revenue calculation
    const totalRevenue = await prisma.payment.aggregate({
      where: { status: "SUCCEEDED" },
      _sum: { amount: true },
    });

    const monthlyRevenue = await prisma.payment.aggregate({
      where: {
        status: "SUCCEEDED",
        paidAt: { gte: new Date(new Date().setDate(1)) },
      },
      _sum: { amount: true },
    });

    return NextResponse.json({
      data: {
        places: {
          total: totalPlaces,
          published: publishedPlaces,
          draft: draftPlaces,
          featured: featuredPlaces,
        },
        content: {
          categories: totalCategories,
          areas: totalAreas,
          posts: { total: totalPosts, published: publishedPosts },
        },
        subscriptions: {
          active: activeSubscriptions,
        },
        inquiries: {
          total: totalInquiries,
          pending: pendingInquiries,
        },
        revenue: {
          total: totalRevenue._sum.amount || 0,
          monthly: monthlyRevenue._sum.amount || 0,
        },
        recentPayments,
      },
    });
  } catch (error) {
    console.error("GET /dashboard/stats error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
