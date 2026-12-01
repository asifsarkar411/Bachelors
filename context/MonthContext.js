"use client";
import { createContext, useContext, useState, useEffect, useMemo } from "react";
import useSWR from "swr";
import { getCurrentMonth } from "@/lib/utils";
import { fetcher, swrConfig } from "@/lib/fetcher";

const MonthContext = createContext();

const STORAGE_KEY = "bachelor_selected_month";

export function MonthProvider({ children }) {
  const currentMonthStr = getCurrentMonth();
  const [selectedMonth, setSelectedMonthState] = useState(currentMonthStr);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved && /^\d{4}-\d{2}$/.test(saved)) {
          setSelectedMonthState(saved);
        }
      } catch (e) {
        console.warn("Could not load saved month", e);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const {
    data: historyData,
    isLoading: loadingHistory,
    mutate: mutateHistory,
  } = useSWR("/api/history", fetcher, swrConfig);

  const historyList = useMemo(
    () => (Array.isArray(historyData?.history) ? historyData.history : []),
    [historyData]
  );

  function setSelectedMonth(monthStr) {
    if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) return;
    setSelectedMonthState(monthStr);
    try {
      localStorage.setItem(STORAGE_KEY, monthStr);
    } catch (e) {}
  }

  function prevMonth() {
    const [year, month] = selectedMonth.split("-").map(Number);
    const prevDate = new Date(year, month - 2, 1);
    const newMonthStr = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;
    setSelectedMonth(newMonthStr);
  }

  function nextMonth() {
    const [year, month] = selectedMonth.split("-").map(Number);
    const nextDate = new Date(year, month, 1);
    const newMonthStr = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}`;
    setSelectedMonth(newMonthStr);
  }

  function resetToCurrentMonth() {
    setSelectedMonth(currentMonthStr);
  }

  const isCurrentMonth = selectedMonth === currentMonthStr;

  return (
    <MonthContext.Provider
      value={{
        selectedMonth,
        setSelectedMonth,
        prevMonth,
        nextMonth,
        resetToCurrentMonth,
        isCurrentMonth,
        currentMonth: currentMonthStr,
        historyList,
        loadingHistory,
        refreshHistory: () => mutateHistory(),
      }}
    >
      {children}
    </MonthContext.Provider>
  );
}

export function useMonth() {
  const context = useContext(MonthContext);
  if (!context) {
    throw new Error("useMonth must be used within a MonthProvider");
  }
  return context;
}
