"use client";
import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { usePathname } from "next/navigation";

const AuthContext = createContext();

const STORAGE_KEY = "bachelor_auth_session";

export function AuthProvider({ children }) {
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState("signin"); // "signin" | "signup" | "reset"
  const userRef = useRef(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const refreshSession = useCallback(async (sessionUser) => {
    const target = sessionUser || userRef.current;
    if (!target || (!target.username && !target.id)) return;
    try {
      const res = await fetch("/api/auth/me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: target.id || "",
          username: target.username || "",
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.deactivated || !data.user) {
          setUser(null);
          localStorage.removeItem(STORAGE_KEY);
        } else {
          setUser(data.user);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data.user));
        }
      }
    } catch {
      // Keep local session if offline
    }
  }, []);

  // Load saved session on mount and sync immediately
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          setUser(parsed);
          userRef.current = parsed;
          refreshSession(parsed);
        }
      } catch (e) {
        console.warn("Failed to load auth state", e);
      } finally {
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [refreshSession]);

  // Re-sync live role/permissions on route change, window focus, and every 30s
  useEffect(() => {
    if (userRef.current) {
      refreshSession(userRef.current);
    }
  }, [pathname, refreshSession]);

  useEffect(() => {
    const onFocus = () => {
      if (userRef.current) refreshSession(userRef.current);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible" && userRef.current) {
        refreshSession(userRef.current);
      }
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    const interval = setInterval(() => {
      if (document.visibilityState === "visible" && userRef.current) {
        refreshSession(userRef.current);
      }
    }, 30000);

    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      clearInterval(interval);
    };
  }, [refreshSession]);

  async function login(username, password) {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }

      setUser(data.user);
      userRef.current = data.user;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data.user));
      setIsLoginModalOpen(false);
      return { success: true, user: data.user };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async function register(formData) {
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Sign-up failed");
      }

      return { success: true, message: data.message };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  function updateUserSession(updatedUserData) {
    setUser(updatedUserData);
    userRef.current = updatedUserData;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedUserData));
    } catch (e) {}
  }

  function logout() {
    setUser(null);
    userRef.current = null;
    localStorage.removeItem(STORAGE_KEY);
  }

  const isSuperAdmin = user?.role === "super_admin";
  const isAdmin = isSuperAdmin || user?.role === "admin";
  const isSubManager = user?.role === "sub_manager";
  const isMember = user?.role === "member";
  const isApprovedMember =
    user?.status === "approved" || isMember || isSuperAdmin || isAdmin || isSubManager;
  const isAdminOrManager = isSuperAdmin || isAdmin || isSubManager;

  const customPerms = user?.permissions;

  const canAccessAdminPanel =
    !!user &&
    (isSuperAdmin ||
      (customPerms ? Boolean(customPerms.canAccessAdminPanel) : isAdmin || isSubManager));

  const canManageMeals =
    !!user &&
    (isSuperAdmin ||
      (customPerms ? Boolean(customPerms.canManageMeals) : isAdmin));

  const canManageMembers =
    !!user &&
    (isSuperAdmin ||
      (customPerms ? Boolean(customPerms.canManageMembers) : isAdmin));

  const canManageMembersAndMeals = canManageMeals || canManageMembers;

  const canAddBajar =
    !!user &&
    (isSuperAdmin ||
      (customPerms
        ? Boolean(customPerms.canAddBajar)
        : isAdmin || isSubManager || user?.status === "approved" || isMember));

  const canManageExpenses =
    !!user &&
    (isSuperAdmin ||
      (customPerms ? Boolean(customPerms.canManageExpenses) : true));

  const getAuthHeaders = useCallback(() => {
    const active = userRef.current;
    if (!active) return {};
    return {
      "x-user-id": active.id || "",
      "x-user-username": active.username || "",
      "x-user-role": active.role || "",
    };
  }, []);

  function openLoginModal(tab = "signin") {
    setAuthModalTab(tab);
    setIsLoginModalOpen(true);
  }

  function openSignUpModal() {
    setAuthModalTab("signup");
    setIsLoginModalOpen(true);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isLoggedIn: !!user,
        isSuperAdmin,
        isAdmin,
        isSubManager,
        isMember,
        isApprovedMember,
        isAdminOrManager,
        canAccessAdminPanel,
        canManageMeals,
        canManageMembers,
        canManageMembersAndMeals,
        canAddBajar,
        canManageExpenses,
        getAuthHeaders,
        login,
        register,
        logout,
        refreshSession: () => refreshSession(userRef.current),
        updateUserSession,
        isLoginModalOpen,
        setIsLoginModalOpen,
        authModalTab,
        setAuthModalTab,
        openLoginModal,
        openSignUpModal,
        closeLoginModal: () => setIsLoginModalOpen(false),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
