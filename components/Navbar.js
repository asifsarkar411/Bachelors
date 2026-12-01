"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useMonth } from "@/context/MonthContext";
import { getMonthName } from "@/lib/utils";

const baseNavLinks = [
  { href: "/", label: "Dashboard", shortLabel: "Home", icon: "🏠" },
  { href: "/meals", label: "Meal Count", shortLabel: "Meals", icon: "🍽️" },
  { href: "/bajar", label: "Bajar List", shortLabel: "Bajar", icon: "🛒" },
  { href: "/summary", label: "Summary", shortLabel: "Summary", icon: "📊" },
  { href: "/flat-expenses", label: "Flat Expenses", shortLabel: "Bills", icon: "🏢" },
  { href: "/admin", label: "Admin Panel", shortLabel: "Admin", icon: "⚙️", adminLink: true },
];

export default function Navbar() {
  const pathname = usePathname();
  const { user, isLoggedIn, isSuperAdmin, canAccessAdminPanel, logout, openLoginModal } =
    useAuth();
  const {
    selectedMonth,
    setSelectedMonth,
    prevMonth,
    nextMonth,
    resetToCurrentMonth,
    isCurrentMonth,
  } = useMonth();

  const visibleNavLinks = baseNavLinks.filter((link) => {
    if (!link.adminLink) return true;
    if (!isLoggedIn) return true;
    return canAccessAdminPanel;
  });

  function closeDrawer() {
    const drawer = document.getElementById("mobile-drawer");
    if (drawer) drawer.checked = false;
  }

  return (
    <>
      {/* Desktop & Mobile Top App Bar */}
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-emerald-100 shadow-sm">
        <div className="max-w-[1200px] mx-auto px-3 sm:px-4">
          <div className="flex items-center justify-between h-14 sm:h-16 gap-2">
            {/* Left: App Brand */}
            <Link href="/" className="flex items-center gap-2.5 group shrink-0">
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-green-500 text-white flex items-center justify-center text-lg shadow-sm shadow-emerald-600/20 group-hover:scale-105 transition-transform">
                🍛
              </span>
              <div>
                <span className="font-extrabold text-sm sm:text-base gradient-text tracking-tight block leading-tight">
                  Bachelor Flat
                </span>
                <span className="text-[10px] text-emerald-700/70 block sm:hidden font-semibold">
                  {getMonthName(selectedMonth)}
                </span>
              </div>
            </Link>

            {/* Middle: Month Quick Navigator (Desktop) */}
            <div className="hidden md:flex items-center gap-1 px-2 py-1 rounded-xl bg-emerald-50/90 border border-emerald-200">
              <button
                onClick={prevMonth}
                className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white text-emerald-700 font-bold transition"
                title="Previous Month"
              >
                ‹
              </button>

              <div className="flex items-center gap-1.5 px-1.5">
                <span className="text-xs font-bold text-emerald-800 whitespace-nowrap">
                  📅 {getMonthName(selectedMonth)}
                </span>
                {!isCurrentMonth && (
                  <span className="badge badge-xs bg-amber-100 text-amber-800 border-amber-300 text-[10px]">
                    Archive
                  </span>
                )}
              </div>

              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-5 h-5 opacity-0 absolute pointer-events-none"
                id="desktop-month-picker"
              />

              <label
                htmlFor="desktop-month-picker"
                className="btn btn-ghost btn-xs px-1 text-emerald-700 hover:bg-white cursor-pointer"
                title="Select Specific Month"
              >
                🗓️
              </label>

              <button
                onClick={nextMonth}
                className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white text-emerald-700 font-bold transition"
                title="Next Month"
              >
                ›
              </button>

              {!isCurrentMonth && (
                <button
                  onClick={resetToCurrentMonth}
                  className="btn btn-ghost btn-xs text-[10px] text-emerald-700 hover:bg-white px-1.5 ml-0.5 font-semibold"
                  title="Reset to Current Month"
                >
                  Today
                </button>
              )}
            </div>

            {/* Desktop Navigation Links */}
            <div className="hidden xl:flex items-center gap-1">
              {visibleNavLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 flex items-center gap-1.5 ${
                      isActive
                        ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                        : "text-slate-600 hover:text-emerald-700 hover:bg-emerald-50"
                    }`}
                  >
                    <span>{link.icon}</span>
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </div>

            {/* Right: User Auth Info & Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {isLoggedIn ? (
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {/* Role Badge */}
                  <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs">
                    {isSuperAdmin ? (
                      <span className="flex items-center gap-1 text-amber-700 font-semibold text-[11px]">
                        <span>👑</span> Super Admin
                      </span>
                    ) : user?.role === "admin" ? (
                      <span className="flex items-center gap-1 text-emerald-700 font-semibold text-[11px]">
                        <span>⭐</span> Admin
                      </span>
                    ) : user?.role === "sub_manager" ? (
                      <span className="flex items-center gap-1 text-teal-700 font-semibold text-[11px]">
                        <span>⭐</span> Manager
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-green-700 font-semibold text-[11px]">
                        <span>👤</span> Member
                      </span>
                    )}
                    <span className="text-emerald-800/70 text-[11px] font-mono border-l border-emerald-200 pl-1.5">
                      @{user?.username}
                    </span>
                  </div>

                  {/* Logout Button */}
                  <button
                    onClick={logout}
                    className="btn btn-ghost btn-xs sm:btn-sm text-xs text-rose-600 hover:bg-rose-50 border border-rose-200 px-2 sm:px-2.5 rounded-xl"
                    title="Logout"
                  >
                    <span className="hidden sm:inline">Sign Out</span>
                    <span className="sm:hidden">🚪</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    onClick={() => openLoginModal("signin")}
                    className="btn btn-ghost btn-xs sm:btn-sm text-xs font-semibold px-2.5 text-emerald-800 hover:bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-1"
                  >
                    <span>🔐</span>
                    <span>Sign In</span>
                  </button>

                  <button
                    onClick={() => openLoginModal("signup")}
                    className="btn btn-xs sm:btn-sm text-xs font-semibold px-2.5 sm:px-3 bg-emerald-600 hover:bg-emerald-700 text-white border-0 rounded-xl shadow-sm shadow-emerald-600/20 flex items-center gap-1"
                  >
                    <span>✍️</span>
                    <span className="hidden sm:inline">Join Flat</span>
                    <span className="sm:hidden">Join</span>
                  </button>
                </div>
              )}

              {/* Mobile Drawer Hamburger */}
              <div className="xl:hidden ml-0.5">
                <label
                  htmlFor="mobile-drawer"
                  className="btn btn-ghost btn-sm btn-circle text-emerald-800 hover:bg-emerald-50"
                  aria-label="Toggle navigation menu"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    className="w-5 h-5 stroke-current"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  </svg>
                </label>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer Menu */}
      <input id="mobile-drawer" type="checkbox" className="hidden peer" />
      <div className="fixed inset-0 z-[100] hidden peer-checked:flex xl:hidden">
        <label
          htmlFor="mobile-drawer"
          className="absolute inset-0 bg-emerald-950/35 backdrop-blur-xs"
        />

        <div className="relative w-80 max-w-[85vw] bg-white h-full overflow-y-auto animate-slide-in-left shadow-2xl border-r border-emerald-100 flex flex-col justify-between">
          <div>
            {/* Drawer Header */}
            <div className="p-4 border-b border-emerald-100 bg-emerald-50/70">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-lg">
                    🍛
                  </span>
                  <div>
                    <span className="font-extrabold text-base gradient-text">
                      Bachelor Flat
                    </span>
                    <p className="text-[10px] text-emerald-700/70 font-medium">
                      Meal Management App
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="btn btn-ghost btn-sm btn-circle text-slate-500 hover:bg-emerald-100"
                >
                  ✕
                </button>
              </div>

              {/* Mobile Month Switcher */}
              <div className="mt-3 p-2.5 rounded-xl bg-white border border-emerald-200">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold text-emerald-800 flex items-center gap-1">
                    <span>📅</span> Active Month:
                  </span>
                  {!isCurrentMonth && (
                    <button
                      onClick={resetToCurrentMonth}
                      className="text-[10px] text-emerald-600 font-semibold hover:underline"
                    >
                      Current Month
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={prevMonth}
                    className="btn btn-ghost btn-xs text-emerald-700 px-2"
                  >
                    ‹
                  </button>
                  <input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="input input-bordered input-xs flex-1 bg-emerald-50/50 border-emerald-200 text-xs text-center font-bold text-emerald-800"
                  />
                  <button
                    onClick={nextMonth}
                    className="btn btn-ghost btn-xs text-emerald-700 px-2"
                  >
                    ›
                  </button>
                </div>
              </div>

              {/* Mobile Auth Status Banner */}
              <div className="mt-3 p-2.5 rounded-xl bg-white border border-emerald-200">
                {isLoggedIn ? (
                  <div className="flex items-center justify-between">
                    <div className="min-w-0 pr-2">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {user?.name || user?.username}
                      </p>
                      <p className="text-[11px] font-semibold flex items-center gap-1 mt-0.5">
                        {isSuperAdmin ? (
                          <span className="text-amber-700">👑 Super Admin</span>
                        ) : user?.role === "admin" ? (
                          <span className="text-emerald-700">⭐ Admin</span>
                        ) : user?.role === "sub_manager" ? (
                          <span className="text-teal-700">⭐ Manager</span>
                        ) : (
                          <span className="text-green-700">👤 Flat Member</span>
                        )}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        closeDrawer();
                        logout();
                      }}
                      className="btn btn-ghost btn-xs text-rose-600 hover:bg-rose-50 border border-rose-200"
                    >
                      Logout
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="mb-2">
                      <p className="text-xs text-slate-800 font-bold">
                        Bachelor Flat Member
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Sign in or request flat access
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          closeDrawer();
                          openLoginModal("signin");
                        }}
                        className="btn btn-ghost btn-xs flex-1 border border-emerald-200 text-emerald-800"
                      >
                        🔐 Sign In
                      </button>
                      <button
                        onClick={() => {
                          closeDrawer();
                          openLoginModal("signup");
                        }}
                        className="btn btn-xs flex-1 bg-emerald-600 hover:bg-emerald-700 text-white border-0"
                      >
                        ✍️ Join Flat
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Navigation Links */}
            <div className="p-3 flex flex-col gap-1">
              {visibleNavLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={closeDrawer}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                      isActive
                        ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                        : "text-slate-700 hover:text-emerald-700 hover:bg-emerald-50"
                    }`}
                  >
                    <span className="text-lg">{link.icon}</span>
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="p-4 border-t border-emerald-100 bg-emerald-50/40 text-center">
            <p className="text-[10px] text-slate-400 uppercase tracking-wider">
              Developed by
            </p>
            <p className="text-xs font-bold gradient-text mt-0.5">
              SM FERDOUS AHMMED (ASIF)
            </p>
          </div>
        </div>
      </div>

      {/* Native-Style Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 backdrop-blur-md border-t border-emerald-100 px-1.5 py-1.5 flex items-center justify-around shadow-[0_-4px_20px_rgba(16,185,129,0.08)]"
      >
        {visibleNavLinks.slice(0, 5).map((link) => {
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-2xl text-[10px] font-medium transition-all ${
                isActive
                  ? "text-emerald-700 bg-emerald-50 font-bold shadow-xs"
                  : "text-slate-500 hover:text-emerald-700"
              }`}
            >
              <span className="text-base leading-none mb-0.5">{link.icon}</span>
              <span>{link.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
