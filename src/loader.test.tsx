import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Loader from "./components/Loader";

afterEach(() => vi.useRealTimers());

const chip = () =>
  document.querySelector(".loader-hud")?.textContent?.trim() ?? "";

describe("ScamLens boot loader", () => {
  it("announces the wait once and keeps the beads decorative", () => {
    render(<Loader />);
    const status = document.querySelector('[role="status"]');
    expect(status?.querySelector("h1")?.textContent).toMatch(
      "Preparing your sanctuary",
    );
    // One announcement, one picture: the sweep and the chatter stay silent.
    expect(
      status?.querySelector(".loader-beads")?.getAttribute("aria-hidden"),
    ).toBe("true");
    expect(
      status?.querySelector(".loader-hud")?.getAttribute("aria-hidden"),
    ).toBe("true");
  });

  it("walks the chatter on a timer and stops when the gate appears", () => {
    vi.useFakeTimers();
    const view = render(<Loader />);
    expect(chip()).toBe("running · warming the lamp");
    act(() => void vi.advanceTimersByTime(2600));
    expect(chip()).toBe("running · letting Miso finish a nap");
    act(() => void vi.advanceTimersByTime(2600 * 2));
    expect(chip()).toBe("running · making room for your questions");
    view.unmount();
    expect(document.querySelector(".loader-stage")).toBeNull();
    act(() => void vi.advanceTimersByTime(6000));
  });

  it("holds a single quiet line when motion is reduced", () => {
    vi.useFakeTimers();
    render(<Loader reducedMotion />);
    act(() => void vi.advanceTimersByTime(9000));
    expect(chip()).toBe("running · warming the lamp");
  });
});
