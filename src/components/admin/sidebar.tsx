"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Store,
  FolderTree,
  MapPin,
  Tags,
  CreditCard,
  FileText,
  MessageSquare,
  Users,
  LogOut,
  Globe,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLocale } from "next-intl";
import { usePathname as useNextPathname } from "next/navigation";

interface AdminSidebarProps {
  admin: {
    name: string;
    email: string;
    role: string;
  };
}

export function AdminSidebar({ admin }: AdminSidebarProps) {
  const t = useTranslations("Admin.sidebar");
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale();
  const nextPathname = useNextPathname();

  const navItems = [
    { href: "/admin/dashboard", label: t("dashboard"), icon: LayoutDashboard },
    { href: "/admin/stores", label: t("stores"), icon: Store },
    { href: "/admin/categories", label: t("categories"), icon: FolderTree },
    { href: "/admin/areas", label: t("areas"), icon: MapPin },
    { href: "/admin/tags", label: t("tags"), icon: Tags },
    { href: "/admin/subscriptions", label: t("subscriptions"), icon: CreditCard },
    { href: "/admin/posts", label: t("posts"), icon: FileText },
    { href: "/admin/inquiries", label: t("inquiries"), icon: MessageSquare },
    { href: "/admin/users", label: t("adminUsers"), icon: Users, roles: ["SUPER_ADMIN"] as string[] },
  ];

  const handleLogout = async () => {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const handleLocaleChange = (newLocale: string) => {
    // Replace current locale prefix in the pathname
    const segments = nextPathname.split("/");
    if (["en", "ja", "th"].includes(segments[1])) {
      segments[1] = newLocale;
    } else {
      segments.splice(1, 0, newLocale);
    }
    router.push(segments.join("/"));
  };

  const filteredItems = navItems.filter(
    (item) => !item.roles || item.roles.includes(admin.role)
  );

  return (
    <aside className="w-64 border-r border-gray-200 bg-white hidden md:flex flex-col shadow-sm">
      {/* Brand header */}
      <div className="px-5 py-4 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center">
            <span className="text-white font-bold text-sm">BD</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900">Bangkok Days</p>
            <p className="text-xs text-gray-500 truncate">
              {admin.name} · {admin.role.replace("_", " ")}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {filteredItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname.includes(item.href);

          return (
            <Link key={item.href} href={item.href}>
              <Button
                variant="ghost"
                className={cn(
                  "w-full justify-start gap-3 h-10 text-sm font-medium",
                  isActive
                    ? "bg-blue-50 text-blue-700 hover:bg-blue-100"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                )}
              >
                <Icon className={cn("w-4 h-4", isActive ? "text-blue-600" : "text-gray-400")} />
                {item.label}
              </Button>
            </Link>
          );
        })}
      </nav>

      {/* Language Switcher */}
      <div className="px-3 py-2 border-t border-gray-200">
        <div className="flex items-center gap-2 px-2 py-1.5">
          <Globe className="w-4 h-4 text-gray-400" />
          <Select value={locale} onValueChange={handleLocaleChange}>
            <SelectTrigger className="h-8 text-xs border-gray-200 bg-gray-50 flex-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="ja">日本語</SelectItem>
              <SelectItem value="th">ภาษาไทย</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Logout */}
      <div className="px-3 py-3 border-t border-gray-200">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 h-10 text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4" />
          {t("logout")}
        </Button>
      </div>
    </aside>
  );
}
