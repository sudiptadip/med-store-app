import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { toErrorResponse } from "@/lib/errors";
import { requireSuperAdminApi } from "@/modules/auth/session";
import { listAuditLogs } from "@/modules/audit/audit.service";

const querySchema = z.object({
  storeId: z.string().trim().optional(),
  action: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdminApi();
    const sp = request.nextUrl.searchParams;
    const parsed = querySchema.parse({
      storeId: sp.get("storeId") || undefined,
      action: sp.get("action") || undefined,
      page: sp.get("page") ?? 1,
      pageSize: sp.get("pageSize") ?? 25,
    });
    const result = await listAuditLogs(parsed);
    return NextResponse.json(result);
  } catch (error) {
    return toErrorResponse(error);
  }
}
