export type ActionResult = { error?: string; success?: string; password?: string };
export type Plan = "monthly" | "annual";
export type ResourceView = {
  id: string;
  title: string;
  url: string;
  description: string;
  personalNote: string;
  source: string;
  format: "video" | "article" | "documentation" | "course" | "website";
  level: "beginner" | "intermediate" | "advanced";
  externalAccess: "free" | "paid";
  durationMinutes: number | null;
  lastCheckedAt: Date | null;
  tags: string[];
  bookmarked: boolean;
  completed: boolean;
  required?: boolean;
  learnedPart?: string;
  whyThisSource?: string;
};
export type ResourceRoadmapUsage = {
  roadmapId: string;
  roadmapSlug: string;
  roadmapTitle: string;
  sectionId: string;
  sectionTitle: string;
  sectionNumber: number;
  learnedPart: string;
  whyThisSource: string;
  required: boolean;
};
export type ResourceDetailView = ResourceView & {
  roadmapUsages: ResourceRoadmapUsage[];
};
export type RoadmapView = {
  id: string;
  slug: string;
  title: string;
  description: string;
  authorIntro: string;
  sectionCount: number;
  resourceCount: number;
  requiredCount: number;
  completedCount: number;
  sourceNames: string[];
};
export type PublicSettings = {
  configured: boolean;
  currency: string;
  monthlyPrice: number | null;
  annualPrice: number | null;
  paymentInstructions: string;
  contactUrl: string;
  contactLabel: string;
};
