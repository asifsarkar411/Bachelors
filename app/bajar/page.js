"use client";
import { useState, useMemo } from "react";
import useSWR, { useSWRConfig } from "swr";
import LoadingSpinner from "@/components/LoadingSpinner";
import { getMonthName, formatCurrency } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { useMonth } from "@/context/MonthContext";
import { fetcher, swrConfig } from "@/lib/fetcher";

export default function BajarPage() {
  const { mutate: globalMutate } = useSWRConfig();
  const { user, canAddBajar, openLoginModal, getAuthHeaders, refreshSession } = useAuth();
  const { selectedMonth, setSelectedMonth, refreshHistory } = useMonth();

  const { data: membersData, isLoading: membersLoading } = useSWR(
    "/api/members",
    fetcher,
    swrConfig
  );
  const {
    data: entriesData,
    isLoading: entriesLoading,
    mutate: mutateEntries,
  } = useSWR(`/api/bajar?month=${selectedMonth}`, fetcher, swrConfig);

  const members = useMemo(
    () => (Array.isArray(membersData) ? membersData : []),
    [membersData]
  );
  const entries = useMemo(
    () => (Array.isArray(entriesData) ? entriesData : []),
    [entriesData]
  );

  // Form state
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [boughtBy, setBoughtBy] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMember, setFilterMember] = useState("all");

  // Derive default member if user is linked to a member
  const defaultMemberId = useMemo(() => {
    if (!user || members.length === 0) return "";
    const matching = members.find(
      (m) =>
        (user.memberId && m._id === user.memberId) ||
        (user.username && m.username === user.username) ||
        (user.name && m.name.toLowerCase() === user.name.toLowerCase())
    );
    return matching?._id || "";
  }, [user, members]);

  const effectiveBoughtBy = boughtBy || defaultMemberId;

  // Handle Add Bajar Entry (Only approved members, managers, and super admin)
  async function handleSubmit(e) {
    e.preventDefault();
    if (!canAddBajar) {
      openLoginModal("signin");
      return;
    }

    if (!description.trim() || !amount || !effectiveBoughtBy) return;

    setSubmitting(true);
    setSubmitMsg("");
    try {
      const memberName = members.find((m) => m._id === effectiveBoughtBy)?.name || "";
      const res = await fetch("/api/bajar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          date,
          description: description.trim(),
          amount: Number(amount),
          boughtBy: effectiveBoughtBy,
          boughtByName: memberName,
        }),
      });

      if (res.ok) {
        setDescription("");
        setAmount("");
        setSubmitMsg("✅ Bajar entry added successfully!");
        await mutateEntries();
        globalMutate(`/api/summary?month=${selectedMonth}`);
        refreshHistory();
        setTimeout(() => setSubmitMsg(""), 3500);
      } else {
        if (res.status === 401 || res.status === 403) refreshSession();
        const errData = await res.json();
        setSubmitMsg(`❌ ${errData.error || "Error adding entry"}`);
      }
    } catch (err) {
      setSubmitMsg("❌ Error adding entry");
      console.error(err);
    }
    setSubmitting(false);
  }

  async function handleDelete(id) {
    if (!canAddBajar) {
      alert("Only accepted flat members & admins can delete bajar entries.");
      return;
    }

    if (!confirm("Delete this bajar entry?")) return;
    try {
      const res = await fetch(`/api/bajar?id=${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      if (!res.ok && (res.status === 401 || res.status === 403)) {
        refreshSession();
      }
      await mutateEntries();
      globalMutate(`/api/summary?month=${selectedMonth}`);
      refreshHistory();
    } catch (err) {
      console.error(err);
    }
  }

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      const matchesMember =
        filterMember === "all" || entry.boughtBy === filterMember;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        entry.description?.toLowerCase().includes(q) ||
        entry.boughtByName?.toLowerCase().includes(q);
      return matchesMember && matchesSearch;
    });
  }, [entries, filterMember, searchQuery]);

  const totalAmount = filteredEntries.reduce(
    (sum, e) => sum + (Number(e.amount) || 0),
    0
  );

  // Per-person spending summary
  const personSpending = useMemo(() => {
    const map = {};
    entries.forEach((e) => {
      const name = e.boughtByName || "Unknown";
      map[name] = (map[name] || 0) + (Number(e.amount) || 0);
    });
    return map;
  }, [entries]);

  if ((membersLoading && !membersData) || (entriesLoading && !entriesData)) {
    return <LoadingSpinner text="Loading bajar list records..." />;
  }

  return (
    <div className="page-container">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6 animate-fade-in-up">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold gradient-text">
              🛒 Bajar List
            </h1>
            {canAddBajar ? (
              <span className="badge badge-sm bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px] font-bold">
                ✓ Approved Access
              </span>
            ) : (
              <span className="badge badge-sm bg-amber-100 text-amber-800 border-amber-300 text-[10px]">
                🔒 Member Access Only
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {getMonthName(selectedMonth)} — Market &amp; grocery expense records
          </p>
        </div>
        <input
          type="month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="input input-bordered input-sm bg-white border-emerald-200 text-xs sm:text-sm text-emerald-800 font-bold"
        />
      </div>

      {submitMsg && (
        <div className="mb-4 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-medium text-center animate-fade-in">
          {submitMsg}
        </div>
      )}

      {/* Access Gate */}
      {canAddBajar ? (
        <form
          onSubmit={handleSubmit}
          className="glass-card p-4 sm:p-5 mb-6 animate-fade-in-up border-emerald-200 bg-gradient-to-br from-white via-white to-emerald-50/60"
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <span>➕</span> Input New Bajar Entry
            </h3>
            <span className="text-[11px] text-emerald-700 font-semibold">
              Posting as: {user?.name || user?.username}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="text-[11px] text-slate-500 font-semibold block mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input input-bordered input-sm w-full bg-emerald-50/40 border-emerald-200 text-xs sm:text-sm text-slate-900"
                required
              />
            </div>

            <div>
              <label className="text-[11px] text-slate-500 font-semibold block mb-1">Description</label>
              <input
                type="text"
                placeholder="e.g. Chicken, Rice, Oil"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="input input-bordered input-sm w-full bg-emerald-50/40 border-emerald-200 text-xs sm:text-sm text-slate-900"
                required
              />
            </div>

            <div>
              <label className="text-[11px] text-slate-500 font-semibold block mb-1">Amount (৳)</label>
              <input
                type="number"
                inputMode="decimal"
                placeholder="e.g. 850"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="input input-bordered input-sm w-full bg-emerald-50/40 border-emerald-200 text-xs sm:text-sm text-slate-900"
                required
              />
            </div>

            <div>
              <label className="text-[11px] text-slate-500 font-semibold block mb-1">Who bought?</label>
              <select
                value={effectiveBoughtBy}
                onChange={(e) => setBoughtBy(e.target.value)}
                className="select select-bordered select-sm w-full bg-emerald-50/40 border-emerald-200 text-xs sm:text-sm text-slate-900"
                required
              >
                <option value="">Select Member</option>
                {members.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-app-primary btn-sm w-full text-xs sm:text-sm font-semibold shadow-sm shadow-emerald-600/20 rounded-xl"
              >
                {submitting ? (
                  <span className="loading loading-spinner loading-xs" />
                ) : (
                  "Add Bajar Entry"
                )}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="glass-card p-5 sm:p-6 mb-6 border-amber-200 bg-amber-50/60 animate-fade-in-up">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 text-center sm:text-left">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0 text-2xl">
                🔒
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  Add Bajar List Requires Flat Membership Approval
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 max-w-xl leading-relaxed">
                  Only flat members accepted by the Super Admin can input market &amp; grocery expenses.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => openLoginModal("signin")}
                className="btn btn-ghost btn-sm text-xs font-semibold border border-emerald-200 text-emerald-800 hover:bg-emerald-50 rounded-xl"
              >
                🔐 Sign In
              </button>
              <button
                onClick={() => openLoginModal("signup")}
                className="btn btn-app-primary btn-sm text-xs font-semibold border-0 shadow-sm shadow-emerald-600/20 rounded-xl"
              >
                ✍️ Join Flat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Per-person spending summary */}
      {Object.keys(personSpending).length > 0 && (
        <div className="mb-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Individual Bajar Contribution ({getMonthName(selectedMonth)})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 stagger-children">
            {Object.entries(personSpending).map(([name, spent]) => (
              <div key={name} className="glass-card p-3 text-center">
                <p className="text-xs text-slate-500 truncate font-medium">{name}</p>
                <p className="text-lg font-extrabold text-emerald-700 mt-0.5">
                  {formatCurrency(spent)}
                </p>
                <p className="text-[10px] text-slate-400">spent on bajar</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Bar */}
      {entries.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-2.5 mb-4">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="🔍 Search bajar items or member..."
            className="input input-bordered input-sm flex-1 bg-white border-emerald-200 text-xs sm:text-sm text-slate-900"
          />
          <select
            value={filterMember}
            onChange={(e) => setFilterMember(e.target.value)}
            className="select select-bordered select-sm bg-white border-emerald-200 text-xs sm:text-sm text-slate-900 sm:w-48"
          >
            <option value="all">All Members ({entries.length})</option>
            {members.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Entries Table (Desktop) & Cards (Mobile) */}
      <div className="glass-card overflow-hidden animate-fade-in-up border-emerald-200">
        {filteredEntries.length === 0 ? (
          <p className="text-center text-slate-500 py-12 text-sm">
            No bajar entries recorded for {getMonthName(selectedMonth)}.
          </p>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="sm:hidden divide-y divide-emerald-100">
              {filteredEntries.map((entry) => (
                <div key={entry._id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {entry.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="text-[11px] text-slate-500">
                        {new Date(entry.date).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </span>
                      <span className="badge badge-xs bg-emerald-100 text-emerald-800 border-emerald-200">
                        {entry.boughtByName || "N/A"}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-extrabold text-emerald-700 text-sm">
                      {formatCurrency(entry.amount)}
                    </span>
                    {canAddBajar && (
                      <button
                        onClick={() => handleDelete(entry._id)}
                        className="btn btn-ghost btn-xs text-rose-500"
                        title="Delete entry"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <div className="p-3.5 bg-emerald-600 text-white flex items-center justify-between font-bold">
                <span className="text-xs uppercase">Total Bajar Cost</span>
                <span className="text-base">{formatCurrency(totalAmount)}</span>
              </div>
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="w-12">#</th>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Bought By</th>
                    <th className="text-right">Amount</th>
                    {canAddBajar && <th className="text-center w-16">Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredEntries.map((entry, i) => (
                    <tr key={entry._id}>
                      <td className="text-slate-400 text-xs sm:text-sm">{i + 1}</td>
                      <td className="text-xs sm:text-sm whitespace-nowrap">
                        {new Date(entry.date).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </td>
                      <td className="text-xs sm:text-sm text-slate-900 font-semibold">
                        {entry.description}
                      </td>
                      <td>
                        <span className="badge badge-sm bg-emerald-100 text-emerald-800 border-emerald-200 text-xs">
                          {entry.boughtByName || "N/A"}
                        </span>
                      </td>
                      <td className="text-right font-bold text-emerald-700 text-xs sm:text-sm">
                        {formatCurrency(entry.amount)}
                      </td>
                      {canAddBajar && (
                        <td className="text-center">
                          <button
                            onClick={() => handleDelete(entry._id)}
                            className="btn btn-ghost btn-xs text-rose-500 hover:bg-rose-50"
                            title="Delete entry"
                          >
                            🗑️
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}

                  {/* Total Row */}
                  <tr className="bg-emerald-600 font-bold">
                    <td colSpan={4} className="!text-white font-extrabold text-xs sm:text-sm">
                      TOTAL BAJAR COST
                    </td>
                    <td className="text-right !text-white text-base sm:text-lg font-extrabold">
                      {formatCurrency(totalAmount)}
                    </td>
                    {canAddBajar && <td></td>}
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
