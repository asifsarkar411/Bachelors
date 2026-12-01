import { getDB } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getVerifiedUser } from "@/lib/serverAuth";

function getMonthDateBounds(month) {
  const [yearStr, monthStr] = month.split("-");
  const year = parseInt(yearStr, 10);
  const m = parseInt(monthStr, 10);
  const endDay = new Date(year, m, 0).getDate();
  return {
    startDate: `${yearStr}-${monthStr.padStart(2, "0")}-01`,
    endDate: `${yearStr}-${monthStr.padStart(2, "0")}-${String(endDay).padStart(2, "0")}`,
  };
}

export async function GET(request) {
  try {
    const db = await getDB();
    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month"); // format: YYYY-MM

    const query = {};
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      const { startDate, endDate } = getMonthDateBounds(month);
      query.date = { $gte: startDate, $lte: endDate };
    }

    const meals = await db
      .collection("meals")
      .find(query, { projection: { date: 1, memberId: 1, dayMeal: 1, nightMeal: 1 } })
      .sort({ date: 1 })
      .toArray();
    return NextResponse.json(meals);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const actor = await getVerifiedUser(request);
    if (!actor || !actor.permissions?.canManageMeals) {
      return NextResponse.json(
        { error: "Access denied. You do not have permission to edit meals." },
        { status: 403 }
      );
    }

    const db = await getDB();
    const body = await request.json();
    const now = new Date();

    // Support both batch format: { entries: [{ date, memberId, dayMeal, nightMeal }] }
    // and legacy single-date format: { date, meals: [{ memberId, dayMeal, nightMeal }] }
    let entries = [];
    if (Array.isArray(body.entries)) {
      entries = body.entries;
    } else if (body.date && Array.isArray(body.meals)) {
      entries = body.meals.map((m) => ({
        date: body.date,
        memberId: m.memberId,
        dayMeal: m.dayMeal,
        nightMeal: m.nightMeal,
      }));
    }

    const ops = entries
      .filter((e) => e && e.date && e.memberId)
      .map((e) => ({
        updateOne: {
          filter: { date: e.date, memberId: String(e.memberId) },
          update: {
            $set: {
              date: e.date,
              memberId: String(e.memberId),
              dayMeal: Math.max(0, Number(e.dayMeal) || 0),
              nightMeal: Math.max(0, Number(e.nightMeal) || 0),
              updatedAt: now,
            },
            $setOnInsert: { createdAt: now },
          },
          upsert: true,
        },
      }));

    if (ops.length > 0) {
      await db.collection("meals").bulkWrite(ops, { ordered: false });
    }

    return NextResponse.json({ success: true, updatedCount: ops.length });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const actor = await getVerifiedUser(request);
    if (!actor || !actor.permissions?.canManageMeals) {
      return NextResponse.json(
        { error: "Access denied. You do not have permission to delete meals." },
        { status: 403 }
      );
    }

    const db = await getDB();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    await db.collection("meals").deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
