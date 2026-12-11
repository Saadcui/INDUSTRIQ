"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";

const AppContext = createContext(null);

const ROLE_LABELS = {
  admin: "Admin / Supervisor",
  hr: "HR Supervisor",
  employee: "Employee / Worker",
};

const ROLE_REDIRECT = {
  admin: "/dashboard/admin",
  hr: "/dashboard/hr",
  employee: "/dashboard/employee",
};

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [permissions, setPermissions] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = "success") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.user) setUser(data.user);
        if (data.permissions) setPermissions(data.permissions);
      }
    } catch {
      // keep default state
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.items || []);
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    refreshAuth();
    refreshNotifications();
  }, [refreshAuth, refreshNotifications]);

  const signout = async (router) => {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setUser(null);
    setPermissions({});
    if (router) router.push("/auth");
    else window.location.href = "/auth";
  };

  const markNotificationRead = async (id) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    refreshNotifications();
  };

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    refreshNotifications();
    notify("All notifications marked as read");
  };

  const roleLabel = ROLE_LABELS[user?.role] || user?.role || "User";
  const roleDashboard = ROLE_REDIRECT[user?.role] || "/dashboard/employee";

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        permissions,
        setPermissions,
        notifications,
        refreshNotifications,
        markNotificationRead,
        markAllRead,
        signout,
        notify,
        refreshAuth,
        roleLabel,
        roleDashboard,
      }}
    >
      {children}

      {/* Global Toast Stack */}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg shadow-slate-900/5 text-sm animate-fade-up"
          >
            {t.type === "error" ? (
              <AlertTriangle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
            ) : t.type === "info" ? (
              <Info className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
            )}
            <span className="flex-1 text-slate-700 font-medium leading-snug">{t.message}</span>
            <button
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              className="text-slate-400 hover:text-slate-600"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
