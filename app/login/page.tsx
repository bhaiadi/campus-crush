"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { supabase } from "@/lib/supabase";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim().toLowerCase());
}

const inputClass =
  "w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 text-white placeholder:text-zinc-500 outline-none transition-all duration-200 focus:border-pink-400/60 focus:ring-4 focus:ring-pink-500/20";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loadingAction, setLoadingAction] = useState<"signin" | "signup" | null>(
    null,
  );

  const trimmedEmail = email.trim();
  const isEmailValid = isValidEmail(trimmedEmail);
  const showEmailError = trimmedEmail.length > 0 && !isEmailValid;
  const isFormValid =
    isEmailValid && password.length >= 6 && loadingAction === null;

  const emailBorderClass = useMemo(() => {
    if (showEmailError) return "border-red-500/60 focus:border-red-400 focus:ring-red-500/25";
    if (isEmailValid) return "border-emerald-500/40 focus:border-emerald-400 focus:ring-emerald-500/20";
    return "";
  }, [showEmailError, isEmailValid]);

  const handleSignIn = async () => {
    if (!isEmailValid || password.length < 6 || loadingAction) return;

    setLoadingAction("signin");

    const { error } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });

    setLoadingAction(null);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Welcome back!");
    router.push("/");
  };

  const handleSignUp = async () => {
    if (!isEmailValid || password.length < 6 || loadingAction) return;

    setLoadingAction("signup");

    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
    });

    setLoadingAction(null);

    if (error) {
      toast.error(error.message);
      return;
    }

    if (data.session) {
      toast.success("Account created! Welcome to Campus Crush.");
      router.push("/");
      return;
    }

    toast.success("Account created! Check your email to confirm, then sign in.");
  };

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-gradient-to-br from-[#0a0a0f] via-[#1a1025] to-[#0d1b2a]">
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 4000,
          style: {
            background: "rgba(15, 15, 20, 0.95)",
            color: "#f4f4f5",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: "12px",
            backdropFilter: "blur(12px)",
            fontSize: "14px",
            padding: "12px 16px",
          },
          success: { iconTheme: { primary: "#34d399", secondary: "#0f0f14" } },
          error: { iconTheme: { primary: "#f87171", secondary: "#0f0f14" } },
        }}
      />

      <div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-pink-500/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-violet-600/15 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute top-1/3 -left-24 h-56 w-56 rounded-full bg-fuchsia-600/10 blur-3xl" />

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-full max-w-md"
        >
          <header className="mb-10 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5 shadow-lg shadow-pink-500/10 backdrop-blur-md">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-8 w-8 text-pink-400" aria-hidden>
                <path d="m12 21.35-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35Z" />
              </svg>
            </div>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              <span className="bg-gradient-to-r from-pink-400 via-rose-400 to-fuchsia-500 bg-clip-text text-transparent drop-shadow-sm">
                Campus Crush
              </span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
              Sign in or create an account to start matching.
            </p>
          </header>

          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-black/40 backdrop-blur-md sm:p-8">
            <form
              className="space-y-5"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                handleSignIn();
              }}
            >
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-medium text-zinc-300">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`${inputClass} ${emailBorderClass}`}
                />
                {showEmailError && (
                  <p role="alert" className="mt-2 text-sm text-red-400">
                    Please enter a valid email address
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="mb-2 block text-sm font-medium text-zinc-300">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                />
                {password.length > 0 && password.length < 6 && (
                  <p role="alert" className="mt-2 text-sm text-red-400">
                    Password must be at least 6 characters
                  </p>
                )}
              </div>

              <div className="space-y-3 pt-1">
                <button
                  type="submit"
                  disabled={!isFormValid}
                  className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-fuchsia-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-pink-500/25 transition-all duration-200 hover:shadow-xl hover:shadow-pink-500/35 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:text-base"
                >
                  <span className="flex items-center justify-center gap-2">
                    {loadingAction === "signin" ? (
                      <>
                        <Spinner />
                        Signing in...
                      </>
                    ) : (
                      "Sign In"
                    )}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!isFormValid}
                  onClick={handleSignUp}
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3.5 text-sm font-semibold text-zinc-200 transition-all duration-200 hover:border-pink-400/40 hover:bg-white/10 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:text-base"
                >
                  {loadingAction === "signup" ? (
                    <span className="flex items-center justify-center gap-2">
                      <Spinner />
                      Creating account...
                    </span>
                  ) : (
                    "Sign Up"
                  )}
                </button>
              </div>

              <p className="text-center text-xs leading-relaxed text-zinc-500">
                Sign in to start matching on campus.
              </p>
            </form>
          </div>
        </motion.div>
      </main>
    </div>
  );
}

function Spinner() {
  return (
    <svg className="h-5 w-5 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden>
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}
