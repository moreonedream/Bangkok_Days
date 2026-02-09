"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Upload, X, Loader2 } from "lucide-react";
import Image from "next/image";

export interface ImageUploaderProps {
  placeId?: string;
  onUploadComplete?: (urls: string[]) => void;
  maxFiles?: number;
  maxImages?: number;
  existingImages?: string[];
  images?: string[];
  onImagesChange?: (urls: string[]) => void;
}

export function ImageUploader({
  placeId,
  onUploadComplete,
  maxFiles = 4,
  maxImages,
  existingImages = [],
  images: controlledImages,
  onImagesChange,
}: ImageUploaderProps) {
  const effectiveMax = maxImages ?? maxFiles;
  const [images, setImages] = useState<string[]>(controlledImages ?? existingImages);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (files: FileList) => {
    setUploading(true);
    const newUrls: string[] = [];

    for (const file of Array.from(files).slice(0, maxFiles - images.length)) {
      const formData = new FormData();
      formData.append("file", file);
      if (placeId) formData.append("placeId", placeId);

      try {
        const res = await fetch("/api/v1/upload", {
          method: "POST",
          body: formData,
        });

        if (res.ok) {
          const { data } = await res.json();
          newUrls.push(data.url);
        }
      } catch (err) {
        console.error("Upload failed:", err);
      }
    }

    const updated = [...images, ...newUrls];
    setImages(updated);
    onImagesChange?.(updated);
    onUploadComplete?.(updated);
    setUploading(false);
  };

  const removeImage = (index: number) => {
    const updated = images.filter((_, i) => i !== index);
    setImages(updated);
    onImagesChange?.(updated);
    onUploadComplete?.(updated);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {images.map((url, index) => (
          <div key={url} className="relative aspect-square rounded-lg overflow-hidden border">
            <Image
              src={url}
              alt={`Upload ${index + 1}`}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 50vw, 25vw"
            />
            <button
              type="button"
              onClick={() => removeImage(index)}
              className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}

        {images.length < effectiveMax && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="aspect-square rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center gap-2 hover:border-primary hover:bg-primary/5 transition-colors cursor-pointer disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            ) : (
              <>
                <Upload className="w-6 h-6 text-gray-400" />
                <span className="text-xs text-gray-500">Upload</span>
              </>
            )}
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        className="hidden"
        onChange={(e) => e.target.files && handleUpload(e.target.files)}
      />

      <p className="text-xs text-muted-foreground">
        Max {maxFiles} images. JPEG, PNG, WebP, AVIF. Max 4MB each.
      </p>
    </div>
  );
}
