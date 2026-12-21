import { NextRequest } from "next/server";
import { slugSchema } from "@/lib/validations/common";
import { ApiError, handleApiError, ok } from "@/lib/utils/api-response";
import { getPublicStoreBySlugV1 } from "@/modules/public-store/public-store-v1.service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const validSlug = slugSchema.parse(slug);
    const store = await getPublicStoreBySlugV1(validSlug);

    if (!store) {
      throw ApiError.notFound("Medical store not found.");
    }

    return ok(store);
  } catch (error) {
    return handleApiError(error);
  }
}
