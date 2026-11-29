import { describe, expect, it } from "vitest";
import { addMembershipPeriod, calculateProgress, isMembershipActive, renewalBase } from "@/lib/membership";
describe("calendar membership periods", () => {
  it("clamps a January 31 renewal to February 28 and preserves UTC time", () => {
    expect(addMembershipPeriod(new Date("2027-01-31T13:15:30Z"), "monthly").toISOString()).toBe("2027-02-28T13:15:30.000Z");
  });
  it("handles leap years, leap-day annual renewals, and year boundaries", () => {
    expect(addMembershipPeriod(new Date("2028-01-31T00:00:00Z"), "monthly").toISOString()).toBe("2028-02-29T00:00:00.000Z");
    expect(addMembershipPeriod(new Date("2028-02-29T00:00:00Z"), "annual").toISOString()).toBe("2029-02-28T00:00:00.000Z");
    expect(addMembershipPeriod(new Date("2026-12-31T00:00:00Z"), "monthly").toISOString()).toBe("2027-01-31T00:00:00.000Z");
  });
  it("extends active access and starts expired access at payment time", () => {
    const paidAt = new Date("2026-11-28T00:00:00Z");
    expect(renewalBase(new Date("2026-12-10T00:00:00Z"), paidAt).toISOString()).toBe("2026-12-10T00:00:00.000Z");
    expect(renewalBase(new Date("2026-11-01T00:00:00Z"), paidAt)).toEqual(paidAt);
    expect(renewalBase(null, paidAt)).toEqual(paidAt);
  });
  it("denies not-started, expired and revoked memberships including exact expiry", () => {
    const now = new Date("2026-11-28T12:00:00Z");
    const valid = { startsAt: new Date("2026-11-01"), expiresAt: new Date("2026-12-01"), revokedAt: null };
    expect(isMembershipActive(valid, now)).toBe(true);
    expect(isMembershipActive({ ...valid, startsAt: new Date("2026-12-01") }, now)).toBe(false);
    expect(isMembershipActive({ ...valid, expiresAt: now }, now)).toBe(false);
    expect(isMembershipActive({ ...valid, revokedAt: now }, now)).toBe(false);
    expect(isMembershipActive(null, now)).toBe(false);
  });
});
describe("resource progress", () => {
  it("counts a resource reused across sections once and ignores optional-only completions", () => {
    expect(calculateProgress(["a", "a", "b"], ["a", "a", "optional"])).toEqual({ requiredCount: 2, completedCount: 1 });
    expect(calculateProgress([], ["optional"])).toEqual({ requiredCount: 0, completedCount: 0 });
  });
});
