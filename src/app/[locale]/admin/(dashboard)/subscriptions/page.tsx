import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { CreditCard } from "lucide-react";

export default async function AdminSubscriptionsPage() {
  const t = await getTranslations("Admin.subscriptions");

  let subscriptions: Array<{
    id: string;
    status: string;
    startedAt: Date;
    currentPeriodEnd: Date | null;
    place: { translations: Array<{ name: string }> };
    plan: { name: string; price: number; currency: string };
  }> = [];

  try {
    subscriptions = await prisma.placeSubscription.findMany({
      orderBy: { startedAt: "desc" },
      include: {
        place: { include: { translations: { where: { locale: "en" } } } },
        plan: true,
      },
    });
  } catch {
    // Database might not be ready
  }

  const statusColors: Record<string, string> = {
    ACTIVE: "bg-green-100 text-green-800 border-green-200",
    TRIALING: "bg-blue-100 text-blue-800 border-blue-200",
    CANCELED: "bg-red-100 text-red-800 border-red-200",
    PAST_DUE: "bg-yellow-100 text-yellow-800 border-yellow-200",
  };

  return (
    <div className="space-y-6 animate-admin-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 shadow-lg shadow-emerald-500/10">
              <CreditCard className="w-6 h-6 text-emerald-600" />
            </div>
            {t("title")}
          </h1>
          <p className="text-gray-500 mt-1">{t("totalCount", { count: subscriptions.length })}</p>
        </div>
      </div>

      <Card className="border-gray-200 shadow-sm bg-white rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50 hover:bg-gray-50">
                <TableHead className="text-gray-600 font-semibold">{t("store")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("plan")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("price")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("status")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("started")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("expires")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subscriptions.map((sub) => (
                <TableRow key={sub.id} className="hover:bg-gray-50">
                  <TableCell className="font-medium text-gray-900">{sub.place.translations[0]?.name || "—"}</TableCell>
                  <TableCell className="text-gray-600">{sub.plan.name}</TableCell>
                  <TableCell className="text-gray-600">
                    {sub.plan.price.toLocaleString()} {sub.plan.currency}
                  </TableCell>
                  <TableCell><Badge className={statusColors[sub.status] || ""}>{sub.status}</Badge></TableCell>
                  <TableCell className="text-sm text-gray-500">{new Date(sub.startedAt).toLocaleDateString()}</TableCell>
                  <TableCell className="text-sm text-gray-500">{sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString() : "—"}</TableCell>
                </TableRow>
              ))}
              {subscriptions.length === 0 && (
                <TableRow><TableCell colSpan={6} className="text-center py-12 text-gray-400">{t("noSubscriptions")}</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
