import { ObjectId } from "mongodb";
import { getDB } from "@/lib/mongodb";
import { DEFAULT_SUPER_ADMIN } from "@/app/api/auth/login/route";

export function getRoleDefaultPermissions(role) {
  if (role === "super_admin") {
    return {
      canAccessAdminPanel: true,
      canManageMeals: true,
      canManageMembers: true,
      canAddBajar: true,
      canManageExpenses: true,
    };
  }
  if (role === "admin") {
    return {
      canAccessAdminPanel: true,
      canManageMeals: true,
      canManageMembers: true,
      canAddBajar: true,
      canManageExpenses: true,
    };
  }
  if (role === "sub_manager") {
    return {
      canAccessAdminPanel: true,
      canManageMeals: false,
      canManageMembers: false,
      canAddBajar: true,
      canManageExpenses: true,
    };
  }
  return {
    canAccessAdminPanel: false,
    canManageMeals: false,
    canManageMembers: false,
    canAddBajar: true,
    canManageExpenses: true,
  };
}

/**
 * Verifies the requester live against MongoDB using request headers:
 * `x-user-id` and `x-user-username`.
 * Never trusts client-supplied role alone.
 */
export async function getVerifiedUser(request) {
  const userId = request.headers.get("x-user-id")?.trim() || "";
  const username = request.headers.get("x-user-username")?.trim().toLowerCase() || "";

  if (!userId && !username) {
    return null;
  }

  const db = await getDB();

  // 1. Check if requester is the actual configured Super Admin
  const superAdminSetting = await db
    .collection("settings")
    .findOne({ key: "super_admin_credentials" });
  const storedSuper = superAdminSetting?.value;
  const superUsername = (
    storedSuper?.username || DEFAULT_SUPER_ADMIN.username
  ).toLowerCase();

  if (username && username === superUsername && !userId) {
    return {
      id: null,
      username: storedSuper?.username || DEFAULT_SUPER_ADMIN.username,
      name: storedSuper?.name || DEFAULT_SUPER_ADMIN.name,
      role: "super_admin",
      status: "approved",
      isSuperAdmin: true,
      permissions: getRoleDefaultPermissions("super_admin"),
    };
  }

  // 2. Look up user live in `users` collection
  let query = null;
  if (userId && ObjectId.isValid(userId)) {
    query = { _id: new ObjectId(userId) };
  } else if (username) {
    query = { username };
  }

  if (!query) return null;

  const user = await db.collection("users").findOne(query, {
    projection: { password: 0 },
  });

  if (!user || user.active === false || user.status === "pending") {
    return null;
  }

  const role = user.role || "member";
  const defaults = getRoleDefaultPermissions(role);
  const effectivePermissions = user.permissions
    ? {
        canAccessAdminPanel: Boolean(user.permissions.canAccessAdminPanel),
        canManageMeals: Boolean(user.permissions.canManageMeals),
        canManageMembers: Boolean(user.permissions.canManageMembers),
        canAddBajar: Boolean(user.permissions.canAddBajar),
        canManageExpenses: Boolean(user.permissions.canManageExpenses),
      }
    : defaults;

  return {
    id: user._id.toString(),
    username: user.username,
    name: user.name || user.username,
    role,
    status: user.status || "approved",
    isSuperAdmin: role === "super_admin",
    memberId: user.memberId || null,
    permissions: effectivePermissions,
  };
}
