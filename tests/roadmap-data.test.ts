import { describe, expect, it } from "vitest";
import {
  ALL_RESOURCES,
  ALL_STEPS,
  ROADMAP,
  calculateCompletionStats,
} from "@/data/roadmap";
import { formatDuration } from "@/lib/utils";

describe("ROADMAP data integrity", () => {
  it("contains exactly 3 levels (01, 02, 03) with complete metadata", () => {
    expect(ROADMAP.levels).toHaveLength(3);
    expect(ROADMAP.levels.map(level => level.code)).toEqual(["01", "02", "03"]);

    for (const level of ROADMAP.levels) {
      expect(level.title.trim().length).toBeGreaterThan(0);
      expect(level.description.trim().length).toBeGreaterThan(0);
      expect(level.experienceNote.trim().length).toBeGreaterThan(0);
      expect(level.whatIBuilt.trim().length).toBeGreaterThan(0);
      expect(level.estimatedTime.trim().length).toBeGreaterThan(0);
      expect(level.dimensionLabel.trim().length).toBeGreaterThan(0);
    }
  });

  it("contains exactly 13 unique resources with valid https URLs in ALL_STEPS and ALL_RESOURCES", () => {
    expect(ALL_STEPS).toHaveLength(13);
    expect(ALL_RESOURCES).toHaveLength(13);

    const stepResourceIds = ALL_STEPS.map(step => step.resource.id);
    const resourceIds = ALL_RESOURCES.map(resource => resource.id);

    expect(new Set(stepResourceIds).size).toBe(13);
    expect(new Set(resourceIds).size).toBe(13);
    expect(stepResourceIds).toEqual(resourceIds);

    for (const resource of ALL_RESOURCES) {
      expect(resource.url.startsWith("https://")).toBe(true);
      expect(() => new URL(resource.url)).not.toThrow();
    }
  });

  it("assigns sequential globalOrder (1..13) and expected stepCodes per level", () => {
    expect(ALL_STEPS.map(step => step.globalOrder)).toEqual(
      Array.from({ length: 13 }, (_, index) => index + 1),
    );

    expect(ALL_STEPS.map(step => step.stepCode)).toEqual([
      "1.1",
      "1.2",
      "1.3",
      "1.4",
      "1.5",
      "2.1",
      "2.2",
      "2.3",
      "2.4",
      "3.1",
      "3.2",
      "3.3",
      "3.4",
    ]);
  });

  it("ensures every step has rich notes, tags, and free externalAccess", () => {
    for (const step of ALL_STEPS) {
      expect(step.learnedPart.trim().length).toBeGreaterThan(0);
      expect(step.whyThisSource.trim().length).toBeGreaterThan(0);
      expect(step.resource.personalNote.trim().length).toBeGreaterThan(0);
      expect(step.resource.tags.length).toBeGreaterThanOrEqual(1);
      expect(step.resource.externalAccess).toBe("free");
    }
  });
});

describe("calculateCompletionStats", () => {
  it("handles 0%, partial %, 100%, duplicate IDs, and empty lists", () => {
    const stepIds = ["step-1", "step-2", "step-3", "step-4"];

    expect(calculateCompletionStats([], stepIds)).toEqual({
      completed: 0,
      total: 4,
      percent: 0,
    });

    expect(calculateCompletionStats(["step-1"], ["step-1", "step-2", "step-3"])).toEqual({
      completed: 1,
      total: 3,
      percent: 33,
    });

    expect(calculateCompletionStats(stepIds, stepIds)).toEqual({
      completed: 4,
      total: 4,
      percent: 100,
    });

    expect(
      calculateCompletionStats(["step-1", "step-1", "step-3", "non-existent"], stepIds),
    ).toEqual({
      completed: 2,
      total: 4,
      percent: 50,
    });

    expect(calculateCompletionStats(["step-1"], [])).toEqual({
      completed: 0,
      total: 0,
      percent: 0,
    });

    expect(calculateCompletionStats([], [])).toEqual({
      completed: 0,
      total: 0,
      percent: 0,
    });
  });
});

describe("formatDuration", () => {
  it("formats null and minute durations into human-readable labels", () => {
    expect(formatDuration(null)).toBe("Self-paced");
    expect(formatDuration(25)).toBe("25 min");
    expect(formatDuration(60)).toBe("1h");
    expect(formatDuration(90)).toBe("1h 30m");
    expect(formatDuration(130)).toBe("2h 10m");
  });
});
