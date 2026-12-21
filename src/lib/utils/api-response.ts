import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "@/lib/errors";

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "PASSWORD_CHANGE_REQUIRED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ApiErrorCode;
  public readonly fieldErrors?: Record<string, string[]>;

  constructor(
    code: ApiErrorCode,
    message: string,
    status: number,
    fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }

  static badRequest(message: string, fieldErrors?: Record<string, string[]>) {
    return new ApiError("BAD_REQUEST", message, 400, fieldErrors);
  }
  static unauthorized(message = "Authentication required.") {
    return new ApiError("UNAUTHORIZED", message, 401);
  }
  static forbidden(message = "Access denied.", code: ApiErrorCode = "FORBIDDEN") {
    return new ApiError(code, message, 403);
  }
  static notFound(message = "Resource not found.") {
    return new ApiError("NOT_FOUND", message, 404);
  }
  static conflict(message: string, fieldErrors?: Record<string, string[]>) {
    return new ApiError("CONFLICT", message, 409, fieldErrors);
  }
  static tooLarge(message = "Uploaded file exceeds size limit.") {
    return new ApiError("PAYLOAD_TOO_LARGE", message, 413);
  }
  static rateLimited(message = "Too many requests. Please try again later.") {
    return new ApiError("RATE_LIMITED", message, 429);
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function created<T>(data: T) {
  return NextResponse.json({ success: true, data }, { status: 201 });
}

export function paginated<T>(
  data: T[],
  meta: { page: number; pageSize: number; total: number }
) {
  return NextResponse.json({
    success: true,
    data,
    meta: {
      page: meta.page,
      pageSize: meta.pageSize,
      total: meta.total,
      totalPages: Math.max(1, Math.ceil(meta.total / meta.pageSize)),
    },
  });
}

function formatZodIssues(err: ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
    if (!fieldErrors[key]) fieldErrors[key] = [];
    fieldErrors[key].push(issue.message);
  }
  return fieldErrors;
}

export async function parseJsonBody<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw ApiError.badRequest("Invalid JSON request body.");
  }
}

export function handleApiError(error: unknown) {
  // Propagate Next.js dynamic bailouts cleanly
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

  if (error instanceof ApiError || error instanceof AppError) {
    return NextResponse.json(
      {
        success: false,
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
        success: false,
        error: {
          code: "VALIDATION_ERROR" satisfies ApiErrorCode,
          message: "Input validation failed.",
          fieldErrors: formatZodIssues(error),
        },
      },
      { status: 400 }
    );
  }

  // SQL Server error number mapping (tedious/mssql)
  const sqlErr = error as { number?: number; originalError?: { info?: { number?: number } } };
  const errNum = sqlErr?.number ?? sqlErr?.originalError?.info?.number;
  if (errNum === 2627 || errNum === 2601) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "CONFLICT" satisfies ApiErrorCode,
          message: "A record with the same unique value already exists.",
        },
      },
      { status: 409 }
    );
  }
  if (errNum === 547) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "BAD_REQUEST" satisfies ApiErrorCode,
          message: "Constraint violation: invalid reference or value range.",
        },
      },
      { status: 400 }
    );
  }

  console.error("[V1_API_ERROR]", error);
  return NextResponse.json(
    {
      success: false,
      error: {
        code: "INTERNAL_ERROR" satisfies ApiErrorCode,
        message: "An unexpected server error occurred.",
      },
    },
    { status: 500 }
  );
}
