import { prisma } from "@/lib/prisma";
import { PostEditor } from "@/components/admin/post-editor";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditPostPage({ params }: Props) {
  const { id } = await params;

  const post = await prisma.post.findUnique({
    where: { id },
    include: { translations: true },
  });

  if (!post) {
    return (
      <div className="space-y-6 animate-admin-fade-in">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
          <p className="text-gray-600">Post not found.</p>
        </div>
      </div>
    );
  }

  return (
    <PostEditor
      initialPost={{
        id: post.id,
        slug: post.slug,
        type: post.type,
        coverImage: post.coverImage,
        isPublished: post.isPublished,
        translations: post.translations.map((t) => ({
          locale: t.locale,
          title: t.title,
          content: t.content,
          excerpt: t.excerpt,
        })),
      }}
    />
  );
}
