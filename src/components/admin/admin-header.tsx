"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { usePathname as useNextPathname } from "next/navigation";
import { useState, useEffect, useRef, useCallback } from "react";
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
  Bell,
  Settings,
  Menu,
  X,
  ChevronDown,
  Sun,
  Moon,
} from "lucide-react";

interface AdminHeaderProps {
  admin: {
    name: string;
    email: string;
    role: string;
  };
}

export function AdminHeader({ admin }: AdminHeaderProps) {
  const t = useTranslations("Admin.sidebar");
  const th = useTranslations("Admin.header");
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale();
  const nextPathname = useNextPathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [mounted, setMounted] = useState(false);

  const langRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Initialize theme from localStorage after mount to prevent hydration mismatch
  useEffect(() => {
    const saved = localStorage.getItem("admin-theme");
    setIsDark(saved !== "light");
    setMounted(true);
  }, []);

  // Apply theme class to the layout wrapper
  useEffect(() => {
    if (!mounted) return;
    const wrapper = document.getElementById("admin-layout-root");
    if (wrapper) {
      if (isDark) {
        wrapper.classList.add("admin-dark");
        wrapper.classList.remove("admin-light");
      } else {
        wrapper.classList.remove("admin-dark");
        wrapper.classList.add("admin-light");
      }
    }
    localStorage.setItem("admin-theme", isDark ? "dark" : "light");
  }, [isDark, mounted]);

  // Close dropdowns on click outside
  const handleClickOutside = useCallback((e: MouseEvent) => {
    if (langRef.current && !langRef.current.contains(e.target as Node)) {
      setLangOpen(false);
    }
    if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
      setProfileOpen(false);
    }
  }, []);

  useEffect(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [handleClickOutside]);

  // Close dropdowns on Escape
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLangOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, []);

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

  const filteredItems = navItems.filter(
    (item) => !item.roles || item.roles.includes(admin.role)
  );

  const handleLogout = async () => {
    setProfileOpen(false);
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const handleLocaleChange = (newLocale: string) => {
    setLangOpen(false);
    const segments = nextPathname.split("/");
    if (["en", "ja", "th"].includes(segments[1])) {
      segments[1] = newLocale;
    } else {
      segments.splice(1, 0, newLocale);
    }
    router.push(segments.join("/"));
  };

  const initials = admin.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const langLabels: Record<string, string> = { en: "English", ja: "日本語", th: "ภาษาไทย" };

  return (
    <div className="sticky top-0 z-50">
      {/* Tab Navigation â€” rendered FIRST but visually below via lower z-index */}
      <div className="relative z-0 border-b border-(--admin-border) bg-(--admin-nav-bg) backdrop-blur-lg" style={{ marginTop: "64px" }}>
        <div className="max-w-360 mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="hidden md:flex items-center gap-1 -mb-px overflow-x-auto scrollbar-none py-0 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8">
            {filteredItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.includes(item.href);

              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className={cn(
                      "group relative flex items-center gap-2 px-3 py-3.5 text-sm font-medium transition-all duration-200 border-b-2 whitespace-nowrap",
                      isActive
                        ? "border-emerald-500 text-(--admin-text)"
                        : "border-transparent text-(--admin-text-dim) hover:text-(--admin-text-secondary) hover:border-(--admin-border-hover)"
                    )}
                  >
                    <Icon
                      className={cn(
                        "w-4 h-4 transition-colors",
                        isActive ? "text-emerald-400" : "text-(--admin-text-muted) group-hover:text-(--admin-text-dim)"
                      )}
                    />
                    {item.label}
                    {isActive && (
                      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-emerald-400 blur-sm" />
                    )}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Top bar â€” absolutely positioned, painted ABOVE the tab bar */}
      <div className="absolute top-0 left-0 right-0 z-10 h-16 border-b border-(--admin-border) bg-(--admin-header-bg) backdrop-blur-xl">
        <div className="max-w-360 mx-auto px-4 sm:px-6 lg:px-8 h-full">
          <div className="flex items-center justify-between h-full">
            {/* Logo */}
            <Link href="/admin/dashboard" className="flex items-center gap-3 group shrink-0">
              <div className="relative">
                <div className="w-9 h-9 rounded-xl bg-linear-to-br from-emerald-500 to-cyan-600 flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:shadow-emerald-500/40 transition-shadow duration-300">
                  <span className="text-white font-bold text-sm tracking-tight">BD</span>
                </div>
                <div className="absolute -inset-1 rounded-xl bg-linear-to-br from-emerald-500 to-cyan-600 opacity-0 group-hover:opacity-20 blur transition-opacity duration-300" />
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold text-(--admin-text) tracking-wide">Bangkok Days</p>
                <p className="text-[10px] text-(--admin-text-muted) font-medium tracking-wider uppercase">{th('adminPortal')}</p>
              </div>
            </Link>

            {/* Right actions */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Theme toggle */}
              <button
                onClick={() => setIsDark(!isDark)}
                className="p-2.5 rounded-xl text-(--admin-text-dim) hover:text-(--admin-text) hover:bg-(--admin-hover-bg) transition-all"
                title={isDark ? th('switchToLightMode') : th('switchToDarkMode')}
              >
                {isDark ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
              </button>

              {/* Language */}
              <div className="relative" ref={langRef}>
                <button
                  onClick={() => { setLangOpen(!langOpen); setProfileOpen(false); }}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-(--admin-text-dim) hover:text-(--admin-text) hover:bg-(--admin-hover-bg) transition-all",
                    langOpen && "bg-(--admin-hover-bg) text-(--admin-text)"
                  )}
                >
                  <Globe className="w-4.5 h-4.5" />
                  <span className="text-xs font-semibold uppercase hidden sm:inline">{locale}</span>
                  <ChevronDown className={cn("w-3 h-3 transition-transform duration-200 hidden sm:block", langOpen && "rotate-180")} />
                </button>
                {langOpen && (
                  <div className="absolute right-0 top-full mt-2 w-44 rounded-xl bg-(--admin-dropdown-bg) border border-(--admin-border) shadow-2xl shadow-black/20 py-1.5 animate-admin-scale-in">
                    <div className="px-3 py-1.5 mb-1">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-(--admin-text-muted)">{th('language')}</p>
                    </div>
                    {(["en", "ja", "th"] as const).map((code) => (
                      <button
                        key={code}
                        onClick={() => handleLocaleChange(code)}
                        className={cn(
                          "w-full flex items-center justify-between px-3 py-2.5 text-sm transition-colors rounded-lg mx-auto",
                          "w-[calc(100%-8px)] ml-1",
                          locale === code
                            ? "text-emerald-400 bg-emerald-500/10 font-medium"
                            : "text-(--admin-text-secondary) hover:text-(--admin-text) hover:bg-(--admin-hover-bg)"
                        )}
                      >
                        <span>{langLabels[code]}</span>
                        {locale === code && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Notifications */}
              <button className="relative p-2.5 rounded-xl text-(--admin-text-dim) hover:text-(--admin-text) hover:bg-(--admin-hover-bg) transition-all">
                <Bell className="w-4.5 h-4.5" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-(--admin-header-bg)" />
              </button>

              {/* Settings */}
              <button className="p-2.5 rounded-xl text-(--admin-text-dim) hover:text-(--admin-text) hover:bg-(--admin-hover-bg) transition-all hidden sm:flex">
                <Settings className="w-4.5 h-4.5" />
              </button>

              {/* Separator */}
              <div className="w-px h-7 bg-(--admin-border) mx-1 hidden sm:block" />

              {/* Profile */}
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => { setProfileOpen(!profileOpen); setLangOpen(false); }}
                  className={cn(
                    "flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-(--admin-hover-bg) transition-all",
                    profileOpen && "bg-(--admin-hover-bg)"
                  )}
                >
                  <div className="w-8 h-8 rounded-lg bg-linear-to-br from-emerald-500 to-cyan-600 flex items-center justify-center text-white text-xs font-bold shadow-md">
                    {initials}
                  </div>
                  <div className="hidden lg:block text-left">
                    <p className="text-sm font-medium text-(--admin-text) leading-tight">{admin.name}</p>
                    <p className="text-[10px] text-(--admin-text-muted)">{admin.role.replace("_", " ")}</p>
                  </div>
                  <ChevronDown className={cn("w-3.5 h-3.5 text-(--admin-text-muted) hidden lg:block transition-transform duration-200", profileOpen && "rotate-180")} />
                </button>
                {profileOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 rounded-xl bg-(--admin-dropdown-bg) border border-(--admin-border) shadow-2xl shadow-black/20 py-1.5 animate-admin-scale-in">
                    <div className="px-4 py-3 border-b border-(--admin-border)">
                      <p className="text-sm font-semibold text-(--admin-text)">{admin.name}</p>
                      <p className="text-xs text-(--admin-text-muted) truncate mt-0.5">{admin.email}</p>
                    </div>
                    <div className="py-1.5">
                      <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-(--admin-text-secondary) hover:text-(--admin-text) hover:bg-(--admin-hover-bg) transition-colors">
                        <Settings className="w-4 h-4" />
                        {th('settings')}
                      </button>
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-rose-400 hover:bg-rose-500/10 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        {t("logout")}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Mobile hamburger */}
              <button
                className="p-2.5 rounded-xl text-(--admin-text-dim) hover:text-(--admin-text) hover:bg-(--admin-hover-bg) transition-all md:hidden ml-1"
                onClick={() => setMobileOpen(!mobileOpen)}
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile nav drawer */}
      {mobileOpen && (
        <div className="md:hidden border-b border-(--admin-border) bg-(--admin-nav-bg) animate-admin-fade-in">
          <nav className="max-w-360 mx-auto px-4 sm:px-6 py-3 space-y-1">
            {filteredItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.includes(item.href);
              return (
                <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}>
                  <div
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
                      isActive
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "text-(--admin-text-dim) hover:text-(--admin-text) hover:bg-(--admin-hover-bg)"
                    )}
                  >
                    <Icon className={cn("w-4 h-4", isActive ? "text-emerald-400" : "text-(--admin-text-muted)")} />
                    {item.label}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </div>
  );
}
