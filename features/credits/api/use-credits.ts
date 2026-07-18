/**
 * features/credits/api/use-credits.ts
 *
 * Credit state for the UI. This is now a thin selector over the shared
 * `useUser` query (GET /api/user) rather than its own endpoint — the old
 * /api/user/credits route was folded into /api/user so plan/credits are
 * fetched once and can't disagree across caches.
 */

"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useUser, userKeys, type DbUser } from "@/features/user/api/use-user";

export function useCredits() {
  const { data, isLoading, error } = useUser();

  return {
    credits: data?.credits ?? 0,
    maxCredits: data?.maxCredits ?? 0,
    plan: data?.plan ?? "FREE",
    creditsResetAt: data?.creditsResetAt ?? null,
    canGenerate: data?.canGenerate ?? false,
    canEdit: data?.canEdit ?? false,
    isLoading,
    isError: !!error,
    creditPct: data
      ? Math.min(100, (data.credits / Math.max(data.maxCredits, 1)) * 100)
      : 0,
  };
}

/**
 * Invalidate the shared user query to pull fresh balance from the server.
 */
export function useInvalidateCredits() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: userKeys.profile() });
}

/**
 * Optimistically merge credit info returned from the generate API response
 * into the shared user cache — avoids a round-trip after generation. The
 * generate route returns { credits, maxCredits, canGenerate, ... }; we merge
 * so profile fields (name/email) already in cache are preserved.
 */
export function useUpdateCreditsFromResponse() {
  const queryClient = useQueryClient();
  return (creditInfo: Partial<DbUser>) => {
    queryClient.setQueryData<DbUser>(userKeys.profile(), (old) =>
      old ? { ...old, ...creditInfo } : (creditInfo as DbUser)
    );
  };
}
