"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, KeyRound, Laptop, LogOut } from "lucide-react";
import { toast } from "react-toastify";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";

interface SessionItem {
  sessionId: string;
  ipAddress: string | null;
  userAgent: string | null;
  expiresAt: string;
  lastSeenAt: string;
  isCurrent: boolean;
}

export function AdminSettingsClient() {
  const qc = useQueryClient();
  const [revoking, setRevoking] = React.useState(false);

  const meQuery = useQuery<{ data: { user: { fullName: string; email: string; roles: string[] } } }>({
    queryKey: ["v1-auth-me"],
    queryFn: async () => {
      const res = await fetch("/api/v1/auth/me");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const sessionsQuery = useQuery<{ data: { sessions: SessionItem[] } }>({
    queryKey: ["v1-auth-sessions"],
    queryFn: async () => {
      const res = await fetch("/api/v1/auth/sessions");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  async function handleRevokeOthers() {
    setRevoking(true);
    try {
      const res = await fetch("/api/v1/auth/sessions", { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error("Failed to revoke sessions.");
      } else {
        toast.success(`Signed out ${json.data.revokedCount} other session(s).`);
        qc.invalidateQueries({ queryKey: ["v1-auth-sessions"] });
      }
    } finally {
      setRevoking(false);
    }
  }

  const user = meQuery.data?.data.user;
  const sessions = sessionsQuery.data?.data.sessions ?? [];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Account &amp; Security
          </CardTitle>
          <CardDescription>Manage your Super Admin profile and password.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">{user?.fullName || "â€”"}</p>
            <p className="text-xs font-mono text-muted-foreground">{user?.email || "â€”"}</p>
            <div className="mt-2 flex gap-1.5">
              {(user?.roles ?? []).map((r) => (
                <Badge key={r} variant="info">{r}</Badge>
              ))}
            </div>
          </div>
          <Link
            href="/change-password"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-input bg-card px-4 text-sm font-medium hover:bg-secondary"
          >
            <KeyRound className="h-4 w-4" />
            Change password
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Laptop className="h-4 w-4 text-primary" />
              Active Sessions
            </CardTitle>
            <CardDescription>Revoke any unrecognized devices signed into your account.</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRevokeOthers}
            isLoading={revoking}
            disabled={sessions.filter((s) => !s.isCurrent).length === 0}
          >
            <LogOut className="h-4 w-4" />
            Sign out other devices
          </Button>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {sessions.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">No active sessions found.</p>
          ) : (
            sessions.map((s) => (
              <div key={s.sessionId} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-foreground">
                      {s.ipAddress || "Local session"}
                    </span>
                    {s.isCurrent && <Badge variant="success">Current device</Badge>}
                  </div>
                  <p className="truncate text-xs text-muted-foreground max-w-lg">
                    {s.userAgent || "Unknown browser"}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground whitespace-nowrap">
                  Last active: {formatDateTime(s.lastSeenAt)}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
