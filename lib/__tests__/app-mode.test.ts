// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { appModeRedirect, readAppMode } from "../app-mode";

afterEach(() => {
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("readAppMode", () => {
  it("returns false for an ordinary visit", () => {
    window.history.replaceState(null, "", "/sign-up/");
    expect(readAppMode()).toBe(false);
  });

  it("returns true when the page carries ?app=ios", () => {
    window.history.replaceState(null, "", "/sign-up/?app=ios");
    expect(readAppMode()).toBe(true);
  });

  it("remembers the flag after navigating to a page without it", () => {
    window.history.replaceState(null, "", "/groups/?app=ios");
    readAppMode();
    window.history.replaceState(null, "", "/groups/detail/?id=1");
    expect(readAppMode()).toBe(true);
  });

  it("ignores any other value", () => {
    window.history.replaceState(null, "", "/sign-up/?app=android");
    expect(readAppMode()).toBe(false);
  });
});

describe("appModeRedirect", () => {
  it("sends the landing page to sign-in", () => {
    expect(appModeRedirect("/")).toBe("/sign-in/");
  });

  it("sends billing to the dashboard, with or without the trailing slash", () => {
    expect(appModeRedirect("/billing")).toBe("/dashboard/");
    expect(appModeRedirect("/billing/")).toBe("/dashboard/");
  });

  it("returns null for every other page", () => {
    expect(appModeRedirect("/groups/")).toBeNull();
    expect(appModeRedirect("/billing-help/")).toBeNull();
  });
});
