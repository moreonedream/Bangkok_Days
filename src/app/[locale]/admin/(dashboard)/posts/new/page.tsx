"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { ImageUploader } from "@/components/image-uploader";
import { toast } from "sonner";
import { ArrowLeft, Save, Loader2, FileText, ImageIcon } from "lucide-react";

export default function NewPostPage() {
  const router = useRouter();
  const t = useTranslations("Admin.posts");
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [type, setType] = useState("NEWS");
  const [coverImages, setCoverImages] = useState<string[]>([]);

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
      const res = await fetch("/api/v1/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          coverImage: coverImages[0] || null,
          isPublished: false,
          translations: {
            en: { title, content, excerpt: content.slice(0, 200) },
            ja: { title, content, excerpt: content.slice(0, 200) },
            th: { title, content, excerpt: content.slice(0, 200) },
          },
        }),
      });

      if (res.ok) {
        toast.success("Post created successfully");
        router.push("/admin/posts");
        router.refresh();
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to create post");
      }
    } catch {
      toast.error("Failed to create post");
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
          {t("newPost")}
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
            <Select value={type} onValueChange={setType}>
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
            <><Save className="w-4 h-4 mr-2" />Create Post</>
          )}
        </Button>
      </div>
    </div>
  );
}
