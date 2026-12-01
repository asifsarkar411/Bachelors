"use client";
import { useState, useMemo } from "react";
import useSWR, { useSWRConfig } from "swr";
import LoadingSpinner from "@/components/LoadingSpinner";
import { getMonthName, getDaysInMonth } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { useMonth } from "@/context/MonthContext";
import { fetcher, swrConfig } from "@/lib/fetcher";

function getLocalTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getLocalWeekday(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "short" });
}

export default function MealsPage() {
  const { mutate: globalMutate } = useSWRConfig();
  const { canManageMeals, openLoginModal, getAuthHeaders, refreshSession } = useAuth();
  const { selectedMonth, setSelectedMonth, refreshHistory } = useMonth();

  const { data: membersData, isLoading: membersLoading } = useSWR(
    "/api/members",
    fetcher,
    swrConfig
  );
  const {
    data: mealsData,
    isLoading: mealsLoading,
    mutate: mutateMeals,
  } = useSWR(`/api/meals?month=${selectedMonth}`, fetcher, swrConfig);

  const members = useMemo(
    () => (Array.isArray(membersData) ? membersData : []),
    [membersData]
  );

  const serverMeals = useMemo(() => {
    const mealsMap = {};
    if (Array.isArray(mealsData)) {
      mealsData.forEach((ml) => {
        mealsMap[`${ml.date}_${ml.memberId}`] = {
          dayMeal: Number(ml.dayMeal) || 0,
          nightMeal: Number(ml.nightMeal) || 0,
        };
      });
    }
    return mealsMap;
  }, [mealsData]);

  const [editedMealsByMonth, setEditedMealsByMonth] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState({ type: "", text: "" });
  const [viewMode, setViewMode] = useState("auto"); // "auto" | "day" | "sheet"

  const todayStr = useMemo(() => getLocalTodayStr(), []);
  const [year, m] = selectedMonth.split("-").map(Number);
  const daysInMonth = getDaysInMonth(year, m);

  const dates = useMemo(
    () =>
      Array.from({ length: daysInMonth }, (_, i) => {
        const day = String(i + 1).padStart(2, "0");
        return `${selectedMonth}-${day}`;
      }),
    [selectedMonth, daysInMonth]
  );

  const [selectedDayOverride, setSelectedDayOverride] = useState(null);
  const activeDate =
    selectedDayOverride && selectedDayOverride.startsWith(selectedMonth)
      ? selectedDayOverride
      : todayStr.startsWith(selectedMonth)
      ? todayStr
      : `${selectedMonth}-01`;
  const setActiveDate = (d) => setSelectedDayOverride(d);

  const editedMeals = useMemo(
    () => editedMealsByMonth[selectedMonth] || {},
    [editedMealsByMonth, selectedMonth]
  );

  const dirtyKeys = useMemo(
    () => new Set(Object.keys(editedMeals)),
    [editedMeals]
  );

  const meals = useMemo(
    () => ({ ...serverMeals, ...editedMeals }),
    [serverMeals, editedMeals]
  );

  function getMeal(date, memberId, type) {
    const key = `${date}_${memberId}`;
    return meals[key]?.[type] ?? 0;
  }

  function setMeal(date, memberId, type, value) {
    if (!canManageMeals) {
      openLoginModal();
      return;
    }
    const parsed = Math.max(0, Math.min(10, Number(value) || 0));
    const key = `${date}_${memberId}`;
    setEditedMealsByMonth((prev) => {
      const monthEdits = prev[selectedMonth] || {};
      const existing = monthEdits[key] || serverMeals[key] || { dayMeal: 0, nightMeal: 0 };
      return {
        ...prev,
        [selectedMonth]: {
          ...monthEdits,
          [key]: {
            ...existing,
            [type]: parsed,
          },
        },
      };
    });
  }

  function stepMeal(date, memberId, type, delta) {
    const current = getMeal(date, memberId, type);
    const nextVal = Math.max(0, Math.min(10, Math.round((current + delta) * 2) / 2));
    setMeal(date, memberId, type, nextVal);
  }

  function getMemberTotal(memberId) {
    let total = 0;
    dates.forEach((date) => {
      total += getMeal(date, memberId, "dayMeal");
      total += getMeal(date, memberId, "nightMeal");
    });
    return Math.round(total * 100) / 100;
  }

  function getDayTotal(date) {
    let total = 0;
    members.forEach((mem) => {
      total += getMeal(date, mem._id, "dayMeal");
      total += getMeal(date, mem._id, "nightMeal");
    });
    return Math.round(total * 100) / 100;
  }

  function getGrandTotal() {
    return (
      Math.round(
        members.reduce((sum, mem) => sum + getMemberTotal(mem._id), 0) * 100
      ) / 100
    );
  }

  async function saveMeals() {
    if (!canManageMeals) {
      openLoginModal();
      return;
    }

    setSaving(true);
    setSaveMsg({ type: "", text: "" });
    try {
      // Collect all dirty cells (including cells edited back to 0!)
      // If nothing is dirty, save all non-zero cells as a full sync
      const keysToSave =
        dirtyKeys.size > 0
          ? Array.from(dirtyKeys)
          : Object.keys(meals).filter(
              (k) => (meals[k]?.dayMeal || 0) > 0 || (meals[k]?.nightMeal || 0) > 0
            );

      const entries = keysToSave.map((key) => {
        const [date, memberId] = key.split("_");
        return {
          date,
          memberId,
          dayMeal: meals[key]?.dayMeal ?? 0,
          nightMeal: meals[key]?.nightMeal ?? 0,
        };
      });

      if (entries.length === 0) {
        setSaveMsg({ type: "info", text: "ℹ️ No changes to save." });
        setTimeout(() => setSaveMsg({ type: "", text: "" }), 2500);
        setSaving(false);
        return;
      }

      const res = await fetch("/api/meals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ entries }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          refreshSession();
        }
        throw new Error(data.error || "Failed to save meals");
      }

      setEditedMealsByMonth((prev) => {
        const next = { ...prev };
        delete next[selectedMonth];
        return next;
      });
      await mutateMeals();
      globalMutate(`/api/summary?month=${selectedMonth}`);
      refreshHistory();
      setSaveMsg({
        type: "success",
        text: `✅ Saved ${entries.length} meal record(s) successfully!`,
      });
      setTimeout(() => setSaveMsg({ type: "", text: "" }), 3500);
    } catch (err) {
      setSaveMsg({ type: "error", text: `❌ ${err.message || "Error saving"}` });
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  function shiftActiveDay(delta) {
    const idx = dates.indexOf(activeDate);
    if (idx === -1) return;
    const nextIdx = Math.max(0, Math.min(dates.length - 1, idx + delta));
    setActiveDate(dates[nextIdx]);
  }

  const isInitialLoading = (membersLoading && !membersData) || (mealsLoading && !mealsData);
  if (isInitialLoading) return <LoadingSpinner text="Loading meal sheet..." />;

  return (
    <div className="page-container">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6 animate-fade-in-up">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold gradient-text">
              🍽️ Meal Count Sheet
            </h1>
            {canManageMeals ? (
              <span className="badge badge-sm bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px]">
                ✍️ Edit Enabled
              </span>
            ) : (
              <span className="badge badge-sm bg-slate-100 text-slate-600 border-slate-300 text-[10px]">
                🔒 View-Only
              </span>
            )}
            {dirtyKeys.size > 0 && (
              <span className="badge badge-sm bg-amber-100 text-amber-800 border-amber-300 text-[10px] animate-pulse">
                ● {dirtyKeys.size} Unsaved
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {getMonthName(selectedMonth)} — Track Day &amp; Night meals per person
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="input input-bordered input-sm bg-white border-emerald-200 text-xs sm:text-sm text-emerald-800 font-semibold flex-1 sm:flex-none"
          />

          {/* View Mode Toggle */}
          <div className="flex items-center rounded-xl bg-emerald-50 border border-emerald-200 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("day")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                viewMode === "day"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-emerald-800 hover:text-emerald-900"
              }`}
            >
              📱 Day
            </button>
            <button
              type="button"
              onClick={() => setViewMode("sheet")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                viewMode === "sheet"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-emerald-800 hover:text-emerald-900"
              }`}
            >
              📋 Sheet
            </button>
          </div>

          {canManageMeals ? (
            <button
              onClick={saveMeals}
              disabled={saving}
              className={`btn btn-app-primary btn-sm gap-1.5 shadow-sm shadow-emerald-600/20 text-xs sm:text-sm flex-1 sm:flex-none font-semibold rounded-xl ${
                dirtyKeys.size > 0 ? "ring-2 ring-amber-400" : ""
              }`}
            >
              {saving ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                "💾"
              )}{" "}
              Save{dirtyKeys.size > 0 ? ` (${dirtyKeys.size})` : " Sheet"}
            </button>
          ) : (
            <button
              onClick={() => openLoginModal("signin")}
              className="btn btn-ghost btn-sm gap-1.5 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex-1 sm:flex-none hover:bg-emerald-50 rounded-xl"
            >
              <span>🔐</span> Admin Login to Edit
            </button>
          )}
        </div>
      </div>

      {/* Permission Notice for non-admins */}
      {!canManageMeals && (
        <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 animate-fade-in">
          <div className="flex items-center gap-2">
            <span>ℹ️</span>
            <span>Only Admin, Super Admin, or authorized managers can edit meals.</span>
          </div>
          <button
            onClick={() => openLoginModal("signin")}
            className="btn btn-warning btn-xs text-[11px] shrink-0 self-end sm:self-auto"
          >
            Admin Sign In
          </button>
        </div>
      )}

      {saveMsg.text && (
        <div
          className={`mb-4 p-2.5 rounded-xl text-xs sm:text-sm font-medium text-center animate-fade-in ${
            saveMsg.type === "error"
              ? "bg-rose-50 border border-rose-200 text-rose-700"
              : saveMsg.type === "info"
              ? "bg-slate-100 border border-slate-200 text-slate-700"
              : "bg-emerald-50 border border-emerald-200 text-emerald-800"
          }`}
        >
          {saveMsg.text}
        </div>
      )}

      {members.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-lg text-slate-400 mb-2">No members found</p>
          <p className="text-sm text-slate-500">
            Add members from the Dashboard or Admin page first.
          </p>
        </div>
      ) : (
        <>
          {/* ================= MOBILE-FIRST DAY VIEW ================= */}
          <div
            className={`${
              viewMode === "day"
                ? "block"
                : viewMode === "sheet"
                ? "hidden"
                : "block md:hidden"
            } mb-6`}
          >
            {/* Date Picker Bar */}
            <div className="glass-card p-3 mb-3 flex items-center justify-between gap-2 border-emerald-200">
              <button
                type="button"
                onClick={() => shiftActiveDay(-1)}
                disabled={activeDate === dates[0]}
                className="btn btn-ghost btn-sm px-2.5 text-emerald-700 disabled:opacity-30"
              >
                ◀
              </button>

              <div className="flex items-center gap-2 flex-1 justify-center">
                <select
                  value={activeDate}
                  onChange={(e) => setActiveDate(e.target.value)}
                  className="select select-bordered select-sm bg-emerald-50/50 border-emerald-200 text-xs sm:text-sm font-bold text-slate-900"
                >
                  {dates.map((d) => {
                    const dayNum = parseInt(d.split("-")[2], 10);
                    const isToday = d === todayStr;
                    return (
                      <option key={d} value={d}>
                        {dayNum} {getLocalWeekday(d)} {isToday ? "(Today)" : ""} — Total:{" "}
                        {getDayTotal(d)}
                      </option>
                    );
                  })}
                </select>
                {todayStr.startsWith(selectedMonth) && activeDate !== todayStr && (
                  <button
                    type="button"
                    onClick={() => setActiveDate(todayStr)}
                    className="btn btn-xs bg-emerald-100 text-emerald-800 border-emerald-300"
                  >
                    Today
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => shiftActiveDay(1)}
                disabled={activeDate === dates[dates.length - 1]}
                className="btn btn-ghost btn-sm px-2.5 text-emerald-700 disabled:opacity-30"
              >
                ▶
              </button>
            </div>

            {/* Member Cards for Active Day */}
            <div className="space-y-2.5">
              {members.map((mem) => {
                const dayVal = getMeal(activeDate, mem._id, "dayMeal");
                const nightVal = getMeal(activeDate, mem._id, "nightMeal");
                return (
                  <div
                    key={mem._id}
                    className="glass-card p-3.5 border-emerald-100 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-green-500 flex items-center justify-center text-xs font-bold text-white shrink-0">
                          {mem.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {mem.name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Month total: <span className="text-emerald-700 font-bold">{getMemberTotal(mem._id)}</span>
                          </p>
                        </div>
                      </div>
                      <span className="badge badge-sm bg-emerald-100 text-emerald-800 border-emerald-200 font-bold">
                        Day Sum: {dayVal + nightVal}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {/* Day Meal Stepper */}
                      <div className="p-2 rounded-xl bg-emerald-50/60 border border-emerald-100">
                        <span className="text-[10px] font-bold text-emerald-700 uppercase block mb-1.5 text-center">
                          ☀️ Day Meal
                        </span>
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => stepMeal(activeDate, mem._id, "dayMeal", -0.5)}
                            className="btn btn-xs btn-square bg-white hover:bg-slate-100 text-slate-800 border-emerald-200"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min="0"
                            max="10"
                            step="0.5"
                            inputMode="decimal"
                            readOnly={!canManageMeals}
                            value={dayVal}
                            onChange={(e) =>
                              setMeal(activeDate, mem._id, "dayMeal", e.target.value)
                            }
                            className="w-12 text-center bg-transparent text-sm font-extrabold text-slate-900 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => stepMeal(activeDate, mem._id, "dayMeal", 0.5)}
                            className="btn btn-xs btn-square btn-app-primary"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {/* Night Meal Stepper */}
                      <div className="p-2 rounded-xl bg-teal-50/60 border border-teal-100">
                        <span className="text-[10px] font-bold text-teal-700 uppercase block mb-1.5 text-center">
                          🌙 Night Meal
                        </span>
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => stepMeal(activeDate, mem._id, "nightMeal", -0.5)}
                            className="btn btn-xs btn-square bg-white hover:bg-slate-100 text-slate-800 border-teal-200"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min="0"
                            max="10"
                            step="0.5"
                            inputMode="decimal"
                            readOnly={!canManageMeals}
                            value={nightVal}
                            onChange={(e) =>
                              setMeal(activeDate, mem._id, "nightMeal", e.target.value)
                            }
                            className="w-12 text-center bg-transparent text-sm font-extrabold text-slate-900 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => stepMeal(activeDate, mem._id, "nightMeal", 0.5)}
                            className="btn btn-xs btn-square bg-teal-600 hover:bg-teal-700 text-white border-0"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ================= FULL SHEET TABLE VIEW ================= */}
          <div
            className={`${
              viewMode === "sheet"
                ? "block"
                : viewMode === "day"
                ? "hidden"
                : "hidden md:block"
            } glass-card overflow-hidden animate-fade-in-up border-emerald-200`}
          >
            <div className="overflow-x-auto overflow-y-auto max-h-[75vh] relative rounded-xl">
              <table className="data-table border-collapse">
                <thead className="sticky top-0 z-30 shadow-sm">
                  <tr className="bg-emerald-50 border-b border-emerald-200">
                    <th className="sticky left-0 top-0 z-40 bg-emerald-50 min-w-[75px] py-2.5 px-3 border-r border-emerald-200 text-left">
                      <span className="font-extrabold text-xs uppercase tracking-wider text-emerald-900">
                        Date
                      </span>
                    </th>
                    {members.map((mem) => (
                      <th
                        key={mem._id}
                        colSpan={2}
                        className="sticky top-0 z-30 bg-emerald-50 p-2 border-r border-emerald-100 text-center min-w-[110px]"
                      >
                        <div className="font-bold text-emerald-900 text-xs sm:text-sm truncate max-w-[130px] mx-auto pb-1 flex items-center justify-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center font-bold shrink-0">
                            {mem.name.charAt(0).toUpperCase()}
                          </span>
                          <span className="truncate">{mem.name}</span>
                        </div>
                        <div className="flex border-t border-emerald-200 rounded-md overflow-hidden bg-white mt-0.5">
                          <span className="flex-1 text-center text-[10px] font-bold py-0.5 text-emerald-700 border-r border-emerald-100">
                            ☀️ Day
                          </span>
                          <span className="flex-1 text-center text-[10px] font-bold py-0.5 text-teal-700">
                            🌙 Night
                          </span>
                        </div>
                      </th>
                    ))}
                    <th className="sticky top-0 z-30 bg-emerald-50 text-center min-w-[85px] py-2 px-3 border-emerald-200">
                      <span className="font-bold text-amber-700 text-xs uppercase tracking-wider block">
                        Day Total
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {dates.map((date) => {
                    const dayNum = parseInt(date.split("-")[2], 10);
                    const dayName = getLocalWeekday(date);
                    const isToday = todayStr === date;

                    return (
                      <tr key={date} className={isToday ? "bg-emerald-50/70" : ""}>
                        <td
                          className={`sticky left-0 z-20 whitespace-nowrap py-2 px-3 border-r border-emerald-100 ${
                            isToday
                              ? "bg-emerald-50 border-l-2 border-emerald-600 font-bold"
                              : "bg-white"
                          }`}
                        >
                          <span className="font-bold text-slate-900 text-xs sm:text-sm">
                            {dayNum}
                          </span>
                          <span className="text-[10px] text-slate-500 ml-1">
                            {dayName}
                          </span>
                        </td>
                        {members.map((mem) => {
                          const dayVal = getMeal(date, mem._id, "dayMeal");
                          const nightVal = getMeal(date, mem._id, "nightMeal");
                          const isDirty = dirtyKeys.has(`${date}_${mem._id}`);
                          return (
                            <td
                              key={`${date}_${mem._id}`}
                              colSpan={2}
                              className={`!p-1 border-r border-emerald-100/70 ${
                                isDirty ? "bg-amber-50" : ""
                              }`}
                            >
                              <div className="flex gap-1 justify-center">
                                <input
                                  type="number"
                                  min="0"
                                  max="10"
                                  step="0.5"
                                  inputMode="decimal"
                                  readOnly={!canManageMeals}
                                  value={dayVal === 0 ? "" : dayVal}
                                  onChange={(e) =>
                                    setMeal(date, mem._id, "dayMeal", e.target.value)
                                  }
                                  onClick={() => {
                                    if (!canManageMeals) openLoginModal();
                                  }}
                                  placeholder="0"
                                  className={`meal-input text-xs sm:text-sm ${
                                    !canManageMeals ? "cursor-pointer opacity-80" : ""
                                  }`}
                                />
                                <input
                                  type="number"
                                  min="0"
                                  max="10"
                                  step="0.5"
                                  inputMode="decimal"
                                  readOnly={!canManageMeals}
                                  value={nightVal === 0 ? "" : nightVal}
                                  onChange={(e) =>
                                    setMeal(date, mem._id, "nightMeal", e.target.value)
                                  }
                                  onClick={() => {
                                    if (!canManageMeals) openLoginModal();
                                  }}
                                  placeholder="0"
                                  className={`meal-input text-xs sm:text-sm ${
                                    !canManageMeals ? "cursor-pointer opacity-80" : ""
                                  }`}
                                />
                              </div>
                            </td>
                          );
                        })}
                        <td className="text-center font-bold text-amber-700 text-xs sm:text-sm">
                          {getDayTotal(date) || "-"}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Total Row */}
                  <tr className="bg-emerald-600 font-bold border-t-2 border-emerald-700 sticky bottom-0 z-20 shadow-md">
                    <td className="sticky left-0 bottom-0 z-30 bg-emerald-600 border-r border-emerald-500 text-white font-extrabold text-xs sm:text-sm py-2.5 px-3">
                      TOTAL
                    </td>
                    {members.map((mem) => (
                      <td
                        key={`total_${mem._id}`}
                        colSpan={2}
                        className="text-center text-white text-sm sm:text-base font-extrabold py-2.5 bg-emerald-600 border-r border-emerald-500"
                      >
                        {getMemberTotal(mem._id)}
                      </td>
                    ))}
                    <td className="text-center text-amber-200 text-sm sm:text-base font-extrabold py-2.5 bg-emerald-600">
                      {getGrandTotal()}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Summary Cards */}
      {members.length > 0 && (
        <div className="mt-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Member Monthly Meal Count
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {members.map((mem) => (
              <div key={mem._id} className="glass-card p-3 text-center">
                <p className="text-xs text-slate-500 truncate">{mem.name}</p>
                <p className="text-xl font-extrabold text-emerald-700 mt-1">
                  {getMemberTotal(mem._id)}
                </p>
                <p className="text-[10px] text-slate-400">meals</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
