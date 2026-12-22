"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Users, Plus, KeyRound, Copy, Check } from "lucide-react";
import { toast } from "react-toastify";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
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
import { Pagination } from "@/components/shared/pagination";
import { formatDate } from "@/lib/utils";
import type { PaginationMeta } from "@/types";

interface StoreUserRow {
  StoreUserId: string;
  StoreId: string;
  StoreName: string;
  UserId: string;
  FullName: string;
  Email: string;
  RoleCode: string;
  StaffDesignation: string;
  IsPrimaryAdmin: boolean;
  MembershipActive: boolean;
  CanUpdateStock: boolean;
  CanUploadExcel: boolean;
  CanManageSettings: boolean;
  CanManageUsers: boolean;
  JoinedAt: string;
}

export function AdminUsersClient() {
  const qc = useQueryClient();
  const [searchInput, setSearchInput] = React.useState("");
  const [q, setQ] = React.useState("");
  const [role, setRole] = React.useState("all");
  const [storeFilter, setStoreFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const [showAdd, setShowAdd] = React.useState(false);
  const [tempCred, setTempCred] = React.useState<{ email: string; pwd: string } | null>(null);
  const [copied, setCopied] = React.useState(false);

  const [newUser, setNewUser] = React.useState({
    storeId: "",
    fullName: "",
    email: "",
    phone: "",
    roleCode: "STORE_STAFF",
    staffDesignation: "PHARMACIST",
  });
  const [creating, setCreating] = React.useState(false);

  React.useEffect(() => {
    const id = setTimeout(() => {
      setQ(searchInput.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(id);
  }, [searchInput]);

  const storesQuery = useQuery<{ data: Array<{ StoreId: string; StoreName: string }> }>({
    queryKey: ["v1-stores-dropdown"],
    queryFn: async () => {
      const res = await fetch("/api/v1/admin/stores?pageSize=100");
      if (!res.ok) return { data: [] };
      return res.json();
    },
  });

  const usersQuery = useQuery<{ data: StoreUserRow[]; meta: PaginationMeta }>({
    queryKey: ["v1-admin-users", q, role, storeFilter, page],
    queryFn: async () => {
      const sp = new URLSearchParams({ page: String(page), pageSize: "15", role });
      if (q) sp.set("q", q);
      if (storeFilter !== "all") sp.set("storeId", storeFilter);
      const res = await fetch(`/api/v1/admin/users?${sp.toString()}`);
      if (!res.ok) throw new Error("Failed to load users");
      return res.json();
    },
  });

  async function togglePermission(row: StoreUserRow, key: "canUpdateStock" | "canUploadExcel" | "canManageSettings" | "canManageUsers" | "isActive", val: boolean) {
    const res = await fetch(`/api/v1/stores/${row.StoreId}/users/${row.UserId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [key]: val }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(json?.error?.message || "Failed to update permission.");
      return;
    }
    toast.success("Updated user access.");
    qc.invalidateQueries({ queryKey: ["v1-admin-users"] });
  }

  async function handleReset(row: StoreUserRow) {
    const res = await fetch(`/api/v1/stores/${row.StoreId}/users/${row.UserId}/reset-password`, {
      method: "POST",
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(json?.error?.message || "Failed to reset password.");
      return;
    }
    setTempCred({ email: json.data.email, pwd: json.data.temporaryPassword });
    toast.success("Temporary password generated & sessions revoked.");
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    if (!newUser.storeId || !newUser.fullName || !newUser.email) {
      toast.error("Select a store and fill name and email.");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch(`/api/v1/stores/${newUser.storeId}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: newUser.fullName,
          email: newUser.email,
          phone: newUser.phone || null,
          roleCode: newUser.roleCode,
          staffDesignation: newUser.staffDesignation,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to create store user.");
        return;
      }
      setTempCred({ email: json.data.user.Email, pwd: json.data.temporaryPassword });
      setNewUser({ storeId: "", fullName: "", email: "", phone: "", roleCode: "STORE_STAFF", staffDesignation: "PHARMACIST" });
      setShowAdd(false);
      toast.success("Store user created.");
      qc.invalidateQueries({ queryKey: ["v1-admin-users"] });
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-4">
      {tempCred && (
        <Card className="border-amber-200 bg-amber-50/70">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-amber-900">One-time password for {tempCred.email}</p>
              <code className="mt-1 inline-block rounded bg-white px-2.5 py-1 font-mono text-sm font-semibold border border-amber-200">
                {tempCred.pwd}
              </code>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  await navigator.clipboard.writeText(tempCred.pwd);
                  setCopied(true);
                  toast.success("Copied.");
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                Copy
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setTempCred(null)}>
                Dismiss
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-2">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search user name, email, or store..."
              className="pl-9"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <Select className="w-44" value={storeFilter} onChange={(e) => { setStoreFilter(e.target.value); setPage(1); }}>
            <option value="all">All stores</option>
            {(storesQuery.data?.data ?? []).map((s) => (
              <option key={s.StoreId} value={s.StoreId}>{s.StoreName}</option>
            ))}
          </Select>
          <Select className="w-36" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
            <option value="all">All roles</option>
            <option value="STORE_ADMIN">Store Admin</option>
            <option value="STORE_STAFF">Store Staff</option>
          </Select>
        </div>
        <Button onClick={() => setShowAdd((v) => !v)}>
          <Plus className="h-4 w-4" />
          Add store user
        </Button>
      </div>

      {showAdd && (
        <Card>
          <CardHeader>
            <CardTitle>Create Store User / Admin</CardTitle>
            <CardDescription>Assign a new account to any registered medical store.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateUser} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Medical Store *</Label>
                <Select value={newUser.storeId} onChange={(e) => setNewUser((p) => ({ ...p, storeId: e.target.value }))}>
                  <option value="">Select store...</option>
                  {(storesQuery.data?.data ?? []).map((s) => (
                    <option key={s.StoreId} value={s.StoreId}>{s.StoreName}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Full Name *</Label>
                <Input value={newUser.fullName} onChange={(e) => setNewUser((p) => ({ ...p, fullName: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Email *</Label>
                <Input type="email" value={newUser.email} onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input value={newUser.phone} onChange={(e) => setNewUser((p) => ({ ...p, phone: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select value={newUser.roleCode} onChange={(e) => setNewUser((p) => ({ ...p, roleCode: e.target.value }))}>
                  <option value="STORE_STAFF">STORE_STAFF</option>
                  <option value="STORE_ADMIN">STORE_ADMIN</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Designation</Label>
                <Select value={newUser.staffDesignation} onChange={(e) => setNewUser((p) => ({ ...p, staffDesignation: e.target.value }))}>
                  <option value="PHARMACIST">Pharmacist</option>
                  <option value="INVENTORY_CLERK">Inventory Clerk</option>
                  <option value="STORE_STAFF">Store Staff</option>
                  <option value="STORE_ADMIN">Store Admin</option>
                </Select>
              </div>
              <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-3">
                <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
                <Button type="submit" isLoading={creating}>Create user</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="overflow-hidden">
        {usersQuery.isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
          </div>
        ) : !usersQuery.data || usersQuery.data.data.length === 0 ? (
          <EmptyState
            className="border-0 rounded-none"
            icon={<Users className="h-6 w-6" />}
            title="No store users found"
            description="Create store admins or staff accounts and assign granular permissions."
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Store</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Permissions (Stock / Excel / Users)</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Password</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usersQuery.data.data.map((u) => (
                  <TableRow key={u.StoreUserId}>
                    <TableCell>
                      <p className="font-medium text-foreground">{u.FullName}</p>
                      <p className="text-xs font-mono text-muted-foreground">{u.Email}</p>
                    </TableCell>
                    <TableCell className="text-sm">{u.StoreName}</TableCell>
                    <TableCell>
                      <Badge variant={u.RoleCode === "STORE_ADMIN" ? "info" : "secondary"}>
                        {u.StaffDesignation}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3 text-[11px]">
                        <label className="flex items-center gap-1 cursor-pointer">
                          <Switch checked={u.CanUpdateStock} onCheckedChange={(v) => togglePermission(u, "canUpdateStock", v)} />
                          Stock
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <Switch checked={u.CanUploadExcel} onCheckedChange={(v) => togglePermission(u, "canUploadExcel", v)} />
                          Excel
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <Switch checked={u.CanManageUsers} onCheckedChange={(v) => togglePermission(u, "canManageUsers", v)} />
                          Users
                        </label>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={u.MembershipActive}
                        disabled={u.IsPrimaryAdmin}
                        onCheckedChange={(v) => togglePermission(u, "isActive", v)}
                      />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(u.JoinedAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => handleReset(u)}>
                        <KeyRound className="h-3.5 w-3.5" />
                        Reset
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="border-t border-border p-4">
              <Pagination meta={usersQuery.data.meta} onPageChange={setPage} />
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
