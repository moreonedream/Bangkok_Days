"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations, useLocale } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ImageUploader } from "@/components/image-uploader";
import { toast } from "sonner";
import { Save, ArrowLeft, Loader2 } from "lucide-react";

const storeSchema = z.object({
  categoryId: z.string().min(1, "Category is required"),
  areaId: z.string().min(1, "Area is required"),
  phone: z.string().optional(),
  website: z.string().optional(),
  googleMapUrl: z.string().optional(),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  priceRange: z.string().optional(),
  openingHours: z.string().optional(),
  isFeatured: z.boolean().default(false),
  isNight: z.boolean().default(false),
  status: z.string().default("DRAFT"),
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  address: z.string().optional(),
  tagIds: z.array(z.string()).default([]),
});

type StoreFormData = z.infer<typeof storeSchema>;

interface StoreEditorProps {
  storeId?: string;
}

async function autoTranslateText(text: string, sourceLang: string): Promise<Record<string, string>> {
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
  return Object.fromEntries(allLocales.map((l) => [l, text]));
}

export function StoreEditor({ storeId }: StoreEditorProps) {
  const router = useRouter();
  const t = useTranslations("Admin.storeEditor");
  const locale = useLocale();
  const [categories, setCategories] = useState<Array<{ id: string; translations: Array<{ name: string }> }>>([]);
  const [areas, setAreas] = useState<Array<{ id: string; translations: Array<{ name: string }> }>>([]);
  const [tags, setTags] = useState<Array<{ id: string; translations: Array<{ name: string }> }>>([]);
  const [images, setImages] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<StoreFormData>({
    resolver: zodResolver(storeSchema) as Resolver<StoreFormData>,
    defaultValues: {
      isFeatured: false,
      isNight: false,
      status: "DRAFT",
      name: "",
      description: "",
      address: "",
      tagIds: [],
    },
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/v1/categories").then((r) => r.json()),
      fetch("/api/v1/areas").then((r) => r.json()),
      fetch("/api/v1/tags").then((r) => r.json()),
    ]).then(([catData, areaData, tagData]) => {
      setCategories(catData.data || []);
      setAreas(areaData.data || []);
      setTags(tagData.data || []);
    });

    if (storeId) {
      fetch(`/api/v1/places/${storeId}`)
        .then((r) => r.json())
        .then((data) => {
          if (data.data) {
            const place = data.data;
            setValue("categoryId", place.categoryId);
            setValue("areaId", place.areaId);
            setValue("phone", place.phone || "");
            setValue("website", place.website || "");
            setValue("googleMapUrl", place.googleMapUrl || "");
            setValue("lat", place.lat || 0);
            setValue("lng", place.lng || 0);
            setValue("priceRange", place.priceRange || "");
            setValue("openingHours", place.openingHours || "");
            setValue("isFeatured", place.isFeatured);
            setValue("isNight", place.isNight);
            setValue("status", place.status);
            setValue("tagIds", place.tags?.map((t: { tag: { id: string } }) => t.tag.id) || []);

            // Set values from the user's locale translation, fallback to first available
            const localeTrans = place.translations?.find((t: { locale: string }) => t.locale === locale);
            const fallbackTrans = place.translations?.[0];
            const trans = localeTrans || fallbackTrans;
            if (trans) {
              setValue("name", trans.name || "");
              setValue("description", trans.description || "");
              setValue("address", trans.address || "");
            }

            setImages(place.images?.map((img: { url: string }) => img.url) || []);
          }
        });
    }
  }, [storeId, setValue, locale]);

  const onSubmit = async (data: StoreFormData) => {
    setSaving(true);
    try {
      // Auto-translate name, description, address to all locales
      const nameTranslations = await autoTranslateText(data.name, locale);
      const descTranslations = data.description ? await autoTranslateText(data.description, locale) : { en: "", ja: "", th: "" };
      const addrTranslations = data.address ? await autoTranslateText(data.address, locale) : { en: "", ja: "", th: "" };

      const translations = {
        en: { name: nameTranslations.en, description: descTranslations.en || "", address: addrTranslations.en || "" },
        ja: { name: nameTranslations.ja, description: descTranslations.ja || "", address: addrTranslations.ja || "" },
        th: { name: nameTranslations.th, description: descTranslations.th || "", address: addrTranslations.th || "" },
      };

      const { name: _name, description: _desc, address: _addr, ...rest } = data;

      const url = storeId ? `/api/v1/places/${storeId}` : "/api/v1/places";
      const method = storeId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...rest, translations, imageUrls: images }),
      });

      if (res.ok) {
        toast.success(storeId ? t("updateSuccess") : t("createSuccess"));
        router.push("/admin/stores");
        router.refresh();
      } else {
        const err = await res.json();
        toast.error(err.error || t("saveFailed"));
      }
    } catch {
      toast.error(t("saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" onClick={() => router.back()} className="text-(--admin-text-secondary) hover:text-(--admin-text) hover:bg-(--admin-hover-bg)">
          <ArrowLeft className="w-4 h-4 mr-2" />
          {t("back")}
        </Button>
        <h1 className="text-2xl font-bold text-(--admin-text)">
          {storeId ? t("editTitle") : t("newTitle")}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Content */}
        <Card className="border-(--admin-border) shadow-sm bg-(--admin-dropdown-bg)">
          <CardHeader>
            <CardTitle className="text-(--admin-text)">{t("content")}</CardTitle>
            <p className="text-xs text-(--admin-text-dim)">Auto-translated to all languages on save</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-(--admin-text-secondary)">
                {t("name")} <span className="text-red-500">*</span>
              </Label>
              <Input
                {...register("name")}
                placeholder={t("namePlaceholder", { locale: locale.toUpperCase() })}
                className="border-(--admin-border) bg-(--admin-bg) text-(--admin-text)"
              />
              {errors.name && <p className="text-sm text-red-500 mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <Label className="text-(--admin-text-secondary)">{t("description")}</Label>
              <Textarea
                {...register("description")}
                placeholder={t("descriptionPlaceholder", { locale: locale.toUpperCase() })}
                rows={4}
                className="border-(--admin-border) bg-(--admin-bg) text-(--admin-text)"
              />
            </div>

            <div>
              <Label className="text-(--admin-text-secondary)">{t("address")}</Label>
              <Input
                {...register("address")}
                placeholder={t("addressPlaceholder", { locale: locale.toUpperCase() })}
                className="border-(--admin-border) bg-(--admin-bg) text-(--admin-text)"
              />
            </div>
          </CardContent>
        </Card>

        {/* Classification */}
        <Card className="border-(--admin-border) shadow-sm bg-(--admin-dropdown-bg)">
          <CardHeader>
            <CardTitle className="text-(--admin-text)">{t("classification")}</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-(--admin-text-secondary)">{t("category")} *</Label>
              <Select onValueChange={(val) => setValue("categoryId", val)} value={watch("categoryId")}>
                <SelectTrigger className="border-(--admin-border) bg-(--admin-bg) text-(--admin-text)">
                  <SelectValue placeholder={t("selectCategory")} />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.translations[0]?.name || cat.id}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.categoryId && <p className="text-sm text-red-500 mt-1">{errors.categoryId.message}</p>}
            </div>

            <div>
              <Label className="text-(--admin-text-secondary)">{t("area")} *</Label>
              <Select onValueChange={(val) => setValue("areaId", val)} value={watch("areaId")}>
                <SelectTrigger className="border-(--admin-border) bg-(--admin-bg) text-(--admin-text)">
                  <SelectValue placeholder={t("selectArea")} />
                </SelectTrigger>
                <SelectContent>
                  {areas.map((area) => (
                    <SelectItem key={area.id} value={area.id}>{area.translations[0]?.name || area.id}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.areaId && <p className="text-sm text-red-500 mt-1">{errors.areaId.message}</p>}
            </div>

            <div>
              <Label className="text-(--admin-text-secondary)">{t("priceRange")}</Label>
              <Select onValueChange={(val) => setValue("priceRange", val)} value={watch("priceRange")}>
                <SelectTrigger className="border-(--admin-border) bg-(--admin-bg) text-(--admin-text)">
                  <SelectValue placeholder={t("selectPriceRange")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BUDGET">{t("budget")}</SelectItem>
                  <SelectItem value="MODERATE">{t("moderate")}</SelectItem>
                  <SelectItem value="EXPENSIVE">{t("expensive")}</SelectItem>
                  <SelectItem value="LUXURY">{t("luxury")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-(--admin-text-secondary)">{t("status")}</Label>
              <Select onValueChange={(val) => setValue("status", val)} value={watch("status")}>
                <SelectTrigger className="border-(--admin-border) bg-(--admin-bg) text-(--admin-text)">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">{t("statusDraft")}</SelectItem>
                  <SelectItem value="PUBLISHED">{t("statusPublished")}</SelectItem>
                  <SelectItem value="ARCHIVED">{t("statusArchived")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Contact & Location */}
        <Card className="border-(--admin-border) shadow-sm bg-(--admin-dropdown-bg)">
          <CardHeader>
            <CardTitle className="text-(--admin-text)">{t("contactLocation")}</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-(--admin-text-secondary)">{t("phone")}</Label>
              <Input {...register("phone")} placeholder="+66 2 XXX XXXX" className="border-(--admin-border) bg-(--admin-bg) text-(--admin-text)" />
            </div>
            <div>
              <Label className="text-(--admin-text-secondary)">{t("website")}</Label>
              <Input {...register("website")} placeholder="https://" className="border-(--admin-border) bg-(--admin-bg) text-(--admin-text)" />
            </div>
            <div>
              <Label className="text-(--admin-text-secondary)">{t("googleMapUrl")}</Label>
              <Input {...register("googleMapUrl")} placeholder="https://maps.google.com/..." className="border-(--admin-border) bg-(--admin-bg) text-(--admin-text)" />
            </div>
            <div>
              <Label className="text-(--admin-text-secondary)">{t("openingHours")}</Label>
              <Input {...register("openingHours")} placeholder="Mon-Sun 11:00-23:00" className="border-(--admin-border) bg-(--admin-bg) text-(--admin-text)" />
            </div>
            <div>
              <Label className="text-(--admin-text-secondary)">{t("latitude")}</Label>
              <Input {...register("lat")} type="number" step="any" placeholder="13.7563" className="border-(--admin-border) bg-(--admin-bg) text-(--admin-text)" />
            </div>
            <div>
              <Label className="text-(--admin-text-secondary)">{t("longitude")}</Label>
              <Input {...register("lng")} type="number" step="any" placeholder="100.5018" className="border-(--admin-border) bg-(--admin-bg) text-(--admin-text)" />
            </div>
          </CardContent>
        </Card>

        {/* Flags */}
        <Card className="border-(--admin-border) shadow-sm bg-(--admin-dropdown-bg)">
          <CardHeader>
            <CardTitle className="text-(--admin-text)">{t("flags")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-(--admin-text-secondary)">{t("featured")}</Label>
                <p className="text-sm text-(--admin-text-dim)">{t("featuredDescription")}</p>
              </div>
              <Switch checked={watch("isFeatured")} onCheckedChange={(v) => setValue("isFeatured", v)} />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-(--admin-text-secondary)">{t("nightlife")}</Label>
                <p className="text-sm text-(--admin-text-dim)">{t("nightlifeDescription")}</p>
              </div>
              <Switch checked={watch("isNight")} onCheckedChange={(v) => setValue("isNight", v)} />
            </div>
          </CardContent>
        </Card>

        {/* Images */}
        <Card className="border-(--admin-border) shadow-sm bg-(--admin-dropdown-bg)">
          <CardHeader>
            <CardTitle className="text-(--admin-text)">{t("images")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ImageUploader images={images} onImagesChange={setImages} maxImages={10} />
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => router.back()} className="border-(--admin-border) text-(--admin-text-secondary) hover:bg-(--admin-hover-bg)">
            {t("cancel")}
          </Button>
          <Button type="submit" disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white">
            {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving...</> : <><Save className="w-4 h-4 mr-2" />{storeId ? t("updateStore") : t("createStore")}</>}
          </Button>
        </div>
      </form>
    </div>
  );
}
