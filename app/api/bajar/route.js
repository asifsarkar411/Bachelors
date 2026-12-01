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
    const month = searchParams.get("month");

    const query = {};
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      const { startDate, endDate } = getMonthDateBounds(month);
      query.date = { $gte: startDate, $lte: endDate };
    }

    const bajar = await db
      .collection("bajar")
      .find(query, { projection: { date: 1, description: 1, amount: 1, boughtBy: 1, boughtByName: 1 } })
      .sort({ date: -1, createdAt: -1 })
      .toArray();
    return NextResponse.json(bajar);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const actor = await getVerifiedUser(request);
    if (!actor || !actor.permissions?.canAddBajar) {
      return NextResponse.json(
        { error: "Access denied. Only approved flat members can add bajar entries." },
        { status: 403 }
      );
    }

    const db = await getDB();
    const body = await request.json();
    const entry = {
      date: body.date,
      description: body.description,
      amount: Number(body.amount) || 0,
      boughtBy: body.boughtBy,
      boughtByName: body.boughtByName || "",
      createdAt: new Date(),
    };
    const result = await db.collection("bajar").insertOne(entry);
    return NextResponse.json(
      { ...entry, _id: result.insertedId },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const actor = await getVerifiedUser(request);
    if (!actor || !actor.permissions?.canAddBajar) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }

    const db = await getDB();
    const body = await request.json();
    const { _id, ...update } = body;
    update.amount = Number(update.amount) || 0;
    await db
      .collection("bajar")
      .updateOne({ _id: new ObjectId(_id) }, { $set: update });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const actor = await getVerifiedUser(request);
    if (!actor || !actor.permissions?.canAddBajar) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }

    const db = await getDB();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    await db.collection("bajar").deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
