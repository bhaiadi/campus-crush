"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { supabase } from "@/lib/supabase";

const GENDER_OPTIONS = [
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
  { value: "non-binary", label: "Non-binary" },
  { value: "prefer-not-to-say", label: "Prefer not to say" },
] as const;

type Gender = (typeof GENDER_OPTIONS)[number]["value"];

export default function OnboardingPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [year, setYear] = useState("");
  const [branch, setBranch] = useState("");
  const [videoIntroUrl, setVideoIntroUrl] = useState("");
  const [aestheticPrompt, setAestheticPrompt] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      setUserId(session.user.id);

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, bio, gender, year, branch, video_intro_url, aesthetic_prompt")
        .eq("id", session.user.id)
        .maybeSingle();

      if (profile) {
        setFullName(profile.full_name ?? "");
        setBio(profile.bio ?? "");
        setGender((profile.gender as Gender) ?? "");
        setYear(profile.year ?? "");
        setBranch(profile.branch ?? "");
        setVideoIntroUrl(profile.video_intro_url ?? "");
        setAestheticPrompt(profile.aesthetic_prompt ?? "");
      }

      setIsCheckingSession(false);
    };

    checkSession();
  }, [router]);

  const isFormValid =
    fullName.trim().length > 0 &&
    bio.trim().length > 0 &&
    year.trim().length > 0 &&
    branch.trim().length > 0 &&
    gender !== "";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isFormValid || !userId || isLoading) return;

    setIsLoading(true);

    const { error } = await supabase.from("profiles").upsert(
      {
        id: userId,
        full_name: fullName.trim(),
        bio: bio.trim(),
        gender,
        year: year.trim(),
        branch: branch.trim(),
        video_intro_url: videoIntroUrl.trim() || null,
        aesthetic_prompt: aestheticPrompt.trim() || null,
      },
      { onConflict: "id" },
    );

    setIsLoading(false);

    if (error) {
      toast.error(error.message || "Failed to save profile. Please try again.");
      return;
    }

    toast.success("Profile saved! Welcome to Campus Crush.");
    router.push("/");
  };

  if (isCheckingSession) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-[#0a0a0f] via-[#1a1025] to-[#0d1b2a]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-pink-400/30 border-t-pink-400" />
      </div>
    );
  }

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
          success: {
            iconTheme: {
              primary: "#34d399",
              secondary: "#0f0f14",
            },
          },
          error: {
            iconTheme: {
              primary: "#f87171",
              secondary: "#0f0f14",
            },
          },
        }}
      />

      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-pink-500/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-violet-600/15 blur-3xl"
      />

      <main className="relative z-10 flex flex-1 flex-col px-5 py-10 sm:py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="mx-auto w-full max-w-lg"
        >
          <header className="mb-8 text-center">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              <span className="bg-gradient-to-r from-pink-400 via-rose-400 to-fuchsia-500 bg-clip-text text-transparent">
                Set up your profile
              </span>
            </h1>
            <p className="mt-2 text-sm text-zinc-400 sm:text-base">
              Tell us a bit about yourself so others can find you on campus.
            </p>
          </header>

          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-black/40 backdrop-blur-md sm:p-8"
          >
            <div>
              <label
                htmlFor="fullName"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                placeholder="Your full name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 text-white placeholder:text-zinc-500 outline-none transition-all duration-200 focus:border-pink-400/60 focus:ring-4 focus:ring-pink-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="bio"
                className="mb-2 block text-sm font-medium text-zinc-300"
              >
                Bio
              </label>
              <textarea
                id="bio"
                rows={4}
                placeholder="Share a little about yourself, your interests, what you're looking for..."
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                className="w-full resize-none rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 text-white placeholder:text-zinc-500 outline-none transition-all duration-200 focus:border-pink-400/60 focus:ring-4 focus:ring-pink-500/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="year" className="mb-2 block text-sm font-medium text-zinc-300">
                  Year
                </label>
                <input
                  id="year"
                  type="text"
                  placeholder="e.g. Second Year"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 text-white placeholder:text-zinc-500 outline-none transition-all duration-200 focus:border-pink-400/60 focus:ring-4 focus:ring-pink-500/20"
                />
              </div>
              <div>
                <label htmlFor="branch" className="mb-2 block text-sm font-medium text-zinc-300">
                  Branch
                </label>
                <input
                  id="branch"
                  type="text"
                  placeholder="e.g. BTech CS"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 text-white placeholder:text-zinc-500 outline-none transition-all duration-200 focus:border-pink-400/60 focus:ring-4 focus:ring-pink-500/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="videoIntroUrl" className="mb-2 block text-sm font-medium text-zinc-300">
                Video Intro URL <span className="text-zinc-500">(optional)</span>
              </label>
              <input
                id="videoIntroUrl"
                type="url"
                placeholder="YouTube or Drive link"
                value={videoIntroUrl}
                onChange={(e) => setVideoIntroUrl(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 text-white placeholder:text-zinc-500 outline-none transition-all duration-200 focus:border-pink-400/60 focus:ring-4 focus:ring-pink-500/20"
              />
            </div>

            <div>
              <label htmlFor="aestheticPrompt" className="mb-2 block text-sm font-medium text-zinc-300">
                Aesthetic Prompt <span className="text-zinc-500">(optional)</span>
              </label>
              <input
                id="aestheticPrompt"
                type="text"
                placeholder="A Sunday well spent looks like..."
                value={aestheticPrompt}
                onChange={(e) => setAestheticPrompt(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 text-white placeholder:text-zinc-500 outline-none transition-all duration-200 focus:border-pink-400/60 focus:ring-4 focus:ring-pink-500/20"
              />
            </div>

            <fieldset>
              <legend className="mb-3 block text-sm font-medium text-zinc-300">
                Gender
              </legend>
              <div className="grid grid-cols-2 gap-3">
                {GENDER_OPTIONS.map((option) => {
                  const isSelected = gender === option.value;

                  return (
                    <label
                      key={option.value}
                      className={`relative flex cursor-pointer items-center justify-center rounded-xl border px-4 py-3.5 text-sm font-medium transition-all duration-200 ${
                        isSelected
                          ? "border-pink-400/60 bg-pink-500/15 text-pink-300 shadow-lg shadow-pink-500/10"
                          : "border-white/10 bg-black/20 text-zinc-400 hover:border-white/20 hover:bg-white/5 hover:text-zinc-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="gender"
                        value={option.value}
                        checked={isSelected}
                        onChange={() => setGender(option.value)}
                        className="sr-only"
                      />
                      {option.label}
                      {isSelected && (
                        <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-pink-400" />
                      )}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={!isFormValid || isLoading}
              className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-fuchsia-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-pink-500/25 transition-all duration-200 hover:shadow-xl hover:shadow-pink-500/35 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:shadow-none disabled:active:scale-100 sm:text-base"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                {isLoading ? (
                  <>
                    <svg
                      className="h-5 w-5 animate-spin"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      aria-hidden
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                    Saving...
                  </>
                ) : (
                  "Save Profile"
                )}
              </span>
            </button>
          </form>
        </motion.div>
      </main>
    </div>
  );
}
