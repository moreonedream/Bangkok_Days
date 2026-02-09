import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Users } from "lucide-react";

export default async function AdminUsersPage() {
  const t = await getTranslations("Admin.users");
  const tc = await getTranslations("Common");

  let users: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    lastLoginAt: Date | null;
    createdAt: Date;
  }> = [];

  try {
    users = await prisma.adminUser.findMany({
      orderBy: { createdAt: "desc" },
    });
  } catch {
    // Database might not be ready
  }

  const roleColors: Record<string, string> = {
    SUPER_ADMIN: "bg-cyan-100 text-cyan-800 border-cyan-200",
    ADMIN: "bg-blue-100 text-blue-800 border-blue-200",
    EDITOR: "bg-green-100 text-green-800 border-green-200",
  };

  return (
    <div className="space-y-6 animate-admin-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-50 shadow-lg shadow-rose-500/10">
              <Users className="w-6 h-6 text-rose-600" />
            </div>
            {t("title")}
          </h1>
          <p className="text-gray-500 mt-1">{t("totalCount", { count: users.length })}</p>
        </div>
      </div>

      <Card className="border-gray-200 shadow-sm bg-white rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50 hover:bg-gray-50">
                <TableHead className="text-gray-600 font-semibold">{t("name")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("email")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("role")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("status")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("lastLogin")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("created")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id} className="hover:bg-gray-50">
                  <TableCell className="font-medium text-gray-900">{user.name}</TableCell>
                  <TableCell className="text-gray-600">{user.email}</TableCell>
                  <TableCell><Badge className={roleColors[user.role] || ""}>{user.role}</Badge></TableCell>
                  <TableCell>
                    <Badge className={user.isActive ? "bg-green-100 text-green-800 border-green-200" : "bg-red-100 text-red-800 border-red-200"}>
                      {user.isActive ? tc("active") : tc("inactive")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString() : "—"}
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">{new Date(user.createdAt).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
              {users.length === 0 && (
                <TableRow><TableCell colSpan={6} className="text-center py-12 text-gray-400">{t("noUsers")}</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
