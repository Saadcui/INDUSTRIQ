"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Video,
  Cpu,
  ShieldAlert,
  UserCheck,
  Factory,
  BarChart3,
  Settings,
  Bell,
  Search,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  LogOut,
  CheckCheck,
  User,
  ChevronDown,
  Zap,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import StatusBadge from "@/components/shared/StatusBadge";

/* ── Role-gated nav config ─────────────────────────────────────────── */
const NAV_BY_ROLE = {
  admin: [
    { key: "dashboard", label: "Dashboard", href: "/dashboard/admin", icon: LayoutDashboard },
    { key: "employees", label: "Employees", href: "/employees", icon: Users },
    { key: "surveillance", label: "Surveillance", href: "/surveillance", icon: Video },
    { key: "aiMonitoring", label: "AI Monitoring", href: "/ai-monitoring", icon: Cpu },
    { key: "incidents", label: "Incidents", href: "/incidents", icon: ShieldAlert },
    { key: "visitors", label: "Visitors", href: "/visitors", icon: UserCheck },
    { key: "production", label: "Production", href: "/production", icon: Factory },
    { key: "reports", label: "Reports", href: "/reports", icon: BarChart3 },
    { key: "settings", label: "Settings", href: "/settings", icon: Settings },
  ],
  hr: [
    { key: "dashboard", label: "Dashboard", href: "/dashboard/hr", icon: LayoutDashboard },
    { key: "employees", label: "Employees", href: "/employees", icon: Users },
    { key: "visitors", label: "Visitors", href: "/visitors", icon: UserCheck },
    { key: "reports", label: "Reports", href: "/reports", icon: BarChart3 },
  ],
  employee: [
    { key: "dashboard", label: "My Dashboard", href: "/dashboard/employee", icon: LayoutDashboard },
  ],
};

const ROLE_LABELS = {
  admin: "Admin / Supervisor",
  hr: "HR Supervisor",
  employee: "Employee / Worker",
};

export default function AppShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, notifications, markNotificationRead, markAllRead, signout, roleLabel, roleDashboard, notify } = useApp();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const role = user?.role || "employee";
  const navItems = NAV_BY_ROLE[role] || NAV_BY_ROLE.employee;

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const activeNav = useMemo(() => {
    return navItems.find((item) => pathname.startsWith(item.href)) || navItems[0];
  }, [pathname, navItems]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return navItems.filter(
      (n) => n.label.toLowerCase().includes(q) || n.href.toLowerCase().includes(q)
    );
  }, [searchQuery, navItems]);

  const handleLogout = async () => {
    notify("Signing out…", "info");
    await signout(router);
  };

  const SidebarContent = ({ mobile = false }) => (
    <div className="flex h-full flex-col bg-slate-950 text-slate-200 select-none">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-4">
        <Link href="/" className="flex items-center gap-2.5 min-w-0" aria-label="IndustrIQ home">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white font-bold text-sm shadow-sm">
            <Zap className="h-4 w-4" />
          </div>
          {(!collapsed || mobile) && (
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight text-white truncate font-display">
                IndustrIQ
              </div>
              <div className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
                Factory AI
              </div>
            </div>
          )}
        </Link>
        {mobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Role badge */}
      {(!collapsed || mobile) && (
        <div className="px-4 pt-3 pb-1">
          <div className="rounded-lg bg-blue-600/10 border border-blue-600/20 px-3 py-2 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-pulse shrink-0" />
            <span className="text-[11px] font-semibold text-blue-400 truncate">
              {ROLE_LABELS[role] || role}
            </span>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
        {(!collapsed || mobile) && (
          <div className="px-2.5 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Navigation
          </div>
        )}
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.key}
              href={item.href}
              onClick={() => mobile && setMobileOpen(false)}
              title={collapsed && !mobile ? item.label : undefined}
              className={`group flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                isActive
                  ? "bg-blue-600 text-white shadow-sm shadow-blue-700/20"
                  : "text-slate-400 hover:bg-slate-800/80 hover:text-white"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 transition-colors ${
                  isActive ? "text-white" : "text-slate-500 group-hover:text-slate-300"
                }`}
              />
              {(!collapsed || mobile) && (
                <span className="truncate">{item.label}</span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-slate-800/80 p-3 space-y-2">
        {(!collapsed || mobile) && user && (
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 px-3 py-2.5">
            <div className="text-[11px] font-semibold text-slate-300 truncate">{user.name}</div>
            <div className="text-[10px] text-slate-500 truncate mt-0.5">{user.email}</div>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-400 hover:bg-red-900/30 hover:text-red-400 transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {(!collapsed || mobile) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-slate-200 transition-all duration-200 ${
          collapsed ? "w-[68px]" : "w-60"
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-60 max-w-[80vw] h-full z-10">
            <SidebarContent mobile />
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-semibold text-slate-900 truncate font-display">
                {activeNav?.label || "Dashboard"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Quick Jump Search */}
            <div className="relative hidden md:block w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to module…"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/80 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/10 transition"
              />
              {searchFocused && searchResults.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg z-40">
                  {searchResults.map((res) => {
                    const Icon = res.icon;
                    return (
                      <button
                        key={res.key}
                        type="button"
                        onMouseDown={() => {
                          router.push(res.href);
                          setSearchQuery("");
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Icon className="h-3.5 w-3.5 text-blue-600" />
                        <span>{res.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Notification Center */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-xl z-40 overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <div className="text-xs font-semibold text-slate-900">
                      Alerts ({unreadCount} unread)
                    </div>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:text-blue-800"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        No alerts in feed.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.href) router.push(n.href);
                          }}
                          className={`px-4 py-3 cursor-pointer hover:bg-slate-50 transition-colors ${
                            !n.read ? "bg-blue-50/40" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900 truncate">
                              {n.title}
                            </span>
                            <StatusBadge status={n.severity} showDot={false} />
                          </div>
                          <p className="mt-1 text-xs text-slate-600 leading-relaxed">{n.message}</p>
                          <span className="mt-1 block text-[11px] text-slate-400">{n.time}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white py-1.5 pl-2 pr-2.5 hover:bg-slate-50 transition-colors"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-700 text-xs font-bold text-white">
                  {(user?.name || "U")
                    .split(" ")
                    .map((s) => s[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-semibold text-slate-900 max-w-[100px] truncate">
                    {user?.name || "User"}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {ROLE_LABELS[user?.role] || user?.role}
                  </div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-xl z-40">
                  <div className="px-2.5 py-2 border-b border-slate-100 mb-1">
                    <div className="text-xs font-semibold text-slate-900">{user?.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
                    <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5">
                      <span className="text-[10px] font-semibold text-blue-700">
                        {ROLE_LABELS[user?.role] || user?.role}
                      </span>
                    </div>
                  </div>
                  <Link
                    href={roleDashboard || "/dashboard/employee"}
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    My Dashboard
                  </Link>
                  {user?.role === "admin" && (
                    <Link
                      href="/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Settings className="h-3.5 w-3.5 text-slate-400" />
                      Settings
                    </Link>
                  )}
                  <div className="border-t border-slate-100 mt-1 pt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
