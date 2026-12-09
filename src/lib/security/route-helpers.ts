import "server-only";
import type { NextResponse } from "next/server";
import type { ZodType, ZodTypeDef } from "zod";
import type { UserRole } from "@/domain/types";
import { apiError, zodValidationError } from "./api-response";
import {
  hasAllowedRole,
  resolveActor,
  type AuthenticatedActor,
} from "./auth-guard";
import { checkRateLimit } from "./rate-limit";

/**
 * Verifies same-origin for browser state-changing requests (CSRF defense-in-depth).
 * Requests without an Origin header (e.g. non-browser API clients with Bearer tokens)
 * still require a valid session/token checked by `resolveActor`.
 */
export function verifySameOriginIfPresent(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("host");
  if (!host) return false;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === host;
  } catch {
    return false;
  }
}

/**
 * Authenticates the actor, checks allowed roles, verifies same-origin CSRF on
 * mutations, and enforces sliding-window rate limiting.
 */
export async function requireActorAndRole(
  request: Request,
  allowedRoles: UserRole[],
  rateLimit?: { scope: string; maxRequests: number; windowMs: number }
): Promise<
  { ok: true; actor: AuthenticatedActor } | { ok: false; response: NextResponse }
> {
  if (!verifySameOriginIfPresent(request)) {
    return {
      ok: false,
      response: apiError(403, "FORBIDDEN", "Cross-origin mutation rejected."),
    };
  }

  const actor = await resolveActor(request);
  if (!actor) {
    return {
      ok: false,
      response: apiError(401, "UNAUTHENTICATED", "Authentication required."),
    };
  }

  if (actor.approvalStatus !== "active") {
    return {
      ok: false,
      response: apiError(
        403,
        "APPROVAL_REQUIRED",
        `Account approval status "${actor.approvalStatus}" prevents this operation.`
      ),
    };
  }

  if (!hasAllowedRole(actor, allowedRoles)) {
    return {
      ok: false,
      response: apiError(
        403,
        "FORBIDDEN",
        "Your active role is not authorized for this action."
      ),
    };
  }

  if (actor.role === "fpo_manager" && allowedRoles.includes("fpo_manager") && !allowedRoles.includes("farmer") && !actor.fpoId) {
    return {
      ok: false,
      response: apiError(
        403,
        "FPO_APPROVAL_REQUIRED",
        "An approved FPO organization assignment is required."
      ),
    };
  }

  if (actor.role === "buyer" && allowedRoles.includes("buyer") && !actor.buyerOrgId) {
    return {
      ok: false,
      response: apiError(
        403,
        "BUYER_REVIEW_REQUIRED",
        "An approved buyer organization assignment is required."
      ),
    };
  }

  if (rateLimit) {
    const rl = checkRateLimit(
      `${rateLimit.scope}:${actor.uid}`,
      rateLimit.maxRequests,
      rateLimit.windowMs
    );
    if (!rl.allowed) {
      return {
        ok: false,
        response: apiError(
          429,
          "RATE_LIMITED",
          "Too many requests. Please wait a moment.",
          [],
          { "Retry-After": String(rl.retryAfterSeconds) }
        ),
      };
    }
  }

  return { ok: true, actor };
}

/**
 * Safely parses a JSON request body and validates it against a Zod schema.
 */
export async function parseJsonBody<T>(
  request: Request,
  schema: ZodType<T, ZodTypeDef, unknown>
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return {
      ok: false,
      response: apiError(400, "VALIDATION_ERROR", "Malformed JSON body."),
    };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      response: zodValidationError(parsed.error.issues),
    };
  }

  return { ok: true, data: parsed.data };
}
