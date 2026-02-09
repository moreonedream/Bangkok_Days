import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { FileText, Plus, Edit } from "lucide-react";

export default async function AdminPostsPage() {
  const t = await getTranslations("Admin.posts");

  let posts: Array<{
    id: string;
    slug: string;
    type: string;
    isPublished: boolean;
    publishedAt: Date | null;
    createdAt: Date;
    translations: Array<{ locale: string; title: string }>;
    author: { name: string } | null;
  }> = [];

  try {
    posts = await prisma.post.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        translations: { where: { locale: "en" } },
        author: { select: { name: true } },
      },
    });
  } catch {
    // Database might not be ready
  }

  return (
    <div className="space-y-6 animate-admin-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-teal-50 shadow-lg shadow-teal-500/10">
              <FileText className="w-6 h-6 text-teal-600" />
            </div>
            {t("title")}
          </h1>
          <p className="text-gray-500 mt-1">{t("totalCount", { count: posts.length })}</p>
        </div>
        <Link href="/admin/posts/new">
          <Button className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all">
            <Plus className="w-4 h-4 mr-2" />
            {t("newPost")}
          </Button>
        </Link>
      </div>

      <Card className="border-gray-200 shadow-sm bg-white rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50 hover:bg-gray-50">
                <TableHead className="text-gray-600 font-semibold">{t("postTitle")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("type")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("author")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("status")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("date")}</TableHead>
                <TableHead className="text-right text-gray-600 font-semibold">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {posts.map((post) => (
                <TableRow key={post.id} className="hover:bg-gray-50">
                  <TableCell className="font-medium text-gray-900">{post.translations[0]?.title || post.slug}</TableCell>
                  <TableCell><Badge variant="outline" className="border-gray-300">{post.type}</Badge></TableCell>
                  <TableCell className="text-gray-600">{post.author?.name || "—"}</TableCell>
                  <TableCell>
                    <Badge className={post.isPublished ? "bg-green-100 text-green-800 border-green-200" : "bg-yellow-100 text-yellow-800 border-yellow-200"}>
                      {post.isPublished ? t("published") : t("draft")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">{new Date(post.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <Link href={`/admin/posts/${post.id}`}>
                      <Button variant="ghost" size="icon" className="text-gray-500 hover:text-blue-600 hover:bg-blue-50">
                        <Edit className="w-4 h-4" />
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
              {posts.length === 0 && (
                <TableRow><TableCell colSpan={6} className="text-center py-12 text-gray-400">{t("noPosts")}</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
