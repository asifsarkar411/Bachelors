"use client";
import useSWR from "swr";
import LoadingSpinner from "@/components/LoadingSpinner";
import StatsCard from "@/components/StatsCard";
import { getMonthName, formatCurrency } from "@/lib/utils";
import { useMonth } from "@/context/MonthContext";
import { fetcher, swrConfig } from "@/lib/fetcher";

export default function SummaryPage() {
  const { selectedMonth, setSelectedMonth } = useMonth();
  const { data: summaryData, isLoading } = useSWR(
    `/api/summary?month=${selectedMonth}`,
    fetcher,
    swrConfig
  );

  const summary = summaryData && !summaryData.error ? summaryData : null;

  if (isLoading && !summaryData) {
    return <LoadingSpinner text="Calculating monthly summary & settlement records..." />;
  }
  if (!summary)
    return (
      <div className="page-container text-center text-slate-500 py-20">
        No summary data available for {getMonthName(selectedMonth)}.
      </div>
    );

  const membersWithReturn = summary.members?.filter((m) => m.returnAmount > 0) || [];
  const membersWithDue = summary.members?.filter((m) => m.dueAmount > 0) || [];
  const settledMembers = summary.members?.filter((m) => m.balance === 0) || [];

  return (
    <div className="page-container pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6 animate-fade-in-up">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold gradient-text">
            📊 Meal &amp; Cost Summary
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {getMonthName(selectedMonth)} — Meal rate, return refunds &amp; due balance records
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="input input-bordered input-sm bg-white border-emerald-200 text-xs sm:text-sm font-bold text-emerald-800 flex-1 sm:flex-none"
          />
        </div>
      </div>

      {/* Key Stats (5 Cards Grid) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 mb-6 stagger-children">
        <StatsCard
          icon="💸"
          label="Total Cost"
          value={formatCurrency(summary.totalCost)}
          sub="All bajar expenses"
          color="green"
        />
        <StatsCard
          icon="🍽️"
          label="Total Meals"
          value={`${summary.grandTotalMeals} meals`}
          sub="All members combined"
          color="purple"
        />
        <StatsCard
          icon="📈"
          label="Meal Rate"
          value={formatCurrency(summary.mealRate)}
          sub="Per meal cost"
          color="sky"
        />
        <StatsCard
          icon="🟢"
          label="Will Return"
          value={formatCurrency(summary.totalReturn || 0)}
          sub={`${membersWithReturn.length} member(s) get refund`}
          color="green"
        />
        <StatsCard
          icon="🔴"
          label="Have To Give"
          value={formatCurrency(summary.totalDue || 0)}
          sub={`${membersWithDue.length} member(s) have due`}
          color="red"
        />
      </div>

      {/* Meal Rate Breakdown formula */}
      <div className="glass-card p-4 sm:p-5 mb-6 text-center animate-fade-in-up bg-gradient-to-r from-emerald-50 via-white to-green-50 border-emerald-200">
        <p className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold mb-2">
          Meal Rate Calculation Formula
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-slate-700 text-sm sm:text-base">
          <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-emerald-200">
            <span className="text-xs text-slate-500">Total Bajar:</span>
            <span className="text-emerald-700 font-bold">{formatCurrency(summary.totalCost)}</span>
          </div>
          <span className="text-slate-400 font-bold text-lg">÷</span>
          <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-teal-200">
            <span className="text-xs text-slate-500">Total Meals:</span>
            <span className="text-teal-700 font-bold">{summary.grandTotalMeals} meals</span>
          </div>
          <span className="text-slate-400 font-bold text-lg">=</span>
          <div className="flex items-center gap-1.5 bg-emerald-600 text-white px-3.5 py-1.5 rounded-xl shadow-sm shadow-emerald-600/20">
            <span className="text-xs text-emerald-100">Meal Rate:</span>
            <span className="font-extrabold text-lg sm:text-xl">
              {formatCurrency(summary.mealRate)}
            </span>
            <span className="text-emerald-100 text-xs">/ meal</span>
          </div>
        </div>
      </div>

      {/* ================= SETTLEMENT RECORD SECTION (RETURN VS DUE) ================= */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <span>⚖️</span> Final Settlement &amp; Balance Records (হিসাব-নিকাশ ও লেনদেন)
          </h2>
          <span className="text-xs text-slate-500 hidden sm:inline-block">
            {getMonthName(selectedMonth)}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* SECTION 1: WILL GET RETURN */}
          <div className="glass-card p-4 sm:p-5 border-emerald-200 bg-gradient-to-br from-emerald-50/70 via-white to-white">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-emerald-100">
              <div className="flex items-center gap-2">
                <span className="text-xl">🟢</span>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-emerald-800">
                    Will Get Return (টাকা ফেরত পাবে)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Spent more on Bajar than their meal cost
                  </p>
                </div>
              </div>
              <span className="badge badge-sm bg-emerald-100 text-emerald-800 border-emerald-300 font-bold text-xs">
                Total: {formatCurrency(summary.totalReturn || 0)}
              </span>
            </div>

            {membersWithReturn.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                No members are due a return for this month.
              </p>
            ) : (
              <div className="space-y-2.5">
                {membersWithReturn.map((m) => (
                  <div
                    key={m.memberId}
                    className="p-3 rounded-xl bg-white border border-emerald-100 hover:border-emerald-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-green-500 flex items-center justify-center text-xs font-bold text-white shrink-0">
                        {m.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-bold text-slate-900">
                          {m.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Bajar: <span className="text-emerald-700 font-semibold">{formatCurrency(m.totalBajar)}</span> | Meal Cost: <span className="text-slate-700 font-semibold">{formatCurrency(m.mealCost)}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between self-end sm:self-auto bg-emerald-50 sm:bg-transparent px-2.5 py-1 sm:p-0 rounded-lg w-full sm:w-auto">
                      <span className="text-[10px] uppercase tracking-wider text-emerald-700 font-semibold sm:hidden">
                        Refund:
                      </span>
                      <span className="text-sm sm:text-base font-extrabold text-emerald-700">
                        +{formatCurrency(m.returnAmount)}
                      </span>
                      <span className="text-[10px] text-emerald-600 hidden sm:inline-block">
                        Flat will refund
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SECTION 2: HAVE TO GIVE / DUE */}
          <div className="glass-card p-4 sm:p-5 border-rose-200 bg-gradient-to-br from-rose-50/70 via-white to-white">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-rose-100">
              <div className="flex items-center gap-2">
                <span className="text-xl">🔴</span>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-rose-800">
                    Have To Give (টাকা দিতে হবে)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Meal cost is greater than what they spent on Bajar
                  </p>
                </div>
              </div>
              <span className="badge badge-sm bg-rose-100 text-rose-800 border-rose-300 font-bold text-xs">
                Total: {formatCurrency(summary.totalDue || 0)}
              </span>
            </div>

            {membersWithDue.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                All members have cleared their meal cost! No dues recorded.
              </p>
            ) : (
              <div className="space-y-2.5">
                {membersWithDue.map((m) => (
                  <div
                    key={m.memberId}
                    className="p-3 rounded-xl bg-white border border-rose-100 hover:border-rose-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
                        {m.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-bold text-slate-900">
                          {m.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Meal Cost: <span className="text-slate-700 font-semibold">{formatCurrency(m.mealCost)}</span> | Bajar: <span className="text-emerald-700 font-semibold">{formatCurrency(m.totalBajar)}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between self-end sm:self-auto bg-rose-50 sm:bg-transparent px-2.5 py-1 sm:p-0 rounded-lg w-full sm:w-auto">
                      <span className="text-[10px] uppercase tracking-wider text-rose-700 font-semibold sm:hidden">
                        Due:
                      </span>
                      <span className="text-sm sm:text-base font-extrabold text-rose-600">
                        -{formatCurrency(m.dueAmount)}
                      </span>
                      <span className="text-[10px] text-rose-600 hidden sm:inline-block">
                        Needs to pay flat
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Settled Members notice if any */}
        {settledMembers.length > 0 && (
          <div className="mt-3 p-3 rounded-xl bg-white border border-emerald-100 text-xs text-slate-600 flex items-center gap-2">
            <span>⚪</span>
            <span>
              <strong className="text-slate-800">Fully Settled (৳0):</strong>{" "}
              {settledMembers.map((m) => m.name).join(", ")}
            </span>
          </div>
        )}
      </div>

      {/* Per-Person Detailed Breakdown Table */}
      <div className="glass-card overflow-hidden mb-8 animate-fade-in-up border-emerald-200">
        <div className="p-4 border-b border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm sm:text-base">
              <span>👥</span> Complete Member Calculation &amp; Balance Table
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Meal Rate: <span className="text-emerald-700 font-semibold">{formatCurrency(summary.mealRate)}</span> per meal
            </p>
          </div>
          <span className="text-xs text-slate-500">
            Balance = Bajar Spent − Meal Cost
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="min-w-[130px]">Member</th>
                <th className="text-center min-w-[90px]">Total Meals</th>
                <th className="text-right min-w-[100px]">Meal Cost</th>
                <th className="text-right min-w-[100px]">Bajar Spent</th>
                <th className="text-right min-w-[110px]">Net Balance</th>
                <th className="text-center min-w-[130px]">Settlement Status</th>
              </tr>
            </thead>
            <tbody>
              {summary.members?.map((m) => {
                const isReturn = m.returnAmount > 0;
                const isDue = m.dueAmount > 0;

                return (
                  <tr key={m.memberId}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 ${
                            isReturn
                              ? "bg-emerald-600"
                              : isDue
                              ? "bg-rose-500"
                              : "bg-slate-400"
                          }`}
                        >
                          {m.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-bold text-slate-900 text-xs sm:text-sm">
                          {m.name}
                        </span>
                      </div>
                    </td>
                    <td className="text-center text-teal-700 font-bold text-xs sm:text-sm">
                      {m.totalMeals}
                    </td>
                    <td className="text-right text-slate-700 font-semibold text-xs sm:text-sm">
                      {formatCurrency(m.mealCost)}
                    </td>
                    <td className="text-right text-emerald-700 font-semibold text-xs sm:text-sm">
                      {formatCurrency(m.totalBajar)}
                    </td>
                    <td className="text-right font-extrabold text-xs sm:text-sm">
                      {isReturn ? (
                        <span className="text-emerald-700">+{formatCurrency(m.returnAmount)}</span>
                      ) : isDue ? (
                        <span className="text-rose-600">-{formatCurrency(m.dueAmount)}</span>
                      ) : (
                        <span className="text-slate-400">৳0</span>
                      )}
                    </td>
                    <td className="text-center">
                      {isReturn ? (
                        <span className="badge badge-sm bg-emerald-100 text-emerald-800 border-emerald-300 font-bold text-[11px]">
                          🟢 Return: {formatCurrency(m.returnAmount)}
                        </span>
                      ) : isDue ? (
                        <span className="badge badge-sm bg-rose-100 text-rose-800 border-rose-300 font-bold text-[11px]">
                          🔴 Give: {formatCurrency(m.dueAmount)}
                        </span>
                      ) : (
                        <span className="badge badge-sm bg-slate-100 text-slate-600 border-slate-300 text-[11px]">
                          ⚪ Settled (৳0)
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {/* Total Row */}
              <tr className="bg-emerald-600 font-extrabold">
                <td className="!text-white text-xs sm:text-sm">TOTAL SUMMARY</td>
                <td className="text-center !text-white text-xs sm:text-sm">
                  {summary.grandTotalMeals}
                </td>
                <td className="text-right !text-white text-xs sm:text-sm">
                  {formatCurrency(summary.totalCost)}
                </td>
                <td className="text-right !text-white text-xs sm:text-sm">
                  {formatCurrency(summary.totalCost)}
                </td>
                <td className="text-right !text-white text-xs sm:text-sm">
                  ৳0 (Balanced)
                </td>
                <td className="text-center text-xs !text-emerald-100">
                  <span className="font-bold">+{formatCurrency(summary.totalReturn || 0)}</span>
                  {" / "}
                  <span className="font-bold">-{formatCurrency(summary.totalDue || 0)}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Individual Member Cards */}
      {summary.members && summary.members.length > 0 && (
        <div className="animate-fade-in-up">
          <h2 className="font-bold text-slate-900 mb-4 flex items-center gap-2 text-sm sm:text-base">
            <span>🧮</span> Individual Member Balance Cards
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {summary.members.map((m) => {
              const isReturn = m.returnAmount > 0;
              const isDue = m.dueAmount > 0;

              return (
                <div
                  key={m.memberId}
                  className={`glass-card p-4.5 border transition-all ${
                    isReturn
                      ? "border-emerald-200 bg-gradient-to-br from-emerald-50/70 to-white"
                      : isDue
                      ? "border-rose-200 bg-gradient-to-br from-rose-50/70 to-white"
                      : "border-emerald-100 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold text-white shadow-sm ${
                          isReturn
                            ? "bg-emerald-600"
                            : isDue
                            ? "bg-rose-500"
                            : "bg-slate-400"
                        }`}
                      >
                        {m.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 text-sm block">
                          {m.name}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {m.totalMeals} meals × {formatCurrency(summary.mealRate)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100 mb-3">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Meal Cost:</span>
                      <span className="text-slate-800 font-semibold">
                        {formatCurrency(m.mealCost)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Bajar Spent:</span>
                      <span className="text-emerald-700 font-semibold">
                        {formatCurrency(m.totalBajar)}
                      </span>
                    </div>
                  </div>

                  {/* Highlight Settlement Status Box */}
                  <div
                    className={`p-2.5 rounded-xl text-center border font-bold text-xs ${
                      isReturn
                        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                        : isDue
                        ? "bg-rose-50 border-rose-200 text-rose-800"
                        : "bg-slate-50 border-slate-200 text-slate-600"
                    }`}
                  >
                    {isReturn ? (
                      <div>
                        <span className="text-[10px] uppercase tracking-wider block text-emerald-700">
                          🟢 Will Get Return
                        </span>
                        <span className="text-base font-extrabold text-emerald-700">
                          +{formatCurrency(m.returnAmount)}
                        </span>
                      </div>
                    ) : isDue ? (
                      <div>
                        <span className="text-[10px] uppercase tracking-wider block text-rose-700">
                          🔴 Has To Give
                        </span>
                        <span className="text-base font-extrabold text-rose-600">
                          -{formatCurrency(m.dueAmount)}
                        </span>
                      </div>
                    ) : (
                      <div>
                        <span className="text-[10px] uppercase tracking-wider block text-slate-500">
                          ⚪ Settled
                        </span>
                        <span className="text-sm font-bold text-slate-700">
                          ৳0 (No balance)
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
