"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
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
import { ImageUploader } from "@/components/image-uploader";
import { toast } from "sonner";
import { ArrowLeft, Save, Loader2, FileText, ImageIcon } from "lucide-react";

export interface PostEditorTranslation {
  locale: string;
  title: string;
  content: string;
  excerpt: string | null;
}

export interface PostEditorInitialPost {
  id: string;
  slug: string;
  type: "NEWS" | "GUIDE" | "SEO_PAGE";
  coverImage: string | null;
  isPublished: boolean;
  translations: PostEditorTranslation[];
}

interface PostEditorProps {
  initialPost: PostEditorInitialPost;
}

const supportedLocales = ["en", "ja", "th"] as const;

type SupportedLocale = (typeof supportedLocales)[number];

export function PostEditor({ initialPost }: PostEditorProps) {
  const router = useRouter();
  const locale = useLocale() as SupportedLocale;

  const translationsByLocale = useMemo(() => {
    const map: Record<SupportedLocale, PostEditorTranslation | null> = {
      en: null,
      ja: null,
      th: null,
    };
    for (const t of initialPost.translations) {
      if (supportedLocales.includes(t.locale as SupportedLocale)) {
        map[t.locale as SupportedLocale] = t;
      }
    }
    return map;
  }, [initialPost.translations]);

  const currentTranslation = translationsByLocale[locale] || translationsByLocale.en || initialPost.translations[0];

  const [title, setTitle] = useState(currentTranslation?.title || "");
  const [content, setContent] = useState(currentTranslation?.content || "");
  const [type, setType] = useState<"NEWS" | "GUIDE" | "SEO_PAGE">(initialPost.type);
  const [isPublished, setIsPublished] = useState(initialPost.isPublished);
  const [coverImages, setCoverImages] = useState<string[]>(initialPost.coverImage ? [initialPost.coverImage] : []);
  const [saving, setSaving] = useState(false);

  const buildTranslations = () => {
    const base: Record<SupportedLocale, { title: string; content: string; excerpt: string | null }> = {
      en: {
        title: translationsByLocale.en?.title || title,
        content: translationsByLocale.en?.content || content,
        excerpt: translationsByLocale.en?.excerpt ?? content.slice(0, 200),
      },
      ja: {
        title: translationsByLocale.ja?.title || title,
        content: translationsByLocale.ja?.content || content,
        excerpt: translationsByLocale.ja?.excerpt ?? content.slice(0, 200),
      },
      th: {
        title: translationsByLocale.th?.title || title,
        content: translationsByLocale.th?.content || content,
        excerpt: translationsByLocale.th?.excerpt ?? content.slice(0, 200),
      },
    };

    base[locale] = {
      title,
      content,
      excerpt: content.slice(0, 200),
    };

    return base;
  };

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (!content.trim()) {
      toast.error("Content is required");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/v1/posts/${initialPost.slug}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          coverImage: coverImages[0] || null,
          isPublished,
          translations: buildTranslations(),
        }),
      });

      if (res.ok) {
        toast.success("Post updated successfully");
        router.push("/admin/posts");
        router.refresh();
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to update post");
      }
    } catch {
      toast.error("Failed to update post");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-admin-fade-in">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <FileText className="w-5 h-5 text-teal-500" />
          Edit Post
        </h1>
      </div>

      {/* Post Details */}
      <Card className="border-gray-200 shadow-sm bg-white rounded-2xl">
        <CardHeader>
          <CardTitle className="text-gray-900">Post Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label className="text-gray-700">Title <span className="text-red-500">*</span></Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter post title"
              className="border-gray-300 rounded-xl h-11"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-gray-700">Type</Label>
            <Select value={type} onValueChange={(value) => setType(value as "NEWS" | "GUIDE" | "SEO_PAGE")}>
              <SelectTrigger className="border-gray-300 rounded-xl h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NEWS">News</SelectItem>
                <SelectItem value="GUIDE">Guide</SelectItem>
                <SelectItem value="SEO_PAGE">SEO Page</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-gray-700">Content <span className="text-red-500">*</span></Label>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your post content..."
              rows={12}
              className="border-gray-300 rounded-xl"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-gray-700">Status</Label>
            <Select value={isPublished ? "PUBLISHED" : "DRAFT"} onValueChange={(value) => setIsPublished(value === "PUBLISHED")}>
              <SelectTrigger className="border-gray-300 rounded-xl h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="PUBLISHED">Published</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Cover Image (Optional) */}
      <Card className="border-gray-200 shadow-sm bg-white rounded-2xl">
        <CardHeader>
          <CardTitle className="text-gray-900 flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-blue-500" />
            Cover Image
            <span className="text-sm font-normal text-gray-400">(Optional)</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ImageUploader
            images={coverImages}
            onImagesChange={setCoverImages}
            maxImages={1}
          />
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex justify-end gap-4 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          className="border-gray-300 text-gray-700 hover:bg-gray-50 rounded-xl h-11 px-6"
        >
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          disabled={saving}
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl h-11 px-6"
        >
          {saving ? (
            <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving...</>
          ) : (
            <><Save className="w-4 h-4 mr-2" />Update Post</>
          )}
        </Button>
      </div>
    </div>
  );
}
