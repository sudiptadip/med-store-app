import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { SITE_NAME, SITE_UNIT } from "@/lib/seo";
import { getPublishedBlogPostBySlug } from "@/modules/blog/blog.service";

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function BlogPostOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPublishedBlogPostBySlug(slug);
  const logoBuffer = await readFile(
    join(process.cwd(), "public/brand/upgrade-pharma-logo.png")
  );
  const logoDataUri = `data:image/png;base64,${logoBuffer.toString("base64")}`;

  const title = post?.Title || `${SITE_NAME} Blog`;
  const category = post?.Category || "Pharmacy Guide";
  const author = post?.AuthorName || `${SITE_NAME} Editorial`;
  const readTime = post ? `${post.ReadingTimeMinutes} min read` : "";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0b1622",
          color: "#ffffff",
          padding: "60px 72px",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoDataUri}
              alt={SITE_NAME}
              width={54}
              height={54}
              style={{ width: 54, height: 54, borderRadius: 14, border: "2px solid #2dd4bf" }}
            />
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 26, fontWeight: 700 }}>{SITE_NAME}</span>
              <span style={{ fontSize: 15, color: "#94a3b8" }}>{SITE_UNIT}</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              borderRadius: 999,
              border: "1px solid #0f766e",
              backgroundColor: "rgba(15, 118, 110, 0.25)",
              color: "#5eead4",
              padding: "8px 20px",
              fontSize: 16,
              fontWeight: 600,
            }}
          >
            {category}
          </div>
        </div>

        {/* Title */}
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 980 }}>
          <div
            style={{
              fontSize: title.length > 70 ? 46 : 54,
              fontWeight: 700,
              lineHeight: 1.15,
              letterSpacing: "-0.025em",
              color: "#ffffff",
            }}
          >
            {title}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #1e293b",
            paddingTop: 24,
            fontSize: 18,
            color: "#94a3b8",
          }}
        >
          <span style={{ color: "#e2e8f0", fontWeight: 600 }}>{author}</span>
          <span>{readTime ? `${readTime} · ${SITE_NAME} Blog` : `${SITE_NAME} Blog`}</span>
        </div>
      </div>
    ),
    size
  );
}
