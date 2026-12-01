export default function StatsCard({ icon, label, value, sub, color = "green" }) {
  const colorMap = {
    sky: "from-emerald-50 to-white border-emerald-200 text-emerald-700",
    purple: "from-teal-50 to-white border-teal-200 text-teal-700",
    pink: "from-lime-50 to-white border-lime-200 text-lime-700",
    green: "from-green-50 to-white border-green-200 text-green-700",
    amber: "from-amber-50 to-white border-amber-200 text-amber-700",
    red: "from-rose-50 to-white border-rose-200 text-rose-700",
  };

  const cls = colorMap[color] || colorMap.green;

  return (
    <div
      className={`glass-card stat-shimmer p-4 sm:p-5 bg-gradient-to-br ${cls} border`}
    >
      <div className="flex items-start justify-between mb-2.5">
        <span className="text-2xl sm:text-3xl">{icon}</span>
        <span
          className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider ${cls.split(" ").pop()}`}
        >
          {label}
        </span>
      </div>
      <p className="text-xl sm:text-2xl font-extrabold text-slate-900">{value}</p>
      {sub && <p className="text-[11px] sm:text-xs text-slate-500 mt-1">{sub}</p>}
    </div>
  );
}
