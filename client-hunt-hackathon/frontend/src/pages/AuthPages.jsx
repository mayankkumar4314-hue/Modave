import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { extractApiError } from "../services/api";

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get("next") || "/profile";

  const { login } = useAuth();
  const { showToast } = useCart();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
      showToast("Welcome back to MODAVÉ.");
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(extractApiError(err, "Invalid email or password."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-modave-border bg-white p-8 shadow-atelier">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.24em] text-modave-rose">
          MODAVÉ Atelier
        </p>
        <h1 className="mt-2 text-center font-serif text-3xl font-semibold text-modave-ink">
          Sign In
        </h1>
        <p className="mt-1.5 text-center text-xs text-modave-muted">
          Access your bag, curated wishlist, and order history.
        </p>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-modave-muted" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] py-2.5 pl-10 pr-4 text-sm focus:border-modave-rose focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-modave-muted" />
              <input
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter your password"
                className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] py-2.5 pl-10 pr-10 text-sm focus:border-modave-rose focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-modave-muted hover:text-modave-ink"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-modave-ink py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-modave-rose disabled:opacity-60"
          >
            {loading ? "Signing In..." : "Sign In"}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>

        <div className="mt-6 rounded-2xl border border-modave-border/80 bg-modave-cream/55 p-3.5 text-center text-xs text-modave-muted">
          <p className="font-medium text-modave-ink">Sample Atelier Account</p>
          <p className="mt-0.5">atelier@modave.com • Modave2026!</p>
        </div>

        <p className="mt-6 text-center text-xs text-modave-muted">
          New to MODAVÉ?{" "}
          <Link
            to={`/register${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`}
            className="font-semibold text-modave-rose hover:underline"
          >
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get("next") || "/profile";

  const { register } = useAuth();
  const { showToast } = useCart();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (fullName.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError("Password must be at least 8 characters and include a letter and a number.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await register(fullName.trim(), email.trim(), password, confirmPassword);
      showToast("Welcome to MODAVÉ. Your account is ready.");
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(extractApiError(err, "Unable to create account."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-modave-border bg-white p-8 shadow-atelier">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.24em] text-modave-rose">
          Join MODAVÉ
        </p>
        <h1 className="mt-2 text-center font-serif text-3xl font-semibold text-modave-ink">
          Create Account
        </h1>
        <p className="mt-1.5 text-center text-xs text-modave-muted">
          Experience personalised styling, Virtual Try-On, and seamless checkout.
        </p>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-modave-muted" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                placeholder="Camille Laurent"
                className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] py-2.5 pl-10 pr-4 text-sm focus:border-modave-rose focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-modave-muted" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] py-2.5 pl-10 pr-4 text-sm focus:border-modave-rose focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-modave-muted" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Min. 8 chars with letter & number"
                className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] py-2.5 pl-10 pr-4 text-sm focus:border-modave-rose focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-modave-ink">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-modave-muted" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="Repeat password"
                className="w-full rounded-xl border border-modave-border bg-[#FFF9F5] py-2.5 pl-10 pr-4 text-sm focus:border-modave-rose focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-modave-ink py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-modave-rose disabled:opacity-60"
          >
            {loading ? "Creating Account..." : "Create Account"}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-modave-muted">
          Already have an account?{" "}
          <Link
            to={`/login${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`}
            className="font-semibold text-modave-rose hover:underline"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
