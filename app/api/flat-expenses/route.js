import { getDB } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getVerifiedUser } from "@/lib/serverAuth";

export async function GET(request) {
  try {
    const db = await getDB();
    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month");

    const query = {};
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      const [year, m] = month.split("-");
      query.month = parseInt(m, 10);
      query.year = parseInt(year, 10);
    }

    const expenses = await db
      .collection("flat_expenses")
      .find(query, { projection: { category: 1, amount: 1, month: 1, year: 1 } })
      .sort({ category: 1 })
      .toArray();
    return NextResponse.json(expenses);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const actor = await getVerifiedUser(request);
    if (!actor || !actor.permissions?.canManageExpenses) {
      return NextResponse.json(
        { error: "Access denied. You do not have permission to edit flat expenses." },
        { status: 403 }
      );
    }

    const db = await getDB();
    const body = await request.json();
    const { month: monthStr, category, amount, expenses } = body;
    if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) {
      return NextResponse.json({ error: "Valid month (YYYY-MM) is required" }, { status: 400 });
    }

    const [yearStr, mStr] = monthStr.split("-");
    const year = parseInt(yearStr, 10);
    const m = parseInt(mStr, 10);
    const now = new Date();

    // Support batch object { month, expenses: { rent: 1000, ... } }
    if (expenses && typeof expenses === "object") {
      const ops = Object.entries(expenses).map(([cat, amt]) => ({
        updateOne: {
          filter: { category: cat, month: m, year },
          update: {
            $set: {
              category: cat,
              amount: Number(amt) || 0,
              month: m,
              year,
              updatedAt: now,
            },
            $setOnInsert: { createdAt: now },
          },
          upsert: true,
        },
      }));

      if (ops.length > 0) {
        await db.collection("flat_expenses").bulkWrite(ops, { ordered: false });
      }
      return NextResponse.json({ success: true });
    }

    // Legacy single-category upsert
    await db.collection("flat_expenses").updateOne(
      { category, month: m, year },
      {
        $set: {
          category,
          amount: Number(amount) || 0,
          month: m,
          year,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const actor = await getVerifiedUser(request);
    if (!actor || !actor.permissions?.canManageExpenses) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }

    const db = await getDB();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    await db.collection("flat_expenses").deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
