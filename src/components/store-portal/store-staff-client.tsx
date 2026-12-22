"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  UserPlus,
  KeyRound,
  Trash2,
  Copy,
  X,
  Users,
  Shield,
} from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { formatDateTime } from "@/lib/utils";
import type { PaginationMeta } from "@/types";

interface StaffRow {
  StoreUserId: string;
  StoreId: string;
  UserId: string;
  FullName: string;
  Email: string;
  Phone: string | null;
  RoleCode: string | null;
  StaffDesignation: string;
  IsPrimaryAdmin: boolean;
  MembershipActive: boolean;
  UserActive: boolean;
  CanUpdateStock: boolean;
  CanUploadExcel: boolean;
  CanManageSettings: boolean;
  CanManageUsers: boolean;
  LastLoginAt: string | null;
}

export function StoreStaffClient({
  storeId,
  currentUserId,
  canManage,
}: {
  storeId: string;
  currentUserId: string;
  canManage: boolean;
}) {
  const qc = useQueryClient();
  const [searchInput, setSearchInput] = React.useState("");
  const [q, setQ] = React.useState("");
  const [page, setPage] = React.useState(1);

  const [showAdd, setShowAdd] = React.useState(false);
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [designation, setDesignation] = React.useState("PHARMACIST");
  const [canUpdateStock, setCanUpdateStock] = React.useState(true);
  const [canUploadExcel, setCanUploadExcel] = React.useState(false);
  const [canManageSettings, setCanManageSettings] = React.useState(false);
  const [canManageUsers, setCanManageUsers] = React.useState(false);
  const [creating, setCreating] = React.useState(false);

  const [tempCreds, setTempCreds] = React.useState<{
    title: string;
    email: string;
    password: string;
  } | null>(null);

  const [removeTarget, setRemoveTarget] = React.useState<StaffRow | null>(null);
  const [removing, setRemoving] = React.useState(false);
  const [resetTarget, setResetTarget] = React.useState<StaffRow | null>(null);
  const [resetting, setResetting] = React.useState(false);

  React.useEffect(() => {
    const t = setTimeout(() => {
      setQ(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const staffQuery = useQuery<{ data: StaffRow[]; meta: PaginationMeta }>({
    queryKey: ["v1-store-staff", storeId, q, page],
    queryFn: async () => {
      const sp = new URLSearchParams({ page: String(page), pageSize: "15" });
      if (q) sp.set("q", q);
      const res = await fetch(`/api/v1/stores/${storeId}/users?${sp.toString()}`);
      if (!res.ok) throw new Error("Failed to load staff accounts");
      return res.json();
    },
  });

  async function handleAddStaff(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch(`/api/v1/stores/${storeId}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim() || null,
          staffDesignation: designation,
          roleCode: designation === "STORE_ADMIN" ? "STORE_ADMIN" : "STORE_STAFF",
          canUpdateStock,
          canUploadExcel,
          canManageSettings,
          canManageUsers,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to add staff member.");
        return;
      }
      setShowAdd(false);
      setFullName("");
      setEmail("");
      setPhone("");
      setDesignation("PHARMACIST");
      setCanUpdateStock(true);
      setCanUploadExcel(false);
      setCanManageSettings(false);
      setCanManageUsers(false);
      setTempCreds({
        title: "Staff account created",
        email: json.data.user.Email,
        password: json.data.temporaryPassword,
      });
      toast.success("Staff member added.");
      await qc.invalidateQueries({ queryKey: ["v1-store-staff", storeId] });
    } catch {
      toast.error("Network error while creating staff account.");
    } finally {
      setCreating(false);
    }
  }

  async function patchMember(
    userId: string,
    payload: Record<string, boolean | string>,
    successMsg: string
  ) {
    try {
      const res = await fetch(`/api/v1/stores/${storeId}/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to update staff permissions.");
        return;
      }
      toast.success(successMsg);
      await qc.invalidateQueries({ queryKey: ["v1-store-staff", storeId] });
    } catch {
      toast.error("Network error while updating staff member.");
    }
  }

  async function handleResetPassword() {
    if (!resetTarget) return;
    setResetting(true);
    try {
      const res = await fetch(
        `/api/v1/stores/${storeId}/users/${resetTarget.UserId}/reset-password`,
        { method: "POST" }
      );
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to reset password.");
        return;
      }
      setTempCreds({
        title: "Password reset (active sessions revoked)",
        email: json.data.email,
        password: json.data.temporaryPassword,
      });
      setResetTarget(null);
      toast.success("Temporary password generated.");
    } catch {
      toast.error("Network error while resetting password.");
    } finally {
      setResetting(false);
    }
  }

  async function handleRemove() {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      const res = await fetch(`/api/v1/stores/${storeId}/users/${removeTarget.UserId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to remove staff member.");
        return;
      }
      toast.success("Staff member deactivated and signed out.");
      setRemoveTarget(null);
      await qc.invalidateQueries({ queryKey: ["v1-store-staff", storeId] });
    } catch {
      toast.error("Network error while removing staff member.");
    } finally {
      setRemoving(false);
    }
  }

  const rows = staffQuery.data?.data ?? [];
  const pagination = staffQuery.data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search staff by name or email..."
            className="pl-9"
          />
        </div>
        {canManage && (
          <Button onClick={() => setShowAdd(true)}>
            <UserPlus className="h-4 w-4" />
            Add Staff Member
          </Button>
        )}
      </div>

      <Card className="overflow-hidden">
        {staffQuery.isLoading ? (
          <div className="space-y-2 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : staffQuery.isError ? (
          <div className="p-8 text-center">
            <p className="text-sm text-rose-600">Failed to load staff members.</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => staffQuery.refetch()}>
              Retry
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No staff users found"
              description="Add pharmacists or inventory clerks to delegate stock updates inside your store."
            />
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Staff Member</TableHead>
                  <TableHead>Designation</TableHead>
                  <TableHead className="text-center">Stock</TableHead>
                  <TableHead className="text-center">Excel</TableHead>
                  <TableHead className="text-center">Settings</TableHead>
                  <TableHead className="text-center">Users</TableHead>
                  <TableHead className="text-center">Active</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((member) => {
                  const isAdminRow =
                    member.IsPrimaryAdmin ||
                    member.RoleCode === "STORE_ADMIN" ||
                    member.StaffDesignation === "OWNER" ||
                    member.StaffDesignation === "STORE_ADMIN";
                  const disableToggles = !canManage || member.IsPrimaryAdmin;
                  return (
                    <TableRow key={member.StoreUserId}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">{member.FullName}</span>
                          {member.IsPrimaryAdmin && (
                            <Badge variant="info" className="text-[10px]">
                              <Shield className="mr-1 h-2.5 w-2.5" />
                              Primary
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">{member.Email}</p>
                        <p className="text-[11px] text-muted-foreground">
                          Last login: {member.LastLoginAt ? formatDateTime(member.LastLoginAt) : "Never"}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={isAdminRow ? "info" : "secondary"}>
                          {member.StaffDesignation}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch
                          checked={isAdminRow || member.CanUpdateStock}
                          disabled={disableToggles || isAdminRow}
                          onCheckedChange={(v) =>
                            patchMember(member.UserId, { canUpdateStock: v }, "Stock permission updated.")
                          }
                          aria-label="Toggle stock update permission"
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch
                          checked={isAdminRow || member.CanUploadExcel}
                          disabled={disableToggles || isAdminRow}
                          onCheckedChange={(v) =>
                            patchMember(member.UserId, { canUploadExcel: v }, "Excel permission updated.")
                          }
                          aria-label="Toggle Excel upload permission"
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch
                          checked={isAdminRow || member.CanManageSettings}
                          disabled={disableToggles || isAdminRow}
                          onCheckedChange={(v) =>
                            patchMember(member.UserId, { canManageSettings: v }, "Settings permission updated.")
                          }
                          aria-label="Toggle settings permission"
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch
                          checked={isAdminRow || member.CanManageUsers}
                          disabled={disableToggles || isAdminRow}
                          onCheckedChange={(v) =>
                            patchMember(member.UserId, { canManageUsers: v }, "User management permission updated.")
                          }
                          aria-label="Toggle user management permission"
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch
                          checked={member.MembershipActive}
                          disabled={disableToggles || member.UserId === currentUserId}
                          onCheckedChange={(v) =>
                            patchMember(
                              member.UserId,
                              { isActive: v },
                              v ? "Staff reactivated." : "Staff deactivated."
                            )
                          }
                          aria-label="Toggle active status"
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        {canManage && !member.IsPrimaryAdmin ? (
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Reset password"
                              onClick={() => setResetTarget(member)}
                            >
                              <KeyRound className="h-4 w-4" />
                            </Button>
                            {member.UserId !== currentUserId && (
                              <Button
                                variant="ghost"
                                size="icon"
                                title="Remove staff member"
                                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                onClick={() => setRemoveTarget(member)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">â€”</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            {pagination && pagination.totalPages > 1 && (
              <div className="border-t border-border p-4">
                <Pagination meta={pagination} onPageChange={setPage} />
              </div>
            )}
          </>
        )}
      </Card>

      {/* Add Staff Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Add Staff Member</h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-secondary cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddStaff} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="staff-name">Full name</Label>
                  <Input
                    id="staff-name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ravi Kumar"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="staff-phone">Phone (optional)</Label>
                  <Input
                    id="staff-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="staff-email">Email</Label>
                  <Input
                    id="staff-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ravi@yourstore.local"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="staff-role">Designation</Label>
                  <Select
                    id="staff-role"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                  >
                    <option value="PHARMACIST">Pharmacist</option>
                    <option value="INVENTORY_CLERK">Inventory Clerk</option>
                    <option value="STORE_STAFF">Store Staff</option>
                    <option value="STORE_ADMIN">Store Admin</option>
                  </Select>
                </div>
              </div>

              {designation !== "STORE_ADMIN" && (
                <div className="space-y-2 rounded-lg border border-border bg-slate-50 p-3">
                  <p className="text-xs font-medium text-foreground">Explicit staff permissions</p>
                  <div className="grid gap-2 sm:grid-cols-2 text-xs">
                    <label className="flex items-center justify-between gap-2">
                      <span>Update stock &amp; prices</span>
                      <Switch checked={canUpdateStock} onCheckedChange={setCanUpdateStock} />
                    </label>
                    <label className="flex items-center justify-between gap-2">
                      <span>Upload Excel files</span>
                      <Switch checked={canUploadExcel} onCheckedChange={setCanUploadExcel} />
                    </label>
                    <label className="flex items-center justify-between gap-2">
                      <span>Manage store settings</span>
                      <Switch checked={canManageSettings} onCheckedChange={setCanManageSettings} />
                    </label>
                    <label className="flex items-center justify-between gap-2">
                      <span>Manage staff users</span>
                      <Switch checked={canManageUsers} onCheckedChange={setCanManageUsers} />
                    </label>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>
                  Cancel
                </Button>
                <Button type="submit" isLoading={creating}>
                  Create Staff Account
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* One-time Temp Password Dialog */}
      {tempCreds && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl space-y-4">
            <h3 className="text-base font-semibold">{tempCreds.title}</h3>
            <p className="text-sm text-muted-foreground">
              Share these temporary credentials securely. The user will be required to change their
              password on first login.
            </p>
            <div className="space-y-2 rounded-lg border border-border bg-slate-50 p-3 text-xs font-mono">
              <p>
                <span className="text-muted-foreground">Email:</span> {tempCreds.email}
              </p>
              <p>
                <span className="text-muted-foreground">Temp Password:</span>{" "}
                <strong>{tempCreds.password}</strong>
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={async () => {
                  await navigator.clipboard.writeText(
                    `Email: ${tempCreds.email}\nPassword: ${tempCreds.password}`
                  );
                  toast.success("Credentials copied.");
                }}
              >
                <Copy className="h-4 w-4" />
                Copy
              </Button>
              <Button onClick={() => setTempCreds(null)}>Done</Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(resetTarget)}
        title="Reset Staff Password"
        description={`Generate a new temporary password for ${resetTarget?.FullName ?? ""}? All of their active sessions will be signed out immediately.`}
        confirmLabel="Reset Password"
        isLoading={resetting}
        onConfirm={handleResetPassword}
        onClose={() => setResetTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Deactivate Staff Member"
        description={`Deactivate ${removeTarget?.FullName ?? ""} and revoke their access to this store?`}
        confirmLabel="Deactivate"
        destructive
        isLoading={removing}
        onConfirm={handleRemove}
        onClose={() => setRemoveTarget(null)}
      />
    </div>
  );
}
