import { NextResponse } from "next/server";
import { ZodError } from "zod";

export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "PASSWORD_CHANGE_REQUIRED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMITED"
  | "BAD_REQUEST"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly fieldErrors?: Record<string, string[]>;

  constructor(
    code: ErrorCode,
    message: string,
    status: number,
    fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }

  static badRequest(message: string, fieldErrors?: Record<string, string[]>) {
    return new AppError("BAD_REQUEST", message, 400, fieldErrors);
  }

  static validation(message = "Invalid input data.", fieldErrors?: Record<string, string[]>) {
    return new AppError("VALIDATION_ERROR", message, 400, fieldErrors);
  }

  static unauthenticated(message = "Authentication required.") {
    return new AppError("UNAUTHENTICATED", message, 401);
  }

  static forbidden(message = "You do not have permission to perform this action.") {
    return new AppError("FORBIDDEN", message, 403);
  }

  static passwordChangeRequired() {
    return new AppError(
      "PASSWORD_CHANGE_REQUIRED",
      "You must change your temporary password before continuing.",
      403
    );
  }

  static notFound(message = "The requested resource was not found.") {
    return new AppError("NOT_FOUND", message, 404);
  }

  static conflict(message: string, fieldErrors?: Record<string, string[]>) {
    return new AppError("CONFLICT", message, 409, fieldErrors);
  }

  static tooLarge(message = "Uploaded file exceeds the allowed size limit.") {
    return new AppError("PAYLOAD_TOO_LARGE", message, 413);
  }

  static rateLimited(message = "Too many requests. Please try again shortly.") {
    return new AppError("RATE_LIMITED", message, 429);
  }
}

export function zodToFieldErrors(error: ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    if (!fieldErrors[key]) fieldErrors[key] = [];
    fieldErrors[key].push(issue.message);
  }
  return fieldErrors;
}

export function toErrorResponse(error: unknown) {
  // Let Next.js Cache Components / prerender dynamic bailouts propagate cleanly
  if (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string" &&
    ((error as { digest: string }).digest === "HANGING_PROMISE_REJECTION" ||
      (error as { digest: string }).digest.startsWith("NEXT_"))
  ) {
    throw error;
  }

  if (error instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
        },
      },
      { status: error.status }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR" satisfies ErrorCode,
          message: "Please fix the highlighted validation errors.",
          fieldErrors: zodToFieldErrors(error),
        },
      },
      { status: 400 }
    );
  }

  // Prisma unique constraint error fallback
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  ) {
    return NextResponse.json(
      {
        error: {
          code: "CONFLICT" satisfies ErrorCode,
          message: "A record with the same unique value already exists.",
        },
      },
      { status: 409 }
    );
  }

  console.error("[API_ERROR]", error);
  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR" satisfies ErrorCode,
        message: "An unexpected server error occurred.",
      },
    },
    { status: 500 }
  );
}

export type ActionResult<T = void> =
  | { ok: true; data: T; message?: string }
  | {
      ok: false;
      error: {
        code: ErrorCode;
        message: string;
        fieldErrors?: Record<string, string[]>;
      };
    };

export function toActionError(error: unknown): ActionResult<never> {
  if (error instanceof AppError) {
    return {
      ok: false,
      error: {
        code: error.code,
        message: error.message,
        ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
      },
    };
  }
  if (error instanceof ZodError) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Please fix the highlighted fields.",
        fieldErrors: zodToFieldErrors(error),
      },
    };
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  ) {
    return {
      ok: false,
      error: {
        code: "CONFLICT",
        message: "A record with the same unique value already exists.",
      },
    };
  }
  console.error("[ACTION_ERROR]", error);
  return {
    ok: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "Something went wrong. Please try again.",
    },
  };
}
