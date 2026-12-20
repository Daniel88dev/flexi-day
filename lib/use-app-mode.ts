"use client";

import { useSyncExternalStore } from "react";
import { readAppMode } from "@/lib/app-mode";

const subscribe = () => () => {};

/** True inside the iPhone app's web sheet. False during prerender, so the export ships links. */
export function useAppMode(): boolean {
  return useSyncExternalStore(subscribe, readAppMode, () => false);
}
