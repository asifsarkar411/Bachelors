import { getDB } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";

// Helper to verify if requester is super_admin or admin
function isSuperAdmin(authHeader) {
  return authHeader === "super_admin" || authHeader === "asif";
}

function isAdminOrSuper(authHeader) {
  return isSuperAdmin(authHeader) || authHeader === "admin";
}

// GET all active users / managers / members with login
export async function GET() {
  try {
    const db = await getDB();
    const users = await db
      .collection("users")
      .find({ active: { $ne: false } })
      .project({ password: 0 })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json(users);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST create or assign a new sub-manager / admin
export async function POST(request) {
  try {
    const roleHeader = request.headers.get("x-user-role");
    if (!isSuperAdmin(roleHeader)) {
      return NextResponse.json(
        { error: "Only Super Admin can assign managers or admins" },
        { status: 403 }
      );
    }

    const db = await getDB();
    const body = await request.json();
    const { username, password, name, role = "sub_manager", memberId, permissions } = body;

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password required" },
        { status: 400 }
      );
    }

    const cleanUser = username.trim().toLowerCase();

    if (cleanUser === "asif") {
      return NextResponse.json(
        { error: "'asif' is reserved for Super Admin" },
        { status: 400 }
      );
    }

    const allowedRoles = ["admin", "sub_manager", "member"];
    const finalRole = allowedRoles.includes(role) ? role : "sub_manager";

    const existing = await db.collection("users").findOne({ username: cleanUser });
    if (existing) {
      await db.collection("users").updateOne(
        { _id: existing._id },
        {
          $set: {
            password,
            name: name || existing.name,
            role: finalRole,
            status: "approved",
            memberId: memberId || existing.memberId || null,
            ...(permissions ? { permissions } : {}),
            active: true,
            updatedAt: new Date(),
          },
        }
      );
      return NextResponse.json({ success: true, message: "User updated successfully" });
    }

    const newUser = {
      username: cleanUser,
      password,
      name: name || cleanUser,
      role: finalRole,
      status: "approved",
      memberId: memberId || null,
      ...(permissions ? { permissions } : {}),
      active: true,
      createdAt: new Date(),
    };

    const result = await db.collection("users").insertOne(newUser);

    if (memberId && ObjectId.isValid(memberId)) {
      try {
        await db.collection("members").updateOne(
          { _id: new ObjectId(memberId) },
          { $set: { role: newUser.role, hasLogin: true, username: cleanUser } }
        );
      } catch (err) {
        console.warn("Could not update member record:", err.message);
      }
    }

    return NextResponse.json(
      {
        success: true,
        user: { _id: result.insertedId, username: cleanUser, name: newUser.name, role: newUser.role },
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH dynamically update a user's role and/or granular permissions
export async function PATCH(request) {
  try {
    const roleHeader = request.headers.get("x-user-role");
    if (!isAdminOrSuper(roleHeader)) {
      return NextResponse.json(
        { error: "Only Admin or Super Admin can modify roles and permissions." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { userId, role, permissions } = body;

    if (!userId || !ObjectId.isValid(userId)) {
      return NextResponse.json({ error: "Valid userId required" }, { status: 400 });
    }

    const db = await getDB();
    const targetUser = await db.collection("users").findOne({ _id: new ObjectId(userId) });
    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Only Super Admin can promote to admin or edit another admin
    if ((role === "admin" || targetUser.role === "admin") && !isSuperAdmin(roleHeader)) {
      return NextResponse.json(
        { error: "Only Super Admin can assign or modify Admin role." },
        { status: 403 }
      );
    }

    const updateSet = { updatedAt: new Date() };
    if (role && ["admin", "sub_manager", "member"].includes(role)) {
      updateSet.role = role;
    }
    if (permissions && typeof permissions === "object") {
      updateSet.permissions = {
        canAccessAdminPanel: Boolean(permissions.canAccessAdminPanel),
        canManageMeals: Boolean(permissions.canManageMeals),
        canManageMembers: Boolean(permissions.canManageMembers),
        canAddBajar: Boolean(permissions.canAddBajar),
        canManageExpenses: Boolean(permissions.canManageExpenses),
      };
    }

    await db.collection("users").updateOne(
      { _id: targetUser._id },
      { $set: updateSet }
    );

    if (updateSet.role && targetUser.memberId && ObjectId.isValid(targetUser.memberId)) {
      await db.collection("members").updateOne(
        { _id: new ObjectId(targetUser.memberId) },
        { $set: { role: updateSet.role } }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Access updated for @${targetUser.username}`,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE or unassign sub-manager / admin
export async function DELETE(request) {
  try {
    const roleHeader = request.headers.get("x-user-role");
    if (!isSuperAdmin(roleHeader)) {
      return NextResponse.json(
        { error: "Only Super Admin can unassign managers" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const memberId = searchParams.get("memberId");

    if (!id && !memberId) {
      return NextResponse.json({ error: "ID or memberId required" }, { status: 400 });
    }

    const db = await getDB();

    if (id) {
      const user = await db.collection("users").findOne({ _id: new ObjectId(id) });
      if (user && user.memberId) {
        try {
          await db.collection("members").updateOne(
            { _id: new ObjectId(user.memberId) },
            { $unset: { role: "", hasLogin: "", username: "" } }
          );
        } catch (e) {}
      }
      await db.collection("users").deleteOne({ _id: new ObjectId(id) });
    } else if (memberId) {
      await db.collection("users").deleteMany({ memberId });
      try {
        await db.collection("members").updateOne(
          { _id: new ObjectId(memberId) },
          { $unset: { role: "", hasLogin: "", username: "" } }
        );
      } catch (e) {}
    }

    return NextResponse.json({ success: true, message: "Unassigned successfully" });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
