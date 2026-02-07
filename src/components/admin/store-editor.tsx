"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ImageUploader } from "@/components/image-uploader";
import { toast } from "sonner";
import { Save, ArrowLeft } from "lucide-react";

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
  translations: z.object({
    en: z.object({ name: z.string().min(1), description: z.string().optional(), address: z.string().optional() }),
    ja: z.object({ name: z.string().optional(), description: z.string().optional(), address: z.string().optional() }),
    th: z.object({ name: z.string().optional(), description: z.string().optional(), address: z.string().optional() }),
  }),
  tagIds: z.array(z.string()).default([]),
});

type StoreFormData = z.infer<typeof storeSchema>;

interface StoreEditorProps {
  storeId?: string;
}

export function StoreEditor({ storeId }: StoreEditorProps) {
  const router = useRouter();
  const t = useTranslations("Admin.storeEditor");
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
      translations: {
        en: { name: "", description: "", address: "" },
        ja: { name: "", description: "", address: "" },
        th: { name: "", description: "", address: "" },
      },
      tagIds: [],
    },
  });

  useEffect(() => {
    // Fetch categories, areas, tags
    Promise.all([
      fetch("/api/v1/categories").then((r) => r.json()),
      fetch("/api/v1/areas").then((r) => r.json()),
      fetch("/api/v1/tags").then((r) => r.json()),
    ]).then(([catData, areaData, tagData]) => {
      setCategories(catData.data || []);
      setAreas(areaData.data || []);
      setTags(tagData.data || []);
    });

    // If editing, fetch existing store data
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

            // Set translations
            for (const trans of place.translations || []) {
              setValue(`translations.${trans.locale as "en" | "ja" | "th"}.name`, trans.name);
              setValue(`translations.${trans.locale as "en" | "ja" | "th"}.description`, trans.description || "");
              setValue(`translations.${trans.locale as "en" | "ja" | "th"}.address`, trans.address || "");
            }

            // Set images
            setImages(place.images?.map((img: { url: string }) => img.url) || []);
          }
        });
    }
  }, [storeId, setValue]);

  const onSubmit = async (data: StoreFormData) => {
    setSaving(true);
    try {
      const url = storeId ? `/api/v1/places/${storeId}` : "/api/v1/places";
      const method = storeId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, imageUrls: images }),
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
        <Button variant="ghost" onClick={() => router.back()} className="text-gray-600 hover:text-gray-900 hover:bg-gray-100">
          <ArrowLeft className="w-4 h-4 mr-2" />
          {t("back")}
        </Button>
        <h1 className="text-2xl font-bold text-gray-900">
          {storeId ? t("editTitle") : t("newTitle")}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Multilingual Content */}
        <Card className="border-gray-200 shadow-sm bg-white">
          <CardHeader>
            <CardTitle className="text-gray-900">{t("content")}</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="en">
              <TabsList className="bg-gray-100">
                <TabsTrigger value="en">🇬🇧 English</TabsTrigger>
                <TabsTrigger value="ja">🇯🇵 Japanese</TabsTrigger>
                <TabsTrigger value="th">🇹🇭 Thai</TabsTrigger>
              </TabsList>

              {(["en", "ja", "th"] as const).map((locale) => (
                <TabsContent key={locale} value={locale} className="space-y-4">
                  <div>
                    <Label htmlFor={`name-${locale}`} className="text-gray-700">
                      {t("name")} {locale === "en" && <span className="text-red-500">*</span>}
                    </Label>
                    <Input
                      id={`name-${locale}`}
                      {...register(`translations.${locale}.name`)}
                      placeholder={t("namePlaceholder", { locale: locale.toUpperCase() })}
                      className="border-gray-300"
                    />
                    {locale === "en" && errors.translations?.en?.name && (
                      <p className="text-sm text-red-500 mt-1">
                        {errors.translations.en.name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor={`desc-${locale}`} className="text-gray-700">{t("description")}</Label>
                    <Textarea
                      id={`desc-${locale}`}
                      {...register(`translations.${locale}.description`)}
                      placeholder={t("descriptionPlaceholder", { locale: locale.toUpperCase() })}
                      rows={4}
                      className="border-gray-300"
                    />
                  </div>

                  <div>
                    <Label htmlFor={`addr-${locale}`} className="text-gray-700">{t("address")}</Label>
                    <Input
                      id={`addr-${locale}`}
                      {...register(`translations.${locale}.address`)}
                      placeholder={t("addressPlaceholder", { locale: locale.toUpperCase() })}
                      className="border-gray-300"
                    />
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>

        {/* Classification */}
        <Card className="border-gray-200 shadow-sm bg-white">
          <CardHeader>
            <CardTitle className="text-gray-900">{t("classification")}</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-gray-700">{t("category")} *</Label>
              <Select
                onValueChange={(val) => setValue("categoryId", val)}
                value={watch("categoryId")}
              >
                <SelectTrigger className="border-gray-300">
                  <SelectValue placeholder={t("selectCategory")} />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.translations[0]?.name || cat.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.categoryId && (
                <p className="text-sm text-red-500 mt-1">{errors.categoryId.message}</p>
              )}
            </div>

            <div>
              <Label className="text-gray-700">{t("area")} *</Label>
              <Select
                onValueChange={(val) => setValue("areaId", val)}
                value={watch("areaId")}
              >
                <SelectTrigger className="border-gray-300">
                  <SelectValue placeholder={t("selectArea")} />
                </SelectTrigger>
                <SelectContent>
                  {areas.map((area) => (
                    <SelectItem key={area.id} value={area.id}>
                      {area.translations[0]?.name || area.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.areaId && (
                <p className="text-sm text-red-500 mt-1">{errors.areaId.message}</p>
              )}
            </div>

            <div>
              <Label className="text-gray-700">{t("priceRange")}</Label>
              <Select
                onValueChange={(val) => setValue("priceRange", val)}
                value={watch("priceRange")}
              >
                <SelectTrigger className="border-gray-300">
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
              <Label className="text-gray-700">{t("status")}</Label>
              <Select
                onValueChange={(val) => setValue("status", val)}
                value={watch("status")}
              >
                <SelectTrigger className="border-gray-300">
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
        <Card className="border-gray-200 shadow-sm bg-white">
          <CardHeader>
            <CardTitle className="text-gray-900">{t("contactLocation")}</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-gray-700">{t("phone")}</Label>
              <Input {...register("phone")} placeholder="+66 2 XXX XXXX" className="border-gray-300" />
            </div>
            <div>
              <Label className="text-gray-700">{t("website")}</Label>
              <Input {...register("website")} placeholder="https://" className="border-gray-300" />
            </div>
            <div>
              <Label className="text-gray-700">{t("googleMapUrl")}</Label>
              <Input {...register("googleMapUrl")} placeholder="https://maps.google.com/..." className="border-gray-300" />
            </div>
            <div>
              <Label className="text-gray-700">{t("openingHours")}</Label>
              <Input {...register("openingHours")} placeholder="Mon-Sun 11:00-23:00" className="border-gray-300" />
            </div>
            <div>
              <Label className="text-gray-700">{t("latitude")}</Label>
              <Input {...register("lat")} type="number" step="any" placeholder="13.7563" className="border-gray-300" />
            </div>
            <div>
              <Label className="text-gray-700">{t("longitude")}</Label>
              <Input {...register("lng")} type="number" step="any" placeholder="100.5018" className="border-gray-300" />
            </div>
          </CardContent>
        </Card>

        {/* Flags */}
        <Card className="border-gray-200 shadow-sm bg-white">
          <CardHeader>
            <CardTitle className="text-gray-900">{t("flags")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-gray-700">{t("featured")}</Label>
                <p className="text-sm text-gray-500">{t("featuredDescription")}</p>
              </div>
              <Switch
                checked={watch("isFeatured")}
                onCheckedChange={(v) => setValue("isFeatured", v)}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-gray-700">{t("nightlife")}</Label>
                <p className="text-sm text-gray-500">{t("nightlifeDescription")}</p>
              </div>
              <Switch
                checked={watch("isNight")}
                onCheckedChange={(v) => setValue("isNight", v)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Images */}
        <Card className="border-gray-200 shadow-sm bg-white">
          <CardHeader>
            <CardTitle className="text-gray-900">{t("images")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ImageUploader
              images={images}
              onImagesChange={setImages}
              maxImages={10}
            />
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => router.back()} className="border-gray-300 text-gray-700 hover:bg-gray-50">
            {t("cancel")}
          </Button>
          <Button type="submit" disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white">
            <Save className="w-4 h-4 mr-2" />
            {saving ? t("saving") : storeId ? t("updateStore") : t("createStore")}
          </Button>
        </div>
      </form>
    </div>
  );
}
