import { getDB } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getVerifiedUser } from "@/lib/serverAuth";

async function requireAdminActor(request) {
  const actor = await getVerifiedUser(request);
  return actor && (actor.isSuperAdmin || actor.role === "admin") ? actor : null;
}

function normalizePhone(phone) {
  if (!phone) return "";
  return String(phone).replace(/\D/g, "").slice(-10);
}

// GET pending password reset requests (Admin / Super Admin)
export async function GET(request) {
  try {
    const actor = await requireAdminActor(request);
    if (!actor) {
      return NextResponse.json(
        { error: "Access denied. Only Admin or Super Admin can view reset requests." },
        { status: 403 }
      );
    }

    const db = await getDB();
    const requests = await db
      .collection("password_reset_requests")
      .find({ status: "pending" })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json(requests);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST handle self-service reset (phone verification or request) or admin reset
export async function POST(request) {
  try {
    const db = await getDB();
    const body = await request.json();
    const { action, username, phone, newPassword, userId, requestId, note } = body;

    // 1. Admin / Super Admin directly resets a user's password
    if (action === "admin_reset") {
      const actor = await requireAdminActor(request);
      if (!actor) {
        return NextResponse.json(
          { error: "Only Admin or Super Admin can reset member passwords." },
          { status: 403 }
        );
      }

      if (!newPassword || newPassword.length < 4) {
        return NextResponse.json(
          { error: "New password must be at least 4 characters long." },
          { status: 400 }
        );
      }

      let userQuery = null;
      if (userId && ObjectId.isValid(userId)) {
        userQuery = { _id: new ObjectId(userId) };
      } else if (username) {
        userQuery = { username: username.trim().toLowerCase() };
      }

      if (!userQuery) {
        return NextResponse.json({ error: "User identifier required." }, { status: 400 });
      }

      const targetUser = await db.collection("users").findOne(userQuery);
      if (!targetUser) {
        return NextResponse.json({ error: "User account not found." }, { status: 404 });
      }

      await db.collection("users").updateOne(
        { _id: targetUser._id },
        { $set: { password: newPassword, updatedAt: new Date() } }
      );

      // Resolve any pending reset requests for this user
      await db.collection("password_reset_requests").updateMany(
        {
          $or: [
            { userId: targetUser._id.toString() },
            { username: targetUser.username },
            ...(requestId && ObjectId.isValid(requestId) ? [{ _id: new ObjectId(requestId) }] : []),
          ],
          status: "pending",
        },
        { $set: { status: "resolved", resolvedAt: new Date() } }
      );

      return NextResponse.json({
        success: true,
        message: `Password for @${targetUser.username} has been reset successfully!`,
      });
    }

    // Self-service actions require username
    if (!username || !username.trim()) {
      return NextResponse.json({ error: "Username is required." }, { status: 400 });
    }

    const cleanUser = username.trim().toLowerCase();

    // Check if Super Admin
    const superAdminSetting = await db
      .collection("settings")
      .findOne({ key: "super_admin_credentials" });
    const superUsername = (superAdminSetting?.value?.username || "asif").toLowerCase();

    if (cleanUser === superUsername) {
      return NextResponse.json(
        {
          error:
            "Super Admin password cannot be reset via public form. Please use Admin Panel Settings while signed in, or update `super_admin_credentials` in database.",
        },
        { status: 403 }
      );
    }

    const user = await db.collection("users").findOne({ username: cleanUser });
    if (!user) {
      return NextResponse.json(
        { error: "No account found with that username." },
        { status: 404 }
      );
    }

    // 2. Instant Reset via Registered Phone Number
    if (action === "verify_phone") {
      if (!phone || !phone.trim()) {
        return NextResponse.json(
          { error: "Please enter your registered phone number." },
          { status: 400 }
        );
      }
      if (!newPassword || newPassword.length < 4) {
        return NextResponse.json(
          { error: "New password must be at least 4 characters long." },
          { status: 400 }
        );
      }

      // Check phone on user record or linked member record
      let storedPhone = user.phone || "";
      if (!storedPhone && user.memberId && ObjectId.isValid(user.memberId)) {
        const member = await db
          .collection("members")
          .findOne({ _id: new ObjectId(user.memberId) });
        storedPhone = member?.phone || "";
      }

      const normInput = normalizePhone(phone);
      const normStored = normalizePhone(storedPhone);

      if (!normStored) {
        return NextResponse.json(
          {
            error:
              "No phone number is registered for this account. Please use 'Request Admin Reset' below.",
          },
          { status: 400 }
        );
      }

      if (normInput.length < 6 || normInput !== normStored) {
        return NextResponse.json(
          { error: "Phone number does not match our records." },
          { status: 401 }
        );
      }

      await db.collection("users").updateOne(
        { _id: user._id },
        { $set: { password: newPassword, updatedAt: new Date() } }
      );

      return NextResponse.json({
        success: true,
        message: "Password reset successfully! You can now sign in with your new password.",
      });
    }

    // 3. Submit a Password Reset Request to Admin / Super Admin
    if (action === "request_reset") {
      await db.collection("password_reset_requests").updateOne(
        { username: cleanUser, status: "pending" },
        {
          $set: {
            userId: user._id.toString(),
            username: cleanUser,
            name: user.name || cleanUser,
            phone: phone?.trim() || user.phone || "",
            note: note?.trim() || "",
            status: "pending",
            updatedAt: new Date(),
          },
          $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true }
      );

      return NextResponse.json({
        success: true,
        message:
          "Password reset request sent to Admin! Once Admin resets your password, you can sign in.",
      });
    }

    return NextResponse.json({ error: "Invalid reset action." }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE dismiss a pending password reset request
export async function DELETE(request) {
  try {
    const actor = await requireAdminActor(request);
    if (!actor) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Valid request ID required" }, { status: 400 });
    }

    const db = await getDB();
    await db
      .collection("password_reset_requests")
      .deleteOne({ _id: new ObjectId(id) });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
