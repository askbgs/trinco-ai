"use client";

import { usePathname } from "next/navigation";

/** Hides site-wide chrome (e.g. the footer) on full-screen pages such as sign-in. */
export function ChromeGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/login" || pathname === "/register") return null;
  return <>{children}</>;
}
