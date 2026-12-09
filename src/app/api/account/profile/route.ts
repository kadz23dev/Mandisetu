import { NextResponse } from "next/server";
import { z } from "zod";
import { SUPPORTED_LOCALES } from "@/domain/types";
import { apiError } from "@/lib/security/api-response";
import { requireAuthenticated } from "@/lib/security/permissions";
import { parseJsonBody, verifySameOriginIfPresent } from "@/lib/security/route-helpers";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sanitizeUserText } from "@/lib/security/sanitize";
import { updateOwnUserProfile } from "@/lib/store/repository";

const UpdateProfileSchema = z
  .object({
    displayName: z.string().min(2).max(80).optional(),
    district: z.string().min(2).max(80).optional(),
    preferredLocale: z.enum(SUPPORTED_LOCALES).optional(),
    primaryCommodity: z.string().min(2).max(60).optional(),
  })
  .strict();

export async function PATCH(request: Request) {
  if (!verifySameOriginIfPresent(request)) {
    return apiError(403, "FORBIDDEN", "Cross-origin profile update rejected.");
  }

  const auth = await requireAuthenticated(request);
  if (!auth.ok) return auth.response;

  const rl = checkRateLimit(`profile:${auth.actor.uid}`, 20, 60_000);
  if (!rl.allowed) {
    return apiError(429, "RATE_LIMITED", "Too many profile update requests.");
  }

  // Explicitly reject privilege escalation attempts via .strict() Zod schema
  const parsed = await parseJsonBody(request, UpdateProfileSchema);
  if (!parsed.ok) return parsed.response;

  const result = await updateOwnUserProfile(auth.actor, {
    displayName: parsed.data.displayName
      ? sanitizeUserText(parsed.data.displayName, 80)
      : undefined,
    district: parsed.data.district
      ? sanitizeUserText(parsed.data.district, 80)
      : undefined,
    preferredLocale: parsed.data.preferredLocale,
    primaryCommodity: parsed.data.primaryCommodity
      ? sanitizeUserText(parsed.data.primaryCommodity, 60)
      : undefined,
  });

  if (!result.ok) {
    return apiError(result.status, "CONFLICT", result.message);
  }
  return NextResponse.json({ profile: result.profile });
}
