import { afterEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Logo } from "../logo";

describe("Logo", () => {
  it("renders the flexiday wordmark by default", () => {
    render(<Logo />);
    expect(screen.getByText("flexi")).toBeInTheDocument();
    expect(screen.getByText("day")).toBeInTheDocument();
  });

  it("omits the wordmark when withWordmark is false", () => {
    render(<Logo withWordmark={false} />);
    expect(screen.queryByText("flexi")).not.toBeInTheDocument();
  });

  it("wraps in a link when href is set, plain span when null", () => {
    const { container, rerender } = render(<Logo href="/dashboard" />);
    expect(container.querySelector("a")).not.toBeNull();
    rerender(<Logo href={null} />);
    expect(container.querySelector("a")).toBeNull();
  });

  describe("inside the app's sheet", () => {
    afterEach(() => {
      window.sessionStorage.clear();
      window.history.replaceState(null, "", "/");
    });

    it("drops the link to the landing page but keeps other links", () => {
      window.history.replaceState(null, "", "/sign-up/?app=ios");
      const { container, rerender } = render(<Logo />);
      expect(container.querySelector("a")).toBeNull();
      rerender(<Logo href="/dashboard" />);
      expect(container.querySelector("a")).not.toBeNull();
    });
  });
});
