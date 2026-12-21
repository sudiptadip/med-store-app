import { NextRequest, NextResponse } from "next/server";
import { AppError, toErrorResponse } from "@/lib/errors";
import { getPublicStoreBySlug } from "@/modules/stores/store.service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const store = await getPublicStoreBySlug(slug);
    if (!store) {
      throw AppError.notFound("Medical store not found.");
    }
    return NextResponse.json({ data: store });
  } catch (error) {
    return toErrorResponse(error);
  }
}
