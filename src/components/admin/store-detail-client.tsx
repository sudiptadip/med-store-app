"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import {
  KeyRound,
  Copy,
  Check,
  Power,
  ExternalLink,
  QrCode,
  Users,
  Package,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { isReservedSlug, isValidSlugFormat } from "@/lib/slug";

const editSchema = z.object({
  storeName: z.string().trim().min(2).max(150),
  ownerName: z.string().trim().max(120).optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(80)
    .refine(isValidSlugFormat, "Use lowercase letters, numbers, and single hyphens.")
    .refine((s) => !isReservedSlug(s), "This slug is reserved."),
  email: z.string().trim().max(160).optional(),
  phone: z.string().trim().max(30).optional(),
  addressLine1: z.string().trim().max(250).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  postalCode: z.string().trim().max(20).optional(),
  gstNumber: z.string().trim().max(30).optional(),
  licenseNumber: z.string().trim().max(80).optional(),
  logoUrl: z.string().trim().max(500).optional(),
  openingHours: z.string().trim().max(150).optional(),
  storeType: z.string().trim().max(100).optional(),
  district: z.string().trim().max(80).optional(),
  firmName: z.string().trim().max(150).optional(),
  licensedPremises: z.string().trim().max(350).optional(),
  disclosureAuthority: z.string().trim().max(200).optional(),
  pharmacistName: z.string().trim().max(120).optional(),
  pharmacistQualification: z.string().trim().max(80).optional(),
  pharmacistRegNo: z.string().trim().max(80).optional(),
  pharmacistCouncil: z.string().trim().max(150).optional(),
  pharmacistDutyHours: z.string().trim().max(100).optional(),
  pharmacistPhotoUrl: z.string().trim().max(500).optional(),
  isPublicVisible: z.boolean(),
  showPricesPublicly: z.boolean(),
  showExactQtyPublicly: z.boolean(),
});

type EditValues = z.infer<typeof editSchema>;

interface StoreDetailData {
  StoreId: string;
  StoreName: string;
  OwnerName: string | null;
  Slug: string;
  LogoUrl: string | null;
  GstNumber: string | null;
  LicenseNumber: string | null;
  Phone: string | null;
  Email: string | null;
  AddressLine1: string | null;
  City: string | null;
  State: string | null;
  PostalCode: string | null;
  OpeningHours: string | null;
  StoreType: string | null;
  District: string | null;
  FirmName: string | null;
  LicensedPremises: string | null;
  DisclosureAuthority: string | null;
  PharmacistName: string | null;
  PharmacistQualification: string | null;
  PharmacistRegNo: string | null;
  PharmacistCouncil: string | null;
  PharmacistDutyHours: string | null;
  PharmacistPhotoUrl: string | null;
  IsActive: boolean;
  IsPublicVisible: boolean;
  ShowPricesPublicly: boolean;
  ShowExactQtyPublicly: boolean;
  InventoryCount: number;
  InStockCount: number;
  LowStockCount: number;
  OutOfStockCount: number;
  StaffCount: number;
  UploadCount: number;
}

export function AdminStoreDetailClient({ storeId }: { storeId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [origin, setOrigin] = React.useState("");
  const [showQr, setShowQr] = React.useState(false);
  const [confirmReset, setConfirmReset] = React.useState(false);
  const [resetting, setResetting] = React.useState(false);
  const [toggling, setToggling] = React.useState(false);
  const [tempCreds, setTempCreds] = React.useState<{ email: string; pwd: string } | null>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const storeQuery = useQuery<{ success: boolean; data: StoreDetailData }>({
    queryKey: ["v1-store-detail", storeId],
    queryFn: async () => {
      const res = await fetch(`/api/v1/stores/${storeId}`);
      if (!res.ok) throw new Error("Store not found");
      return res.json();
    },
  });

  const staffQuery = useQuery<{
    data: Array<{
      UserId: string;
      FullName: string;
      Email: string;
      StaffDesignation: string;
      IsPrimaryAdmin: boolean;
      MembershipActive: boolean;
      RoleCode: string;
    }>;
  }>({
    queryKey: ["v1-store-staff", storeId],
    queryFn: async () => {
      const res = await fetch(`/api/v1/stores/${storeId}/users?pageSize=20`);
      if (!res.ok) return { data: [] };
      return res.json();
    },
  });

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      storeName: "",
      ownerName: "",
      slug: "",
      email: "",
      phone: "",
      addressLine1: "",
      city: "",
      state: "",
      postalCode: "",
      gstNumber: "",
      licenseNumber: "",
      logoUrl: "",
      openingHours: "",
      storeType: "",
      district: "",
      firmName: "",
      licensedPremises: "",
      disclosureAuthority: "",
      pharmacistName: "",
      pharmacistQualification: "",
      pharmacistRegNo: "",
      pharmacistCouncil: "",
      pharmacistDutyHours: "",
      pharmacistPhotoUrl: "",
      isPublicVisible: true,
      showPricesPublicly: true,
      showExactQtyPublicly: false,
    },
  });

  React.useEffect(() => {
    const s = storeQuery.data?.data;
    if (!s) return;
    reset({
      storeName: s.StoreName,
      ownerName: s.OwnerName ?? "",
      slug: s.Slug,
      email: s.Email ?? "",
      phone: s.Phone ?? "",
      addressLine1: s.AddressLine1 ?? "",
      city: s.City ?? "",
      state: s.State ?? "",
      postalCode: s.PostalCode ?? "",
      gstNumber: s.GstNumber ?? "",
      licenseNumber: s.LicenseNumber ?? "",
      logoUrl: s.LogoUrl ?? "",
      openingHours: s.OpeningHours ?? "",
      storeType: s.StoreType ?? "",
      district: s.District ?? "",
      firmName: s.FirmName ?? "",
      licensedPremises: s.LicensedPremises ?? "",
      disclosureAuthority: s.DisclosureAuthority ?? "",
      pharmacistName: s.PharmacistName ?? "",
      pharmacistQualification: s.PharmacistQualification ?? "",
      pharmacistRegNo: s.PharmacistRegNo ?? "",
      pharmacistCouncil: s.PharmacistCouncil ?? "",
      pharmacistDutyHours: s.PharmacistDutyHours ?? "",
      pharmacistPhotoUrl: s.PharmacistPhotoUrl ?? "",
      isPublicVisible: s.IsPublicVisible,
      showPricesPublicly: s.ShowPricesPublicly,
      showExactQtyPublicly: s.ShowExactQtyPublicly,
    });
  }, [storeQuery.data, reset]);

  const logoUrlValue = useWatch({ control, name: "logoUrl" });
  const pharmacistPhotoUrlValue = useWatch({ control, name: "pharmacistPhotoUrl" });
  const isPublicVisible = useWatch({ control, name: "isPublicVisible" });
  const showPricesPublicly = useWatch({ control, name: "showPricesPublicly" });
  const showExactQtyPublicly = useWatch({ control, name: "showExactQtyPublicly" });

  if (storeQuery.isLoading) {
    return <Skeleton className="h-96 w-full rounded-xl" />;
  }

  const store = storeQuery.data?.data;
  if (!store) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-rose-600">Medical store not found.</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => router.push("/admin/stores")}>
          Back to stores
        </Button>
      </Card>
    );
  }

  const publicUrl = `${origin || "https://yourdomain.com"}/store/${store.Slug}`;

  async function onSave(values: EditValues) {
    const res = await fetch(`/api/v1/stores/${storeId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storeName: values.storeName,
        ownerName: values.ownerName || null,
        slug: values.slug,
        email: values.email || null,
        phone: values.phone || null,
        addressLine1: values.addressLine1 || null,
        city: values.city || null,
        state: values.state || null,
        postalCode: values.postalCode || null,
        gstNumber: values.gstNumber || null,
        licenseNumber: values.licenseNumber || null,
        logoUrl: values.logoUrl || null,
        openingHours: values.openingHours || null,
        storeType: values.storeType || null,
        district: values.district || null,
        firmName: values.firmName || null,
        licensedPremises: values.licensedPremises || null,
        disclosureAuthority: values.disclosureAuthority || null,
        pharmacistName: values.pharmacistName || null,
        pharmacistQualification: values.pharmacistQualification || null,
        pharmacistRegNo: values.pharmacistRegNo || null,
        pharmacistCouncil: values.pharmacistCouncil || null,
        pharmacistDutyHours: values.pharmacistDutyHours || null,
        pharmacistPhotoUrl: values.pharmacistPhotoUrl || null,
        isPublicVisible: values.isPublicVisible,
        showPricesPublicly: values.showPricesPublicly,
        showExactQtyPublicly: values.showExactQtyPublicly,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(json?.error?.message || "Failed to update store.");
      return;
    }
    toast.success("Store updated successfully.");
    queryClient.invalidateQueries({ queryKey: ["v1-store-detail", storeId] });
    queryClient.invalidateQueries({ queryKey: ["v1-admin-stores"] });
  }

  async function handleToggleStatus() {
    if (!store) return;
    setToggling(true);
    try {
      const res = await fetch(`/api/v1/stores/${storeId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !store.IsActive }),
      });
      if (!res.ok) {
        toast.error("Failed to update store status.");
      } else {
        toast.success(store.IsActive ? "Store deactivated & sessions revoked." : "Store activated.");
        queryClient.invalidateQueries({ queryKey: ["v1-store-detail", storeId] });
        queryClient.invalidateQueries({ queryKey: ["v1-super-admin-dashboard"] });
      }
    } finally {
      setToggling(false);
    }
  }

  async function handleResetPassword() {
    setResetting(true);
    try {
      const res = await fetch(`/api/v1/admin/stores/${storeId}/reset-admin-password`, {
        method: "POST",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to reset password.");
      } else {
        setTempCreds({ email: json.data.adminEmail, pwd: json.data.temporaryPassword });
        toast.success("Password reset. Active sessions revoked.");
      }
    } finally {
      setResetting(false);
      setConfirmReset(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={store.StoreName}
        description={`Owner: ${store.OwnerName || "â€”"} Â· ${[store.City, store.State].filter(Boolean).join(", ") || "Location unset"}`}
        actions={
          <Badge variant={store.IsActive ? "success" : "danger"} className="px-3 py-1 text-xs">
            {store.IsActive ? "Active Store" : "Inactive Store"}
          </Badge>
        }
      />

      {/* Store Inventory Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Records", val: store.InventoryCount ?? 0, icon: Package, tone: "bg-teal-50 text-primary" },
          { label: "In Stock", val: store.InStockCount ?? 0, icon: Check, tone: "bg-emerald-50 text-emerald-700" },
          { label: "Low Stock", val: store.LowStockCount ?? 0, icon: AlertTriangle, tone: "bg-amber-50 text-amber-700" },
          { label: "Out of Stock", val: store.OutOfStockCount ?? 0, icon: XCircle, tone: "bg-rose-50 text-rose-700" },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label}>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-xs text-muted-foreground">{card.label}</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums">{Number(card.val)}</p>
                </div>
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${card.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Public URL Card */}
          <Card>
            <CardHeader>
              <CardTitle>Public Storefront URL</CardTitle>
              <CardDescription>Share this link or QR code with customers.</CardDescription>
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
                      toast.success("Public URL copied.");
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowQr((v) => !v)}
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    QR
                  </Button>
                  <a
                    href={`/store/${store.Slug}`}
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
                  <QRCodeSVG value={publicUrl} size={140} level="M" includeMargin />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Edit Store Form */}
          <Card>
            <CardHeader>
              <CardTitle>Edit Store Details</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSave)} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="storeName">Store Name *</Label>
                    <Input id="storeName" {...register("storeName")} />
                    {errors.storeName && <p className="text-xs text-rose-600">{errors.storeName.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ownerName">Owner Name</Label>
                    <Input id="ownerName" {...register("ownerName")} />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="slug">Store Slug *</Label>
                    <Input id="slug" className="font-mono" {...register("slug")} />
                    {errors.slug && <p className="text-xs text-rose-600">{errors.slug.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" {...register("email")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input id="phone" {...register("phone")} />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="addressLine1">Address</Label>
                    <Input id="addressLine1" {...register("addressLine1")} />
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
                    <Label htmlFor="postalCode">PIN Code</Label>
                    <Input id="postalCode" {...register("postalCode")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="gstNumber">GST Number (Optional)</Label>
                    <Input id="gstNumber" {...register("gstNumber")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="licenseNumber">License Number</Label>
                    <Input id="licenseNumber" {...register("licenseNumber")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="openingHours">Opening Hours</Label>
                    <Input id="openingHours" {...register("openingHours")} />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="logoUrl">Shop Logo Image URL</Label>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <Input
                        id="logoUrl"
                        placeholder="https://example.com/shop-logo.png"
                        {...register("logoUrl")}
                      />
                      {logoUrlValue?.trim() && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={logoUrlValue.trim()}
                          alt="Shop logo preview"
                          className="h-12 w-12 shrink-0 rounded-lg border border-border bg-white object-cover"
                        />
                      )}
                    </div>
                    {errors.logoUrl && <p className="text-xs text-rose-600">{errors.logoUrl.message}</p>}
                  </div>
                </div>

                <div className="space-y-3 border-t border-border pt-4">
                  <p className="text-sm font-semibold text-foreground">Compliance &amp; Registered Pharmacist</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="storeType">Store Type</Label>
                      <Input id="storeType" placeholder="Hospital / In-patient Pharmacy" {...register("storeType")} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="district">District</Label>
                      <Input id="district" placeholder="Sonbhadra" {...register("district")} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="firmName">Firm Name</Label>
                      <Input id="firmName" {...register("firmName")} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="disclosureAuthority">Disclosure Authority</Label>
                      <Input id="disclosureAuthority" placeholder="Food Safety & Drug Administration, Uttar Pradesh" {...register("disclosureAuthority")} />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="licensedPremises">Licensed Premises</Label>
                      <Input id="licensedPremises" {...register("licensedPremises")} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="pharmacistName">Pharmacist Name</Label>
                      <Input id="pharmacistName" {...register("pharmacistName")} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="pharmacistQualification">Qualification</Label>
                      <Input id="pharmacistQualification" placeholder="D.Pharm" {...register("pharmacistQualification")} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="pharmacistRegNo">Registration Number</Label>
                      <Input id="pharmacistRegNo" {...register("pharmacistRegNo")} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="pharmacistDutyHours">On Duty Hours</Label>
                      <Input id="pharmacistDutyHours" placeholder="9:00 AM â€“ 9:00 PM" {...register("pharmacistDutyHours")} />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="pharmacistCouncil">State Pharmacy Council</Label>
                      <Input id="pharmacistCouncil" {...register("pharmacistCouncil")} />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="pharmacistPhotoUrl">Pharmacist Photo URL</Label>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <Input
                          id="pharmacistPhotoUrl"
                          placeholder="/pharmacists/demo-pharmacist.jpg"
                          {...register("pharmacistPhotoUrl")}
                        />
                        {pharmacistPhotoUrlValue?.trim() && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={pharmacistPhotoUrlValue.trim()}
                            alt="Pharmacist preview"
                            className="h-14 w-12 shrink-0 rounded-lg border border-border bg-sky-50 object-cover object-top"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 pt-2">
                  <div className="flex items-center justify-between rounded-lg border border-border p-3">
                    <span className="text-sm font-medium">Public storefront visible</span>
                    <Switch checked={isPublicVisible} onCheckedChange={(v) => setValue("isPublicVisible", v)} />
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border p-3">
                    <span className="text-sm font-medium">Show medicine prices publicly</span>
                    <Switch checked={showPricesPublicly} onCheckedChange={(v) => setValue("showPricesPublicly", v)} />
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border p-3">
                    <span className="text-sm font-medium">Show exact quantities publicly</span>
                    <Switch checked={showExactQtyPublicly} onCheckedChange={(v) => setValue("showExactQtyPublicly", v)} />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" isLoading={isSubmitting}>Save changes</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Store Status &amp; Controls</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Staff accounts</span>
                <span className="font-semibold tabular-nums">{Number(store.StaffCount ?? 0)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Excel uploads</span>
                <span className="font-semibold tabular-nums">{Number(store.UploadCount ?? 0)}</span>
              </div>
              <Button
                variant={store.IsActive ? "destructive" : "default"}
                className="w-full"
                isLoading={toggling}
                onClick={handleToggleStatus}
              >
                <Power className="h-4 w-4" />
                {store.IsActive ? "Deactivate store" : "Activate store"}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Admin Credentials</CardTitle>
              <CardDescription>
                Generates a new temporary password and revokes active sessions.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {tempCreds && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-2">
                  <p className="text-xs font-medium text-amber-800">{tempCreds.email}</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 rounded bg-white px-2 py-1 font-mono text-xs font-semibold border border-amber-200">
                      {tempCreds.pwd}
                    </code>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await navigator.clipboard.writeText(tempCreds.pwd);
                        setCopied(true);
                        toast.success("Password copied.");
                        setTimeout(() => setCopied(false), 2000);
                      }}
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
              )}
              <Button variant="outline" className="w-full" onClick={() => setConfirmReset(true)}>
                <KeyRound className="h-4 w-4" />
                Reset admin password
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-1.5 text-sm">
                <Users className="h-4 w-4 text-primary" />
                Store Users
              </CardTitle>
              <Link href="/admin/users" className="text-xs font-medium text-primary hover:underline">
                Manage all
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {(staffQuery.data?.data ?? []).length === 0 ? (
                <p className="text-xs text-muted-foreground">No staff accounts found.</p>
              ) : (
                (staffQuery.data?.data ?? []).map((u) => (
                  <div key={u.UserId} className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{u.FullName}</p>
                      <p className="truncate text-muted-foreground">{u.Email}</p>
                    </div>
                    <Badge variant={u.IsPrimaryAdmin ? "info" : "secondary"}>
                      {u.StaffDesignation}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset store admin password?"
        description="This revokes all active sessions for the primary store admin and requires a password change on next sign-in."
        confirmLabel="Reset password"
        destructive
        isLoading={resetting}
        onConfirm={handleResetPassword}
        onClose={() => setConfirmReset(false)}
      />
    </div>
  );
}
