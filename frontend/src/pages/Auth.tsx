import React, { useState } from "react";
import { Mail, Lock, User, ArrowRight } from "lucide-react";
import { UserProfile } from "../types";

interface AuthProps {
  mode: "login" | "signup";
  onSwitchMode: (mode: "login" | "signup") => void;
  onSuccess: (user: UserProfile) => void;
}

export const Auth: React.FC<AuthProps> = ({ mode, onSwitchMode, onSuccess }) => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const body = mode === "login" ? { email, password } : { full_name: fullName, email, password };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Authentication failed");
      onSuccess(data.user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-surface-card border border-outline-variant rounded-2xl p-8 shadow-card">
        <div className="mb-6">
          <span className="font-display font-bold text-xl text-primary tracking-tight">PlacementPro</span>
          <h1 className="font-display text-[28px] font-bold text-on-surface mt-3 leading-tight">
            {mode === "login" ? "Welcome Back" : "Create Account"}
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            {mode === "login"
              ? "Sign in to continue your journey across guided roadmaps and job openings."
              : "Start your personalized career acceleration journey today."}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-[10px] bg-red-50 border border-red-200 text-error text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <label className="block">
              <span className="text-[13px] font-medium text-on-surface block mb-1">Full Name</span>
              <div className="relative flex items-center">
                <User className="w-4 h-4 text-outline absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full pl-10 pr-4 py-2.5 rounded-[10px] bg-surface-card border border-outline-variant text-sm text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </div>
            </label>
          )}

          <label className="block">
            <span className="text-[13px] font-medium text-on-surface block mb-1">Email Address</span>
            <div className="relative flex items-center">
              <Mail className="w-4 h-4 text-outline absolute left-3 pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full pl-10 pr-4 py-2.5 rounded-[10px] bg-surface-card border border-outline-variant text-sm text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </div>
          </label>

          <label className="block">
            <span className="text-[13px] font-medium text-on-surface block mb-1">Password</span>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-outline absolute left-3 pointer-events-none" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-[10px] bg-surface-card border border-outline-variant text-sm text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </div>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[10px] bg-primary text-white font-semibold text-sm hover:bg-primary-container transition-colors duration-150 disabled:opacity-60"
          >
            <span>{loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-on-surface-variant">
          {mode === "login" ? (
            <>
              Don&apos;t have an account?{" "}
              <button onClick={() => onSwitchMode("signup")} className="text-primary font-semibold hover:underline">
                Create Account
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button onClick={() => onSwitchMode("login")} className="text-primary font-semibold hover:underline">
                Sign In
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
