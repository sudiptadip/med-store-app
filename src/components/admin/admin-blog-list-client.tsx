"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  ExternalLink,
  Eye,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "react-toastify";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";

interface BlogPostRow {
  PostId: string;
  Title: string;
  Slug: string;
  Category: string | null;
  AuthorName: string;
  Status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  IsFeatured: boolean;
  ReadingTimeMinutes: number;
  ViewCount: number;
  NoIndex: boolean;
  PublishedAt: string | null;
  UpdatedAt: string;
}

interface BlogListResponse {
  data: {
    items: BlogPostRow[];
    stats: {
      total: number;
      published: number;
      drafts: number;
      archived: number;
      totalViews: number;
    };
    meta: {
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
    };
  };
  error?: { message?: string };
}

function formatDate(value: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function AdminBlogListClient() {
  const qc = useQueryClient();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("");
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const query = useQuery<BlogListResponse>({
    queryKey: ["admin-blog-posts", search, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (statusFilter) params.set("status", statusFilter);
      params.set("pageSize", "50");
      const res = await fetch(`/api/v1/admin/blog?${params.toString()}`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error?.message || "Failed to load blog posts.");
      }
      return json;
    },
  });

  async function togglePublish(post: BlogPostRow) {
    const nextStatus = post.Status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    setBusyId(post.PostId);
    try {
      const res = await fetch(`/api/v1/admin/blog/${post.PostId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to update post status.");
        return;
      }
      toast.success(
        nextStatus === "PUBLISHED"
          ? `Published "${post.Title}".`
          : `Moved "${post.Title}" back to drafts.`
      );
      qc.invalidateQueries({ queryKey: ["admin-blog-posts"] });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(post: BlogPostRow) {
    if (!window.confirm(`Delete "${post.Title}"? It will be hidden from the blog.`)) {
      return;
    }
    setBusyId(post.PostId);
    try {
      const res = await fetch(`/api/v1/admin/blog/${post.PostId}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to delete post.");
        return;
      }
      toast.success(`Deleted "${post.Title}".`);
      qc.invalidateQueries({ queryKey: ["admin-blog-posts"] });
    } finally {
      setBusyId(null);
    }
  }

  const stats = query.data?.data?.stats;
  const items = query.data?.data?.items ?? [];

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Total Posts
            </p>
            <p className="mt-1 text-2xl font-bold text-foreground">{stats?.total ?? "—"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Published
            </p>
            <p className="mt-1 text-2xl font-bold text-teal-700">{stats?.published ?? "—"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Drafts
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-700">{stats?.drafts ?? "—"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Total Views
            </p>
            <p className="mt-1 text-2xl font-bold text-foreground">
              {stats?.totalViews?.toLocaleString("en-IN") ?? "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters + New Post Button */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, slug, category, tags..."
              className="pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">All statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link href="/blog" target="_blank">
            <Button variant="outline" size="sm">
              <ExternalLink className="mr-1.5 h-4 w-4" />
              View Blog
            </Button>
          </Link>
          <Link href="/admin/blog/new">
            <Button size="sm">
              <Plus className="mr-1.5 h-4 w-4" />
              New Blog Post
            </Button>
          </Link>
        </div>
      </div>

      {/* Error State */}
      {query.isError && (
        <Card className="border-amber-200 bg-amber-50 p-6">
          <p className="text-sm font-semibold text-amber-900">Unable to load blog posts</p>
          <p className="mt-1 text-sm text-amber-800">
            {(query.error as Error)?.message || "Check your database connection."}
          </p>
          <p className="mt-2 text-xs text-amber-700">
            Make sure you have run{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
              database/11_create_blog_tables.sql
            </code>{" "}
            on <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">MedStorePlatformDb</code>.
          </p>
        </Card>
      )}

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {query.isLoading ? (
            <div className="space-y-3 p-6">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : !query.isError && items.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={<BookOpen className="h-6 w-6" />}
                title="No blog posts yet"
                description="Publish SEO-optimized pharmacy guides, compliance updates, and tips for medical stores."
                action={
                  <Link href="/admin/blog/new">
                    <Button size="sm">
                      <Plus className="mr-1.5 h-4 w-4" />
                      Write first post
                    </Button>
                  </Link>
                }
              />
            </div>
          ) : (
            !query.isError && (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Post</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Views</TableHead>
                      <TableHead>Published</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((post) => (
                      <TableRow key={post.PostId}>
                        <TableCell className="max-w-md">
                          <div className="flex items-start gap-2">
                            <div className="min-w-0">
                              <Link
                                href={`/admin/blog/${post.PostId}`}
                                className="font-medium text-foreground hover:text-primary hover:underline line-clamp-1"
                              >
                                {post.Title}
                              </Link>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                <span className="font-mono">/blog/{post.Slug}</span>
                                <span>· {post.ReadingTimeMinutes} min read</span>
                                {post.IsFeatured && (
                                  <span className="inline-flex items-center gap-0.5 text-amber-600 font-medium">
                                    <Star className="h-3 w-3 fill-amber-500" />
                                    Featured
                                  </span>
                                )}
                                {post.NoIndex && (
                                  <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                                    noindex
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {post.Category || "—"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              post.Status === "PUBLISHED"
                                ? "default"
                                : post.Status === "DRAFT"
                                  ? "secondary"
                                  : "outline"
                            }
                          >
                            {post.Status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right tabular-nums text-sm">
                          <span className="inline-flex items-center gap-1 text-muted-foreground">
                            <Eye className="h-3.5 w-3.5" />
                            {post.ViewCount}
                          </span>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                          {formatDate(post.PublishedAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busyId === post.PostId}
                              onClick={() => togglePublish(post)}
                            >
                              {post.Status === "PUBLISHED" ? "Unpublish" : "Publish"}
                            </Button>
                            {post.Status === "PUBLISHED" && (
                              <Link
                                href={`/blog/${post.Slug}`}
                                target="_blank"
                                aria-label="View live post"
                              >
                                <Button variant="ghost" size="icon" title="View live">
                                  <ExternalLink className="h-4 w-4" />
                                </Button>
                              </Link>
                            )}
                            <Link
                              href={`/admin/blog/${post.PostId}`}
                              aria-label="Edit post"
                            >
                              <Button variant="ghost" size="icon" title="Edit">
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Delete"
                              disabled={busyId === post.PostId}
                              onClick={() => handleDelete(post)}
                            >
                              <Trash2 className="h-4 w-4 text-rose-600" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )
          )}
        </CardContent>
      </Card>
    </div>
  );
}
