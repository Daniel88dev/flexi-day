"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { appModeRedirect } from "@/lib/app-mode";
import { useAppMode } from "@/lib/use-app-mode";

/** Renders its children everywhere except inside the iPhone app's web sheet. */
export function HiddenInApp({ children }: { children: React.ReactNode }) {
  return useAppMode() ? null : children;
}

/** Keeps an app sheet off the landing page and billing, which show prices. */
export function AppModeGate({ children }: { children: React.ReactNode }) {
  const appMode = useAppMode();
  const pathname = usePathname();
  const router = useRouter();
  const target = appMode ? appModeRedirect(pathname) : null;

  useEffect(() => {
    if (target) router.replace(target);
  }, [target, router]);

  return target ? null : children;
}
