"use client";

import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime, formatFileSize } from "@/lib/utils";

interface DetailResponse {
  data: {
    upload: {
      UploadId: string;
      FileName: string;
      FileSizeBytes: number;
      ImportMode: string;
      Status: string;
      TotalRows: number;
      InsertedCount: number;
      UpdatedCount: number;
      SkippedCount: number;
      ErrorCount: number;
      CreatedAt: string;
      UploadedByName: string;
      UploadedByEmail: string;
    };
    errors: Array<{
      UploadErrorId: string;
      RowNumber: number;
      ColumnName: string | null;
      ErrorCode: string;
      ErrorMessage: string;
    }>;
  };
}

export function StoreImportDetailClient({
  storeId,
  uploadId,
}: {
  storeId: string;
  uploadId: string;
}) {
  const { data, isLoading, isError, refetch } = useQuery<DetailResponse>({
    queryKey: ["v1-excel-upload-detail", storeId, uploadId],
    queryFn: async () => {
      const res = await fetch(`/api/v1/stores/${storeId}/excel-import/${uploadId}`);
      if (!res.ok) throw new Error("Failed to load upload batch");
      return res.json();
    },
  });

  if (isLoading) {
    return <Skeleton className="h-80 w-full rounded-xl" />;
  }

  if (isError || !data?.data) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-rose-600">Upload batch not found or unavailable.</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
          Retry
        </Button>
      </Card>
    );
  }

  const { upload, errors } = data.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={upload.FileName}
        description={`Uploaded ${formatDateTime(upload.CreatedAt)} by ${upload.UploadedByName} · ${formatFileSize(Number(upload.FileSizeBytes || 0))} · ${upload.ImportMode}`}
        actions={
          errors.length > 0 ? (
            <a
              href={`/api/v1/stores/${storeId}/excel-import/${upload.UploadId}/errors`}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-input bg-card px-4 text-sm font-medium hover:bg-secondary"
            >
              <Download className="h-4 w-4" />
              Download Error Report
            </a>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Status</p>
            <div className="mt-1.5">
              <Badge
                variant={
                  upload.Status === "COMPLETED"
                    ? "success"
                    : upload.Status === "PARTIAL"
                      ? "warning"
                      : upload.Status === "FAILED"
                        ? "danger"
                        : "info"
                }
              >
                {upload.Status}
              </Badge>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Rows</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{upload.TotalRows}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-emerald-700">Inserted</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-800">
              {upload.InsertedCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-teal-700">Updated</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-teal-800">
              {upload.UpdatedCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-amber-700">Skipped</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-amber-800">
              {upload.SkippedCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-rose-700">Failed</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-rose-800">
              {upload.ErrorCount}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Row Errors</CardTitle>
          <CardDescription>
            {errors.length === 0
              ? "Every row in this batch processed cleanly."
              : `Showing ${errors.length} row-level error(s) out of ${upload.ErrorCount}.`}
          </CardDescription>
        </CardHeader>
        {errors.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Excel Row #</TableHead>
                <TableHead>Error Code</TableHead>
                <TableHead>Message</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {errors.map((err) => (
                <TableRow key={err.UploadErrorId}>
                  <TableCell className="font-mono text-xs">{err.RowNumber}</TableCell>
                  <TableCell>
                    <Badge variant="danger" className="font-mono text-[11px]">
                      {err.ErrorCode}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-foreground">{err.ErrorMessage}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
