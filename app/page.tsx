"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Profile = {
  id: number;
  name: string;
  age: number;
  year: string;
  branch: string;
  college: string;
  bio: string;
  aesthetic_prompt: string;
  image: string;
};

const PROFILES: Profile[] = [
  {
    id: 1,
    name: "Ananya",
    age: 21,
    year: "Third Year",
    branch: "BTech CS",
    college: "IIT Delhi",
    bio: "Coffee enthusiast · Late-night coder · Looking for someone who gets campus life",
    aesthetic_prompt: "A Sunday well spent looks like filter coffee and a sunset walk",
    image:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=600&h=800&fit=crop&crop=face",
  },
  {
    id: 2,
    name: "Rohan",
    age: 22,
    year: "Fourth Year",
    branch: "Mechanical",
    college: "BITS Pilani",
    bio: "Gym rat · Formula Student team · Always down for a chai break",
    aesthetic_prompt: "Late night garage sessions and cold Maggi hits different",
    image:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&h=800&fit=crop&crop=face",
  },
  {
    id: 3,
    name: "Meera",
    age: 20,
    year: "Second Year",
    branch: "Electronics",
    college: "NIT Trichy",
    bio: "Amateur photographer · Festival hopper · Swears by south Indian filter coffee",
    aesthetic_prompt: "Golden hour on campus lawns with my camera",
    image:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&h=800&fit=crop&crop=face",
  },
  {
    id: 4,
    name: "Arjun",
    age: 23,
    year: "First Year",
    branch: "MBA",
    college: "IIM Bangalore",
    bio: "Startup dreamer · Debate club captain · Will trade stock tips for good memes",
    aesthetic_prompt: "Brainstorming at a tapri with chai and big ideas",
    image:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=600&h=800&fit=crop&crop=face",
  },
  {
    id: 5,
    name: "Kavya",
    age: 21,
    year: "Third Year",
    branch: "Biotechnology",
    college: "AIIMS Delhi",
    bio: "Lab by day, bookworm by night · Looking for deep conversations and long walks",
    aesthetic_prompt: "Rainy evenings, novels, and quiet library corners",
    image:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=600&h=800&fit=crop&crop=face",
  },
];

function ProfileCard({ profile }: { profile: Profile }) {
  return (
    <article className="w-full max-w-sm overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-2xl shadow-black/40 backdrop-blur-md">
      <div className="relative aspect-[3/4] w-full overflow-hidden">
        <Image
          src={profile.image}
          alt={`${profile.name}'s profile`}
          fill
          priority
          className="object-cover"
          sizes="(max-width: 640px) 100vw, 384px"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

        <div className="absolute bottom-0 left-0 right-0 p-5">
          <h2 className="text-2xl font-semibold text-white">
            {profile.name}, {profile.age}
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-300">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-4 w-4 shrink-0 text-pink-400"
              aria-hidden
            >
              <path d="M10.394 2.08a1 1 0 0 0-.788 0l-7 3a1 1 0 0 0 0 1.84L5.25 8.051a.999.999 0 0 1 .356-.257l4-1.714a1 1 0 0 1 .788 0l4 1.714a1 1 0 0 1 .356.257l2.643 1.13a1 1 0 0 0 0-1.84l-7-3Z" />
              <path d="M4.697 9.797a1 1 0 0 0-.356.257l-2.643 1.13a1 1 0 0 0 0 1.84l7 3a1 1 0 0 0 .788 0l7-3a1 1 0 0 0 0-1.84l-2.643-1.13a1 1 0 0 0-.356-.257l-4 1.714a1 1 0 0 1-.788 0l-4-1.714Z" />
            </svg>
            {profile.year} · {profile.branch} · {profile.college}
          </p>
        </div>
      </div>

      <div className="border-t border-white/10 px-5 py-4">
        <p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-1 text-xs font-medium text-fuchsia-200">
          <span aria-hidden>✨</span>
          {profile.aesthetic_prompt}
        </p>
        <p className="text-center text-sm leading-relaxed text-zinc-400">
          {profile.bio}
        </p>
      </div>
    </article>
  );
}

export default function Home() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [swipeDirection, setSwipeDirection] = useState<"left" | "right" | null>(
    null,
  );
  const [isCheckingProfile, setIsCheckingProfile] = useState(true);

  useEffect(() => {
    const checkProfile = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", session.user.id)
        .maybeSingle();

      if (!profile) {
        router.replace("/onboarding");
        return;
      }

      setIsCheckingProfile(false);
    };

    checkProfile();
  }, [router]);

  const currentProfile = PROFILES[index];
  const hasMore = index < PROFILES.length;
  const isAnimating = swipeDirection !== null;

  const handleSwipe = (direction: "left" | "right") => {
    if (isAnimating || !hasMore) return;
    setSwipeDirection(direction);
  };

  const handleAnimationComplete = () => {
    if (!swipeDirection) return;
    setIndex((prev) => prev + 1);
    setSwipeDirection(null);
  };

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-gradient-to-br from-[#0a0a0f] via-[#1a1025] to-[#0d1b2a]">
      {isCheckingProfile ? (
        <div className="flex flex-1 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-pink-400/30 border-t-pink-400" />
        </div>
      ) : (
        <>
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-pink-500/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-violet-600/15 blur-3xl"
      />

      <header className="relative z-10 px-6 pt-10 pb-4 text-center sm:pt-12">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          <span className="bg-gradient-to-r from-pink-400 via-rose-400 to-fuchsia-500 bg-clip-text text-transparent drop-shadow-sm">
            Campus Crush
          </span>
        </h1>
        <p className="mt-1 text-sm text-zinc-400">Find your match on campus</p>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 pb-8">
        <div className="relative flex w-full max-w-sm items-center justify-center">
          <AnimatePresence mode="wait">
            {hasMore && currentProfile ? (
              <motion.div
                key={currentProfile.id}
                className="w-full"
                initial={{ opacity: 0, scale: 0.92, y: 24 }}
                animate={
                  swipeDirection
                    ? swipeDirection === "left"
                      ? {
                          x: "-120%",
                          opacity: 0,
                          rotate: -18,
                          transition: { duration: 0.4, ease: "easeIn" },
                        }
                      : {
                          x: "120%",
                          opacity: 0,
                          rotate: 18,
                          transition: { duration: 0.4, ease: "easeIn" },
                        }
                    : {
                        x: 0,
                        opacity: 1,
                        rotate: 0,
                        scale: 1,
                        y: 0,
                        transition: { duration: 0.35, ease: "easeOut" },
                      }
                }
                onAnimationComplete={handleAnimationComplete}
              >
                <ProfileCard profile={currentProfile} />
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0, scale: 0.9, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                className="flex w-full flex-col items-center rounded-3xl border border-white/10 bg-white/5 px-8 py-14 text-center shadow-2xl shadow-black/40 backdrop-blur-md"
              >
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-pink-500/20 to-violet-500/20">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="h-8 w-8 text-pink-400"
                    aria-hidden
                  >
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                  </svg>
                </div>
                <h2 className="text-xl font-semibold text-white">
                  No more profiles around you
                </h2>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-zinc-400">
                  You&apos;ve seen everyone nearby. Check back later for new
                  campus crushes!
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {hasMore && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.35 }}
            className="mt-8 flex items-center justify-center gap-8 sm:gap-10"
          >
            <button
              type="button"
              aria-label="Reject profile"
              disabled={isAnimating}
              onClick={() => handleSwipe("left")}
              className="group flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-rose-600 shadow-lg shadow-red-500/30 transition-all duration-200 hover:scale-110 hover:shadow-xl hover:shadow-red-500/40 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100 sm:h-[4.5rem] sm:w-[4.5rem]"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-7 w-7 text-white transition-transform group-hover:rotate-90 group-disabled:group-hover:rotate-0 sm:h-8 sm:w-8"
                aria-hidden
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>

            <button
              type="button"
              aria-label="Like profile"
              disabled={isAnimating}
              onClick={() => handleSwipe("right")}
              className="group flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-green-600 shadow-lg shadow-green-500/30 transition-all duration-200 hover:scale-110 hover:shadow-xl hover:shadow-green-500/40 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100 sm:h-[5.5rem] sm:w-[5.5rem]"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-9 w-9 text-white transition-transform group-hover:scale-110 group-disabled:group-hover:scale-100 sm:h-10 sm:w-10"
                aria-hidden
              >
                <path d="m12 21.35-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35Z" />
              </svg>
            </button>
          </motion.div>
        )}
      </main>
        </>
      )}
    </div>
  );
}
