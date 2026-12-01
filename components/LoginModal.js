"use client";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";

export default function LoginModal() {
  const {
    isLoginModalOpen,
    closeLoginModal,
    login,
    register,
    authModalTab,
    setAuthModalTab,
  } = useAuth();

  // Sign In State
  const [signInUser, setSignInUser] = useState("");
  const [signInPass, setSignInPass] = useState("");
  const [showSignInPass, setShowSignInPass] = useState(false);
  const [signInLoading, setSignInLoading] = useState(false);
  const [signInError, setSignInError] = useState("");

  // Sign Up State
  const [signUpName, setSignUpName] = useState("");
  const [signUpPhone, setSignUpPhone] = useState("");
  const [signUpUser, setSignUpUser] = useState("");
  const [signUpPass, setSignUpPass] = useState("");
  const [signUpConfirmPass, setSignUpConfirmPass] = useState("");
  const [signUpNotes, setSignUpNotes] = useState("");
  const [showSignUpPass, setShowSignUpPass] = useState(false);
  const [signUpLoading, setSignUpLoading] = useState(false);
  const [signUpError, setSignUpError] = useState("");
  const [signUpSuccessMsg, setSignUpSuccessMsg] = useState("");

  // Password Reset State
  const [resetMode, setResetMode] = useState("verify_phone"); // "verify_phone" | "request_reset"
  const [resetUser, setResetUser] = useState("");
  const [resetPhone, setResetPhone] = useState("");
  const [resetNewPass, setResetNewPass] = useState("");
  const [resetConfirmPass, setResetConfirmPass] = useState("");
  const [resetNote, setResetNote] = useState("");
  const [showResetPass, setShowResetPass] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetSuccessMsg, setResetSuccessMsg] = useState("");

  function switchTab(tab) {
    setSignInError("");
    setSignUpError("");
    setSignUpSuccessMsg("");
    setResetError("");
    setResetSuccessMsg("");
    setAuthModalTab(tab);
  }

  if (!isLoginModalOpen) return null;

  async function handleSignIn(e) {
    e.preventDefault();
    if (!signInUser.trim() || !signInPass) {
      setSignInError("Please enter both username and password.");
      return;
    }

    setSignInLoading(true);
    setSignInError("");

    const res = await login(signInUser.trim(), signInPass);
    if (!res.success) {
      setSignInError(res.error || "Invalid username or password");
    } else {
      setSignInUser("");
      setSignInPass("");
    }
    setSignInLoading(false);
  }

  async function handleSignUp(e) {
    e.preventDefault();
    setSignUpError("");
    setSignUpSuccessMsg("");

    if (!signUpName.trim()) {
      setSignUpError("Please enter your full name.");
      return;
    }
    if (!signUpUser.trim() || signUpUser.trim().length < 3) {
      setSignUpError("Username must be at least 3 characters long.");
      return;
    }
    if (!signUpPass || signUpPass.length < 4) {
      setSignUpError("Password must be at least 4 characters long.");
      return;
    }
    if (signUpPass !== signUpConfirmPass) {
      setSignUpError("Passwords do not match. Please re-enter.");
      return;
    }

    setSignUpLoading(true);

    const res = await register({
      name: signUpName.trim(),
      username: signUpUser.trim(),
      phone: signUpPhone.trim(),
      password: signUpPass,
      notes: signUpNotes.trim(),
    });

    if (!res.success) {
      setSignUpError(res.error || "Failed to submit sign-up request.");
    } else {
      setSignUpSuccessMsg(
        res.message ||
          "🎉 Sign-up request submitted! Your request has been sent to Super Admin for approval. Once accepted, you can log in and add to the Bajar List."
      );
      setSignUpName("");
      setSignUpPhone("");
      setSignUpUser("");
      setSignUpPass("");
      setSignUpConfirmPass("");
      setSignUpNotes("");
    }
    setSignUpLoading(false);
  }

  async function handlePasswordReset(e) {
    e.preventDefault();
    setResetError("");
    setResetSuccessMsg("");

    if (!resetUser.trim()) {
      setResetError("Please enter your username.");
      return;
    }

    if (resetMode === "verify_phone") {
      if (!resetPhone.trim()) {
        setResetError("Please enter your registered phone number.");
        return;
      }
      if (!resetNewPass || resetNewPass.length < 4) {
        setResetError("New password must be at least 4 characters long.");
        return;
      }
      if (resetNewPass !== resetConfirmPass) {
        setResetError("Passwords do not match.");
        return;
      }
    }

    setResetLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: resetMode,
          username: resetUser.trim(),
          phone: resetPhone.trim(),
          newPassword: resetNewPass,
          note: resetNote.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Password reset failed");
      }

      setResetSuccessMsg(data.message);
      setResetNewPass("");
      setResetConfirmPass("");
      setResetNote("");
    } catch (err) {
      setResetError(err.message);
    }
    setResetLoading(false);
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain animate-fade-in">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-emerald-950/40 backdrop-blur-sm"
        onClick={closeLoginModal}
      />

      {/* Modal Card */}
      <div className="relative glass-card !border-emerald-200 bg-white p-5 sm:p-7 w-full max-w-md my-auto max-h-[92dvh] overflow-y-auto overscroll-contain animate-scale-in shadow-2xl">
        {/* Close Button */}
        <button
          onClick={closeLoginModal}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-emerald-50 transition text-sm"
          aria-label="Close modal"
        >
          ✕
        </button>

        {/* Tab Switcher */}
        <div className="flex items-center justify-center p-1 rounded-xl bg-emerald-50 border border-emerald-200 mb-5 gap-1">
          <button
            type="button"
            onClick={() => switchTab("signin")}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1 ${
              authModalTab === "signin"
                ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                : "text-emerald-800/70 hover:text-emerald-900"
            }`}
          >
            <span>🔐</span> Sign In
          </button>
          <button
            type="button"
            onClick={() => switchTab("signup")}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1 ${
              authModalTab === "signup"
                ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                : "text-emerald-800/70 hover:text-emerald-900"
            }`}
          >
            <span>✍️</span> Join Flat
          </button>
          <button
            type="button"
            onClick={() => switchTab("reset")}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1 ${
              authModalTab === "reset"
                ? "bg-amber-500 text-white shadow-sm shadow-amber-500/20"
                : "text-emerald-800/70 hover:text-emerald-900"
            }`}
          >
            <span>🔑</span> Reset
          </button>
        </div>

        {/* ================= TAB 1: SIGN IN ================= */}
        {authModalTab === "signin" && (
          <div>
            <div className="text-center mb-4">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                Welcome Back
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                Sign in with Super Admin, Manager, or Approved Member account
              </p>
            </div>

            {signInError && (
              <div className="mb-3.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2 animate-fade-in">
                <span className="text-base shrink-0">⚠️</span>
                <span className="leading-relaxed">{signInError}</span>
              </div>
            )}

            <form onSubmit={handleSignIn} className="space-y-3.5">
              <div>
                <label className="text-[11px] text-slate-600 font-semibold uppercase tracking-wider mb-1 block">
                  Username
                </label>
                <input
                  type="text"
                  value={signInUser}
                  onChange={(e) => setSignInUser(e.target.value)}
                  placeholder="e.g. asif or member username"
                  className="input input-bordered input-sm w-full bg-emerald-50/40 border-emerald-200 focus:border-emerald-600 text-xs sm:text-sm text-slate-900"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] text-slate-600 font-semibold uppercase tracking-wider block">
                    Password
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setResetUser(signInUser);
                        switchTab("reset");
                      }}
                      className="text-[11px] text-amber-600 hover:underline font-semibold"
                    >
                      Forgot password?
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSignInPass(!showSignInPass)}
                      className="text-[11px] text-emerald-700 hover:underline font-medium"
                    >
                      {showSignInPass ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>
                <input
                  type={showSignInPass ? "text" : "password"}
                  value={signInPass}
                  onChange={(e) => setSignInPass(e.target.value)}
                  placeholder="Enter your password"
                  className="input input-bordered input-sm w-full bg-emerald-50/40 border-emerald-200 focus:border-emerald-600 text-xs sm:text-sm text-slate-900"
                  autoComplete="current-password"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={signInLoading}
                className="btn bg-emerald-600 hover:bg-emerald-700 text-white border-0 w-full shadow-md shadow-emerald-600/20 text-xs sm:text-sm font-semibold mt-3 rounded-xl"
              >
                {signInLoading ? (
                  <span className="loading loading-spinner loading-sm" />
                ) : (
                  "Sign In to Flat"
                )}
              </button>

              <div className="pt-2 text-center">
                <p className="text-[11px] text-slate-500">
                  New member of this bachelor flat?{" "}
                  <button
                    type="button"
                    onClick={() => switchTab("signup")}
                    className="text-emerald-700 hover:underline font-semibold"
                  >
                    Sign up &amp; request access
                  </button>
                </p>
              </div>
            </form>
          </div>
        )}

        {/* ================= TAB 2: SIGN UP / JOIN FLAT ================= */}
        {authModalTab === "signup" && (
          <div>
            <div className="text-center mb-4">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                Join Bachelor Flat
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                Register to become a flat member. Super Admin will approve your access.
              </p>
            </div>

            {signUpSuccessMsg ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center animate-scale-in">
                <div className="text-3xl mb-2">🎉</div>
                <h3 className="font-bold text-emerald-800 text-sm mb-1">
                  Request Sent to Super Admin!
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  {signUpSuccessMsg}
                </p>
                <div className="p-2.5 rounded-lg bg-white border border-emerald-200 text-[11px] text-slate-600 mb-4">
                  💡 <span className="text-emerald-700 font-semibold">Next step:</span> Super Admin will review and accept your join request in the Admin Panel.
                </div>
                <button
                  type="button"
                  onClick={() => switchTab("signin")}
                  className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 text-white border-0 w-full text-xs font-semibold rounded-xl"
                >
                  Back to Sign In
                </button>
              </div>
            ) : (
              <div>
                {signUpError && (
                  <div className="mb-3.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2 animate-fade-in">
                    <span className="text-base shrink-0">⚠️</span>
                    <span className="leading-relaxed">{signUpError}</span>
                  </div>
                )}

                <form onSubmit={handleSignUp} className="space-y-3">
                  <div>
                    <label className="text-[11px] text-slate-600 font-semibold uppercase tracking-wider mb-1 block">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={signUpName}
                      onChange={(e) => setSignUpName(e.target.value)}
                      placeholder="e.g. Md. Tanvir Ahmed"
                      className="input input-bordered input-sm w-full bg-emerald-50/40 border-emerald-200 focus:border-emerald-600 text-xs sm:text-sm text-slate-900"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] text-slate-600 font-semibold uppercase tracking-wider mb-1 block">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={signUpPhone}
                        onChange={(e) => setSignUpPhone(e.target.value)}
                        placeholder="017XXXXXXXX"
                        className="input input-bordered input-sm w-full bg-emerald-50/40 border-emerald-200 focus:border-emerald-600 text-xs sm:text-sm text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] text-slate-600 font-semibold uppercase tracking-wider mb-1 block">
                        Login Username *
                      </label>
                      <input
                        type="text"
                        value={signUpUser}
                        onChange={(e) => setSignUpUser(e.target.value)}
                        placeholder="e.g. tanvir12"
                        className="input input-bordered input-sm w-full bg-emerald-50/40 border-emerald-200 focus:border-emerald-600 text-xs sm:text-sm text-slate-900"
                        autoCapitalize="none"
                        autoCorrect="off"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] text-slate-600 font-semibold uppercase tracking-wider block">
                          Password *
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowSignUpPass(!showSignUpPass)}
                          className="text-[10px] text-emerald-700 hover:underline"
                        >
                          {showSignUpPass ? "Hide" : "Show"}
                        </button>
                      </div>
                      <input
                        type={showSignUpPass ? "text" : "password"}
                        value={signUpPass}
                        onChange={(e) => setSignUpPass(e.target.value)}
                        placeholder="Min 4 characters"
                        className="input input-bordered input-sm w-full bg-emerald-50/40 border-emerald-200 focus:border-emerald-600 text-xs sm:text-sm text-slate-900"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-[11px] text-slate-600 font-semibold uppercase tracking-wider mb-1 block">
                        Confirm Password *
                      </label>
                      <input
                        type={showSignUpPass ? "text" : "password"}
                        value={signUpConfirmPass}
                        onChange={(e) => setSignUpConfirmPass(e.target.value)}
                        placeholder="Re-enter password"
                        className="input input-bordered input-sm w-full bg-emerald-50/40 border-emerald-200 focus:border-emerald-600 text-xs sm:text-sm text-slate-900"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">
                      Room / Flat Note (Optional)
                    </label>
                    <input
                      type="text"
                      value={signUpNotes}
                      onChange={(e) => setSignUpNotes(e.target.value)}
                      placeholder="e.g. Master Bedroom / Bed 2"
                      className="input input-bordered input-sm w-full bg-emerald-50/40 border-emerald-200 focus:border-emerald-600 text-xs text-slate-900"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={signUpLoading}
                      className="btn w-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 text-xs sm:text-sm font-semibold border-0 rounded-xl"
                    >
                      {signUpLoading ? (
                        <span className="loading loading-spinner loading-sm" />
                      ) : (
                        "🚀 Submit Request to Super Admin"
                      )}
                    </button>
                  </div>

                  <div className="pt-1 text-center">
                    <p className="text-[11px] text-slate-500">
                      Already have an approved account?{" "}
                      <button
                        type="button"
                        onClick={() => switchTab("signin")}
                        className="text-emerald-700 hover:underline font-semibold"
                      >
                        Sign In here
                      </button>
                    </p>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 3: PASSWORD RESET ================= */}
        {authModalTab === "reset" && (
          <div>
            <div className="text-center mb-4">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                Reset Password
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                Verify with your phone number for instant reset, or request an Admin reset
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-emerald-50 border border-emerald-200 mb-4">
              <button
                type="button"
                onClick={() => {
                  setResetMode("verify_phone");
                  setResetError("");
                  setResetSuccessMsg("");
                }}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition ${
                  resetMode === "verify_phone"
                    ? "bg-white text-emerald-800 border border-emerald-200 shadow-xs"
                    : "text-slate-600 hover:text-emerald-800"
                }`}
              >
                📱 Instant Phone Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  setResetMode("request_reset");
                  setResetError("");
                  setResetSuccessMsg("");
                }}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition ${
                  resetMode === "request_reset"
                    ? "bg-white text-emerald-800 border border-emerald-200 shadow-xs"
                    : "text-slate-600 hover:text-emerald-800"
                }`}
              >
                🛡️ Request Admin Reset
              </button>
            </div>

            {resetError && (
              <div className="mb-3.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2 animate-fade-in">
                <span className="text-base shrink-0">⚠️</span>
                <span className="leading-relaxed">{resetError}</span>
              </div>
            )}

            {resetSuccessMsg ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center animate-scale-in">
                <div className="text-2xl mb-2">✅</div>
                <p className="text-xs text-emerald-800 leading-relaxed mb-4">
                  {resetSuccessMsg}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSignInUser(resetUser);
                    switchTab("signin");
                  }}
                  className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 text-white border-0 w-full text-xs font-semibold rounded-xl"
                >
                  Go to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handlePasswordReset} className="space-y-3">
                <div>
                  <label className="text-[11px] text-slate-600 font-semibold uppercase tracking-wider mb-1 block">
                    Username *
                  </label>
                  <input
                    type="text"
                    value={resetUser}
                    onChange={(e) => setResetUser(e.target.value)}
                    placeholder="Enter your username"
                    className="input input-bordered input-sm w-full bg-emerald-50/40 border-emerald-200 focus:border-emerald-600 text-xs sm:text-sm text-slate-900"
                    autoCapitalize="none"
                    autoCorrect="off"
                    required
                  />
                </div>

                <div>
                  <label className="text-[11px] text-slate-600 font-semibold uppercase tracking-wider mb-1 block">
                    {resetMode === "verify_phone"
                      ? "Registered Phone Number *"
                      : "Contact Phone (Optional)"}
                  </label>
                  <input
                    type="tel"
                    value={resetPhone}
                    onChange={(e) => setResetPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="input input-bordered input-sm w-full bg-emerald-50/40 border-emerald-200 focus:border-emerald-600 text-xs sm:text-sm text-slate-900"
                    required={resetMode === "verify_phone"}
                  />
                </div>

                {resetMode === "verify_phone" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] text-slate-600 font-semibold uppercase tracking-wider block">
                          New Password *
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowResetPass(!showResetPass)}
                          className="text-[10px] text-emerald-700 hover:underline"
                        >
                          {showResetPass ? "Hide" : "Show"}
                        </button>
                      </div>
                      <input
                        type={showResetPass ? "text" : "password"}
                        value={resetNewPass}
                        onChange={(e) => setResetNewPass(e.target.value)}
                        placeholder="Min 4 characters"
                        className="input input-bordered input-sm w-full bg-emerald-50/40 border-emerald-200 focus:border-emerald-600 text-xs sm:text-sm text-slate-900"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-600 font-semibold uppercase tracking-wider mb-1 block">
                        Confirm Password *
                      </label>
                      <input
                        type={showResetPass ? "text" : "password"}
                        value={resetConfirmPass}
                        onChange={(e) => setResetConfirmPass(e.target.value)}
                        placeholder="Re-enter password"
                        className="input input-bordered input-sm w-full bg-emerald-50/40 border-emerald-200 focus:border-emerald-600 text-xs sm:text-sm text-slate-900"
                        required
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="text-[11px] text-slate-600 font-semibold uppercase tracking-wider mb-1 block">
                      Note for Admin (Optional)
                    </label>
                    <input
                      type="text"
                      value={resetNote}
                      onChange={(e) => setResetNote(e.target.value)}
                      placeholder="e.g. Forgot my password, please reset"
                      className="input input-bordered input-sm w-full bg-emerald-50/40 border-emerald-200 focus:border-emerald-600 text-xs text-slate-900"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={resetLoading}
                  className="btn w-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 text-xs sm:text-sm font-semibold border-0 mt-2 rounded-xl"
                >
                  {resetLoading ? (
                    <span className="loading loading-spinner loading-sm" />
                  ) : resetMode === "verify_phone" ? (
                    "🔑 Reset Password Now"
                  ) : (
                    "📩 Send Reset Request to Admin"
                  )}
                </button>

                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => switchTab("signin")}
                    className="text-[11px] text-emerald-700 hover:underline font-semibold"
                  >
                    ← Back to Sign In
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
