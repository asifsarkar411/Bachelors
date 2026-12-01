import { getDB } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { DEFAULT_SUPER_ADMIN } from "@/app/api/auth/login/route";
import { getRoleDefaultPermissions } from "@/lib/serverAuth";

export async function POST(request) {
  try {
    const body = await request.json();
    const { id, username } = body || {};

    if (!username && !id) {
      return NextResponse.json({ user: null }, { status: 400 });
    }

    const db = await getDB();
    const cleanUsername = username?.trim().toLowerCase() || "";

    // Only treat as Super Admin if username matches the configured Super Admin in DB (or default)
    // AND has no regular user `id` (or matches super admin credentials)
    const superAdminSetting = await db
      .collection("settings")
      .findOne({ key: "super_admin_credentials" });
    const storedAdmin = superAdminSetting?.value;
    const superUsername = (
      storedAdmin?.username || DEFAULT_SUPER_ADMIN.username
    ).toLowerCase();

    if (cleanUsername && cleanUsername === superUsername && !id) {
      return NextResponse.json({
        user: {
          username: storedAdmin?.username || DEFAULT_SUPER_ADMIN.username,
          name: storedAdmin?.name || DEFAULT_SUPER_ADMIN.name,
          role: "super_admin",
          status: "approved",
          isSuperAdmin: true,
          permissions: getRoleDefaultPermissions("super_admin"),
        },
      });
    }

    // Lookup user live in users collection
    let query = null;
    if (id && ObjectId.isValid(id)) {
      query = { _id: new ObjectId(id) };
    } else if (cleanUsername) {
      query = { username: cleanUsername };
    }

    if (!query) {
      return NextResponse.json({ user: null, deactivated: true });
    }

    const user = await db.collection("users").findOne(query, {
      projection: { password: 0 },
    });

    if (!user || user.active === false || user.status === "pending") {
      return NextResponse.json({ user: null, deactivated: true });
    }

    const role = user.role || "member";
    return NextResponse.json({
      user: {
        id: user._id.toString(),
        username: user.username,
        name: user.name || user.username,
        role,
        status: user.status || "approved",
        isSuperAdmin: role === "super_admin",
        memberId: user.memberId || null,
        permissions: user.permissions || getRoleDefaultPermissions(role),
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
