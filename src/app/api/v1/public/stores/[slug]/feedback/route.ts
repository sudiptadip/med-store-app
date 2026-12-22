import { NextRequest } from "next/server";
import { z } from "zod";
import { getClientIpFromRequest } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/rate-limit";
import { optionalString, slugSchema } from "@/lib/validations/common";
import { ApiError, created, handleApiError } from "@/lib/utils/api-response";
import { submitPublicFeedbackV1 } from "@/modules/public-store/public-store-v1.service";

const feedbackSchema = z.object({
  submissionType: z.enum(["FEEDBACK", "COMPLAINT"]),
  customerName: z.string().trim().min(2, "Please enter your name.").max(120),
  phone: optionalString(30),
  email: z
    .union([z.string().trim().toLowerCase().email("Enter a valid email.").max(160), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v ? v : null)),
  subject: optionalString(150),
  message: z.string().trim().min(8, "Please share at least 8 characters.").max(1000),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const validSlug = slugSchema.parse(slug);
    const ip = getClientIpFromRequest(request);
    const rl = checkRateLimit(`v1-pub-fb:${validSlug}:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      throw ApiError.rateLimited("Too many submissions. Please try again in a minute.");
    }

    const body = await request.json();
    const parsed = feedbackSchema.parse(body);

    const saved = await submitPublicFeedbackV1(validSlug, parsed);
    if (!saved) {
      throw ApiError.notFound("Medical store not found.");
    }

    return created(saved);
  } catch (error) {
    return handleApiError(error);
  }
}
