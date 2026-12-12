"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard, Users, Shapes, Package, CalendarCheck, Wallet, Settings, Store, Receipt,
  Search, Heart, Calculator, MessageCircle, Bell, UserRound, LogOut, RefreshCw, Menu, X
} from "lucide-react";
import { AdminWorkspace } from "@/components/dashboard/AdminWorkspace";
import { ProviderWorkspace } from "@/components/dashboard/ProviderWorkspace";
import { CustomerWorkspace } from "@/components/dashboard/CustomerWorkspace";
import type { DashboardData } from "@/components/dashboard/types";

type Role = "ADMIN" | "PROVIDER" | "CUSTOMER";

const navigation: Record<Role, { label: string; icon: any }[]> = {
  ADMIN: [
    { label: "Overview", icon: LayoutDashboard }, { label: "Users", icon: Users },
    { label: "Categories", icon: Shapes }, { label: "Listings", icon: Package },
    { label: "Bookings", icon: CalendarCheck }, { label: "Payments", icon: Receipt }, { label: "Payouts", icon: Wallet },
    { label: "Settings", icon: Settings }, { label: "Notifications", icon: Bell }
  ],
  PROVIDER: [
    { label: "Overview", icon: LayoutDashboard }, { label: "My listings", icon: Package },
    { label: "Event packages", icon: Shapes }, { label: "Bookings", icon: CalendarCheck },
    { label: "Earnings & payouts", icon: Wallet }, { label: "Reviews", icon: Bell },
    { label: "Messages", icon: MessageCircle }, { label: "Notifications", icon: Bell },
    { label: "My profile", icon: UserRound }
  ],
  CUSTOMER: [
    { label: "Explore rentals", icon: Search }, { label: "My bookings", icon: CalendarCheck },
    { label: "Event packages", icon: Shapes }, { label: "Build my event", icon: Package },
    { label: "Wishlist", icon: Heart }, { label: "Budget estimator", icon: Calculator },
    { label: "Messages", icon: MessageCircle }, { label: "Notifications", icon: Bell },
    { label: "My profile", icon: UserRound }
  ]
};

const roleLabels: Record<Role, string> = { ADMIN: "Administrator", PROVIDER: "Supplier workspace", CUSTOMER: "Customer workspace" };

export function DashboardShell({ role }: { role: Role }) {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [active, setActive] = useState(navigation[role][0].label);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const refresh = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    try {
      const response = await fetch("/api/dashboard", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load dashboard.");
      if (result.user?.role !== role) {
        router.replace(result.user?.role === "ADMIN" ? "/admin" : result.user?.role === "PROVIDER" ? "/provider" : "/customer");
        return;
      }
      setData(result);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Dashboard unavailable.");
    } finally { setLoading(false); setRefreshing(false); }
  }, [role, router]);

  useEffect(() => {
    void refresh();
    const interval = window.setInterval(() => void refresh(true), 12000);
    return () => window.clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const act = useCallback(async (url: string, method = "POST", body?: unknown, successMessage?: string) => {
    const response = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = result.error || "Action could not be completed.";
      setToast(message);
      throw new Error(message);
    }
    setToast(successMessage || "Changes saved successfully.");
    await refresh(true);
    return result;
  }, [refresh]);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const unread = useMemo(() => (data?.notifications || []).filter((item: any) => !item.readAt).length, [data]);
  const nav = navigation[role];

  if (loading && !data) return <div className="app-loading"><span className="loader"/>Loading workspace…</div>;
  if (!data) return <div className="app-loading">Unable to load dashboard. <button className="button button-primary" onClick={() => void refresh()}>Try again</button></div>;

  return <div className="dashboard-layout">
    <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
      <div className="brand-lockup"><div className="brand-mark">E</div><div><strong>Evently</strong><small>RENTAL PLATFORM</small></div><button className="mobile-close" onClick={() => setMobileOpen(false)}><X size={18}/></button></div>
      <div className="sidebar-user"><div className="avatar">{data.user.name.slice(0, 1).toUpperCase()}</div><div><strong>{data.user.name}</strong><small>{roleLabels[role]}</small></div></div>
      <div className="nav-caption">WORKSPACE</div>
      <nav className="side-nav">{nav.map(({ label, icon: Icon }) => <button key={label} className={active === label ? "nav-item active" : "nav-item"} onClick={() => { setActive(label); setMobileOpen(false); }}>
        <Icon size={18}/><span>{label}</span>{label === "Notifications" && unread > 0 && <i>{unread}</i>}
      </button>)}</nav>
      <div className="sidebar-bottom"><div className="support-note"><strong>Need help?</strong><span>Use the notifications and messages to stay in touch.</span></div><button className="nav-item logout-button" onClick={logout}><LogOut size={18}/><span>Sign out</span></button></div>
    </aside>
    {mobileOpen && <button className="sidebar-backdrop" aria-label="Close menu" onClick={() => setMobileOpen(false)}/>}
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu" onClick={() => setMobileOpen(true)}><Menu size={20}/></button><div><span className="breadcrumb">WORKSPACE / {role}</span><h1>{active}</h1></div></div><div className="topbar-actions">
        <button className="icon-button" title="Refresh dashboard" onClick={() => void refresh(true)}>{refreshing ? <span className="tiny-spinner"/> : <RefreshCw size={17}/>}</button>
        <button className="icon-button notification-top" title="Notifications" onClick={() => setActive("Notifications")}><Bell size={18}/>{unread > 0 && <i/>}</button>
      <div className="profile-menu-wrapper">
  <button
    type="button"
    className="topbar-avatar"
    onClick={() => setProfileOpen(!profileOpen)}
    aria-label="Open profile menu"
    aria-expanded={profileOpen}
  >
    {data.user.name.slice(0, 1).toUpperCase()}
  </button>

  {profileOpen && (
    <div className="profile-dropdown">
      <div className="profile-dropdown-header">
        <strong>{data.user.name}</strong>
        <span>{data.user.email}</span>
        <small>{roleLabels[role]}</small>
      </div>

      <button onClick={() => {
        setActive(role === "ADMIN" ? "Settings" : "My profile");
        setProfileOpen(false);
      }}>
        <UserRound size={17} />
        My profile
      </button>

      <button onClick={() => {
        setActive("Settings");
        setProfileOpen(false);
      }}>
        <Settings size={17} />
        Account settings
      </button>

      <div className="profile-dropdown-divider" />

      <button
        className="profile-logout"
onClick={() => {
  setProfileOpen(false);
  void logout();
}}
      >
        <LogOut size={17} />
        Sign out
      </button>
    </div>
  )}
</div>
      </div></header>
      <div className="page-content">
        {role === "ADMIN" && <AdminWorkspace active={active} data={data} act={act} setToast={setToast}/>}
        {role === "PROVIDER" && <ProviderWorkspace active={active} data={data} act={act} setToast={setToast}/>}
        {role === "CUSTOMER" && <CustomerWorkspace active={active} data={data} act={act} setToast={setToast} setActive={setActive}/>}
      </div>
      <footer className="footer-note">Evently · Event Consultant Management & Rental System <span>Shared live workspace</span></footer>
    </main>
    {toast && <div className="toast-message" role="status">{toast}</div>}
  </div>;
}
