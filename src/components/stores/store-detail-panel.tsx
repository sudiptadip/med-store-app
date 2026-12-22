"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-toastify";
import { KeyRound, Copy, Check, Power } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { updateStoreSchema, type UpdateStoreInput } from "@/modules/stores/store.schemas";
import {
  resetStorePasswordAction,
  toggleStoreStatusAction,
  updateStoreAction,
} from "@/modules/stores/store.actions";
import { PublicUrlShare } from "./public-url-share";
import type { AdminStoreDTO } from "@/types";
import { formatDateTime } from "@/lib/utils";

export function StoreDetailPanel({
  store,
  recentImports,
}: {
  store: AdminStoreDTO;
  recentImports: Array<{
    id: string;
    fileName: string;
    status: string;
    totalRows: number;
    createdAt: string;
  }>;
}) {
  const router = useRouter();
  const [confirmReset, setConfirmReset] = React.useState(false);
  const [resetting, setResetting] = React.useState(false);
  const [newTempPwd, setNewTempPwd] = React.useState<{ email: string; pwd: string } | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [toggling, setToggling] = React.useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<UpdateStoreInput>({
    resolver: zodResolver(updateStoreSchema),
    defaultValues: {
      name: store.name,
      slug: store.slug,
      licenseNumber: store.licenseNumber ?? "",
      phone: store.phone ?? "",
      email: store.email ?? "",
      address: store.address ?? "",
      city: store.city ?? "",
      state: store.state ?? "",
      postalCode: store.postalCode ?? "",
      openingHours: store.openingHours ?? "",
      isActive: store.isActive,
      isPublicVisible: store.isPublicVisible,
      showPricesPublicly: store.showPricesPublicly,
      showExactQtyPublicly: store.showExactQtyPublicly,
    },
  });

  const isPublicVisible = useWatch({ control, name: "isPublicVisible" }) ?? store.isPublicVisible;
  const showPricesPublicly = useWatch({ control, name: "showPricesPublicly" }) ?? store.showPricesPublicly;
  const showExactQtyPublicly = useWatch({ control, name: "showExactQtyPublicly" }) ?? store.showExactQtyPublicly;

  async function onSubmit(values: UpdateStoreInput) {
    const res = await updateStoreAction(store.id, values);
    if (!res.ok) {
      toast.error(res.error.message);
      if (res.error.fieldErrors) {
        for (const [k, msgs] of Object.entries(res.error.fieldErrors)) {
          if (msgs[0]) setError(k as keyof UpdateStoreInput, { message: msgs[0] });
        }
      }
      return;
    }
    toast.success("Store details updated.");
    router.refresh();
  }

  async function handleResetPassword() {
    setResetting(true);
    const res = await resetStorePasswordAction(store.id);
    setResetting(false);
    setConfirmReset(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    setNewTempPwd({ email: res.data.adminEmail, pwd: res.data.temporaryPassword });
    toast.success("Temporary password generated.");
    router.refresh();
  }

  async function handleToggleActive() {
    setToggling(true);
    const res = await toggleStoreStatusAction(store.id, !store.isActive);
    setToggling(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success(res.message || "Status updated.");
    router.refresh();
  }

  async function copyPwd() {
    if (!newTempPwd) return;
    await navigator.clipboard.writeText(newTempPwd.pwd);
    setCopied(true);
    toast.success("Copied temporary password.");
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Public Storefront URL &amp; QR Code</CardTitle>
            <CardDescription>
              Share this link or counter QR code with customers of {store.name}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PublicUrlShare slug={store.slug} storeName={store.name} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Store Profile</CardTitle>
            <CardDescription>Update registration details and public display rules.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="name">Store Name</Label>
                  <Input id="name" {...register("name")} />
                  {errors.name && <p className="text-xs text-rose-600">{errors.name.message}</p>}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="slug">URL Slug</Label>
                  <Input id="slug" className="font-mono" {...register("slug")} />
                  {errors.slug && <p className="text-xs text-rose-600">{errors.slug.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="licenseNumber">License Number</Label>
                  <Input id="licenseNumber" {...register("licenseNumber")} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" {...register("phone")} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" {...register("email")} />
                  {errors.email && <p className="text-xs text-rose-600">{errors.email.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="openingHours">Opening Hours</Label>
                  <Input id="openingHours" {...register("openingHours")} />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="address">Address</Label>
                  <Input id="address" {...register("address")} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="city">City</Label>
                  <Input id="city" {...register("city")} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="state">State</Label>
                  <Input id="state" {...register("state")} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="postalCode">Postal Code</Label>
                  <Input id="postalCode" {...register("postalCode")} />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div>
                    <p className="text-sm font-medium">Public storefront visible</p>
                    <p className="text-xs text-muted-foreground">Allow customers to access /s/{store.slug}</p>
                  </div>
                  <Switch
                    checked={isPublicVisible}
                    onCheckedChange={(v) => setValue("isPublicVisible", v)}
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div>
                    <p className="text-sm font-medium">Show prices publicly</p>
                    <p className="text-xs text-muted-foreground">Show MRP and selling price to customers</p>
                  </div>
                  <Switch
                    checked={showPricesPublicly}
                    onCheckedChange={(v) => setValue("showPricesPublicly", v)}
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div>
                    <p className="text-sm font-medium">Show exact quantities publicly</p>
                    <p className="text-xs text-muted-foreground">Otherwise only status badges appear</p>
                  </div>
                  <Switch
                    checked={showExactQtyPublicly}
                    onCheckedChange={(v) => setValue("showExactQtyPublicly", v)}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" isLoading={isSubmitting}>
                  Save changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Account Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Status</span>
              <Badge variant={store.isActive ? "success" : "danger"}>
                {store.isActive ? "Active" : "Suspended"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Medicines</span>
              <span className="text-sm font-semibold tabular-nums">
                {store._count?.medicines ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Excel Imports</span>
              <span className="text-sm font-semibold tabular-nums">
                {store._count?.importBatches ?? 0}
              </span>
            </div>
            <Button
              type="button"
              variant={store.isActive ? "destructive" : "default"}
              className="w-full"
              onClick={handleToggleActive}
              isLoading={toggling}
            >
              <Power className="h-4 w-4" />
              {store.isActive ? "Suspend store" : "Reactivate store"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Store Admin Credentials</CardTitle>
            <CardDescription>
              Resetting generates a one-time password and signs out existing sessions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {store.primaryAdmin ? (
              <>
                <div className="text-sm">
                  <p className="font-medium text-foreground">{store.primaryAdmin.name}</p>
                  <p className="text-xs font-mono text-muted-foreground">
                    {store.primaryAdmin.email}
                  </p>
                </div>
                {store.primaryAdmin.mustChangePassword && (
                  <Badge variant="warning">Must change password on next login</Badge>
                )}

                {newTempPwd && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-2">
                    <p className="text-xs font-medium text-amber-800">
                      New temporary password (shown once):
                    </p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 rounded bg-white px-2 py-1 font-mono text-xs font-semibold text-foreground border border-amber-200">
                        {newTempPwd.pwd}
                      </code>
                      <Button type="button" size="sm" variant="outline" onClick={copyPwd}>
                        {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      </Button>
                    </div>
                  </div>
                )}

                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => setConfirmReset(true)}
                >
                  <KeyRound className="h-4 w-4" />
                  Reset admin password
                </Button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No admin account linked.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Imports</CardTitle>
          </CardHeader>
          <CardContent>
            {recentImports.length === 0 ? (
              <p className="text-sm text-muted-foreground">No Excel imports yet.</p>
            ) : (
              <ul className="space-y-3">
                {recentImports.map((imp) => (
                  <li key={imp.id} className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{imp.fileName}</p>
                      <p className="text-muted-foreground">
                        {imp.totalRows} rows Â· {formatDateTime(imp.createdAt)}
                      </p>
                    </div>
                    <Badge
                      variant={
                        imp.status === "COMPLETED"
                          ? "success"
                          : imp.status === "PARTIAL"
                            ? "warning"
                            : imp.status === "FAILED"
                              ? "danger"
                              : "secondary"
                      }
                    >
                      {imp.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset store admin password?"
        description="This immediately invalidates all active sessions for the store admin and forces a password change at next login."
        confirmLabel="Generate temporary password"
        destructive
        isLoading={resetting}
        onConfirm={handleResetPassword}
        onClose={() => setConfirmReset(false)}
      />
    </div>
  );
}
