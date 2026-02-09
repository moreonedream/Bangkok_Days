"use client";

import { useEffect, useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  Store,
  CreditCard,
  MessageSquare,
  FileText,
  Star,
  TrendingUp,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  Users,
  Eye,
  Zap,
  BarChart3,
  Activity,
  Globe,
  Sparkles,
} from "lucide-react";

interface DashboardStats {
  places: { total: number; published: number; draft: number; featured: number };
  content: { categories: number; areas: number; posts: { total: number; published: number } };
  subscriptions: { active: number };
  inquiries: { total: number; pending: number };
  revenue: { total: number; monthly: number };
  recentPayments: Array<{
    id: string;
    amount: number;
    currency: string;
    paidAt: string;
    subscription: {
      place: { translations: Array<{ name: string }> };
      plan: { name: string };
    };
  }>;
}

// Animated number counter
function AnimatedNumber({ value, prefix = "", delay = 0 }: { value: number; prefix?: string; delay?: number }) {
  const [displayed, setDisplayed] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setStarted(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  useEffect(() => {
    if (!started) return;
    const duration = 1200;
    const steps = 40;
    const increment = value / steps;
    let current = 0;
    const interval = setInterval(() => {
      current += increment;
      if (current >= value) {
        setDisplayed(value);
        clearInterval(interval);
      } else {
        setDisplayed(Math.floor(current));
      }
    }, duration / steps);
    return () => clearInterval(interval);
  }, [value, started]);

  return (
    <span className="tabular-nums">
      {prefix}{displayed.toLocaleString()}
    </span>
  );
}

// Mini sparkline SVG
function MiniSparkline({ data, color, height = 32 }: { data: number[]; color: string; height?: number }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const width = 100;
  const points = data.map((v, i) => `${(i / (data.length - 1)) * width},${height - ((v - min) / range) * (height - 4) - 2}`).join(" ");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }} preserveAspectRatio="none">
      <defs>
        <linearGradient id={`grad-${color.replace("#","")}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
        style={{ filter: `drop-shadow(0 0 6px ${color}40)` }}
      />
      <polygon
        fill={`url(#grad-${color.replace("#","")})`}
        points={`0,${height} ${points} ${width},${height}`}
      />
    </svg>
  );
}

// Loading skeleton
function StatSkeleton() {
  return (
    <div className="rounded-2xl bg-white/4 border border-white/6 p-5">
      <div className="flex justify-between items-start mb-4">
        <div className="admin-skeleton w-24 h-4 rounded" />
        <div className="admin-skeleton w-10 h-10 rounded-xl" />
      </div>
      <div className="admin-skeleton w-20 h-8 rounded mb-2" />
      <div className="admin-skeleton w-32 h-3 rounded" />
    </div>
  );
}

export default function AdminDashboard() {
  const t = useTranslations("Admin.dashboard");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState<string>("");

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/dashboard/stats");
      if (res.ok) {
        const data = await res.json();
        setStats(data.data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    const updateTime = () => {
      setCurrentTime(new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }));
    };
    updateTime();
    const timer = setInterval(updateTime, 60000);
    return () => clearInterval(timer);
  }, [fetchStats]);

  // Mock sparkline data
  const sparklines = {
    stores: [3, 5, 4, 7, 6, 8, 9, 7, 10, 12, 11, 14],
    revenue: [200, 350, 280, 420, 380, 500, 450, 620, 580, 700, 680, 750],
    inquiries: [2, 4, 3, 5, 4, 6, 5, 7, 8, 6, 9, 7],
    subscriptions: [1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7],
  };

  const statCards = stats
    ? [
        {
          title: t("totalStores"),
          value: stats.places.total,
          change: "+12%",
          trend: "up" as const,
          icon: Store,
          gradient: "from-blue-500 to-cyan-400",
          shadowColor: "shadow-blue-500/20",
          sparkData: sparklines.stores,
          sparkColor: "#3b82f6",
        },
        {
          title: t("featuredStores"),
          value: stats.places.featured,
          change: "+5%",
          trend: "up" as const,
          icon: Star,
          gradient: "from-amber-500 to-orange-400",
          shadowColor: "shadow-amber-500/20",
          sparkData: sparklines.stores.map((v) => v * 0.3),
          sparkColor: "#f59e0b",
        },
        {
          title: t("activeSubscriptions"),
          value: stats.subscriptions.active,
          change: "+8%",
          trend: "up" as const,
          icon: CreditCard,
          gradient: "from-emerald-500 to-teal-400",
          shadowColor: "shadow-emerald-500/20",
          sparkData: sparklines.subscriptions,
          sparkColor: "#10b981",
        },
        {
          title: t("inquiries"),
          value: stats.inquiries.total,
          badge: stats.inquiries.pending > 0 ? `${stats.inquiries.pending} new` : undefined,
          change: stats.inquiries.pending > 0 ? `${stats.inquiries.pending} pending` : "0%",
          trend: stats.inquiries.pending > 0 ? ("up" as const) : ("neutral" as const),
          icon: MessageSquare,
          gradient: "from-orange-500 to-red-400",
          shadowColor: "shadow-orange-500/20",
          sparkData: sparklines.inquiries,
          sparkColor: "#f97316",
        },
        {
          title: t("posts"),
          value: stats.content.posts.total,
          change: `${stats.content.posts.published} live`,
          trend: "up" as const,
          icon: FileText,
          gradient: "from-teal-500 to-sky-400",
          shadowColor: "shadow-teal-500/20",
          sparkData: sparklines.stores.map((v) => v * 0.5),
          sparkColor: "#14b8a6",
        },
        {
          title: t("monthlyRevenue"),
          value: stats.revenue.monthly,
          prefix: "฿",
          change: "+15%",
          trend: "up" as const,
          icon: DollarSign,
          gradient: "from-cyan-500 to-blue-400",
          shadowColor: "shadow-cyan-500/20",
          sparkData: sparklines.revenue,
          sparkColor: "#06b6d4",
        },
      ]
    : [];

  const quickActions = [
    {
      label: t("manageStores"),
      href: "/admin/stores",
      icon: Store,
      count: stats?.places.total || 0,
      gradient: "from-blue-500/20 to-cyan-500/20",
      hoverGradient: "hover:from-blue-500/30 hover:to-cyan-500/30",
      iconColor: "text-blue-400",
      borderColor: "border-blue-500/20",
    },
    {
      label: t("inquiries"),
      href: "/admin/inquiries",
      icon: MessageSquare,
      count: stats?.inquiries.pending || 0,
      gradient: "from-orange-500/20 to-red-500/20",
      hoverGradient: "hover:from-orange-500/30 hover:to-red-500/30",
      iconColor: "text-orange-400",
      borderColor: "border-orange-500/20",
      urgent: (stats?.inquiries.pending || 0) > 0,
    },
    {
      label: t("writePost"),
      href: "/admin/posts",
      icon: FileText,
      count: stats?.content.posts.total || 0,
      gradient: "from-teal-500/20 to-sky-500/20",
      hoverGradient: "hover:from-teal-500/30 hover:to-sky-500/30",
      iconColor: "text-teal-400",
      borderColor: "border-teal-500/20",
    },
    {
      label: t("activeSubscriptions"),
      href: "/admin/subscriptions",
      icon: CreditCard,
      count: stats?.subscriptions.active || 0,
      gradient: "from-emerald-500/20 to-teal-500/20",
      hoverGradient: "hover:from-emerald-500/30 hover:to-teal-500/30",
      iconColor: "text-emerald-400",
      borderColor: "border-emerald-500/20",
    },
  ];

  const overviewItems = [
    { label: t('published'), value: stats?.places.published || 0, icon: Eye, color: "text-emerald-400", bg: "bg-emerald-500/10" },
    { label: t('draft'), value: stats?.places.draft || 0, icon: FileText, color: "text-amber-400", bg: "bg-amber-500/10" },
    { label: t('categories'), value: stats?.content.categories || 0, icon: BarChart3, color: "text-blue-400", bg: "bg-blue-500/10" },
    { label: t('areas'), value: stats?.content.areas || 0, icon: Globe, color: "text-cyan-400", bg: "bg-cyan-500/10" },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Welcome Banner */}
      <div
        className="relative overflow-hidden rounded-2xl border border-white/8 animate-admin-fade-in"
        style={{ animationDelay: "0.05s" }}
      >
        <div className="absolute inset-0 bg-linear-to-br from-emerald-600/20 via-teal-600/10 to-cyan-600/20 animate-admin-gradient-shift" />
        <div className="absolute inset-0 bg-[oklch(0.15_0.02_175)] opacity-60" />
        {/* Decorative elements */}
        <div className="absolute top-4 right-8 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl" />
        <div className="absolute bottom-4 right-24 w-20 h-20 bg-teal-500/10 rounded-full blur-xl" />
        <div className="absolute top-1/2 right-16 w-3 h-3 bg-emerald-400/40 rounded-full animate-[admin-sparkle_2s_ease-in-out_infinite]" />
        <div className="absolute top-8 right-40 w-2 h-2 bg-cyan-400/40 rounded-full animate-[admin-sparkle_2s_ease-in-out_infinite_0.5s]" />
        <div className="absolute bottom-8 right-48 w-2 h-2 bg-teal-400/30 rounded-full animate-[admin-sparkle_2s_ease-in-out_infinite_1s]" />

        <div className="relative px-6 sm:px-8 py-6 sm:py-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-medium text-emerald-300/80 uppercase tracking-wider">{t('overview')}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
                {t('welcomeBack')} <span className="inline-block animate-[admin-sparkle_2s_ease-in-out_infinite]">👋</span>
              </h1>
              <p className="text-sm text-white/50 max-w-md">
                Here&apos;s what&apos;s happening with your Bangkok Days portal today.
                {currentTime && <span className="ml-2 text-emerald-300/60">• {currentTime}</span>}
              </p>
            </div>
            <div className="flex gap-3">
              <Link
                href="/admin/stores/new"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-linear-to-r from-amber-500 to-orange-500 text-white text-sm font-medium shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
              >
                <Zap className="w-4 h-4" />
                {t('addStore')}
              </Link>
              <Link
                href="/admin/posts"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/6 hover:bg-white/10 border border-white/8 text-white/80 text-sm font-medium transition-all duration-200"
              >
                <FileText className="w-4 h-4" />
                {t('newPost')}
              </Link>
            </div>
          </div>

          {/* Overview mini stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
            {overviewItems.map((item, i) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/4 border border-white/6 hover:bg-white/6 transition-colors"
                  style={{ animationDelay: `${0.15 + i * 0.05}s` }}
                >
                  <div className={`p-2 rounded-lg ${item.bg}`}>
                    <Icon className={`w-4 h-4 ${item.color}`} />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-white leading-tight">
                      {loading ? "–" : <AnimatedNumber value={item.value} delay={200 + i * 80} />}
                    </p>
                    <p className="text-[11px] text-white/40">{item.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 admin-stagger">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <StatSkeleton key={i} />)
          : statCards.map((card, i) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="group relative rounded-2xl bg-white/4 border border-white/6 p-5 hover:bg-white/6 hover:border-white/10 transition-all duration-300 hover:-translate-y-0.5 overflow-hidden"
                >
                  {/* Subtle gradient bg on hover */}
                  <div className={`absolute inset-0 bg-linear-to-br ${card.gradient} opacity-0 group-hover:opacity-[0.03] transition-opacity duration-300`} />

                  <div className="relative">
                    <div className="flex justify-between items-start mb-4">
                      <p className="text-sm font-medium text-white/50">{card.title}</p>
                      <div className={`p-2.5 rounded-xl bg-linear-to-br ${card.gradient} shadow-lg ${card.shadowColor}`}>
                        <Icon className="w-4 h-4 text-white" />
                      </div>
                    </div>

                    <div className="flex items-end justify-between">
                      <div>
                        <p className="text-3xl font-bold text-white animate-admin-count-up" style={{ animationDelay: `${0.2 + i * 0.08}s` }}>
                          <AnimatedNumber value={card.value} prefix={card.prefix} delay={200 + i * 80} />
                        </p>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          {card.trend === "up" ? (
                            <div className="flex items-center gap-0.5 text-emerald-400">
                              <ArrowUpRight className="w-3.5 h-3.5" />
                              <span className="text-xs font-medium">{card.change}</span>
                            </div>
                          ) : card.trend === "neutral" ? (
                            <span className="text-xs text-white/40">{card.change}</span>
                          ) : (
                            <div className="flex items-center gap-0.5 text-rose-400">
                              <ArrowDownRight className="w-3.5 h-3.5" />
                              <span className="text-xs font-medium">{card.change}</span>
                            </div>
                          )}
                          {"badge" in card && card.badge && (
                            <span className="ml-1 px-1.5 py-0.5 rounded-full bg-orange-500/15 text-orange-300 text-[10px] font-medium">
                              {card.badge}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Sparkline */}
                      <div className="w-24 opacity-60 group-hover:opacity-100 transition-opacity">
                        <MiniSparkline data={card.sparkData} color={card.sparkColor} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
      </div>

      {/* Bottom row: Quick Actions + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-5">
        {/* Quick Actions */}
        <div
          className="lg:col-span-3 rounded-2xl bg-white/4 border border-white/6 p-5 sm:p-6 animate-admin-fade-in"
          style={{ animationDelay: "0.35s" }}
        >
          <div className="flex items-center gap-2 mb-5">
            <div className="p-1.5 rounded-lg bg-emerald-500/10">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <h2 className="text-base font-semibold text-white">{t("quickActions")}</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 admin-stagger">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link key={action.href} href={action.href}>
                  <div
                    className={`group relative flex items-center gap-4 p-4 rounded-xl bg-linear-to-r ${action.gradient} ${action.hoverGradient} border ${action.borderColor} transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/10 overflow-hidden`}
                  >
                    {action.urgent && (
                      <div className="absolute top-2 right-2 w-2.5 h-2.5 bg-orange-400 rounded-full animate-pulse shadow-lg shadow-orange-500/30" />
                    )}
                    <div className="p-2.5 rounded-xl bg-white/8 group-hover:bg-white/12 transition-colors">
                      <Icon className={`w-5 h-5 ${action.iconColor}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white/90">{action.label}</p>
                      <p className="text-xs text-white/40 mt-0.5">
                        {loading ? "Loading..." : `${action.count} items`}
                      </p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-white/20 group-hover:text-white/50 transition-colors" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Activity / Recent */}
        <div
          className="lg:col-span-2 rounded-2xl bg-white/4 border border-white/6 p-5 sm:p-6 animate-admin-fade-in"
          style={{ animationDelay: "0.4s" }}
        >
          <div className="flex items-center gap-2 mb-5">
            <div className="p-1.5 rounded-lg bg-teal-500/10">
              <Activity className="w-4 h-4 text-teal-400" />
            </div>
            <h2 className="text-base font-semibold text-white">{t('recentActivity')}</h2>
          </div>

          <div className="space-y-3">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white/2">
                  <div className="admin-skeleton w-9 h-9 rounded-lg shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="admin-skeleton w-3/4 h-3 rounded" />
                    <div className="admin-skeleton w-1/2 h-2.5 rounded" />
                  </div>
                </div>
              ))
            ) : stats?.recentPayments && stats.recentPayments.length > 0 ? (
              stats.recentPayments.slice(0, 5).map((payment, i) => (
                <div
                  key={payment.id}
                  className="flex items-center gap-3 p-3 rounded-xl bg-white/2 hover:bg-white/4 transition-colors animate-admin-fade-in"
                  style={{ animationDelay: `${0.45 + i * 0.05}s` }}
                >
                  <div className="p-2 rounded-lg bg-emerald-500/10 shrink-0">
                    <DollarSign className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white/80 truncate">
                      {payment.subscription.place.translations[0]?.name || "Store"}
                    </p>
                    <p className="text-xs text-white/35 mt-0.5">
                      {payment.subscription.plan.name} • ฿{payment.amount.toLocaleString()}
                    </p>
                  </div>
                  <span className="text-[11px] text-white/30 shrink-0">
                    {payment.paidAt ? new Date(payment.paidAt).toLocaleDateString() : "—"}
                  </span>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="p-3 rounded-2xl bg-white/4 mb-3">
                  <Activity className="w-6 h-6 text-white/20" />
                </div>
                <p className="text-sm text-white/40">{t('noRecentActivity')}</p>
                <p className="text-xs text-white/25 mt-1">Payments and events will show here</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content & Revenue Summary Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 admin-stagger">
        {[
          { label: t('summaryTotalRevenue'), value: `฿${(stats?.revenue.total || 0).toLocaleString()}`, icon: DollarSign, color: "text-emerald-400", bg: "bg-emerald-500/10", borderGlow: "hover:border-emerald-500/20" },
          { label: t('summaryActivePlans'), value: String(stats?.subscriptions.active || 0), icon: CreditCard, color: "text-blue-400", bg: "bg-blue-500/10", borderGlow: "hover:border-blue-500/20" },
          { label: t('summaryContentPieces'), value: String((stats?.content.posts.total || 0) + (stats?.content.categories || 0)), icon: Users, color: "text-cyan-400", bg: "bg-cyan-500/10", borderGlow: "hover:border-cyan-500/20" },
          { label: t('summaryPendingItems'), value: String(stats?.inquiries.pending || 0), icon: MessageSquare, color: "text-orange-400", bg: "bg-orange-500/10", borderGlow: "hover:border-orange-500/20" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={`flex items-center gap-3 p-4 rounded-2xl bg-white/3 border border-white/6 ${item.borderGlow} hover:bg-white/5 transition-all duration-200`}
            >
              <div className={`p-2 rounded-lg ${item.bg} shrink-0`}>
                <Icon className={`w-4 h-4 ${item.color}`} />
              </div>
              <div className="min-w-0">
                <p className="text-base sm:text-lg font-bold text-white truncate">{loading ? "–" : item.value}</p>
                <p className="text-[11px] text-white/35 truncate">{item.label}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
