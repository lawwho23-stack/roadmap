"use client";
import { createAuthClient as createLocalAuthClient } from "better-auth/react";
import { createAuthClient as createManagedAuthClient } from "@neon/auth/next";

export const authClient = process.env.NEXT_PUBLIC_NEON_AUTH_ENABLED === "true"
  ? createManagedAuthClient()
  : createLocalAuthClient();
