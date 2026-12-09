import { NextResponse } from "next/server";
import type { ZodIssue } from "zod";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "APPROVAL_REQUIRED"
  | "FPO_APPROVAL_REQUIRED"
  | "BUYER_REVIEW_REQUIRED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export function apiError(
  status: number,
  code: ApiErrorCode,
  message: string,
  details: unknown[] = [],
  headers?: Record<string, string>
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        details,
      },
    },
    { status, headers }
  );
}

export function zodValidationError(issues: ZodIssue[]) {
  return apiError(
    400,
    "VALIDATION_ERROR",
    "Invalid request payload.",
    issues.map((i) => ({ path: i.path.join("."), message: i.message }))
  );
}
