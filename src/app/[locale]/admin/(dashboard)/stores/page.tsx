import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { Plus, Store, Edit } from "lucide-react";

export default async function AdminStoresPage() {
  const t = await getTranslations("Admin.stores");

  let places: Array<{
    id: string;
    slug: string;
    status: string;
    isFeatured: boolean;
    isNight: boolean;
    createdAt: Date;
    translations: Array<{ name: string; locale: string }>;
    category: { translations: Array<{ name: string }> };
    area: { translations: Array<{ name: string }> };
    subscription: { plan: { name: string }; status: string } | null;
  }> = [];

  try {
    places = await prisma.place.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        translations: { where: { locale: "en" } },
        category: { include: { translations: { where: { locale: "en" } } } },
        area: { include: { translations: { where: { locale: "en" } } } },
        subscription: { include: { plan: true } },
      },
    });
  } catch {
    // Database might not be ready
  }

  const statusColors: Record<string, string> = {
    PUBLISHED: "bg-green-100 text-green-800 border-green-200",
    DRAFT: "bg-yellow-100 text-yellow-800 border-yellow-200",
    ARCHIVED: "bg-red-100 text-red-800 border-red-200",
  };

  return (
    <div className="space-y-6 animate-admin-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-50 shadow-lg shadow-blue-500/10">
              <Store className="w-6 h-6 text-blue-600" />
            </div>
            {t("title")}
          </h1>
          <p className="text-gray-500 mt-1">{t("totalCount", { count: places.length })}</p>
        </div>
        <Link href="/admin/stores/new">
          <Button className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all">
            <Plus className="w-4 h-4 mr-2" />
            {t("addStore")}
          </Button>
        </Link>
      </div>

      <Card className="border-gray-200 shadow-sm bg-white rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50 hover:bg-gray-50">
                <TableHead className="text-gray-600 font-semibold">{t("name")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("category")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("area")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("status")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("plan")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("featured")}</TableHead>
                <TableHead className="text-right text-gray-600 font-semibold">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {places.map((place) => (
                <TableRow key={place.id} className="hover:bg-gray-50">
                  <TableCell className="font-medium text-gray-900">
                    {place.translations[0]?.name || place.slug}
                  </TableCell>
                  <TableCell className="text-gray-600">{place.category.translations[0]?.name || "—"}</TableCell>
                  <TableCell className="text-gray-600">{place.area.translations[0]?.name || "—"}</TableCell>
                  <TableCell>
                    <Badge className={statusColors[place.status] || ""}>{place.status}</Badge>
                  </TableCell>
                  <TableCell>
                    {place.subscription ? (
                      <Badge variant="outline" className="border-gray-300">{place.subscription.plan.name}</Badge>
                    ) : (
                      <span className="text-gray-400 text-sm">{t("noPlan")}</span>
                    )}
                  </TableCell>
                  <TableCell>{place.isFeatured ? "⭐" : "—"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Link href={`/admin/stores/${place.id}`}>
                        <Button variant="ghost" size="icon" className="text-gray-500 hover:text-blue-600 hover:bg-blue-50">
                          <Edit className="w-4 h-4" />
                        </Button>
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {places.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-gray-400">
                    {t("noStores")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
