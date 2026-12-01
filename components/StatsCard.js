export default function StatsCard({ icon, label, value, sub, color = "green" }) {
  const colorMap = {
    sky: {
      card: "from-sky-50/90 via-cyan-50/40 to-white border-sky-200/80",
      iconBg: "from-sky-500 to-cyan-500 shadow-sky-500/25",
      label: "text-sky-700",
    },
    purple: {
      card: "from-violet-50/90 via-purple-50/40 to-white border-violet-200/80",
      iconBg: "from-violet-500 to-purple-600 shadow-violet-500/25",
      label: "text-violet-700",
    },
    pink: {
      card: "from-fuchsia-50/90 via-pink-50/40 to-white border-pink-200/80",
      iconBg: "from-pink-500 to-rose-500 shadow-pink-500/25",
      label: "text-pink-700",
    },
    green: {
      card: "from-emerald-50/95 via-green-50/40 to-white border-emerald-200/80",
      iconBg: "from-emerald-500 to-teal-500 shadow-emerald-500/25",
      label: "text-emerald-700",
    },
    amber: {
      card: "from-amber-50/90 via-orange-50/40 to-white border-amber-200/80",
      iconBg: "from-amber-500 to-orange-500 shadow-amber-500/25",
      label: "text-amber-700",
    },
    red: {
      card: "from-rose-50/90 via-red-50/40 to-white border-rose-200/80",
      iconBg: "from-rose-500 to-red-500 shadow-rose-500/25",
      label: "text-rose-700",
    },
  };

  const theme = colorMap[color] || colorMap.green;

  return (
    <div
      className={`glass-card p-4 sm:p-5 bg-gradient-to-br ${theme.card} border`}
    >
      <div className="flex items-center justify-between mb-3">
        <span
          className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${theme.iconBg} shadow-md flex items-center justify-center text-lg text-white`}
        >
          {icon}
        </span>
        <span
          className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider ${theme.label}`}
        >
          {label}
        </span>
      </div>
      <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
        {value}
      </p>
      {sub && <p className="text-[11px] sm:text-xs text-slate-500 mt-1">{sub}</p>}
    </div>
  );
}
