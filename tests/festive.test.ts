import { describe, expect, it } from "vitest";
import { getFestiveCountdown, isFestiveSeason, resolveFestive } from "@/hooks/use-festive";

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);

describe("festive season", () => {
  it("is on from Dec 1 to Jan 6 only", () => {
    expect(isFestiveSeason(d(2026, 11, 30))).toBe(false);
    expect(isFestiveSeason(d(2026, 12, 1))).toBe(true);
    expect(isFestiveSeason(d(2027, 1, 6))).toBe(true);
    expect(isFestiveSeason(d(2027, 1, 7))).toBe(false);
  });

  it("defaults to the season when nothing is stored", () => {
    expect(resolveFestive(null, d(2026, 12, 19))).toBe(true);
    expect(resolveFestive(null, d(2027, 7, 1))).toBe(false);
  });

  it("honours an override only within the season it was made in", () => {
    expect(resolveFestive("off:2027", d(2026, 12, 19))).toBe(false);
    expect(resolveFestive("off:2027", d(2027, 1, 3))).toBe(false);
    // Next December the seasonal default comes back
    expect(resolveFestive("off:2027", d(2027, 12, 2))).toBe(true);
    // An "on" choice never leaks into summer
    expect(resolveFestive("on:2027", d(2027, 7, 1))).toBe(false);
    // Legacy un-tagged values and off-season choices are ignored
    expect(resolveFestive("off", d(2026, 12, 19))).toBe(true);
    expect(resolveFestive("off:off-season", d(2026, 12, 19))).toBe(true);
  });

  it("counts down to Christmas, then greets the new year", () => {
    expect(getFestiveCountdown(d(2026, 12, 19))).toEqual({ kind: "countdown", days: 6 });
    expect(getFestiveCountdown(d(2026, 12, 25))).toEqual({ kind: "christmas" });
    expect(getFestiveCountdown(d(2026, 12, 28))).toEqual({ kind: "newyear", year: 2027 });
    expect(getFestiveCountdown(d(2027, 1, 2))).toEqual({ kind: "newyear", year: 2027 });
  });
});
