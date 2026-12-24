"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { createClient } from "../lib/supabase/client";
import { permanent } from "../lib/supabase/session";

// Somente apresentação. As páginas e ações financeiras validam a sessão no servidor.
const SignedIn = createContext(false);
export function AccountNavigation({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    const { data } = createClient().auth.onAuthStateChange((_event, session) => {
      setSignedIn(permanent(session?.user ?? null));
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return <SignedIn.Provider value={signedIn}>{children}</SignedIn.Provider>;
}

export function useSignedIn() {
  return useContext(SignedIn);
}

export function FinancialLink({
  href,
  children,
  className,
}: {
  href: "/dashboard" | "/metas/nova";
  children: ReactNode;
  className: string;
}) {
  const signedIn = useSignedIn();
  return (
    <Link prefetch={false} href={signedIn ? href : "/conta"} className={className}>
      {children}
    </Link>
  );
}
