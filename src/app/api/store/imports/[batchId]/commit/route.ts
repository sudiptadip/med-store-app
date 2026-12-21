import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { toErrorResponse } from "@/lib/errors";
import { requireStoreAdminApi } from "@/modules/auth/session";
import { commitImportBatch } from "@/modules/imports/import.service";
import { storeCacheTag } from "@/modules/stores/store.service";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ batchId: string }> }
) {
  try {
    const ctx = await requireStoreAdminApi();
    const { batchId } = await context.params;
    const result = await commitImportBatch(ctx, batchId);
    revalidatePath("/store");
    revalidatePath("/store/inventory");
    revalidatePath("/store/imports");
    revalidateTag(storeCacheTag(ctx.storeSlug), { expire: 0 });
    return NextResponse.json({ data: result });
  } catch (error) {
    return toErrorResponse(error);
  }
}
