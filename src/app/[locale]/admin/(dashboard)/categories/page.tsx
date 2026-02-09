"use client";

import { useState, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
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
import { FolderTree, Plus, Edit, Trash2, Loader2 } from "lucide-react";

interface Category {
  id: string;
  slug: string;
  icon: string | null;
  translations: Array<{ locale: string; name: string; description?: string }>;
  _count?: { places: number };
}

async function autoTranslate(text: string, sourceLang: string): Promise<Record<string, string>> {
  const allLocales = ["en", "ja", "th"];
  const targetLocales = allLocales.filter((l) => l !== sourceLang);
  try {
    const res = await fetch("/api/v1/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, targetLanguages: targetLocales, sourceLanguage: sourceLang }),
    });
    if (res.ok) {
      const data = await res.json();
      return { [sourceLang]: text, ...data.data };
    }
  } catch (e) {
    console.error("Translation error:", e);
  }
  // Fallback: use the original text for all locales
  return Object.fromEntries(allLocales.map((l) => [l, text]));
}

export default function AdminCategoriesPage() {
  const t = useTranslations("Admin.categories");
  const tTable = useTranslations("Admin.table");
  const tCommon = useTranslations("Common");
  const locale = useLocale();

  const [categories, setCategories] = useState<Category[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchCategories = async () => {
    const res = await fetch("/api/v1/categories");
    const data = await res.json();
    setCategories(data.data || []);
  };

  useEffect(() => { fetchCategories(); }, []);

  const resetForm = () => { setName(""); setIcon(""); setEditing(null); };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.translations.find((t) => t.locale === locale)?.name || cat.translations[0]?.name || "");
    setIcon(cat.icon || "");
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim()) { toast.error(t("nameEnRequired")); return; }

    setSaving(true);
    try {
      const translated = await autoTranslate(name.trim(), locale);
      const slug = (translated.en || name.trim())
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const body = {
        slug: editing ? undefined : slug,
        icon: icon || null,
        translations: translated,
      };
      const url = editing ? `/api/v1/categories/${editing.id}` : "/api/v1/categories";
      const res = await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.ok) { toast.success(editing ? t("updateSuccess") : t("createSuccess")); setDialogOpen(false); resetForm(); fetchCategories(); }
      else { const err = await res.json(); toast.error(err.error || t("saveFailed")); }
    } catch {
      toast.error(t("saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("deleteConfirm"))) return;
    const res = await fetch(`/api/v1/categories/${id}`, { method: "DELETE" });
    if (res.ok) { toast.success(t("deleteSuccess")); fetchCategories(); }
    else { const err = await res.json(); toast.error(err.error || t("saveFailed")); }
  };

  const getLocalizedName = (translations: Array<{ locale: string; name: string }>) =>
    translations.find((t) => t.locale === locale)?.name || translations[0]?.name || "â€”";

  return (
    <div className="space-y-6 animate-admin-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--admin-text)] flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 shadow-lg shadow-emerald-500/10">
              <FolderTree className="w-6 h-6 text-emerald-600" />
            </div>
            {t("title")}
          </h1>
          <p className="text-[var(--admin-text-secondary)] mt-1">{t("totalCount", { count: categories.length })}</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              <Plus className="w-4 h-4 mr-2" />
              {t("addCategory")}
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[var(--admin-dropdown-bg)] border-[var(--admin-border)] rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-[var(--admin-text)]">{editing ? t("editCategory") : t("newCategory")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-5 pt-2">
              <div className="space-y-2">
                <Label className="text-[var(--admin-text-secondary)]">{t("iconLabel")}</Label>
                <Input value={icon} onChange={(e) => setIcon(e.target.value)} placeholder={t("iconPlaceholder")} className="border-[var(--admin-border)] bg-[var(--admin-bg)] text-[var(--admin-text)] rounded-xl h-11" />
              </div>
              <div className="space-y-2">
                <Label className="text-[var(--admin-text-secondary)]">{t("nameEn")} <span className="text-red-500">*</span></Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="border-[var(--admin-border)] bg-[var(--admin-bg)] text-[var(--admin-text)] rounded-xl h-11" />
                <p className="text-xs text-[var(--admin-text-dim)]">Auto-translated to all languages on save</p>
              </div>
              <Button onClick={handleSave} disabled={saving} className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-lg shadow-blue-500/20 h-11">
                {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving...</> : (editing ? tCommon("update") : tCommon("create"))}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-[var(--admin-border)] shadow-sm bg-[var(--admin-dropdown-bg)] rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-[var(--admin-hover-bg)] hover:bg-[var(--admin-hover-bg)]">
                <TableHead className="text-[var(--admin-text-secondary)] font-semibold">{tTable("icon")}</TableHead>
                <TableHead className="text-[var(--admin-text-secondary)] font-semibold">{tTable("name")}</TableHead>
                <TableHead className="text-[var(--admin-text-secondary)] font-semibold">{t("stores")}</TableHead>
                <TableHead className="text-right text-[var(--admin-text-secondary)] font-semibold">{tTable("actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((cat) => (
                <TableRow key={cat.id} className="hover:bg-[var(--admin-hover-bg)] border-[var(--admin-border)]">
                  <TableCell className="text-xl">{cat.icon || "â€”"}</TableCell>
                  <TableCell className="font-medium text-[var(--admin-text)]">{getLocalizedName(cat.translations)}</TableCell>
                  <TableCell className="text-[var(--admin-text-secondary)]">{cat._count?.places ?? 0}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(cat)} className="text-[var(--admin-text-dim)] hover:text-blue-600 hover:bg-blue-500/10"><Edit className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(cat.id)} className="text-[var(--admin-text-dim)] hover:text-red-600 hover:bg-red-500/10"><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {categories.length === 0 && (
                <TableRow><TableCell colSpan={4} className="text-center py-12 text-[var(--admin-text-dim)]">{t("noCategories")}</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
