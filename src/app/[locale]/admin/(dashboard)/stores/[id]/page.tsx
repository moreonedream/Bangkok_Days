import { StoreEditor } from "@/components/admin/store-editor";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditStorePage({ params }: Props) {
  const { id } = await params;
  return <StoreEditor storeId={id} />;
}
