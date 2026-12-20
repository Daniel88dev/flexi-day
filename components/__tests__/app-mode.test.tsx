import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { AppModeGate, HiddenInApp } from "../app-mode";

const replace = vi.fn();
let pathname = "/";
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ replace }),
}));

function enterApp() {
  window.history.replaceState(null, "", "/groups/?app=ios");
}

beforeEach(() => {
  replace.mockClear();
  pathname = "/";
});

afterEach(() => {
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("HiddenInApp", () => {
  it("renders its children on the web", () => {
    render(<HiddenInApp>Upgrade</HiddenInApp>);
    expect(screen.getByText("Upgrade")).toBeInTheDocument();
  });

  it("renders nothing inside the app's sheet", () => {
    enterApp();
    render(<HiddenInApp>Upgrade</HiddenInApp>);
    expect(screen.queryByText("Upgrade")).not.toBeInTheDocument();
  });
});

describe("AppModeGate", () => {
  it("shows the landing page on the web", () => {
    render(<AppModeGate>Prices</AppModeGate>);
    expect(screen.getByText("Prices")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("sends an app sheet from the landing page to sign-in", () => {
    enterApp();
    render(<AppModeGate>Prices</AppModeGate>);
    expect(screen.queryByText("Prices")).not.toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith("/sign-in/");
  });

  it("lets an app sheet show any other page", () => {
    enterApp();
    pathname = "/groups/";
    render(<AppModeGate>Groups</AppModeGate>);
    expect(screen.getByText("Groups")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });
});
