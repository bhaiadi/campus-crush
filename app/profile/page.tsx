"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Profile = {
  full_name: string;
  bio: string;
  gender: string;
  year: string;
  branch: string;
  video_intro_url: string | null;
  aesthetic_prompt: string | null;
};

const GENDER_LABELS: Record<string, string> = {
  woman: "Woman",
  man: "Man",
  "non-binary": "Non-binary",
  "prefer-not-to-say": "Prefer not to say",
};

export default function ProfilePage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!isMounted) return;

      if (!session?.user) {
        router.replace("/login");
        return;
      }

      setEmail(session.user.email ?? null);

      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, bio, gender, year, branch, video_intro_url, aesthetic_prompt")
        .eq("id", session.user.id)
        .maybeSingle();

      if (!isMounted) return;

      if (error || !data) {
        router.replace("/onboarding");
        return;
      }

      setProfile(data);
      setIsLoading(false);
    };

    loadProfile();
  }, [router]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await supabase.auth.signOut();
    router.replace("/login");
  };

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-[#0a0a0f] via-[#1a1025] to-[#0d1b2a]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-pink-400/30 border-t-pink-400" />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-gradient-to-br from-[#0a0a0f] via-[#1a1025] to-[#0d1b2a]">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-pink-500/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-violet-600/15 blur-3xl"
      />

      <main className="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col px-5 py-10 sm:py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <header className="mb-8 text-center">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-pink-400/30 bg-gradient-to-br from-pink-500/20 to-fuchsia-600/10 shadow-lg shadow-pink-500/10">
              <span className="text-3xl font-bold text-pink-400">
                {profile?.full_name?.charAt(0).toUpperCase() ?? "?"}
              </span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              <span className="bg-gradient-to-r from-pink-400 via-rose-400 to-fuchsia-500 bg-clip-text text-transparent">
                Your Profile
              </span>
            </h1>
            {email && (
              <p className="mt-1 text-sm text-zinc-500">{email}</p>
            )}
            {profile?.year && profile?.branch && (
              <p className="mt-2 text-sm text-pink-300/80">
                {profile.year} · {profile.branch}
              </p>
            )}
          </header>

          <div className="space-y-4 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-black/40 backdrop-blur-md sm:p-8">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Full Name
              </p>
              <p className="mt-1 text-lg font-semibold text-white">
                {profile?.full_name}
              </p>
            </div>

            <div className="border-t border-white/10 pt-4">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Bio
              </p>
              <p className="mt-1 text-sm leading-relaxed text-zinc-300">
                {profile?.bio}
              </p>
            </div>

            <div className="border-t border-white/10 pt-4">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Gender
              </p>
              <p className="mt-1 text-sm font-medium text-zinc-200">
                {GENDER_LABELS[profile?.gender ?? ""] ?? profile?.gender}
              </p>
            </div>

            <div className="border-t border-white/10 pt-4">
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Year & Branch
              </p>
              <p className="mt-1 text-sm font-medium text-zinc-200">
                {profile?.year} · {profile?.branch}
              </p>
            </div>

            {profile?.aesthetic_prompt && (
              <div className="border-t border-white/10 pt-4">
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Aesthetic Prompt
                </p>
                <p className="mt-2 inline-block rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-1.5 text-sm text-fuchsia-200">
                  ✨ {profile.aesthetic_prompt}
                </p>
              </div>
            )}

            {profile?.video_intro_url && (
              <div className="border-t border-white/10 pt-4">
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Video Intro
                </p>
                <a
                  href={profile.video_intro_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block text-sm text-pink-400 underline-offset-2 hover:underline"
                >
                  Watch intro →
                </a>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="mt-8 w-full rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3.5 text-sm font-semibold text-red-400 shadow-lg shadow-red-500/10 transition-all duration-200 hover:border-red-400/60 hover:bg-red-500/20 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
          >
            {isLoggingOut ? (
              <span className="flex items-center justify-center gap-2">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-red-400/30 border-t-red-400" />
                Logging out...
              </span>
            ) : (
              "Log Out"
            )}
          </button>
        </motion.div>
      </main>
    </div>
  );
}
