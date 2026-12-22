"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-toastify";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  DOSAGE_FORMS,
  MEDICINE_CATEGORIES,
  medicineSchema,
  type MedicineInput,
} from "@/modules/medicines/medicine.schemas";
import { createMedicineAction, updateMedicineAction } from "@/modules/medicines/medicine.actions";
import type { StoreMedicineDTO } from "@/types";

export function MedicineForm({ initialData }: { initialData?: StoreMedicineDTO }) {
  const router = useRouter();
  const isEdit = Boolean(initialData);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<MedicineInput>({
    resolver: zodResolver(medicineSchema),
    defaultValues: {
      medicineCode: initialData?.medicineCode ?? "",
      brandName: initialData?.brandName ?? "",
      genericName: initialData?.genericName ?? "",
      manufacturer: initialData?.manufacturer ?? "",
      dosageForm: initialData?.dosageForm ?? "",
      strength: initialData?.strength ?? "",
      packSize: initialData?.packSize ?? "",
      category: initialData?.category ?? "",
      mrp: initialData?.mrp !== null && initialData?.mrp !== undefined ? String(initialData.mrp) : "",
      sellingPrice:
        initialData?.sellingPrice !== null && initialData?.sellingPrice !== undefined
          ? String(initialData.sellingPrice)
          : "",
      stockQty: String(initialData?.stockQty ?? 0),
      lowStockThreshold: String(initialData?.lowStockThreshold ?? 10),
      isAvailable: initialData?.isAvailable ?? true,
      requiresPrescription: initialData?.requiresPrescription ?? false,
      batchNumber: initialData?.batchNumber ?? "",
      expiryDate: initialData?.expiryDate ? initialData.expiryDate.slice(0, 10) : "",
      rackLocation: initialData?.rackLocation ?? "",
    },
  });

  const isAvailable = useWatch({ control, name: "isAvailable" }) ?? true;
  const requiresPrescription = useWatch({ control, name: "requiresPrescription" }) ?? false;

  async function onSubmit(values: MedicineInput) {
    const res = isEdit && initialData
      ? await updateMedicineAction(initialData.id, values)
      : await createMedicineAction(values);

    if (!res.ok) {
      toast.error(res.error.message);
      if (res.error.fieldErrors) {
        for (const [k, msgs] of Object.entries(res.error.fieldErrors)) {
          if (msgs[0]) setError(k as keyof MedicineInput, { message: msgs[0] });
        }
      }
      return;
    }

    toast.success(res.message || (isEdit ? "Medicine updated." : "Medicine added."));
    router.push("/store/inventory");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Medicine Details</CardTitle>
          <CardDescription>
            Core identification fields shown to customers searching your store.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="brandName">Brand / Medicine Name *</Label>
            <Input id="brandName" placeholder="e.g. Dolo 650" {...register("brandName")} />
            {errors.brandName && (
              <p className="text-xs text-rose-600">{errors.brandName.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="genericName">Generic / Salt Name *</Label>
            <Input id="genericName" placeholder="e.g. Paracetamol" {...register("genericName")} />
            {errors.genericName && (
              <p className="text-xs text-rose-600">{errors.genericName.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="medicineCode">SKU / Medicine Code</Label>
            <Input id="medicineCode" placeholder="Optional unique code" {...register("medicineCode")} />
            {errors.medicineCode && (
              <p className="text-xs text-rose-600">{errors.medicineCode.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="manufacturer">Manufacturer</Label>
            <Input id="manufacturer" placeholder="e.g. Micro Labs" {...register("manufacturer")} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dosageForm">Dosage Form</Label>
            <Select id="dosageForm" {...register("dosageForm")}>
              <option value="">Select form...</option>
              {DOSAGE_FORMS.map((form) => (
                <option key={form} value={form}>
                  {form}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="strength">Strength</Label>
            <Input id="strength" placeholder="e.g. 650 mg, 100 ml" {...register("strength")} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="packSize">Pack Size</Label>
            <Input id="packSize" placeholder="e.g. Strip of 15" {...register("packSize")} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="category">Category</Label>
            <Select id="category" {...register("category")}>
              <option value="">Select category...</option>
              {MEDICINE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Stock &amp; Pricing</CardTitle>
          <CardDescription>
            Prices and exact quantities are only exposed publicly if enabled in Store Settings.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="stockQty">Stock Quantity *</Label>
              <Input id="stockQty" type="number" min={0} {...register("stockQty")} />
              {errors.stockQty && (
                <p className="text-xs text-rose-600">{errors.stockQty.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lowStockThreshold">Low Stock Alert At</Label>
              <Input
                id="lowStockThreshold"
                type="number"
                min={0}
                {...register("lowStockThreshold")}
              />
              {errors.lowStockThreshold && (
                <p className="text-xs text-rose-600">{errors.lowStockThreshold.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mrp">MRP</Label>
              <Input id="mrp" type="number" step="0.01" min={0} placeholder="0.00" {...register("mrp")} />
              {errors.mrp && <p className="text-xs text-rose-600">{errors.mrp.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sellingPrice">Selling Price</Label>
              <Input
                id="sellingPrice"
                type="number"
                step="0.01"
                min={0}
                placeholder="0.00"
                {...register("sellingPrice")}
              />
              {errors.sellingPrice && (
                <p className="text-xs text-rose-600">{errors.sellingPrice.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 pt-2">
            <div className="flex items-center justify-between rounded-lg border border-border p-3.5">
              <div>
                <p className="text-sm font-medium">Available for customers</p>
                <p className="text-xs text-muted-foreground">Auto-disabled when stock is 0.</p>
              </div>
              <Switch
                checked={isAvailable}
                onCheckedChange={(v) => setValue("isAvailable", v)}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border p-3.5">
              <div>
                <p className="text-sm font-medium">Prescription required (Rx)</p>
                <p className="text-xs text-muted-foreground">Shows an Rx badge on public search.</p>
              </div>
              <Switch
                checked={requiresPrescription}
                onCheckedChange={(v) => setValue("requiresPrescription", v)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Private Internal Tracking</CardTitle>
          <CardDescription>
            Visible strictly inside your Store Admin portal â€” never exposed to customers or other stores.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="batchNumber">Batch Number</Label>
            <Input id="batchNumber" placeholder="e.g. B26A102" {...register("batchNumber")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="expiryDate">Expiry Date</Label>
            <Input id="expiryDate" type="date" {...register("expiryDate")} />
            {errors.expiryDate && (
              <p className="text-xs text-rose-600">{errors.expiryDate.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rackLocation">Rack / Shelf Location</Label>
            <Input id="rackLocation" placeholder="e.g. A-12" {...register("rackLocation")} />
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-3">
        <Link
          href="/store/inventory"
          className="inline-flex h-9 items-center justify-center rounded-lg border border-input bg-card px-4 text-sm font-medium hover:bg-secondary"
        >
          Cancel
        </Link>
        <Button type="submit" isLoading={isSubmitting}>
          {isEdit ? "Save changes" : "Add medicine"}
        </Button>
      </div>
    </form>
  );
}
