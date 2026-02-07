import { redirect } from "next/navigation";

export default function LocaleRootPage() {
  redirect("/admin/dashboard");
}
