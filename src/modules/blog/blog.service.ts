import "server-only";
import { executeQuery, queryMany, queryOne, sql, type SqlParam } from "@/lib/db/mssql";
import type { AuthActor } from "@/lib/auth/guards";
import { ApiError } from "@/lib/utils/api-response";
import { recordAuditLog } from "@/modules/audit/audit-log.service";
import {
  estimateReadingTime,
  slugifyBlogTitle,
  type BlogStatus,
  type CreateBlogPostInput,
  type ListAdminBlogQuery,
  type ListPublicBlogQuery,
  type UpdateBlogPostInput,
} from "./blog.schemas";

export interface BlogPostSummary {
  PostId: string;
  Title: string;
  Slug: string;
  Excerpt: string | null;
  CoverImageUrl: string | null;
  CoverImageAlt: string | null;
  Category: string | null;
  Tags: string | null;
  AuthorName: string;
  Status: BlogStatus;
  IsFeatured: boolean;
  ReadingTimeMinutes: number;
  ViewCount: number;
  MetaTitle: string | null;
  MetaDescription: string | null;
  MetaKeywords: string | null;
  CanonicalUrl: string | null;
  OgImageUrl: string | null;
  NoIndex: boolean;
  PublishedAt: string | Date | null;
  CreatedAt: string | Date;
  UpdatedAt: string | Date;
}

export interface BlogPostDetail extends BlogPostSummary {
  Content: string;
  AuthorUserId: string | null;
}

export interface BlogCategoryCount {
  Category: string;
  PostCount: number;
}

export interface BlogSitemapEntry {
  Slug: string;
  UpdatedAt: string | Date;
  PublishedAt: string | Date | null;
}

const SUMMARY_COLUMNS = `
  [PostId], [Title], [Slug], [Excerpt], [CoverImageUrl], [CoverImageAlt],
  [Category], [Tags], [AuthorName], [Status], [IsFeatured], [ReadingTimeMinutes],
  [ViewCount], [MetaTitle], [MetaDescription], [MetaKeywords], [CanonicalUrl],
  [OgImageUrl], [NoIndex], [PublishedAt], [CreatedAt], [UpdatedAt]
`;

const DETAIL_COLUMNS = `
  ${SUMMARY_COLUMNS}, [Content], [AuthorUserId]
`;

function isMissingTableError(error: unknown): boolean {
  const err = error as { number?: number; originalError?: { info?: { number?: number } } };
  const errNum = err?.number ?? err?.originalError?.info?.number;
  return errNum === 208;
}

function handleBlogSqlError(error: unknown): never {
  if (isMissingTableError(error)) {
    throw ApiError.badRequest(
      "Blog table (dbo.BlogPosts) is not created yet. Run database/11_create_blog_tables.sql on MedStorePlatformDb first."
    );
  }
  const err = error as { number?: number; originalError?: { info?: { number?: number } } };
  const errNum = err?.number ?? err?.originalError?.info?.number;
  if (errNum === 2627 || errNum === 2601) {
    throw ApiError.conflict("A blog post with this URL slug already exists.", {
      slug: ["Choose a different unique slug."],
    });
  }
  throw error;
}

function normalizeUuid(value: string): string {
  const trimmed = value.trim();
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)
  ) {
    throw ApiError.badRequest("Invalid blog post ID.");
  }
  return trimmed;
}

// ============================================================================
// Admin operations (SUPER_ADMIN only — enforced in API route & server layout)
// ============================================================================

export async function listAdminBlogPosts(query: ListAdminBlogQuery): Promise<{
  items: BlogPostSummary[];
  total: number;
  stats: { total: number; published: number; drafts: number; archived: number; totalViews: number };
}> {
  try {
    const conditions: string[] = ["[DeletedAt] IS NULL"];
    const params: SqlParam[] = [];

    if (query.status) {
      conditions.push("[Status] = @status");
      params.push({ name: "status", type: sql.NVarChar(20), value: query.status });
    }

    if (query.category) {
      conditions.push("[Category] = @category");
      params.push({ name: "category", type: sql.NVarChar(100), value: query.category });
    }

    if (query.q) {
      conditions.push(
        "([Title] LIKE @search OR [Slug] LIKE @search OR [Tags] LIKE @search OR [Category] LIKE @search)"
      );
      params.push({ name: "search", type: sql.NVarChar(200), value: `%${query.q}%` });
    }

    const where = conditions.join(" AND ");
    const offset = (query.page - 1) * query.pageSize;

    const [items, countRow, statsRow] = await Promise.all([
      queryMany<BlogPostSummary>(
        `SELECT ${SUMMARY_COLUMNS}
         FROM [dbo].[BlogPosts]
         WHERE ${where}
         ORDER BY [UpdatedAt] DESC
         OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,
        [
          ...params,
          { name: "offset", type: sql.Int, value: offset },
          { name: "pageSize", type: sql.Int, value: query.pageSize },
        ]
      ),
      queryOne<{ Total: number }>(
        `SELECT COUNT(*) AS [Total] FROM [dbo].[BlogPosts] WHERE ${where}`,
        params
      ),
      queryOne<{
        Total: number;
        Published: number;
        Drafts: number;
        Archived: number;
        TotalViews: number;
      }>(
        `SELECT
           COUNT(*) AS [Total],
           SUM(CASE WHEN [Status] = N'PUBLISHED' THEN 1 ELSE 0 END) AS [Published],
           SUM(CASE WHEN [Status] = N'DRAFT' THEN 1 ELSE 0 END) AS [Drafts],
           SUM(CASE WHEN [Status] = N'ARCHIVED' THEN 1 ELSE 0 END) AS [Archived],
           ISNULL(SUM([ViewCount]), 0) AS [TotalViews]
         FROM [dbo].[BlogPosts]
         WHERE [DeletedAt] IS NULL`
      ),
    ]);

    return {
      items,
      total: Number(countRow?.Total ?? 0),
      stats: {
        total: Number(statsRow?.Total ?? 0),
        published: Number(statsRow?.Published ?? 0),
        drafts: Number(statsRow?.Drafts ?? 0),
        archived: Number(statsRow?.Archived ?? 0),
        totalViews: Number(statsRow?.TotalViews ?? 0),
      },
    };
  } catch (error) {
    handleBlogSqlError(error);
  }
}

export async function getAdminBlogPostById(postId: string): Promise<BlogPostDetail | null> {
  const validId = normalizeUuid(postId);
  try {
    return await queryOne<BlogPostDetail>(
      `SELECT ${DETAIL_COLUMNS}
       FROM [dbo].[BlogPosts]
       WHERE [PostId] = @postId AND [DeletedAt] IS NULL`,
      [{ name: "postId", type: sql.UniqueIdentifier, value: validId }]
    );
  } catch (error) {
    handleBlogSqlError(error);
  }
}

export async function createBlogPost(params: {
  actor: AuthActor;
  input: CreateBlogPostInput;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<BlogPostDetail> {
  const { actor, input, ipAddress, userAgent } = params;
  const slug = input.slug || slugifyBlogTitle(input.title);
  if (!slug || slug.length < 3) {
    throw ApiError.badRequest("Could not generate a valid slug from the title.", {
      slug: ["Enter a lowercase URL slug with at least 3 characters."],
    });
  }

  const readingTime = input.readingTimeMinutes ?? estimateReadingTime(input.content);
  const publishedAt =
    input.status === "PUBLISHED"
      ? input.publishedAt
        ? new Date(input.publishedAt)
        : new Date()
      : input.publishedAt
        ? new Date(input.publishedAt)
        : null;

  try {
    const inserted = await queryOne<BlogPostDetail>(
      `INSERT INTO [dbo].[BlogPosts] (
         [Title], [Slug], [Excerpt], [Content], [CoverImageUrl], [CoverImageAlt],
         [Category], [Tags], [AuthorName], [AuthorUserId], [Status], [IsFeatured],
         [ReadingTimeMinutes], [MetaTitle], [MetaDescription], [MetaKeywords],
         [CanonicalUrl], [OgImageUrl], [NoIndex], [PublishedAt]
       )
       OUTPUT ${DETAIL_COLUMNS.split(",")
         .map((c) => `INSERTED.${c.trim()}`)
         .join(", ")}
       VALUES (
         @title, @slug, @excerpt, @content, @coverImageUrl, @coverImageAlt,
         @category, @tags, @authorName, @authorUserId, @status, @isFeatured,
         @readingTimeMinutes, @metaTitle, @metaDescription, @metaKeywords,
         @canonicalUrl, @ogImageUrl, @noIndex, @publishedAt
       )`,
      [
        { name: "title", type: sql.NVarChar(200), value: input.title },
        { name: "slug", type: sql.NVarChar(200), value: slug },
        { name: "excerpt", type: sql.NVarChar(500), value: input.excerpt ?? null },
        { name: "content", type: sql.NVarChar(sql.MAX), value: input.content },
        { name: "coverImageUrl", type: sql.NVarChar(500), value: input.coverImageUrl ?? null },
        { name: "coverImageAlt", type: sql.NVarChar(200), value: input.coverImageAlt ?? null },
        { name: "category", type: sql.NVarChar(100), value: input.category ?? null },
        { name: "tags", type: sql.NVarChar(500), value: input.tags ?? null },
        { name: "authorName", type: sql.NVarChar(120), value: input.authorName },
        { name: "authorUserId", type: sql.UniqueIdentifier, value: actor.userId },
        { name: "status", type: sql.NVarChar(20), value: input.status },
        { name: "isFeatured", type: sql.Bit, value: input.isFeatured },
        { name: "readingTimeMinutes", type: sql.Int, value: readingTime },
        { name: "metaTitle", type: sql.NVarChar(160), value: input.metaTitle ?? null },
        { name: "metaDescription", type: sql.NVarChar(320), value: input.metaDescription ?? null },
        { name: "metaKeywords", type: sql.NVarChar(500), value: input.metaKeywords ?? null },
        { name: "canonicalUrl", type: sql.NVarChar(500), value: input.canonicalUrl ?? null },
        { name: "ogImageUrl", type: sql.NVarChar(500), value: input.ogImageUrl ?? null },
        { name: "noIndex", type: sql.Bit, value: input.noIndex },
        { name: "publishedAt", type: sql.DateTime2(3), value: publishedAt },
      ]
    );

    if (!inserted) {
      throw ApiError.badRequest("Failed to create blog post.");
    }

    await recordAuditLog({
      actorUserId: actor.userId,
      actorRoleCode: "SUPER_ADMIN",
      action: "BLOG_POST_CREATED",
      entityType: "BlogPost",
      entityId: inserted.PostId,
      newValues: { title: inserted.Title, slug: inserted.Slug, status: inserted.Status },
      ipAddress,
      userAgent,
    });

    return inserted;
  } catch (error) {
    handleBlogSqlError(error);
  }
}

export async function updateBlogPost(params: {
  actor: AuthActor;
  postId: string;
  input: UpdateBlogPostInput;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<BlogPostDetail> {
  const { actor, postId, input, ipAddress, userAgent } = params;
  const validId = normalizeUuid(postId);
  const existing = await getAdminBlogPostById(validId);
  if (!existing) {
    throw ApiError.notFound("Blog post not found.");
  }

  const nextTitle = input.title ?? existing.Title;
  const nextSlug = input.slug ?? existing.Slug;
  const nextContent = input.content ?? existing.Content;
  const nextStatus = input.status ?? existing.Status;
  const nextReadingTime =
    input.readingTimeMinutes ??
    (input.content !== undefined ? estimateReadingTime(nextContent) : existing.ReadingTimeMinutes);

  let nextPublishedAt: Date | null = existing.PublishedAt
    ? new Date(existing.PublishedAt)
    : null;
  if (input.publishedAt !== undefined) {
    nextPublishedAt = input.publishedAt ? new Date(input.publishedAt) : null;
  } else if (nextStatus === "PUBLISHED" && !nextPublishedAt) {
    nextPublishedAt = new Date();
  }

  try {
    const updated = await queryOne<BlogPostDetail>(
      `UPDATE [dbo].[BlogPosts]
       SET
         [Title] = @title,
         [Slug] = @slug,
         [Excerpt] = @excerpt,
         [Content] = @content,
         [CoverImageUrl] = @coverImageUrl,
         [CoverImageAlt] = @coverImageAlt,
         [Category] = @category,
         [Tags] = @tags,
         [AuthorName] = @authorName,
         [Status] = @status,
         [IsFeatured] = @isFeatured,
         [ReadingTimeMinutes] = @readingTimeMinutes,
         [MetaTitle] = @metaTitle,
         [MetaDescription] = @metaDescription,
         [MetaKeywords] = @metaKeywords,
         [CanonicalUrl] = @canonicalUrl,
         [OgImageUrl] = @ogImageUrl,
         [NoIndex] = @noIndex,
         [PublishedAt] = @publishedAt,
         [UpdatedAt] = SYSUTCDATETIME()
       OUTPUT ${DETAIL_COLUMNS.split(",")
         .map((c) => `INSERTED.${c.trim()}`)
         .join(", ")}
       WHERE [PostId] = @postId AND [DeletedAt] IS NULL`,
      [
        { name: "postId", type: sql.UniqueIdentifier, value: validId },
        { name: "title", type: sql.NVarChar(200), value: nextTitle },
        { name: "slug", type: sql.NVarChar(200), value: nextSlug },
        {
          name: "excerpt",
          type: sql.NVarChar(500),
          value: input.excerpt !== undefined ? input.excerpt : existing.Excerpt,
        },
        { name: "content", type: sql.NVarChar(sql.MAX), value: nextContent },
        {
          name: "coverImageUrl",
          type: sql.NVarChar(500),
          value: input.coverImageUrl !== undefined ? input.coverImageUrl : existing.CoverImageUrl,
        },
        {
          name: "coverImageAlt",
          type: sql.NVarChar(200),
          value: input.coverImageAlt !== undefined ? input.coverImageAlt : existing.CoverImageAlt,
        },
        {
          name: "category",
          type: sql.NVarChar(100),
          value: input.category !== undefined ? input.category : existing.Category,
        },
        {
          name: "tags",
          type: sql.NVarChar(500),
          value: input.tags !== undefined ? input.tags : existing.Tags,
        },
        { name: "authorName", type: sql.NVarChar(120), value: input.authorName ?? existing.AuthorName },
        { name: "status", type: sql.NVarChar(20), value: nextStatus },
        { name: "isFeatured", type: sql.Bit, value: input.isFeatured ?? existing.IsFeatured },
        { name: "readingTimeMinutes", type: sql.Int, value: nextReadingTime },
        {
          name: "metaTitle",
          type: sql.NVarChar(160),
          value: input.metaTitle !== undefined ? input.metaTitle : existing.MetaTitle,
        },
        {
          name: "metaDescription",
          type: sql.NVarChar(320),
          value: input.metaDescription !== undefined ? input.metaDescription : existing.MetaDescription,
        },
        {
          name: "metaKeywords",
          type: sql.NVarChar(500),
          value: input.metaKeywords !== undefined ? input.metaKeywords : existing.MetaKeywords,
        },
        {
          name: "canonicalUrl",
          type: sql.NVarChar(500),
          value: input.canonicalUrl !== undefined ? input.canonicalUrl : existing.CanonicalUrl,
        },
        {
          name: "ogImageUrl",
          type: sql.NVarChar(500),
          value: input.ogImageUrl !== undefined ? input.ogImageUrl : existing.OgImageUrl,
        },
        { name: "noIndex", type: sql.Bit, value: input.noIndex ?? existing.NoIndex },
        { name: "publishedAt", type: sql.DateTime2(3), value: nextPublishedAt },
      ]
    );

    if (!updated) {
      throw ApiError.notFound("Blog post not found.");
    }

    await recordAuditLog({
      actorUserId: actor.userId,
      actorRoleCode: "SUPER_ADMIN",
      action: "BLOG_POST_UPDATED",
      entityType: "BlogPost",
      entityId: updated.PostId,
      oldValues: { title: existing.Title, slug: existing.Slug, status: existing.Status },
      newValues: { title: updated.Title, slug: updated.Slug, status: updated.Status },
      ipAddress,
      userAgent,
    });

    return updated;
  } catch (error) {
    handleBlogSqlError(error);
  }
}

export async function deleteBlogPost(params: {
  actor: AuthActor;
  postId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<void> {
  const { actor, postId, ipAddress, userAgent } = params;
  const validId = normalizeUuid(postId);
  try {
    const existing = await queryOne<{ PostId: string; Title: string; Slug: string }>(
      `UPDATE [dbo].[BlogPosts]
       SET [DeletedAt] = SYSUTCDATETIME(), [UpdatedAt] = SYSUTCDATETIME()
       OUTPUT INSERTED.[PostId], INSERTED.[Title], INSERTED.[Slug]
       WHERE [PostId] = @postId AND [DeletedAt] IS NULL`,
      [{ name: "postId", type: sql.UniqueIdentifier, value: validId }]
    );

    if (!existing) {
      throw ApiError.notFound("Blog post not found.");
    }

    await recordAuditLog({
      actorUserId: actor.userId,
      actorRoleCode: "SUPER_ADMIN",
      action: "BLOG_POST_DELETED",
      entityType: "BlogPost",
      entityId: existing.PostId,
      oldValues: { title: existing.Title, slug: existing.Slug },
      ipAddress,
      userAgent,
    });
  } catch (error) {
    handleBlogSqlError(error);
  }
}

// ============================================================================
// Public read helpers (only PUBLISHED & non-deleted posts)
// ============================================================================

export async function listPublishedBlogPosts(query: ListPublicBlogQuery): Promise<{
  items: BlogPostSummary[];
  total: number;
  categories: BlogCategoryCount[];
  tableMissing: boolean;
}> {
  try {
    const conditions: string[] = [
      "[DeletedAt] IS NULL",
      "[Status] = N'PUBLISHED'",
      "([PublishedAt] IS NULL OR [PublishedAt] <= SYSUTCDATETIME())",
    ];
    const params: SqlParam[] = [];

    if (query.category) {
      conditions.push("[Category] = @category");
      params.push({ name: "category", type: sql.NVarChar(100), value: query.category });
    }

    if (query.tag) {
      conditions.push("[Tags] LIKE @tag");
      params.push({ name: "tag", type: sql.NVarChar(120), value: `%${query.tag}%` });
    }

    if (query.q) {
      conditions.push(
        "([Title] LIKE @search OR [Excerpt] LIKE @search OR [Tags] LIKE @search OR [Category] LIKE @search)"
      );
      params.push({ name: "search", type: sql.NVarChar(200), value: `%${query.q}%` });
    }

    const where = conditions.join(" AND ");
    const offset = (query.page - 1) * query.pageSize;

    const [items, countRow, categories] = await Promise.all([
      queryMany<BlogPostSummary>(
        `SELECT ${SUMMARY_COLUMNS}
         FROM [dbo].[BlogPosts]
         WHERE ${where}
         ORDER BY [IsFeatured] DESC, ISNULL([PublishedAt], [CreatedAt]) DESC
         OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,
        [
          ...params,
          { name: "offset", type: sql.Int, value: offset },
          { name: "pageSize", type: sql.Int, value: query.pageSize },
        ]
      ),
      queryOne<{ Total: number }>(
        `SELECT COUNT(*) AS [Total] FROM [dbo].[BlogPosts] WHERE ${where}`,
        params
      ),
      queryMany<BlogCategoryCount>(
        `SELECT [Category], COUNT(*) AS [PostCount]
         FROM [dbo].[BlogPosts]
         WHERE [DeletedAt] IS NULL
           AND [Status] = N'PUBLISHED'
           AND [Category] IS NOT NULL
           AND LTRIM(RTRIM([Category])) <> N''
         GROUP BY [Category]
         ORDER BY [PostCount] DESC, [Category] ASC`
      ),
    ]);

    return {
      items,
      total: Number(countRow?.Total ?? 0),
      categories,
      tableMissing: false,
    };
  } catch (error) {
    if (isMissingTableError(error)) {
      return { items: [], total: 0, categories: [], tableMissing: true };
    }
    throw error;
  }
}

export async function getPublishedBlogPostBySlug(
  slug: string
): Promise<BlogPostDetail | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized || normalized.length > 200) return null;
  try {
    return await queryOne<BlogPostDetail>(
      `SELECT ${DETAIL_COLUMNS}
       FROM [dbo].[BlogPosts]
       WHERE [Slug] = @slug
         AND [Status] = N'PUBLISHED'
         AND [DeletedAt] IS NULL
         AND ([PublishedAt] IS NULL OR [PublishedAt] <= SYSUTCDATETIME())`,
      [{ name: "slug", type: sql.NVarChar(200), value: normalized }]
    );
  } catch (error) {
    if (isMissingTableError(error)) return null;
    throw error;
  }
}

export async function getRelatedBlogPosts(params: {
  category: string | null;
  excludeSlug: string;
  limit?: number;
}): Promise<BlogPostSummary[]> {
  const limit = Math.min(Math.max(params.limit ?? 3, 1), 6);
  try {
    return await queryMany<BlogPostSummary>(
      `SELECT TOP (@limit) ${SUMMARY_COLUMNS}
       FROM [dbo].[BlogPosts]
       WHERE [DeletedAt] IS NULL
         AND [Status] = N'PUBLISHED'
         AND [Slug] <> @excludeSlug
         AND ([PublishedAt] IS NULL OR [PublishedAt] <= SYSUTCDATETIME())
       ORDER BY
         CASE WHEN @category IS NOT NULL AND [Category] = @category THEN 0 ELSE 1 END,
         ISNULL([PublishedAt], [CreatedAt]) DESC`,
      [
        { name: "limit", type: sql.Int, value: limit },
        { name: "excludeSlug", type: sql.NVarChar(200), value: params.excludeSlug },
        { name: "category", type: sql.NVarChar(100), value: params.category },
      ]
    );
  } catch (error) {
    if (isMissingTableError(error)) return [];
    throw error;
  }
}

export async function listPublishedBlogSitemapEntries(): Promise<BlogSitemapEntry[]> {
  try {
    return await queryMany<BlogSitemapEntry>(
      `SELECT [Slug], [UpdatedAt], [PublishedAt]
       FROM [dbo].[BlogPosts]
       WHERE [DeletedAt] IS NULL
         AND [Status] = N'PUBLISHED'
         AND [NoIndex] = 0
         AND ([PublishedAt] IS NULL OR [PublishedAt] <= SYSUTCDATETIME())
       ORDER BY ISNULL([PublishedAt], [CreatedAt]) DESC`
    );
  } catch {
    return [];
  }
}

export async function incrementBlogPostViews(postId: string): Promise<void> {
  try {
    await executeQuery(
      `UPDATE [dbo].[BlogPosts]
       SET [ViewCount] = [ViewCount] + 1
       WHERE [PostId] = @postId AND [DeletedAt] IS NULL`,
      [{ name: "postId", type: sql.UniqueIdentifier, value: postId }]
    );
  } catch {
    // Non-critical analytics update — never break page rendering
  }
}
