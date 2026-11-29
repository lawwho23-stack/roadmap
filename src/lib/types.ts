export type ActionResult = { error?: string; success?: string; password?: string };
export type Plan = "monthly" | "annual";
export type ResourceView = {
  id: string; title: string; url: string; description: string; source: string;
  format: "video" | "article" | "documentation" | "course" | "website";
  level: "beginner" | "intermediate" | "advanced"; externalAccess: "free" | "paid";
  durationMinutes: number | null; lastCheckedAt: Date | null; tags: string[];
  bookmarked: boolean; completed: boolean; required?: boolean;
};
export type RoadmapView = { id: string; slug: string; title: string; description: string; sectionCount: number; resourceCount: number; requiredCount: number; completedCount: number };
export type PublicSettings = { configured: boolean; currency: string; monthlyPrice: number | null; annualPrice: number | null; paymentInstructions: string; contactUrl: string; contactLabel: string };
