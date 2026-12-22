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
  Plus,
  Trash2,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { formatDateTime } from "@/lib/utils";

interface LicenceRow {
  licenceNumber: string;
  formType: string;
  licenceHolder: string;
  validUntil: string;
  status: string;
}

interface StoreDetail {
  StoreId: string;
  StoreName: string;
  OwnerName: string | null;
  Slug: string;
  LogoUrl: string | null;
  StoreType: string | null;
  FirmName: string | null;
  LicensedPremises: string | null;
  DisclosureAuthority: string | null;
  LicenseNumber: string | null;
  GstNumber: string | null;
  Phone: string | null;
  Email: string | null;
  AddressLine1: string | null;
  AddressLine2: string | null;
  City: string | null;
  District: string | null;
  State: string | null;
  PostalCode: string | null;
  Country: string | null;
  OpeningHours: string | null;
  PharmacistName: string | null;
  PharmacistQualification: string | null;
  PharmacistRegNo: string | null;
  PharmacistCouncil: string | null;
  PharmacistDutyHours: string | null;
  PharmacistPhotoUrl: string | null;
  Licences?: Array<{
    LicenceNumber: string;
    FormType: string;
    LicenceHolder: string;
    ValidUntil: string | null;
    Status: string;
  }>;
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

  const [licences, setLicences] = React.useState<LicenceRow[]>([]);

  const [form, setForm] = React.useState({
    storeName: "",
    ownerName: "",
    slug: "",
    logoUrl: "",
    storeType: "",
    firmName: "",
    licensedPremises: "",
    disclosureAuthority: "",
    licenseNumber: "",
    gstNumber: "",
    phone: "",
    email: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    district: "",
    state: "",
    postalCode: "",
    openingHours: "",
    pharmacistName: "",
    pharmacistQualification: "",
    pharmacistRegNo: "",
    pharmacistCouncil: "",
    pharmacistDutyHours: "",
    pharmacistPhotoUrl: "",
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
      storeType: s.StoreType ?? "",
      firmName: s.FirmName ?? "",
      licensedPremises: s.LicensedPremises ?? "",
      disclosureAuthority: s.DisclosureAuthority ?? "",
      licenseNumber: s.LicenseNumber ?? "",
      gstNumber: s.GstNumber ?? "",
      phone: s.Phone ?? "",
      email: s.Email ?? "",
      addressLine1: s.AddressLine1 ?? "",
      addressLine2: s.AddressLine2 ?? "",
      city: s.City ?? "",
      district: s.District ?? "",
      state: s.State ?? "",
      postalCode: s.PostalCode ?? "",
      openingHours: s.OpeningHours ?? "",
      pharmacistName: s.PharmacistName ?? "",
      pharmacistQualification: s.PharmacistQualification ?? "",
      pharmacistRegNo: s.PharmacistRegNo ?? "",
      pharmacistCouncil: s.PharmacistCouncil ?? "",
      pharmacistDutyHours: s.PharmacistDutyHours ?? "",
      pharmacistPhotoUrl: s.PharmacistPhotoUrl ?? "",
      isPublicVisible: Boolean(s.IsPublicVisible),
      showPricesPublicly: Boolean(s.ShowPricesPublicly),
      showExactQtyPublicly: Boolean(s.ShowExactQtyPublicly),
    });
    setLicences(
      (s.Licences ?? []).map((l) => ({
        licenceNumber: l.LicenceNumber ?? "",
        formType: l.FormType ?? "",
        licenceHolder: l.LicenceHolder ?? "",
        validUntil: l.ValidUntil ? String(l.ValidUntil).slice(0, 10) : "",
        status: l.Status ?? "Active",
      }))
    );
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
          storeType: form.storeType.trim() || null,
          firmName: form.firmName.trim() || null,
          licensedPremises: form.licensedPremises.trim() || null,
          disclosureAuthority: form.disclosureAuthority.trim() || null,
          licenseNumber: form.licenseNumber.trim() || null,
          gstNumber: form.gstNumber.trim() || null,
          phone: form.phone.trim() || null,
          email: form.email.trim().toLowerCase() || null,
          addressLine1: form.addressLine1.trim() || null,
          addressLine2: form.addressLine2.trim() || null,
          city: form.city.trim() || null,
          district: form.district.trim() || null,
          state: form.state.trim() || null,
          postalCode: form.postalCode.trim() || null,
          openingHours: form.openingHours.trim() || null,
          pharmacistName: form.pharmacistName.trim() || null,
          pharmacistQualification: form.pharmacistQualification.trim() || null,
          pharmacistRegNo: form.pharmacistRegNo.trim() || null,
          pharmacistCouncil: form.pharmacistCouncil.trim() || null,
          pharmacistDutyHours: form.pharmacistDutyHours.trim() || null,
          pharmacistPhotoUrl: form.pharmacistPhotoUrl.trim() || null,
          licences: licences
            .filter((l) => l.licenceNumber.trim() && l.formType.trim() && l.licenceHolder.trim())
            .map((l) => ({
              licenceNumber: l.licenceNumber.trim(),
              formType: l.formType.trim(),
              licenceHolder: l.licenceHolder.trim(),
              validUntil: l.validUntil.trim() || null,
              status: l.status.trim() || "Active",
            })),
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
                placeholder="Monâ€“Sat 9:00 AM â€“ 9:30 PM"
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
            <CardTitle>Registered Pharmacist &amp; Photo</CardTitle>
            <CardDescription>
              Displayed on your public compliance page with passport-style photo and registration details.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="p-name">Pharmacist name</Label>
              <Input
                id="p-name"
                value={form.pharmacistName}
                onChange={(e) => setForm((f) => ({ ...f, pharmacistName: e.target.value }))}
                placeholder="e.g. Yashoda Maurya"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-qual">Qualification</Label>
              <Input
                id="p-qual"
                value={form.pharmacistQualification}
                onChange={(e) => setForm((f) => ({ ...f, pharmacistQualification: e.target.value }))}
                placeholder="e.g. D.Pharm / B.Pharm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-reg">Registration number</Label>
              <Input
                id="p-reg"
                value={form.pharmacistRegNo}
                onChange={(e) => setForm((f) => ({ ...f, pharmacistRegNo: e.target.value }))}
                placeholder="REG/170424/0109632"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-duty">On duty hours</Label>
              <Input
                id="p-duty"
                value={form.pharmacistDutyHours}
                onChange={(e) => setForm((f) => ({ ...f, pharmacistDutyHours: e.target.value }))}
                placeholder="9:00 AM â€“ 9:00 PM"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="p-council">State pharmacy council</Label>
              <Input
                id="p-council"
                value={form.pharmacistCouncil}
                onChange={(e) => setForm((f) => ({ ...f, pharmacistCouncil: e.target.value }))}
                placeholder="Uttar Pradesh State Pharmacy Council"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="p-photo">Pharmacist Photo URL</Label>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Input
                  id="p-photo"
                  value={form.pharmacistPhotoUrl}
                  onChange={(e) => setForm((f) => ({ ...f, pharmacistPhotoUrl: e.target.value }))}
                  placeholder="/pharmacists/demo-pharmacist.jpg or https://..."
                />
                {form.pharmacistPhotoUrl.trim() && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.pharmacistPhotoUrl.trim()}
                    alt="Pharmacist preview"
                    className="h-16 w-14 shrink-0 rounded-lg border border-border bg-sky-50 object-cover object-top"
                  />
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Drug Licence Disclosure Table</CardTitle>
              <CardDescription>
                Publish Form 20 / 21 / 20B / 21B licences shown on your public storefront.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setLicences((prev) => [
                  ...prev,
                  { licenceNumber: "", formType: "20", licenceHolder: form.ownerName || "", validUntil: "", status: "Active" },
                ])
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Add licence
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="s-type">Store type</Label>
                <Input
                  id="s-type"
                  value={form.storeType}
                  onChange={(e) => setForm((f) => ({ ...f, storeType: e.target.value }))}
                  placeholder="Hospital / In-patient Pharmacy"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-district">District</Label>
                <Input
                  id="s-district"
                  value={form.district}
                  onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
                  placeholder="Sonbhadra"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-firm">Firm name</Label>
                <Input
                  id="s-firm"
                  value={form.firmName}
                  onChange={(e) => setForm((f) => ({ ...f, firmName: e.target.value }))}
                  placeholder="PARUL MEDICAL STORE"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-auth">Disclosure authority</Label>
                <Input
                  id="s-auth"
                  value={form.disclosureAuthority}
                  onChange={(e) => setForm((f) => ({ ...f, disclosureAuthority: e.target.value }))}
                  placeholder="Food Safety & Drug Administration, Uttar Pradesh"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="s-premises">Licensed premises address</Label>
                <Input
                  id="s-premises"
                  value={form.licensedPremises}
                  onChange={(e) => setForm((f) => ({ ...f, licensedPremises: e.target.value }))}
                />
              </div>
            </div>

            {licences.length > 0 && (
              <div className="space-y-2.5 border-t border-border pt-4">
                {licences.map((lic, idx) => (
                  <div key={idx} className="grid gap-2 rounded-lg border border-border bg-slate-50/70 p-3 sm:grid-cols-[1.4fr_0.6fr_1.2fr_1fr_auto] sm:items-end">
                    <div className="space-y-1">
                      <Label className="text-[11px]">Licence Number</Label>
                      <Input
                        value={lic.licenceNumber}
                        placeholder="RLF21UP..."
                        onChange={(e) =>
                          setLicences((prev) => prev.map((r, i) => (i === idx ? { ...r, licenceNumber: e.target.value } : r)))
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Form</Label>
                      <Input
                        value={lic.formType}
                        placeholder="21"
                        onChange={(e) =>
                          setLicences((prev) => prev.map((r, i) => (i === idx ? { ...r, formType: e.target.value } : r)))
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Licence Holder</Label>
                      <Input
                        value={lic.licenceHolder}
                        placeholder="Holder name"
                        onChange={(e) =>
                          setLicences((prev) => prev.map((r, i) => (i === idx ? { ...r, licenceHolder: e.target.value } : r)))
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Valid Until</Label>
                      <Input
                        type="date"
                        value={lic.validUntil}
                        onChange={(e) =>
                          setLicences((prev) => prev.map((r, i) => (i === idx ? { ...r, validUntil: e.target.value } : r)))
                        }
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-rose-600 hover:bg-rose-50"
                      onClick={() => setLicences((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove licence"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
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
                      IP: {s.ipAddress || "Unknown"} Â· Signed in {formatDateTime(s.createdAt)}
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
