"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { formatDateTime } from "@/lib/utils";
import type { PaginationMeta } from "@/types";

interface V1AuditRow {
  AuditLogId: string;
  ActorRoleCode: string;
  ActorName: string | null;
  ActorEmail: string | null;
  StoreName: string | null;
  Action: string;
  EntityType: string;
  IpAddress: string | null;
  CreatedAt: string;
}

export function AdminAuditTable() {
  const [actionFilter, setActionFilter] = React.useState("");
  const [debouncedAction, setDebouncedAction] = React.useState("");
  const [page, setPage] = React.useState(1);

  React.useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedAction(actionFilter.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(id);
  }, [actionFilter]);

  const { data, isLoading, isError } = useQuery<{
    data: V1AuditRow[];
    meta: PaginationMeta;
  }>({
    queryKey: ["v1-admin-audit-logs", debouncedAction, page],
    queryFn: async () => {
      const sp = new URLSearchParams({ page: String(page), pageSize: "25" });
      if (debouncedAction) sp.set("action", debouncedAction);
      const res = await fetch(`/api/v1/admin/audit-logs?${sp.toString()}`);
      if (!res.ok) throw new Error("Failed to load audit logs");
      return res.json();
    },
  });

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Filter by action (e.g. STORE_, LOGIN, EXCEL)..."
          className="pl-9"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
        />
      </div>

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-9 w-full" />)}
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-sm text-rose-600">Could not load audit logs.</div>
        ) : !data || data.data.length === 0 ? (
          <EmptyState
            className="border-0 rounded-none"
            icon={<ClipboardList className="h-6 w-6" />}
            title="No audit events found"
            description="Platform logins, store changes, credential resets, and Excel imports appear here."
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp (UTC)</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Store</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>IP</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((log) => (
                  <TableRow key={log.AuditLogId}>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateTime(log.CreatedAt)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-[11px]">
                        {log.Action}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm text-foreground">{log.ActorName || "System / Anonymous"}</p>
                      <p className="text-xs text-muted-foreground">{log.ActorRoleCode}</p>
                    </TableCell>
                    <TableCell className="text-sm">
                      {log.StoreName ?? <span className="text-muted-foreground">Platform</span>}
                    </TableCell>
                    <TableCell className="text-xs font-mono text-muted-foreground">
                      {log.EntityType}
                    </TableCell>
                    <TableCell className="text-xs font-mono text-muted-foreground">
                      {log.IpAddress || "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="border-t border-border p-4">
              <Pagination meta={data.meta} onPageChange={setPage} />
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
