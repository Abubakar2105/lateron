/**
 * features/user/api/use-user.ts
 *
 * Single source of truth for user-scoped React Query keys and the shared
 * profile fetch. Every user-related cache entry hangs off `userKeys.all`
 * (["user"]), so `invalidateQueries({ queryKey: userKeys.all })` refreshes
 * profile + credits + usage in one call, and there are no hand-typed tuples
 * to drift out of sync.
 */

"use client";

import { useQuery } from "@tanstack/react-query";
import axios from "axios";

export const userKeys = {
  all: ["user"] as const,
  profile: () => [...userKeys.all, "profile"] as const,
  usage: () => [...userKeys.all, "usage"] as const,
};

/**
 * Merged user + credit shape returned by GET /api/user. This is the single
 * source of truth — the old /api/user/credits endpoint was folded in here, so
 * plan/credits are fetched once instead of by two queries with different
 * cache lifetimes that could disagree after a generation.
 */
export interface DbUser {
  name: string | null;
  email: string | null;
  plan: string;
  credits: number;
  maxCredits: number;
  creditsResetAt: string | null;
  canGenerate: boolean;
  canEdit: boolean;
}

async function fetchUser(): Promise<DbUser> {
  const res = await axios.get("/api/user");
  return res.data.user; // API nests the row under `user`
}

/** Shared profile+credits query used by the sidebar, settings, and useCredits. */
export function useUser() {
  return useQuery({
    queryKey: userKeys.profile(),
    queryFn: fetchUser,
    staleTime: 30_000,
  });
}
