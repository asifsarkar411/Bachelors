import { getDB } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { DEFAULT_SUPER_ADMIN } from "@/app/api/auth/login/route";

export async function POST(request) {
  try {
    const body = await request.json();
    const { id, username, role } = body || {};

    if (!username && !id) {
      return NextResponse.json({ user: null }, { status: 400 });
    }

    const db = await getDB();

    // Super Admin check
    if (role === "super_admin" || username?.toLowerCase() === "asif") {
      const superAdminSetting = await db
        .collection("settings")
        .findOne({ key: "super_admin_credentials" });
      const storedAdmin = superAdminSetting?.value;
      return NextResponse.json({
        user: {
          username: storedAdmin?.username || DEFAULT_SUPER_ADMIN.username,
          name: storedAdmin?.name || DEFAULT_SUPER_ADMIN.name,
          role: "super_admin",
          status: "approved",
          isSuperAdmin: true,
          permissions: {
            canAccessAdminPanel: true,
            canManageMeals: true,
            canManageMembers: true,
            canAddBajar: true,
            canManageExpenses: true,
          },
        },
      });
    }

    // Lookup user in users collection
    let query = {};
    if (id && ObjectId.isValid(id)) {
      query = { _id: new ObjectId(id) };
    } else if (username) {
      query = { username: username.trim().toLowerCase() };
    }

    const user = await db.collection("users").findOne(query, {
      projection: { password: 0 },
    });

    if (!user || user.active === false) {
      return NextResponse.json({ user: null, deactivated: true });
    }

    return NextResponse.json({
      user: {
        id: user._id.toString(),
        username: user.username,
        name: user.name || user.username,
        role: user.role || "member",
        status: user.status || "approved",
        isSuperAdmin: false,
        memberId: user.memberId || null,
        permissions: user.permissions || null,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
