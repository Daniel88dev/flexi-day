/**
 * App mode: the web app open in a sheet inside the iPhone app. App Review guideline 3.1.1(a)
 * forbids links toward purchases made outside the app, so app mode hides every way to billing and
 * prices. The app opens each page with `?app=ios`; the flag then lives in `sessionStorage`, which
 * lasts exactly as long as the sheet and survives the navigations inside it.
 */
export const APP_MODE_PARAM = "app";
const APP_MODE_VALUE = "ios";
const STORAGE_KEY = "flexi-day.app-mode";

/** Pages an app sheet must never show, and where each one sends the reader instead. */
const APP_MODE_REDIRECTS: Record<string, string> = {
  "/": "/sign-in/",
  "/billing": "/dashboard/",
};

/** Whether this tab is an app sheet. Records the flag the first time the page carries it. */
export function readAppMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const param = new URLSearchParams(window.location.search).get(APP_MODE_PARAM);
    if (param === APP_MODE_VALUE) window.sessionStorage.setItem(STORAGE_KEY, APP_MODE_VALUE);
    return window.sessionStorage.getItem(STORAGE_KEY) === APP_MODE_VALUE;
  } catch {
    return false;
  }
}

/** Where an app sheet goes instead of `pathname`, or null when the page may show. */
export function appModeRedirect(pathname: string): string | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return APP_MODE_REDIRECTS[path] ?? null;
}
