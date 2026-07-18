/**
 * lib/validation.ts
 *
 * Shared request-body validation for API routes.
 *
 * Usage in a route handler:
 *   const parsed = await parseBody(req, MySchema);
 *   if (!parsed.ok) return parsed.response;   // 400 with field errors
 *   const { name } = parsed.data;             // fully typed + validated
 */

import { NextResponse } from "next/server";
import { z } from "zod";

// ─── Shared schemas ─────────────────────────────────────────────────────────

/**
 * Mongo ObjectId shape (24 hex chars). Project ids are ObjectIds, so filtering
 * on a malformed value makes Prisma throw a raw 500 mid-request. Routes that
 * take an `[id]` from the URL should validate it with `isValidObjectId` first
 * and return 404 for a bad shape, rather than letting the query throw.
 */
export const OBJECT_ID_REGEX = /^[a-f0-9]{24}$/i;

export function isValidObjectId(id: string): boolean {
  return OBJECT_ID_REGEX.test(id);
}

/**
 * Project creation body. Name is optional (the route defaults it to
 * "Untitled Project") but if present must be non-empty after trim.
 */
export const CreateProjectSchema = z.object({
  name: z.string().trim().max(100).optional(),
});

/** Rename/PATCH bodies that only carry a name. */
export const NameSchema = z.object({
  name: z.string().trim().min(1, "Name cannot be empty").max(64),
});

type ParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; response: NextResponse };

/**
 * Reads and validates a JSON request body against a zod schema.
 * Returns a discriminated result so callers can early-return the error
 * response without throwing. Never leaks internal error shapes.
 */
export async function parseBody<T extends z.ZodType>(
  req: Request,
  schema: T
): Promise<ParseResult<z.infer<T>>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 }
      ),
    };
  }

  const result = schema.safeParse(raw);
  if (!result.success) {
    // Surface the first field error as the message; include the flattened
    // map so clients can highlight individual fields if they want.
    const flat = result.error.flatten();
    const firstFieldError = Object.values(flat.fieldErrors)
      .flat()
      .find(Boolean);
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: firstFieldError ?? "Validation failed",
          fields: flat.fieldErrors,
        },
        { status: 400 }
      ),
    };
  }

  return { ok: true, data: result.data };
}
