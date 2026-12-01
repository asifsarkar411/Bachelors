"use client";
import { useState, useMemo } from "react";
import Link from "next/link";
import useSWR from "swr";
import StatsCard from "@/components/StatsCard";
import AddMemberModal from "@/components/AddMemberModal";
import LoadingSpinner from "@/components/LoadingSpinner";
import { getMonthName, formatCurrency } from "@/lib/utils";
import { useMonth } from "@/context/MonthContext";
import { useAuth } from "@/context/AuthContext";
import { fetcher, swrConfig } from "@/lib/fetcher";

const quickLinks = [
  {
    href: "/meals",
    icon: "🍽️",
    title: "Meal Count",
    desc: "Track daily meals",
    color: "from-emerald-50/90 via-green-50/40 to-white border-emerald-200/80",
    iconBg: "from-emerald-500 to-teal-500 shadow-emerald-500/25",
  },
  {
    href: "/bajar",
    icon: "🛒",
    title: "Bajar List",
    desc: "Market expenses",
    color: "from-sky-50/90 via-cyan-50/40 to-white border-sky-200/80",
    iconBg: "from-sky-500 to-cyan-500 shadow-sky-500/25",
  },
  {
    href: "/summary",
    icon: "📊",
    title: "Summary",
    desc: "Meal rate & costs",
    color: "from-violet-50/90 via-purple-50/40 to-white border-violet-200/80",
    iconBg: "from-violet-500 to-purple-600 shadow-violet-500/25",
  },
  {
    href: "/flat-expenses",
    icon: "🏢",
    title: "Flat Expenses",
    desc: "Rent, bills & utilities",
    color: "from-amber-50/90 via-orange-50/40 to-white border-amber-200/80",
    iconBg: "from-amber-500 to-orange-500 shadow-amber-500/25",
  },
  {
    href: "/admin",
    icon: "⚙️",
    title: "Admin Panel",
    desc: "Manage & assign roles",
    color: "from-teal-50/90 via-emerald-50/40 to-white border-teal-200/80",
    iconBg: "from-teal-600 to-emerald-600 shadow-teal-500/25",
    adminLink: true,
  },
];

export default function Dashboard() {
  const { isLoggedIn, canManageMembers, canAccessAdminPanel, openLoginModal, getAuthHeaders, refreshSession } =
    useAuth();
  const {
    selectedMonth,
    setSelectedMonth,
    prevMonth,
    nextMonth,
    resetToCurrentMonth,
    isCurrentMonth,
    historyList,
    refreshHistory,
  } = useMonth();

  const {
    data: membersData,
    isLoading: membersLoading,
    mutate: mutateMembers,
  } = useSWR("/api/members", fetcher, swrConfig);

  const {
    data: summaryData,
    isLoading: summaryLoading,
    mutate: mutateSummary,
  } = useSWR(`/api/summary?month=${selectedMonth}`, fetcher, swrConfig);

  const { data: flatExpData } = useSWR(
    `/api/flat-expenses?month=${selectedMonth}`,
    fetcher,
    swrConfig
  );

  const members = useMemo(
    () => (Array.isArray(membersData) ? membersData : []),
    [membersData]
  );
  const summary = summaryData && !summaryData.error ? summaryData : null;

  const totalFlatBills = useMemo(() => {
    if (!Array.isArray(flatExpData)) return 0;
    return flatExpData.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  }, [flatExpData]);

  const visibleQuickLinks = useMemo(
    () =>
      quickLinks.filter((link) => {
        if (!link.adminLink) return true;
        if (!isLoggedIn) return true;
        return canAccessAdminPanel;
      }),
    [isLoggedIn, canAccessAdminPanel]
  );

  const [showAddMember, setShowAddMember] = useState(false);

  async function handleAddMember(data) {
    const res = await fetch("/api/members", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      await Promise.all([mutateMembers(), mutateSummary()]);
      refreshHistory();
    } else if (res.status === 401 || res.status === 403) {
      refreshSession();
    }
  }

  if ((membersLoading && !membersData) || (summaryLoading && !summaryData)) {
    return <LoadingSpinner text="Loading dashboard..." />;
  }

  return (
    <div className="page-container">
      {/* Header with Integrated Month Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6 animate-fade-in-up">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold gradient-text">Dashboard</h1>
            {!isCurrentMonth && (
              <span className="badge badge-sm bg-amber-100 text-amber-800 border-amber-300">
                Viewing Archive
              </span>
            )}
          </div>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            {getMonthName(selectedMonth)} — {members.length} Flat Members
          </p>
        </div>

        {/* Month Shift Controls */}
        <div className="flex flex-wrap items-center justify-between sm:justify-start gap-1.5 sm:gap-2 bg-white p-1.5 rounded-2xl border border-emerald-200 shadow-sm w-full md:w-auto">
          <button
            onClick={prevMonth}
            className="btn btn-ghost btn-xs text-emerald-700 hover:bg-emerald-50 px-2 h-8"
            title="Previous Month"
          >
            <span>◀</span>
            <span className="hidden sm:inline">Prev Month</span>
          </button>

          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="input input-bordered input-xs bg-emerald-50/50 border-emerald-200 text-xs font-bold text-emerald-800 text-center h-8 flex-1 sm:flex-none min-w-[125px]"
          />

          <button
            onClick={nextMonth}
            className="btn btn-ghost btn-xs text-emerald-700 hover:bg-emerald-50 px-2 h-8"
            title="Next Month"
          >
            <span className="hidden sm:inline">Next Month</span>
            <span>▶</span>
          </button>

          {!isCurrentMonth && (
            <button
              onClick={resetToCurrentMonth}
              className="btn btn-app-primary btn-xs text-[11px] h-8 px-2.5 w-full sm:w-auto rounded-xl"
            >
              Current Month
            </button>
          )}
        </div>
      </div>

      {/* Stats Grid for the Selected Month */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8 stagger-children">
        <StatsCard
          icon="👥"
          label="Members"
          value={members.length}
          sub="Active members"
          color="sky"
        />
        <StatsCard
          icon="🍽️"
          label="Total Meals"
          value={summary?.grandTotalMeals || 0}
          sub={getMonthName(selectedMonth)}
          color="purple"
        />
        <StatsCard
          icon="💸"
          label="Total Cost"
          value={formatCurrency(summary?.totalCost || 0)}
          sub="Bajar expenses"
          color="amber"
        />
        <StatsCard
          icon="📈"
          label="Meal Rate"
          value={formatCurrency(summary?.mealRate || 0)}
          sub="Per meal cost"
          color="green"
        />
      </div>

      {/* Members Section + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Members List */}
        <div className="lg:col-span-1 glass-card p-5 animate-fade-in-up">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-emerald-100">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm sm:text-base">
              <span>👥</span> Flat Members ({members.length})
            </h2>
            <button
              onClick={() => {
                if (!canManageMembers) {
                  openLoginModal();
                } else {
                  setShowAddMember(true);
                }
              }}
              className="btn btn-app-primary btn-xs gap-1 font-semibold rounded-lg"
            >
              <span>+</span> Add
            </button>
          </div>

          {members.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-8">
              No members added yet. Click &quot;+ Add&quot; to begin.
            </p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {members.map((m) => (
                <div
                  key={m._id}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-emerald-50/50 hover:bg-emerald-50 transition-all border border-emerald-100"
                >
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-green-500 flex items-center justify-center text-xs font-bold text-white shrink-0">
                    {m.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                      {m.name}
                    </p>
                    {m.phone && (
                      <p className="text-[11px] text-slate-500">{m.phone}</p>
                    )}
                  </div>
                  <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Navigation */}
        <div className="lg:col-span-2">
          <h2 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-sm sm:text-base">
            <span>🚀</span> Quick Actions
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3 stagger-children">
            {visibleQuickLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`glass-card p-3.5 sm:p-4 bg-gradient-to-br ${link.color} border group block transition-all hover:scale-[1.02] active:scale-[0.98]`}
              >
                <span
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-br ${link.iconBg} shadow-md flex items-center justify-center text-lg sm:text-xl text-white mb-2.5 group-hover:scale-110 transition-transform duration-200`}
                >
                  {link.icon}
                </span>
                <h3 className="font-bold text-slate-900 text-xs sm:text-sm mb-0.5">
                  {link.title}
                </h3>
                <p className="text-[11px] text-slate-500">{link.desc}</p>
              </Link>
            ))}
          </div>

          {/* Flat Bills Quick Snapshot */}
          <div className="mt-3 glass-card p-3.5 sm:p-4 border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-green-50 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="text-xl">🏢</span>
              <div>
                <p className="text-xs font-bold text-slate-900">
                  {getMonthName(selectedMonth)} Flat Bills
                </p>
                <p className="text-[11px] text-slate-500">
                  Per person share:{" "}
                  <span className="text-emerald-700 font-bold">
                    {formatCurrency(members.length > 0 ? totalFlatBills / members.length : 0)}
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-base sm:text-lg font-extrabold text-emerald-700">
                {formatCurrency(totalFlatBills)}
              </span>
              <Link href="/flat-expenses" className="btn btn-xs btn-app-primary rounded-lg">
                Manage →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Selected Month Meal Breakdown & Settlement Highlights */}
      {summary && summary.members && summary.members.length > 0 && (
        <div className="glass-card p-5 mb-8 animate-fade-in-up border-emerald-200">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-emerald-100">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm sm:text-base">
              <span>📊</span> {getMonthName(selectedMonth)} Overview &amp; Settlement
            </h2>
            <Link
              href="/summary"
              className="text-xs text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
            >
              View Full Return &amp; Due Records →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-2">
            <div className="bg-emerald-50/60 rounded-xl p-3 text-center border border-emerald-100">
              <p className="text-[11px] text-slate-500 mb-1">Total Bajar</p>
              <p className="text-base sm:text-lg font-bold text-emerald-700">
                {formatCurrency(summary.totalCost)}
              </p>
            </div>
            <div className="bg-emerald-50/60 rounded-xl p-3 text-center border border-emerald-100">
              <p className="text-[11px] text-slate-500 mb-1">Total Meals</p>
              <p className="text-base sm:text-lg font-bold text-teal-700">
                {summary.grandTotalMeals}
              </p>
            </div>
            <div className="bg-emerald-50/60 rounded-xl p-3 text-center border border-emerald-100">
              <p className="text-[11px] text-slate-500 mb-1">Meal Rate</p>
              <p className="text-base sm:text-lg font-bold text-green-700">
                {formatCurrency(summary.mealRate)}
              </p>
            </div>
            <div className="bg-green-50 rounded-xl p-3 text-center border border-green-200">
              <p className="text-[11px] text-green-800 font-semibold mb-1">🟢 Total Return</p>
              <p className="text-base sm:text-lg font-bold text-green-700">
                +{formatCurrency(summary.totalReturn || 0)}
              </p>
            </div>
            <div className="bg-rose-50 rounded-xl p-3 text-center border border-rose-200 col-span-2 sm:col-span-1">
              <p className="text-[11px] text-rose-800 font-semibold mb-1">🔴 Total Due</p>
              <p className="text-base sm:text-lg font-bold text-rose-600">
                -{formatCurrency(summary.totalDue || 0)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MONTH-WISE HISTORY & ARCHIVES SECTION */}
      <div className="glass-card p-5 animate-fade-in-up border-emerald-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-emerald-100">
          <div className="flex items-center gap-2">
            <span className="text-2xl">📅</span>
            <div>
              <h2 className="font-bold text-slate-900 text-base">
                Month-Wise History &amp; Records
              </h2>
              <p className="text-xs text-slate-500">
                Every month automatically resets — previous history is stored safely below
              </p>
            </div>
          </div>
          <button
            onClick={refreshHistory}
            className="btn btn-ghost btn-xs text-emerald-700 border border-emerald-200 hover:bg-emerald-50 self-start sm:self-auto"
          >
            🔄 Refresh Archive
          </button>
        </div>

        {historyList.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">
            No past month records found.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {historyList.map((item) => {
              const isSelected = item.month === selectedMonth;
              return (
                <div
                  key={item.month}
                  className={`p-4 rounded-2xl transition-all border ${
                    isSelected
                      ? "bg-emerald-50 border-emerald-400 shadow-sm"
                      : "bg-slate-50/70 border-emerald-100 hover:border-emerald-300"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-sm text-slate-900">
                      {item.monthName}
                    </span>
                    {item.isCurrent ? (
                      <span className="badge badge-xs bg-emerald-100 text-emerald-800 border-emerald-300">
                        Current
                      </span>
                    ) : (
                      <span className="badge badge-xs bg-slate-100 text-slate-600 border-slate-200">
                        Archive
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 text-xs mb-3">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total Bajar:</span>
                      <span className="text-emerald-700 font-semibold">
                        {formatCurrency(item.totalBajar)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total Meals:</span>
                      <span className="text-teal-700 font-semibold">
                        {item.totalMeals}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Meal Rate:</span>
                      <span className="text-green-700 font-semibold">
                        {formatCurrency(item.mealRate)}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedMonth(item.month)}
                    className={`btn btn-xs w-full rounded-xl ${
                      isSelected
                        ? "btn-app-primary"
                        : "btn-ghost border border-emerald-200 text-emerald-800 hover:bg-emerald-50"
                    }`}
                  >
                    {isSelected ? "✓ Currently Viewing" : "📂 View Month History"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Member Modal */}
      <AddMemberModal
        isOpen={showAddMember}
        onClose={() => setShowAddMember(false)}
        onAdd={handleAddMember}
      />
    </div>
  );
}
