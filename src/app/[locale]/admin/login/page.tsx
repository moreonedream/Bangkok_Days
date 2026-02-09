"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock } from "lucide-react";

export default function AdminLoginPage() {
  const t = useTranslations("Admin.login");
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (res.ok) {
        router.push("/admin/dashboard");
        router.refresh();
      } else {
        const data = await res.json();
        setError(data.error || t("loginFailed"));
      }
    } catch {
      setError(t("genericError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[oklch(0.11_0.02_175)] p-4 relative overflow-hidden">
      {/* Ambient background glows */}
      <div className="absolute -top-40 -right-40 w-125 h-125 bg-emerald-600/8 rounded-full blur-3xl" />
      <div className="absolute -bottom-40 -left-40 w-100 h-100 bg-teal-600/6 rounded-full blur-3xl" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-75 h-75 bg-cyan-600/4 rounded-full blur-3xl" />
      
      {/* Sparkle decorations */}
      <div className="absolute top-1/4 right-1/4 w-2 h-2 bg-emerald-400/30 rounded-full animate-[admin-sparkle_3s_ease-in-out_infinite]" />
      <div className="absolute top-1/3 left-1/3 w-1.5 h-1.5 bg-teal-400/30 rounded-full animate-[admin-sparkle_3s_ease-in-out_infinite_0.5s]" />
      <div className="absolute bottom-1/3 right-1/3 w-2 h-2 bg-cyan-400/20 rounded-full animate-[admin-sparkle_3s_ease-in-out_infinite_1s]" />

      <div className="relative w-full max-w-lg animate-admin-scale-in" style={{ animationDelay: "0.1s" }}>
        <Card className="w-full shadow-2xl shadow-black/30 border-white/8 bg-[oklch(0.17_0.015_175)] rounded-2xl backdrop-blur-xl">
          <CardHeader className="text-center pb-4 pt-8 px-8">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-linear-to-br from-emerald-500 to-cyan-600 flex items-center justify-center mb-5 shadow-lg shadow-emerald-500/30 animate-admin-pulse-glow">
              <Lock className="w-7 h-7 text-white" />
            </div>
            <CardTitle className="text-2xl font-bold text-white">
              {t("title")}
            </CardTitle>
            <p className="text-sm text-white/50 mt-2">{t("subtitle")}</p>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            <form onSubmit={handleLogin} className="space-y-6">
              {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-300 text-sm rounded-xl p-3 font-medium animate-admin-fade-in">
                  {error}
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-white/70 font-medium text-sm">
                  {t("emailLabel")}
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("emailPlaceholder")}
                  className="h-12 bg-white/6 border-white/8 text-white placeholder:text-white/30 rounded-xl focus:border-emerald-500 focus:ring-emerald-500/20 text-sm"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-white/70 font-medium text-sm">
                  {t("passwordLabel")}
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("passwordPlaceholder")}
                  className="h-12 bg-white/6 border-white/8 text-white placeholder:text-white/30 rounded-xl focus:border-emerald-500 focus:ring-emerald-500/20 text-sm"
                  required
                />
              </div>
              <Button
                type="submit"
                className="w-full h-12 bg-linear-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-medium rounded-xl shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 text-sm"
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {t("signingIn")}
                  </span>
                ) : (
                  t("signIn")
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
