"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  Boxes,
  Building2,
  Calculator,
  ClipboardList,
  Globe,
  Headphones,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  Mic,
  PackageSearch,
  Scale,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  TrendingUp,
  Truck,
  UserCog,
  Users,
  X,
} from "lucide-react";
import type { LocaleCode } from "@/domain/types";
import { AuthRoleModal } from "@/components/auth/AuthRoleModal";
import { useAppContext } from "@/lib/i18n/LocaleContext";
import { LANGUAGES } from "@/lib/i18n/translations";
import { useRealtimeChannel } from "@/lib/realtime/useRealtimeUpdates";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { locale, setLocale, t, actor, firebaseConfigured, refreshSession, setVoiceModalOpen } =
    useAppContext();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [activeHash, setActiveHash] = useState("#dashboard");
  const { connectionState, notifications, unreadCount, markAllRead } =
    useRealtimeChannel(actor);

  useEffect(() => {
    const syncHash = () => {
      if (typeof window !== "undefined") {
        setActiveHash(window.location.hash || "#dashboard");
      }
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [pathname]);

  if (pathname === "/login") {
    return <>{children}</>;
  }

  const fpoNavItems = [
    { href: "/fpo#dashboard", label: t.fpoNav.dashboard, icon: Home },
    { href: "/fpo#members", label: t.fpoNav.members, icon: Users },
    { href: "/fpo#pledges", label: t.fpoNav.pledges, icon: ClipboardList },
    { href: "/fpo#lots", label: t.fpoNav.lots, icon: Boxes },
    { href: "/buyers", label: t.fpoNav.buyerOffers, icon: Store },
    { href: "/orders", label: t.fpoNav.ordersDispatch, icon: Truck },
    { href: "/orders#weighment", label: t.fpoNav.weighmentPayouts, icon: Scale },
    { href: "/fpo#reports", label: t.fpoNav.reportsAnalytics, icon: TrendingUp },
  ];

  const buyerNavItems = [
    { href: "/buyers#dashboard", label: t.buyerNav.dashboard, icon: Home },
    { href: "/buyers#browse", label: t.buyerNav.browseProduce, icon: PackageSearch },
    { href: "/buyers#requirements", label: t.buyerNav.purchaseRequirements, icon: ClipboardList },
    { href: "/buyers#offers", label: t.buyerNav.myOffers, icon: Tag },
    { href: "/orders", label: t.buyerNav.myOrders, icon: Store },
    { href: "/orders#weighment", label: t.buyerNav.deliveriesTracking, icon: Truck },
    { href: "/markets", label: t.buyerNav.marketInsights, icon: BarChart3 },
  ];

  const navItems =
    actor?.approvalStatus === "pending_fpo_approval"
      ? [
          { href: "/pending-approval", label: t.commonNav.approvalStatus, icon: ShieldCheck },
          ...fpoNavItems.map((item) => ({ ...item, pendingLocked: true })),
        ]
      : actor?.approvalStatus === "pending_buyer_review"
        ? [
            { href: "/pending-approval", label: t.commonNav.approvalStatus, icon: ShieldCheck },
            ...buyerNavItems.map((item) => ({ ...item, pendingLocked: true })),
          ]
        : actor?.role === "admin"
          ? [
              { href: "/admin", label: t.commonNav.adminApprovals, icon: ShieldCheck },
              { href: "/fpo", label: t.nav.fpo, icon: Users },
              { href: "/buyers", label: t.nav.buyers, icon: Store },
              { href: "/orders", label: t.nav.orders, icon: ClipboardList },
              { href: "/markets", label: t.nav.markets, icon: BarChart3 },
              { href: "/account", label: t.nav.account, icon: UserCog },
            ]
          : actor?.role === "fpo_manager"
            ? fpoNavItems
            : actor?.role === "buyer"
              ? buyerNavItems
          : [
              { href: "/", label: t.nav.dashboard, icon: Home },
              { href: "/markets", label: t.nav.markets, icon: BarChart3 },
              { href: "/netback", label: t.nav.netback, icon: Calculator },
              { href: "/pledges", label: t.nav.fpo, icon: Users },
              { href: "/buyers", label: t.nav.buyers, icon: Store },
              { href: "/orders", label: t.nav.orders, icon: ClipboardList },
              { href: "/advisor", label: t.nav.advisor, icon: Sparkles },
              { href: "/account", label: t.nav.account, icon: UserCog },
            ];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5 border-r border-[#E4DFD0]">
      <div>
        {/* Brand Header matching reference screenshot */}
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-3 rounded-xl px-2 py-1 focus-visible:outline-2"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1B5E20] text-white shadow-sm">
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6 fill-current"
              aria-hidden="true"
            >
              <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66l.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8Z" />
            </svg>
          </div>
          <div>
            <span className="block text-xl font-extrabold tracking-tight text-[#153F18]">
              {t.brandName}
            </span>
            <span className="block text-xs font-medium text-[#4B574B]">
              {t.brandTagline}
            </span>
          </div>
        </Link>

        {/* Primary Navigation */}
        <nav aria-label="Main Navigation" className="mt-6 space-y-1.5">
          {navItems.map((item) => {
            const [itemPath, itemHash] = item.href.split("#");
            const basePath = itemPath || "/";
            const active =
              basePath === "/"
                ? pathname === "/"
                : itemHash
                  ? pathname.startsWith(basePath) &&
                    (activeHash === `#${itemHash}` ||
                      (itemHash === "dashboard" && pathname === "/fpo" && !activeHash))
                  : pathname.startsWith(basePath) &&
                    !(basePath === "/orders" && activeHash === "#weighment");
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (itemHash) setActiveHash(`#${itemHash}`);
                  else setActiveHash("");
                  setMobileMenuOpen(false);
                }}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[46px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-[#1B5E20] text-white shadow-sm"
                    : "text-[#2A382A] hover:bg-[#EBF3EB] hover:text-[#153F18]"
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="flex-1">{item.label}</span>
                {"pendingLocked" in item && item.pendingLocked ? (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    {t.commonNav.pending}
                  </span>
                ) : null}
              </Link>
            );
          })}
          {(actor?.role === "fpo_manager" || actor?.role === "buyer") && (
            <div className="mt-4 border-t border-[#ECE7DA] pt-3 space-y-1">
              {actor?.role === "buyer" && (
                <Link
                  href="/buyers#profile"
                  onClick={() => {
                    setActiveHash("#profile");
                    setMobileMenuOpen(false);
                  }}
                  className={`flex min-h-[42px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                    pathname.startsWith("/buyers") && activeHash === "#profile"
                      ? "bg-[#1B5E20] text-white shadow-sm"
                      : "text-[#2A382A] hover:bg-[#EBF3EB] hover:text-[#153F18]"
                  }`}
                >
                  <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.buyerNav.businessProfile}</span>
                </Link>
              )}
              <Link
                href="/account"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex min-h-[42px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                  pathname.startsWith("/account")
                    ? "bg-[#1B5E20] text-white shadow-sm"
                    : "text-[#2A382A] hover:bg-[#EBF3EB] hover:text-[#153F18]"
                }`}
              >
                <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.commonNav.settings}</span>
              </Link>
              <Link
                href="/advisor"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex min-h-[42px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                  pathname.startsWith("/advisor")
                    ? "bg-[#1B5E20] text-white shadow-sm"
                    : "text-[#2A382A] hover:bg-[#EBF3EB] hover:text-[#153F18]"
                }`}
              >
                <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.commonNav.helpSupport}</span>
              </Link>
              {actor?.role === "buyer" && (
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/auth/session", { method: "DELETE" });
                    await refreshSession();
                    window.location.assign("/login");
                  }}
                  className="flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-semibold text-red-800 transition-colors hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.commonNav.logout}</span>
                </button>
              )}
            </div>
          )}
        </nav>
      </div>

      {/* Bottom Support & Voice Card matching reference screenshot */}
      <div className="mt-6 rounded-2xl border border-[#DCE5DC] bg-[#F3F8F3] p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[#153F18]">
          <Headphones className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
          <span>{t.support.needHelp}</span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[#4B574B]">
          {t.support.desc}
        </p>
        <button
          type="button"
          onClick={() => setVoiceModalOpen(true)}
          className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#1B5E20] bg-white px-3 text-sm font-bold text-[#1B5E20] hover:bg-[#EBF3EB]"
        >
          <Mic className="h-4 w-4" aria-hidden="true" />
          <span>{t.support.speakBtn}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F4EC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full bg-white">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#E4DFD0] bg-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 border-b border-[#E4DFD0] bg-[#FAF8F3]/95 backdrop-blur-sm">
          {/* Honesty / Sandbox Banner */}
          <div
            className={`px-4 py-1.5 text-center text-xs font-medium ${
              firebaseConfigured
                ? "bg-[#EBF3EB] text-[#153F18]"
                : "bg-amber-50 text-amber-950 border-b border-amber-200"
            }`}
          >
            {t.banners.demoMode}
          </div>

          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#D8D3C4] bg-white lg:hidden"
              >
                <Menu className="h-5 w-5 text-[#182218]" aria-hidden="true" />
              </button>
              <div>
                <h1 className="text-lg sm:text-2xl font-extrabold text-[#153F18]">
                  {t.greeting.helloFarmer}
                </h1>
                <p className="hidden sm:block text-xs text-[#4B574B]">
                  {t.greeting.subtitle}
                </p>
              </div>
            </div>

            {/* Right Controls: Voice, 11-Language Selector, Role/Auth, Notifications */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setVoiceModalOpen(true)}
                aria-label={t.support.speakBtn}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#D8D3C4] bg-white px-3 text-sm font-semibold text-[#1B5E20] hover:bg-[#EBF3EB]"
              >
                <Mic className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{t.support.speakBtn}</span>
              </button>

              <div className="relative flex items-center">
                <Globe
                  className="pointer-events-none absolute left-3 h-4 w-4 text-[#1B5E20]"
                  aria-hidden="true"
                />
                <label htmlFor="global-locale-select" className="sr-only">
                  Select Language
                </label>
                <select
                  id="global-locale-select"
                  value={locale}
                  onChange={(e) => setLocale(e.target.value as LocaleCode)}
                  aria-label="Language Selector"
                  className="min-h-[44px] rounded-xl border border-[#D8D3C4] bg-white pl-9 pr-3 text-sm font-semibold text-[#182218] hover:border-[#1B5E20]"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName} ({lang.englishName})
                    </option>
                  ))}
                </select>
              </div>

              <span
                role="status"
                aria-label={`Realtime connection status: ${connectionState}`}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-2.5 text-xs font-bold ${
                  connectionState === "live"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                    : connectionState === "reconnecting"
                      ? "border-amber-300 bg-amber-50 text-amber-950"
                      : connectionState === "offline"
                        ? "border-red-300 bg-red-50 text-red-900"
                        : "border-[#D8D3C4] bg-white text-[#4B574B]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    connectionState === "live"
                      ? "bg-emerald-600"
                      : connectionState === "reconnecting"
                        ? "bg-amber-500"
                        : connectionState === "offline"
                          ? "bg-red-600"
                          : "bg-neutral-400"
                  }`}
                />
                <span>
                  {connectionState === "live"
                    ? t.commonNav.live
                    : connectionState === "reconnecting"
                      ? t.commonNav.reconnecting
                      : connectionState === "offline"
                        ? t.commonNav.offline
                        : t.commonNav.demo}
                </span>
              </span>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label={`${t.commonNav.liveNotifications} (${unreadCount})`}
                  className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#D8D3C4] bg-white text-[#182218] hover:bg-[#EBF3EB]"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#1B5E20] px-1 text-[10px] font-bold text-white tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#E4DFD0] bg-white p-4 shadow-lg z-40">
                    <div className="flex items-center justify-between gap-2 border-b border-[#F0ECE1] pb-2">
                      <p className="text-xs font-bold text-[#153F18]">
                        {t.commonNav.liveNotifications} ({notifications.length})
                      </p>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-[11px] font-bold text-[#1B5E20] hover:underline"
                        >
                          {t.commonNav.markAllRead}
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="mt-3 text-xs text-[#4B574B]">
                        {connectionState === "demo"
                          ? "Demo mode active. Sign in with Firebase for live cross-user updates."
                          : "Listening for real-time updates on your account."}
                      </p>
                    ) : (
                      <ul className="mt-2 max-h-72 space-y-2 overflow-y-auto text-xs">
                        {notifications.slice(0, 12).map((n) => (
                          <li
                            key={n.id}
                            className={`rounded-xl border p-2.5 ${
                              n.read
                                ? "border-[#ECE7DA] bg-[#FAF8F3]"
                                : "border-[#1B5E20]/30 bg-[#F7FAF7]"
                            }`}
                          >
                            <Link
                              href={n.href}
                              onClick={() => setNotifOpen(false)}
                              className="block"
                            >
                              <p className="font-bold text-[#153F18]">{n.title}</p>
                              <p className="mt-0.5 text-[#4B574B]">{n.message}</p>
                              <p className="mt-1 text-[10px] text-[#6B756B]">
                                {new Date(n.timestamp).toLocaleTimeString("en-IN", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </p>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <Link
                href="/account"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#D8D3C4] bg-white px-3 text-xs sm:text-sm font-semibold text-[#153F18] hover:bg-[#EBF3EB]"
              >
                <UserCog className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
                <span className="hidden sm:inline">{t.nav.account}</span>
              </Link>

              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#1B5E20]/30 bg-[#EBF3EB] px-3 text-xs sm:text-sm font-semibold text-[#153F18] hover:bg-[#DCECD9]"
              >
                <ShieldCheck className="h-4 w-4 text-[#1B5E20]" aria-hidden="true" />
                <span>
                  {actor ? t.roles[actor.role] : t.roles.farmer}
                </span>
              </button>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 pb-24 lg:pb-10"
        >
          {children}
        </main>
      </div>

      {/* Mobile Sticky Bottom Quick Bar */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="fixed bottom-0 inset-x-0 z-40 flex items-center justify-around border-t border-[#E4DFD0] bg-white py-1.5 lg:hidden"
      >
        {navItems.slice(0, 5).map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[44px] flex-col items-center justify-center px-2 text-[11px] font-semibold ${
                active ? "text-[#1B5E20]" : "text-[#4B574B]"
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="max-w-[64px] truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <AuthRoleModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
