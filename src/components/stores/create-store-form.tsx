"use client";

import * as React from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { CheckCircle2, Copy, Check, ArrowRight, KeyRound, QrCode, ExternalLink } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { isReservedSlug, isValidSlugFormat, slugifyStoreName } from "@/lib/slug";

const formSchema = z.object({
  storeName: z.string().trim().min(2, "Store name is required.").max(150),
  ownerName: z.string().trim().min(2, "Owner name is required.").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Slug must be at least 3 characters.")
    .max(80)
    .refine(isValidSlugFormat, "Use lowercase letters, numbers, and single hyphens only.")
    .refine((s) => !isReservedSlug(s), "This slug is reserved."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(160),
  phone: z.string().trim().max(30).optional(),
  addressLine1: z.string().trim().max(250).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  postalCode: z.string().trim().max(20).optional(),
  gstNumber: z.string().trim().max(30).optional(),
  licenseNumber: z.string().trim().max(80).optional(),
  logoUrl: z.string().trim().max(500).optional(),
  openingHours: z.string().trim().max(150).optional(),
  showPricesPublicly: z.boolean(),
  showExactQtyPublicly: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

interface CreatedStoreResult {
  store: { StoreId: string; StoreName: string; Slug: string };
  admin: { UserId: string; Email: string; FullName: string };
  temporaryPassword: string;
}

export function CreateStoreForm() {
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [created, setCreated] = React.useState<CreatedStoreResult | null>(null);
  const [copiedPwd, setCopiedPwd] = React.useState(false);
  const [origin, setOrigin] = React.useState("");

  React.useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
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
      openingHours: "Mon-Sun: 9:00 AM - 9:00 PM",
      showPricesPublicly: true,
      showExactQtyPublicly: false,
    },
  });

  const storeName = useWatch({ control, name: "storeName" });
  const slugValue = useWatch({ control, name: "slug" });
  const logoUrlValue = useWatch({ control, name: "logoUrl" });
  const showPrices = useWatch({ control, name: "showPricesPublicly" });
  const showExactQty = useWatch({ control, name: "showExactQtyPublicly" });

  React.useEffect(() => {
    if (!slugTouched && storeName) {
      setValue("slug", slugifyStoreName(storeName), { shouldValidate: false });
    }
  }, [storeName, slugTouched, setValue]);

  async function onSubmit(values: FormValues) {
    const res = await fetch("/api/v1/admin/stores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storeName: values.storeName,
        ownerName: values.ownerName,
        slug: values.slug,
        email: values.email,
        phone: values.phone || null,
        addressLine1: values.addressLine1 || null,
        city: values.city || null,
        state: values.state || null,
        postalCode: values.postalCode || null,
        gstNumber: values.gstNumber || null,
        licenseNumber: values.licenseNumber || null,
        logoUrl: values.logoUrl || null,
        openingHours: values.openingHours || null,
        showPricesPublicly: values.showPricesPublicly,
        showExactQtyPublicly: values.showExactQtyPublicly,
        adminFullName: values.ownerName,
        adminEmail: values.email,
        adminPhone: values.phone || null,
      }),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(json?.error?.message || "Failed to register medical store.");
      const fieldErrors = json?.error?.fieldErrors as Record<string, string[]> | undefined;
      if (fieldErrors) {
        for (const [k, msgs] of Object.entries(fieldErrors)) {
          const target = k === "adminEmail" ? "email" : k === "adminFullName" ? "ownerName" : k;
          if (msgs[0]) setError(target as keyof FormValues, { message: msgs[0] });
        }
      }
      return;
    }

    toast.success("Medical store registered successfully!");
    setCreated(json.data);
  }

  async function copyPassword() {
    if (!created) return;
    await navigator.clipboard.writeText(created.temporaryPassword);
    setCopiedPwd(true);
    toast.success("Temporary password copied.");
    setTimeout(() => setCopiedPwd(false), 2000);
  }

  if (created) {
    const publicUrl = `${origin}/store/${created.store.Slug}`;
    return (
      <Card className="border-emerald-200 bg-emerald-50/30">
        <CardHeader>
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
            <CardTitle className="text-lg">Medical Store Registered</CardTitle>
          </div>
          <CardDescription>
            Share these one-time login credentials securely with the store owner. The password will
            not be shown again.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-xl border border-emerald-200 bg-white p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              <KeyRound className="h-3.5 w-3.5" />
              Store Admin Credentials
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Login Email</p>
                <p className="mt-0.5 font-mono text-sm font-medium">{created.admin.Email}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Temporary Password</p>
                <div className="mt-0.5 flex items-center gap-2">
                  <code className="rounded bg-slate-100 px-2 py-1 font-mono text-sm font-semibold">
                    {created.temporaryPassword}
                  </code>
                  <Button type="button" variant="outline" size="sm" onClick={copyPassword}>
                    {copiedPwd ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              The admin must change this password on first sign-in.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-white p-4 space-y-3">
            <p className="text-sm font-medium">Public Store URL</p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <code className="flex-1 truncate rounded-lg border border-border bg-slate-50 px-3 py-2 text-xs font-mono">
                {publicUrl}
              </code>
              <a
                href={`/store/${created.store.Slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-teal-800"
              >
                Open
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <QRCodeSVG value={publicUrl} size={96} level="M" includeMargin />
              <div className="text-xs text-muted-foreground space-y-1">
                <p className="flex items-center gap-1 font-medium text-foreground">
                  <QrCode className="h-3.5 w-3.5 text-primary" /> Store Counter QR Ready
                </p>
                <p>Customers scan this to check medicine availability instantly.</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`/admin/stores/${created.store.StoreId}`}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-teal-800"
            >
              Manage store
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/admin/stores"
              className="inline-flex h-9 items-center justify-center rounded-lg border border-input bg-card px-4 text-sm font-medium hover:bg-secondary"
            >
              All medical stores
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Store Identity &amp; Public URL</CardTitle>
          <CardDescription>
            Creates the store record and its primary Store Admin login account in one transaction.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="storeName">Store Name *</Label>
            <Input id="storeName" placeholder="e.g. ABC Medical" {...register("storeName")} />
            {errors.storeName && <p className="text-xs text-rose-600">{errors.storeName.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ownerName">Owner Name *</Label>
            <Input id="ownerName" placeholder="e.g. Dr. Ramesh Gupta" {...register("ownerName")} />
            {errors.ownerName && <p className="text-xs text-rose-600">{errors.ownerName.message}</p>}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="slug">Store Slug (Public URL) *</Label>
            <div className="flex items-center">
              <span className="inline-flex h-9 items-center rounded-l-lg border border-r-0 border-input bg-slate-50 px-3 text-xs font-mono text-muted-foreground">
                {origin || "https://yourdomain.com"}/store/
              </span>
              <Input
                id="slug"
                className="rounded-l-none font-mono"
                placeholder="abc-medical"
                {...register("slug", { onChange: () => setSlugTouched(true) })}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Preview:{" "}
              <span className="font-mono text-foreground">
                {origin || "https://yourdomain.com"}/store/{slugValue || "abc-medical"}
              </span>
            </p>
            {errors.slug && <p className="text-xs text-rose-600">{errors.slug.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Email (Store &amp; Admin Login) *</Label>
            <Input id="email" type="email" placeholder="owner@abcmedical.com" {...register("email")} />
            {errors.email && <p className="text-xs text-rose-600">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone Number</Label>
            <Input id="phone" placeholder="+91 98765 43210" {...register("phone")} />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="addressLine1">Address</Label>
            <Input id="addressLine1" placeholder="Shop 12, Main Market Road" {...register("addressLine1")} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="city">City</Label>
            <Input id="city" placeholder="Bengaluru" {...register("city")} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="state">State</Label>
            <Input id="state" placeholder="Karnataka" {...register("state")} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="postalCode">PIN Code</Label>
            <Input id="postalCode" placeholder="560001" {...register("postalCode")} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="gstNumber">GST Number (Optional)</Label>
            <Input id="gstNumber" placeholder="29ABCDE1234F1Z5" {...register("gstNumber")} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="licenseNumber">Drug License Number</Label>
            <Input id="licenseNumber" placeholder="DL-20B-2026-0001" {...register("licenseNumber")} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="openingHours">Opening Hours</Label>
            <Input id="openingHours" {...register("openingHours")} />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="logoUrl">Shop Logo Image URL (Optional)</Label>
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
                  alt="Logo preview"
                  className="h-12 w-12 shrink-0 rounded-lg border border-border bg-white object-cover"
                />
              )}
            </div>
            {errors.logoUrl && <p className="text-xs text-rose-600">{errors.logoUrl.message}</p>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Public Storefront Privacy</CardTitle>
          <CardDescription>
            Control what public customers see on `/store/{slugValue || "abc-medical"}`.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between rounded-lg border border-border p-3.5">
            <div>
              <p className="text-sm font-medium">Show medicine prices publicly</p>
              <p className="text-xs text-muted-foreground">Display MRP and selling price.</p>
            </div>
            <Switch
              checked={showPrices}
              onCheckedChange={(v) => setValue("showPricesPublicly", v)}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-3.5">
            <div>
              <p className="text-sm font-medium">Show exact stock quantity</p>
              <p className="text-xs text-muted-foreground">
                When off, customers only see In Stock / Low Stock / Out of Stock.
              </p>
            </div>
            <Switch
              checked={showExactQty}
              onCheckedChange={(v) => setValue("showExactQtyPublicly", v)}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Link
          href="/admin/stores"
          className="inline-flex h-9 items-center justify-center rounded-lg border border-input bg-card px-4 text-sm font-medium hover:bg-secondary"
        >
          Cancel
        </Link>
        <Button type="submit" isLoading={isSubmitting}>
          Register medical store
        </Button>
      </div>
    </form>
  );
}
