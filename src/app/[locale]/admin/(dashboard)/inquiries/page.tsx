import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { MessageSquare } from "lucide-react";

export default async function AdminInquiriesPage() {
  const t = await getTranslations("Admin.inquiries");

  let inquiries: Array<{
    id: string;
    type: string;
    name: string;
    email: string;
    message: string;
    status: string;
    createdAt: Date;
  }> = [];

  try {
    inquiries = await prisma.inquiry.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  } catch {
    // Database might not be ready
  }

  const statusColors: Record<string, string> = {
    NEW: "bg-blue-100 text-blue-800 border-blue-200",
    IN_PROGRESS: "bg-yellow-100 text-yellow-800 border-yellow-200",
    RESOLVED: "bg-green-100 text-green-800 border-green-200",
    CLOSED: "bg-gray-100 text-gray-800 border-gray-200",
  };

  return (
    <div className="space-y-6 animate-admin-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-orange-50 shadow-lg shadow-orange-500/10">
              <MessageSquare className="w-6 h-6 text-orange-600" />
            </div>
            {t("title")}
          </h1>
          <p className="text-gray-500 mt-1">{t("totalCount", { count: inquiries.length })}</p>
        </div>
      </div>

      <Card className="border-gray-200 shadow-sm bg-white rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50 hover:bg-gray-50">
                <TableHead className="text-gray-600 font-semibold">{t("type")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("name")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("email")}</TableHead>
                <TableHead className="text-gray-600 font-semibold max-w-75">{t("message")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("status")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("date")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {inquiries.map((inq) => (
                <TableRow key={inq.id} className="hover:bg-gray-50">
                  <TableCell><Badge variant="outline" className="border-gray-300">{inq.type}</Badge></TableCell>
                  <TableCell className="font-medium text-gray-900">{inq.name}</TableCell>
                  <TableCell className="text-gray-600">{inq.email}</TableCell>
                  <TableCell className="max-w-75 truncate text-gray-600">{inq.message}</TableCell>
                  <TableCell><Badge className={statusColors[inq.status] || ""}>{inq.status}</Badge></TableCell>
                  <TableCell className="text-sm text-gray-500">{new Date(inq.createdAt).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
              {inquiries.length === 0 && (
                <TableRow><TableCell colSpan={6} className="text-center py-12 text-gray-400">{t("noInquiries")}</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
