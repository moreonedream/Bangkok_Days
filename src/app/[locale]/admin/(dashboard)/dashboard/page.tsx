import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import {
  Store,
  CreditCard,
  MessageSquare,
  FileText,
  Star,
  TrendingUp,
  AlertCircle,
  DollarSign,
} from "lucide-react";

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export default async function AdminDashboard() {
  const t = await getTranslations("Admin.dashboard");

  let stats = {
    places: { total: 0, published: 0, draft: 0, featured: 0 },
    subscriptions: { active: 0 },
    inquiries: { total: 0, pending: 0 },
    posts: { total: 0, published: 0 },
    revenue: { total: 0, monthly: 0 },
  };

  try {
    const [totalPlaces, publishedPlaces, draftPlaces, featuredPlaces, activeSubscriptions, totalInquiries, pendingInquiries, totalPosts, publishedPosts] = await Promise.all([
      prisma.place.count(),
      prisma.place.count({ where: { status: "PUBLISHED" } }),
      prisma.place.count({ where: { status: "DRAFT" } }),
      prisma.place.count({ where: { isFeatured: true } }),
      prisma.placeSubscription.count({ where: { status: "ACTIVE" } }),
      prisma.inquiry.count(),
      prisma.inquiry.count({ where: { status: "NEW" } }),
      prisma.post.count(),
      prisma.post.count({ where: { isPublished: true } }),
    ]);
    stats = {
      places: { total: totalPlaces, published: publishedPlaces, draft: draftPlaces, featured: featuredPlaces },
      subscriptions: { active: activeSubscriptions },
      inquiries: { total: totalInquiries, pending: pendingInquiries },
      posts: { total: totalPosts, published: publishedPosts },
      revenue: { total: 0, monthly: 0 },
    };
  } catch {
    // Database might not be ready
  }

  const statCards = [
    { title: t("totalStores"), value: stats.places.total, subtitle: t("publishedDraft", { published: stats.places.published, draft: stats.places.draft }), icon: Store, color: "text-blue-600", bg: "bg-blue-50" },
    { title: t("featuredStores"), value: stats.places.featured, subtitle: t("promotedListings"), icon: Star, color: "text-amber-600", bg: "bg-amber-50" },
    { title: t("activeSubscriptions"), value: stats.subscriptions.active, subtitle: t("paidListings"), icon: CreditCard, color: "text-green-600", bg: "bg-green-50" },
    { title: t("inquiries"), value: stats.inquiries.total, subtitle: t("pendingCount", { count: stats.inquiries.pending }), icon: MessageSquare, color: "text-orange-600", bg: "bg-orange-50", alert: stats.inquiries.pending > 0 },
    { title: t("posts"), value: stats.posts.total, subtitle: t("publishedCount", { count: stats.posts.published }), icon: FileText, color: "text-purple-600", bg: "bg-purple-50" },
    { title: t("monthlyRevenue"), value: `฿${stats.revenue.monthly.toLocaleString()}`, subtitle: t("totalRevenue", { total: stats.revenue.total.toLocaleString() }), icon: DollarSign, color: "text-emerald-600", bg: "bg-emerald-50" },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">{t("title")}</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.title} className="border-gray-200 shadow-sm hover:shadow-md transition-shadow bg-white">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-gray-500">{card.title}</CardTitle>
                <div className={cn("p-2 rounded-lg", card.bg)}>
                  <Icon className={cn("w-4 h-4", card.color)} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-900">{card.value}</div>
                <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                  {"alert" in card && card.alert && <AlertCircle className="w-3 h-3 text-orange-500" />}
                  {card.subtitle}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="border-gray-200 shadow-sm bg-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-900">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            {t("quickActions")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link href="/admin/stores" className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:bg-blue-50 hover:border-blue-200 transition-all group">
              <Store className="w-5 h-5 text-blue-500 group-hover:text-blue-600" />
              <span className="text-sm font-medium text-gray-700 group-hover:text-blue-700">{t("manageStores")}</span>
            </Link>
            <Link href="/admin/inquiries" className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:bg-orange-50 hover:border-orange-200 transition-all group">
              <MessageSquare className="w-5 h-5 text-orange-500 group-hover:text-orange-600" />
              <div>
                <span className="text-sm font-medium text-gray-700 group-hover:text-orange-700">{t("inquiries")}</span>
                {stats.inquiries.pending > 0 && <Badge variant="destructive" className="ml-2 text-xs">{stats.inquiries.pending}</Badge>}
              </div>
            </Link>
            <Link href="/admin/posts" className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:bg-purple-50 hover:border-purple-200 transition-all group">
              <FileText className="w-5 h-5 text-purple-500 group-hover:text-purple-600" />
              <span className="text-sm font-medium text-gray-700 group-hover:text-purple-700">{t("writePost")}</span>
            </Link>
            <Link href="/admin/subscriptions" className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:bg-green-50 hover:border-green-200 transition-all group">
              <CreditCard className="w-5 h-5 text-green-500 group-hover:text-green-600" />
              <span className="text-sm font-medium text-gray-700 group-hover:text-green-700">{t("activeSubscriptions")}</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
