import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminHeader } from "@/components/admin/admin-header";

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getAdminSession();
  if (!admin) {
    redirect("/admin/login");
  }

  return (
    <div id="admin-layout-root" className="admin-dark min-h-screen bg-[var(--admin-bg)] transition-colors duration-300">
      {/* Ambient background glow (dark mode only, hidden in light) */}
      <div className="admin-dark-only fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-600/[0.07] rounded-full blur-3xl" />
        <div className="absolute top-1/3 -left-40 w-80 h-80 bg-teal-600/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-72 h-72 bg-cyan-600/4 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        <AdminHeader
          admin={{
            name: admin.name,
            email: admin.email,
            role: admin.role,
          }}
        />
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-360 mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
