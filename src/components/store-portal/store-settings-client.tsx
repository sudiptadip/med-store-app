"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Save,
  Copy,
  ExternalLink,
  QrCode,
  ShieldCheck,
  LogOut,
  RefreshCw,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { formatDateTime } from "@/lib/utils";

interface StoreDetail {
  StoreId: string;
  StoreName: string;
  OwnerName: string | null;
  Slug: string;
  LogoUrl: string | null;
  LicenseNumber: string | null;
  GstNumber: string | null;
  Phone: string | null;
  Email: string | null;
  AddressLine1: string | null;
  AddressLine2: string | null;
  City: string | null;
  State: string | null;
  PostalCode: string | null;
  Country: string | null;
  OpeningHours: string | null;
  IsActive: boolean;
  IsPublicVisible: boolean;
  ShowPricesPublicly: boolean;
  ShowExactQtyPublicly: boolean;
}

interface SessionItem {
  sessionId: string;
  ipAddress: string | null;
  userAgent: string | null;
  expiresAt: string;
  lastSeenAt: string;
  createdAt: string;
  isCurrent: boolean;
}

export function StoreSettingsClient({ storeId }: { storeId: string }) {
  const qc = useQueryClient();
  const [origin, setOrigin] = React.useState("");
  const [showQr, setShowQr] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [confirmRevoke, setConfirmRevoke] = React.useState(false);
  const [revoking, setRevoking] = React.useState(false);

  const [form, setForm] = React.useState({
    storeName: "",
    ownerName: "",
    slug: "",
    logoUrl: "",
    licenseNumber: "",
    gstNumber: "",
    phone: "",
    email: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    openingHours: "",
    isPublicVisible: true,
    showPricesPublicly: true,
    showExactQtyPublicly: false,
  });

  React.useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const storeQuery = useQuery<{ data: StoreDetail }>({
    queryKey: ["v1-store-settings", storeId],
    queryFn: async () => {
      const res = await fetch(`/api/v1/stores/${storeId}`);
      if (!res.ok) throw new Error("Failed to load store settings");
      return res.json();
    },
  });

  const sessionsQuery = useQuery<{ data: { sessions: SessionItem[] } }>({
    queryKey: ["v1-auth-sessions"],
    queryFn: async () => {
      const res = await fetch("/api/v1/auth/sessions");
      if (!res.ok) throw new Error("Failed to load active sessions");
      return res.json();
    },
  });

  React.useEffect(() => {
    const s = storeQuery.data?.data;
    if (!s) return;
    setForm({
      storeName: s.StoreName ?? "",
      ownerName: s.OwnerName ?? "",
      slug: s.Slug ?? "",
      logoUrl: s.LogoUrl ?? "",
      licenseNumber: s.LicenseNumber ?? "",
      gstNumber: s.GstNumber ?? "",
      phone: s.Phone ?? "",
      email: s.Email ?? "",
      addressLine1: s.AddressLine1 ?? "",
      addressLine2: s.AddressLine2 ?? "",
      city: s.City ?? "",
      state: s.State ?? "",
      postalCode: s.PostalCode ?? "",
      openingHours: s.OpeningHours ?? "",
      isPublicVisible: Boolean(s.IsPublicVisible),
      showPricesPublicly: Boolean(s.ShowPricesPublicly),
      showExactQtyPublicly: Boolean(s.ShowExactQtyPublicly),
    });
  }, [storeQuery.data]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/stores/${storeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeName: form.storeName.trim(),
          ownerName: form.ownerName.trim() || null,
          logoUrl: form.logoUrl.trim() || null,
          licenseNumber: form.licenseNumber.trim() || null,
          gstNumber: form.gstNumber.trim() || null,
          phone: form.phone.trim() || null,
          email: form.email.trim().toLowerCase() || null,
          addressLine1: form.addressLine1.trim() || null,
          addressLine2: form.addressLine2.trim() || null,
          city: form.city.trim() || null,
          state: form.state.trim() || null,
          postalCode: form.postalCode.trim() || null,
          openingHours: form.openingHours.trim() || null,
          isPublicVisible: form.isPublicVisible,
          showPricesPublicly: form.showPricesPublicly,
          showExactQtyPublicly: form.showExactQtyPublicly,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to save store settings.");
        return;
      }
      toast.success("Store settings saved.");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["v1-store-settings", storeId] }),
        qc.invalidateQueries({ queryKey: ["v1-store-dashboard", storeId] }),
      ]);
    } catch {
      toast.error("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRevokeOthers() {
    setRevoking(true);
    try {
      const res = await fetch("/api/v1/auth/sessions", { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to revoke other sessions.");
        return;
      }
      toast.success(`Signed out ${json.data.revokedCount} other session(s).`);
      setConfirmRevoke(false);
      await qc.invalidateQueries({ queryKey: ["v1-auth-sessions"] });
    } catch {
      toast.error("Network error while revoking sessions.");
    } finally {
      setRevoking(false);
    }
  }

  if (storeQuery.isLoading) {
    return <Skeleton className="h-96 w-full rounded-xl" />;
  }

  if (storeQuery.isError || !storeQuery.data?.data) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-rose-600">Unable to load store settings.</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => storeQuery.refetch()}>
          Retry
        </Button>
      </Card>
    );
  }

  const publicUrl = `${origin || "https://yourdomain.com"}/store/${form.slug}`;
  const sessions = sessionsQuery.data?.data?.sessions ?? [];
  const hasOtherSessions = sessions.some((s) => !s.isCurrent);

  return (
    <div className="space-y-6">
      {/* Public URL & QR */}
      <Card>
        <CardHeader>
          <CardTitle>Public Store Link &amp; QR Code</CardTitle>
          <CardDescription>
            Share this link or print the QR code so customers can check live medicine availability.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="flex-1 truncate rounded-lg border border-border bg-slate-50 px-3 py-2 text-xs font-mono">
              {publicUrl}
            </code>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={async () => {
                  await navigator.clipboard.writeText(publicUrl);
                  toast.success("Public store link copied.");
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setShowQr((v) => !v)}>
                <QrCode className="h-3.5 w-3.5" />
                QR
              </Button>
              <a
                href={`/store/${form.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-teal-800"
              >
                Open
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
          {showQr && (
            <div className="w-fit rounded-xl border border-border bg-white p-3">
              <QRCodeSVG value={publicUrl} size={150} level="M" includeMargin />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Store Profile Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Store Profile &amp; Contact</CardTitle>
            <CardDescription>Keep your store registration and contact info up to date.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="s-name">Store name</Label>
              <Input
                id="s-name"
                required
                value={form.storeName}
                onChange={(e) => setForm((f) => ({ ...f, storeName: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-owner">Owner name</Label>
              <Input
                id="s-owner"
                value={form.ownerName}
                onChange={(e) => setForm((f) => ({ ...f, ownerName: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-slug">Public URL slug (managed by Super Admin)</Label>
              <Input
                id="s-slug"
                readOnly
                disabled
                value={form.slug}
                className="font-mono bg-slate-50"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="s-logo">Shop Logo Image URL</Label>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Input
                  id="s-logo"
                  value={form.logoUrl}
                  onChange={(e) => setForm((f) => ({ ...f, logoUrl: e.target.value }))}
                  placeholder="https://example.com/your-store-logo.png"
                />
                {form.logoUrl.trim() && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.logoUrl.trim()}
                    alt="Shop logo preview"
                    className="h-12 w-12 shrink-0 rounded-lg border border-border bg-white object-cover"
                  />
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Shown on your store dashboard sidebar and public availability page (https://, http://, or /path).
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-hours">Opening hours</Label>
              <Input
                id="s-hours"
                value={form.openingHours}
                onChange={(e) => setForm((f) => ({ ...f, openingHours: e.target.value }))}
                placeholder="Mon–Sat 9:00 AM – 9:30 PM"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-phone">Phone number</Label>
              <Input
                id="s-phone"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-email">Store email</Label>
              <Input
                id="s-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-lic">Drug license number</Label>
              <Input
                id="s-lic"
                value={form.licenseNumber}
                onChange={(e) => setForm((f) => ({ ...f, licenseNumber: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-gst">GST number (optional)</Label>
              <Input
                id="s-gst"
                value={form.gstNumber}
                onChange={(e) => setForm((f) => ({ ...f, gstNumber: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="s-addr1">Address line 1</Label>
              <Input
                id="s-addr1"
                value={form.addressLine1}
                onChange={(e) => setForm((f) => ({ ...f, addressLine1: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="s-addr2">Address line 2</Label>
              <Input
                id="s-addr2"
                value={form.addressLine2}
                onChange={(e) => setForm((f) => ({ ...f, addressLine2: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-city">City</Label>
              <Input
                id="s-city"
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="s-state">State</Label>
                <Input
                  id="s-state"
                  value={form.state}
                  onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-pin">PIN code</Label>
                <Input
                  id="s-pin"
                  value={form.postalCode}
                  onChange={(e) => setForm((f) => ({ ...f, postalCode: e.target.value }))}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Public Storefront Visibility</CardTitle>
            <CardDescription>
              Control what customers see on your public medicine availability page.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Public store listing visible</p>
                <p className="text-xs text-muted-foreground">
                  Allow customers with your URL to search your available medicines.
                </p>
              </div>
              <Switch
                checked={form.isPublicVisible}
                onCheckedChange={(v) => setForm((f) => ({ ...f, isPublicVisible: v }))}
                aria-label="Public visibility"
              />
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
              <div>
                <p className="text-sm font-medium">Show medicine prices publicly</p>
                <p className="text-xs text-muted-foreground">
                  Display MRP and selling prices on customer search results.
                </p>
              </div>
              <Switch
                checked={form.showPricesPublicly}
                onCheckedChange={(v) => setForm((f) => ({ ...f, showPricesPublicly: v }))}
                aria-label="Show prices publicly"
              />
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
              <div>
                <p className="text-sm font-medium">Show exact stock quantity publicly</p>
                <p className="text-xs text-muted-foreground">
                  When disabled, customers only see In Stock / Low Stock / Out of Stock badges.
                </p>
              </div>
              <Switch
                checked={form.showExactQtyPublicly}
                onCheckedChange={(v) => setForm((f) => ({ ...f, showExactQtyPublicly: v }))}
                aria-label="Show exact quantities publicly"
              />
            </div>
            <div className="flex justify-end border-t border-border pt-4">
              <Button type="submit" isLoading={saving}>
                <Save className="h-4 w-4" />
                Save Settings
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* Active Sessions */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Active Sessions
            </CardTitle>
            <CardDescription>
              Devices currently signed into your account.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => sessionsQuery.refetch()}
              disabled={sessionsQuery.isFetching}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${sessionsQuery.isFetching ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            {hasOtherSessions && (
              <Button
                variant="outline"
                size="sm"
                className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                onClick={() => setConfirmRevoke(true)}
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out other devices
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {sessionsQuery.isLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No active sessions found.</p>
          ) : (
            <ul className="divide-y divide-border">
              {sessions.map((s) => (
                <li
                  key={s.sessionId}
                  className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-foreground">
                        {s.userAgent ? s.userAgent.slice(0, 68) : "Web Browser"}
                      </span>
                      {s.isCurrent && <Badge variant="success">Current</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      IP: {s.ipAddress || "Unknown"} · Signed in {formatDateTime(s.createdAt)}
                    </p>
                  </div>
                  <p className="whitespace-nowrap text-xs text-muted-foreground">
                    Last seen {formatDateTime(s.lastSeenAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmRevoke}
        title="Sign out other devices?"
        description="This will immediately revoke every active session on your account except this current browser."
        confirmLabel="Sign out others"
        destructive
        isLoading={revoking}
        onConfirm={handleRevokeOthers}
        onClose={() => setConfirmRevoke(false)}
      />
    </div>
  );
}
