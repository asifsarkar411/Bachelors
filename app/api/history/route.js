import { getDB } from "@/lib/mongodb";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const db = await getDB();

    // Aggregate all 3 collections in parallel (3 queries total instead of 3*N)
    const [mealAgg, bajarAgg, flatAgg] = await Promise.all([
      db
        .collection("meals")
        .aggregate([
          { $match: { date: { $type: "string", $regex: /^\d{4}-\d{2}/ } } },
          {
            $group: {
              _id: { $substrBytes: ["$date", 0, 7] },
              totalMeals: {
                $sum: {
                  $add: [
                    { $ifNull: ["$dayMeal", 0] },
                    { $ifNull: ["$nightMeal", 0] },
                  ],
                },
              },
              mealRecordsCount: { $sum: 1 },
            },
          },
        ])
        .toArray(),
      db
        .collection("bajar")
        .aggregate([
          { $match: { date: { $type: "string", $regex: /^\d{4}-\d{2}/ } } },
          {
            $group: {
              _id: { $substrBytes: ["$date", 0, 7] },
              totalBajar: { $sum: { $ifNull: ["$amount", 0] } },
              bajarCount: { $sum: 1 },
            },
          },
        ])
        .toArray(),
      db
        .collection("flat_expenses")
        .aggregate([
          { $match: { year: { $exists: true }, month: { $exists: true } } },
          {
            $group: {
              _id: { year: "$year", month: "$month" },
              totalFlatExpenses: { $sum: { $ifNull: ["$amount", 0] } },
            },
          },
        ])
        .toArray(),
    ]);

    const monthMap = new Map();

    const ensureMonth = (monthStr) => {
      if (!monthMap.has(monthStr)) {
        monthMap.set(monthStr, {
          month: monthStr,
          totalMeals: 0,
          totalBajar: 0,
          totalFlatExpenses: 0,
          mealRecordsCount: 0,
          bajarCount: 0,
        });
      }
      return monthMap.get(monthStr);
    };

    mealAgg.forEach((row) => {
      if (!row._id) return;
      const entry = ensureMonth(row._id);
      entry.totalMeals = row.totalMeals || 0;
      entry.mealRecordsCount = row.mealRecordsCount || 0;
    });

    bajarAgg.forEach((row) => {
      if (!row._id) return;
      const entry = ensureMonth(row._id);
      entry.totalBajar = row.totalBajar || 0;
      entry.bajarCount = row.bajarCount || 0;
    });

    flatAgg.forEach((row) => {
      if (!row._id?.year || !row._id?.month) return;
      const mStr = `${row._id.year}-${String(row._id.month).padStart(2, "0")}`;
      const entry = ensureMonth(mStr);
      entry.totalFlatExpenses = row.totalFlatExpenses || 0;
    });

    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    ensureMonth(currentMonth);

    const history = Array.from(monthMap.values())
      .sort((a, b) => b.month.localeCompare(a.month))
      .map((entry) => {
        const [yearStr, mStr] = entry.month.split("-");
        const dateObj = new Date(parseInt(yearStr, 10), parseInt(mStr, 10) - 1, 1);
        const monthName = dateObj.toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        });
        const mealRate =
          entry.totalMeals > 0
            ? Math.round((entry.totalBajar / entry.totalMeals) * 100) / 100
            : 0;

        return {
          ...entry,
          monthName,
          mealRate,
          isCurrent: entry.month === currentMonth,
        };
      });

    return NextResponse.json({
      currentMonth,
      history,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
