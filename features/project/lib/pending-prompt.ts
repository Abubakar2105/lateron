/**
 * features/project/lib/pending-prompt.ts
 *
 * Carries a prompt typed on the (logged-out) landing page across the Clerk login
 * round-trip and into a freshly created project.
 *
 * Why localStorage: logging in is a full navigation out to Clerk and back, so
 * component state and query caches are wiped. A URL param would work but leaks a
 * 2000-char prompt into history/referrers. localStorage survives the OAuth
 * round-trip and is same-origin only.
 *
 * Two keys, two stages:
 *  - PENDING key: set on the landing page before the login redirect; claimed
 *    once on the dashboard to create a project.
 *  - DRAFT key (project-scoped): set when navigating into the new project;
 *    claimed once by the ChatPanel to prefill its input.
 *
 * All access is guarded for SSR (no window) and wrapped so a disabled/full
 * localStorage never throws into the render path.
 */

// Keep prompts bounded to the server's accepted max (GenerateSchema caps at
// 2000) so a stashed value can't exceed what the API will take.
const MAX_PROMPT_CHARS = 2000;

const PENDING_KEY = "lateron:pending-prompt";
const draftKey = (projectId: string) => `lateron:project-draft:${projectId}`;

function safeGet(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private mode / quota / disabled storage — the feature just no-ops.
  }
}

function safeRemove(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

function normalize(prompt: string): string {
  return prompt.trim().slice(0, MAX_PROMPT_CHARS);
}

// ─── Pending prompt (landing → dashboard) ─────────────────────────────────────

/** Stash a landing-page prompt before redirecting to login. No-op if empty. */
export function setPendingPrompt(prompt: string): void {
  const clean = normalize(prompt);
  if (clean) safeSet(PENDING_KEY, clean);
}

/**
 * Read AND clear the pending prompt in one shot (claim semantics), so a refresh
 * or a second mount can't create a duplicate project. Returns null if none.
 */
export function claimPendingPrompt(): string | null {
  const value = safeGet(PENDING_KEY);
  if (value) safeRemove(PENDING_KEY);
  const clean = value ? normalize(value) : "";
  return clean || null;
}

// ─── Project draft (dashboard → project ChatPanel) ────────────────────────────

/** Stash the prompt under a project-scoped key when opening the new project. */
export function setProjectDraft(projectId: string, prompt: string): void {
  const clean = normalize(prompt);
  if (clean) safeSet(draftKey(projectId), clean);
}

/** Read AND clear the project draft (claim semantics) so it prefills only once. */
export function claimProjectDraft(projectId: string): string | null {
  const key = draftKey(projectId);
  const value = safeGet(key);
  if (value) safeRemove(key);
  const clean = value ? normalize(value) : "";
  return clean || null;
}
