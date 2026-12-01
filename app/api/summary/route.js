import { getDB } from "@/lib/mongodb";
import { NextResponse } from "next/server";

export async function GET(request) {
  try {
    const db = await getDB();
    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month"); // YYYY-MM

    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return NextResponse.json(
        { error: "Valid month parameter (YYYY-MM) required" },
        { status: 400 }
      );
    }

    const [yearStr, mStr] = month.split("-");
    const year = parseInt(yearStr, 10);
    const m = parseInt(mStr, 10);
    const startDate = `${yearStr}-${mStr}-01`;
    const endDay = new Date(year, m, 0).getDate();
    const endDate = `${yearStr}-${mStr}-${String(endDay).padStart(2, "0")}`;

    // Run all 3 queries/aggregations in parallel for maximum speed
    const [members, mealAgg, bajarAgg] = await Promise.all([
      db
        .collection("members")
        .find({ active: true }, { projection: { name: 1, phone: 1 } })
        .sort({ createdAt: 1 })
        .toArray(),
      db
        .collection("meals")
        .aggregate([
          { $match: { date: { $gte: startDate, $lte: endDate } } },
          {
            $group: {
              _id: "$memberId",
              totalMeals: {
                $sum: {
                  $add: [
                    { $ifNull: ["$dayMeal", 0] },
                    { $ifNull: ["$nightMeal", 0] },
                  ],
                },
              },
            },
          },
        ])
        .toArray(),
      db
        .collection("bajar")
        .aggregate([
          { $match: { date: { $gte: startDate, $lte: endDate } } },
          {
            $group: {
              _id: "$boughtBy",
              totalBajar: { $sum: { $ifNull: ["$amount", 0] } },
            },
          },
        ])
        .toArray(),
    ]);

    const mealByMember = new Map();
    mealAgg.forEach((row) => {
      if (row._id) mealByMember.set(String(row._id), row.totalMeals || 0);
    });

    const bajarByMember = new Map();
    let totalCost = 0;
    bajarAgg.forEach((row) => {
      const amt = row.totalBajar || 0;
      totalCost += amt;
      if (row._id) bajarByMember.set(String(row._id), amt);
    });

    const memberStats = members.map((member) => {
      const memberId = member._id.toString();
      return {
        memberId,
        name: member.name,
        phone: member.phone || "",
        totalMeals: Math.round((mealByMember.get(memberId) || 0) * 100) / 100,
        totalBajar: Math.round((bajarByMember.get(memberId) || 0) * 100) / 100,
      };
    });

    const grandTotalMeals =
      Math.round(memberStats.reduce((sum, mem) => sum + mem.totalMeals, 0) * 100) / 100;
    const mealRate = grandTotalMeals > 0 ? totalCost / grandTotalMeals : 0;
    const roundedMealRate = Math.round(mealRate * 100) / 100;

    let totalReturn = 0;
    let totalDue = 0;

    const memberSummary = memberStats.map((mem) => {
      const mealCost = Math.round(mem.totalMeals * roundedMealRate * 100) / 100;
      const balance = Math.round((mem.totalBajar - mealCost) * 100) / 100;

      const returnAmount = balance > 0 ? balance : 0;
      const dueAmount = balance < 0 ? Math.abs(balance) : 0;
      const status = balance > 0 ? "return" : balance < 0 ? "due" : "settled";

      totalReturn += returnAmount;
      totalDue += dueAmount;

      return {
        ...mem,
        mealCost,
        balance,
        returnAmount,
        dueAmount,
        status,
      };
    });

    return NextResponse.json({
      month,
      totalCost: Math.round(totalCost * 100) / 100,
      grandTotalMeals,
      mealRate: roundedMealRate,
      totalReturn: Math.round(totalReturn * 100) / 100,
      totalDue: Math.round(totalDue * 100) / 100,
      members: memberSummary,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
