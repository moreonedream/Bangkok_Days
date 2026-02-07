"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { FolderTree, Plus, Edit, Trash2 } from "lucide-react";

interface Category {
  id: string;
  slug: string;
  icon: string | null;
  translations: Array<{ locale: string; name: string; description?: string }>;
  _count?: { places: number };
}

export default function AdminCategoriesPage() {
  const t = useTranslations("Admin.categories");
  const tTable = useTranslations("Admin.table");
  const tCommon = useTranslations("Common");

  const [categories, setCategories] = useState<Category[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [nameEn, setNameEn] = useState("");
  const [nameJa, setNameJa] = useState("");
  const [nameTh, setNameTh] = useState("");
  const [icon, setIcon] = useState("");

  const fetchCategories = async () => {
    const res = await fetch("/api/v1/categories");
    const data = await res.json();
    setCategories(data.data || []);
  };

  useEffect(() => {
    const loadData = async () => {
      const res = await fetch("/api/v1/categories");
      const data = await res.json();
      setCategories(data.data || []);
    };
    loadData();
  }, []);

  const resetForm = () => { setNameEn(""); setNameJa(""); setNameTh(""); setIcon(""); setEditing(null); };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setNameEn(cat.translations.find((t) => t.locale === "en")?.name || "");
    setNameJa(cat.translations.find((t) => t.locale === "ja")?.name || "");
    setNameTh(cat.translations.find((t) => t.locale === "th")?.name || "");
    setIcon(cat.icon || "");
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!nameEn.trim()) { toast.error(t("nameEnRequired")); return; }
    const body = {
      icon: icon || null,
      translations: [
        { locale: "en", name: nameEn, description: "" },
        ...(nameJa ? [{ locale: "ja", name: nameJa, description: "" }] : []),
        ...(nameTh ? [{ locale: "th", name: nameTh, description: "" }] : []),
      ],
    };
    const url = editing ? `/api/v1/categories/${editing.id}` : "/api/v1/categories";
    const res = await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.ok) { toast.success(editing ? t("updateSuccess") : t("createSuccess")); setDialogOpen(false); resetForm(); fetchCategories(); }
    else { const err = await res.json(); toast.error(err.error || t("saveFailed")); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("deleteConfirm"))) return;
    const res = await fetch(`/api/v1/categories/${id}`, { method: "DELETE" });
    if (res.ok) { toast.success(t("deleteSuccess")); fetchCategories(); }
    else { const err = await res.json(); toast.error(err.error || t("saveFailed")); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-50">
              <FolderTree className="w-6 h-6 text-indigo-600" />
            </div>
            {t("title")}
          </h1>
          <p className="text-gray-500 mt-1">{t("totalCount", { count: categories.length })}</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              <Plus className="w-4 h-4 mr-2" />
              {t("addCategory")}
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-white">
            <DialogHeader>
              <DialogTitle className="text-gray-900">{editing ? t("editCategory") : t("newCategory")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div><Label className="text-gray-700">{t("iconLabel")}</Label><Input value={icon} onChange={(e) => setIcon(e.target.value)} placeholder={t("iconPlaceholder")} className="border-gray-300" /></div>
              <div><Label className="text-gray-700">{t("nameEn")} *</Label><Input value={nameEn} onChange={(e) => setNameEn(e.target.value)} className="border-gray-300" /></div>
              <div><Label className="text-gray-700">{t("nameJa")}</Label><Input value={nameJa} onChange={(e) => setNameJa(e.target.value)} className="border-gray-300" /></div>
              <div><Label className="text-gray-700">{t("nameTh")}</Label><Input value={nameTh} onChange={(e) => setNameTh(e.target.value)} className="border-gray-300" /></div>
              <Button onClick={handleSave} className="w-full bg-blue-600 hover:bg-blue-700 text-white">{editing ? tCommon("update") : tCommon("create")}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-gray-200 shadow-sm bg-white">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50 hover:bg-gray-50">
                <TableHead className="text-gray-600 font-semibold">{tTable("icon")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{tTable("nameEn")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{tTable("nameJa")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{tTable("nameTh")}</TableHead>
                <TableHead className="text-gray-600 font-semibold">{t("stores")}</TableHead>
                <TableHead className="text-right text-gray-600 font-semibold">{tTable("actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((cat) => {
                const en = cat.translations.find((t) => t.locale === "en");
                const ja = cat.translations.find((t) => t.locale === "ja");
                const th = cat.translations.find((t) => t.locale === "th");
                return (
                  <TableRow key={cat.id} className="hover:bg-gray-50">
                    <TableCell className="text-xl">{cat.icon || "—"}</TableCell>
                    <TableCell className="font-medium text-gray-900">{en?.name || "—"}</TableCell>
                    <TableCell className="text-gray-600">{ja?.name || "—"}</TableCell>
                    <TableCell className="text-gray-600">{th?.name || "—"}</TableCell>
                    <TableCell className="text-gray-600">{cat._count?.places ?? 0}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(cat)} className="text-gray-500 hover:text-blue-600 hover:bg-blue-50"><Edit className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(cat.id)} className="text-gray-500 hover:text-red-600 hover:bg-red-50"><Trash2 className="w-4 h-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {categories.length === 0 && (
                <TableRow><TableCell colSpan={6} className="text-center py-12 text-gray-400">{t("noCategories")}</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
