"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-toastify";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  updateStoreSettingsSchema,
  type UpdateStoreSettingsInput,
} from "@/modules/stores/store.schemas";
import { updateStoreSettingsAction } from "@/modules/stores/store.actions";
import { PublicUrlShare } from "./public-url-share";

interface StoreSettingsData {
  id: string;
  name: string;
  slug: string;
  licenseNumber: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  openingHours: string | null;
  isPublicVisible: boolean;
  showPricesPublicly: boolean;
  showExactQtyPublicly: boolean;
}

export function StoreSettingsForm({ store }: { store: StoreSettingsData }) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<UpdateStoreSettingsInput>({
    resolver: zodResolver(updateStoreSettingsSchema),
    defaultValues: {
      name: store.name,
      phone: store.phone ?? "",
      email: store.email ?? "",
      address: store.address ?? "",
      city: store.city ?? "",
      state: store.state ?? "",
      postalCode: store.postalCode ?? "",
      openingHours: store.openingHours ?? "",
      isPublicVisible: store.isPublicVisible,
      showPricesPublicly: store.showPricesPublicly,
      showExactQtyPublicly: store.showExactQtyPublicly,
    },
  });

  const isPublicVisible = useWatch({ control, name: "isPublicVisible" }) ?? store.isPublicVisible;
  const showPricesPublicly = useWatch({ control, name: "showPricesPublicly" }) ?? store.showPricesPublicly;
  const showExactQtyPublicly = useWatch({ control, name: "showExactQtyPublicly" }) ?? store.showExactQtyPublicly;

  async function onSubmit(values: UpdateStoreSettingsInput) {
    const res = await updateStoreSettingsAction(values);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Store settings saved.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Your Public Store URL</CardTitle>
          <CardDescription>
            Share this link or print the QR code so customers can check medicine availability.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PublicUrlShare slug={store.slug} storeName={store.name} />
        </CardContent>
      </Card>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <Card>
          <CardHeader>
            <CardTitle>Store Information</CardTitle>
            <CardDescription>
              Displayed on your public store page so customers can reach or visit you.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="name">Store Name *</Label>
              <Input id="name" {...register("name")} />
              {errors.name && <p className="text-xs text-rose-600">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" {...register("phone")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Contact Email</Label>
              <Input id="email" type="email" {...register("email")} />
              {errors.email && <p className="text-xs text-rose-600">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="openingHours">Opening Hours</Label>
              <Input id="openingHours" placeholder="Monâ€“Sun: 9:00 AM â€“ 9:30 PM" {...register("openingHours")} />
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
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Public Visibility Controls</CardTitle>
            <CardDescription>
              Control exactly what public customers can see when searching your store.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3.5">
              <div>
                <p className="text-sm font-medium">Public storefront enabled</p>
                <p className="text-xs text-muted-foreground">
                  Turn off to temporarily hide your public availability page.
                </p>
              </div>
              <Switch
                checked={isPublicVisible}
                onCheckedChange={(v) => setValue("isPublicVisible", v)}
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3.5">
              <div>
                <p className="text-sm font-medium">Display medicine prices</p>
                <p className="text-xs text-muted-foreground">
                  Show MRP and selling price alongside availability badges.
                </p>
              </div>
              <Switch
                checked={showPricesPublicly}
                onCheckedChange={(v) => setValue("showPricesPublicly", v)}
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3.5">
              <div>
                <p className="text-sm font-medium">Display exact stock quantities</p>
                <p className="text-xs text-muted-foreground">
                  When off, customers only see In Stock, Low Stock, or Out of Stock.
                </p>
              </div>
              <Switch
                checked={showExactQtyPublicly}
                onCheckedChange={(v) => setValue("showExactQtyPublicly", v)}
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" isLoading={isSubmitting}>
            Save store settings
          </Button>
        </div>
      </form>
    </div>
  );
}
