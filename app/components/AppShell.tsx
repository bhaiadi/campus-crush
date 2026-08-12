"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import BottomNav from "./BottomNav";

const HIDDEN_PATHS = ["/login", "/onboarding"];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [showNavPadding, setShowNavPadding] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    let isMounted = true;

    const updatePadding = async () => {
      if (HIDDEN_PATHS.includes(pathname)) {
        if (isMounted) setShowNavPadding(false);
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (isMounted) {
        setShowNavPadding(!!session?.user);
      }
    };

    updatePadding();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (HIDDEN_PATHS.includes(pathname)) {
        setShowNavPadding(false);
        return;
      }
      setShowNavPadding(!!session?.user);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [pathname, mounted]);

  return (
    <>
      <div className={mounted && showNavPadding ? "pb-20" : ""}>
        {children}
      </div>
      <BottomNav />
    </>
  );
}
