"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { DOSAGE_FORMS } from "@/modules/medicines/medicine.schemas";

interface ExistingInventory {
  StoreMedicineId: string;
  MedicineId: string;
  BrandName: string;
  GenericName: string;
  StoreSku: string | null;
  BatchNumber: string | null;
  ExpiryDate: string | null;
  Quantity: number;
  LowStockThreshold: number;
  MRP: number | null;
  PTR: number | null;
  SellingPrice: number | null;
  IsAvailable: boolean;
  RackLocation: string | null;
  InternalNotes: string | null;
}

export function StoreMedicineFormClient({
  storeId,
  storeMedicineId,
}: {
  storeId: string;
  storeMedicineId?: string;
}) {
  const router = useRouter();
  const qc = useQueryClient();
  const isEdit = Boolean(storeMedicineId);

  const [mode, setMode] = React.useState<"existing" | "new">("existing");
  const [medicineId, setMedicineId] = React.useState("");
  const [brandName, setBrandName] = React.useState("");
  const [genericName, setGenericName] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [companyId, setCompanyId] = React.useState("");
  const [dosageForm, setDosageForm] = React.useState("");
  const [strength, setStrength] = React.useState("");
  const [packSize, setPackSize] = React.useState("");
  const [requiresPrescription, setRequiresPrescription] = React.useState(false);

  const [storeSku, setStoreSku] = React.useState("");
  const [batchNumber, setBatchNumber] = React.useState("");
  const [expiryDate, setExpiryDate] = React.useState("");
  const [quantity, setQuantity] = React.useState("0");
  const [lowStockThreshold, setLowStockThreshold] = React.useState("10");
  const [mrp, setMrp] = React.useState("");
  const [ptr, setPtr] = React.useState("");
  const [sellingPrice, setSellingPrice] = React.useState("");
  const [isAvailable, setIsAvailable] = React.useState(true);
  const [rackLocation, setRackLocation] = React.useState("");
  const [internalNotes, setInternalNotes] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const existingQuery = useQuery<{ data: ExistingInventory }>({
    queryKey: ["v1-inv-item", storeId, storeMedicineId],
    enabled: isEdit,
    queryFn: async () => {
      const res = await fetch(`/api/v1/stores/${storeId}/inventory/${storeMedicineId}`);
      if (!res.ok) throw new Error("Failed to load medicine");
      return res.json();
    },
  });

  const catalogQuery = useQuery<{
    data: Array<{ MedicineId: string; BrandName: string; GenericName: string; Strength: string | null; DosageForm: string | null }>;
  }>({
    queryKey: ["v1-catalog-dropdown"],
    enabled: !isEdit,
    queryFn: async () => {
      const res = await fetch("/api/v1/medicines?pageSize=100");
      if (!res.ok) return { data: [] };
      return res.json();
    },
  });

  const catsQuery = useQuery<{ data: Array<{ CategoryId: string; CategoryName: string }> }>({
    queryKey: ["v1-medicine-categories"],
    enabled: !isEdit,
    queryFn: async () => {
      const res = await fetch("/api/v1/medicine-categories");
      if (!res.ok) return { data: [] };
      return res.json();
    },
  });

  const compsQuery = useQuery<{ data: Array<{ CompanyId: string; CompanyName: string }> }>({
    queryKey: ["v1-medicine-companies"],
    enabled: !isEdit,
    queryFn: async () => {
      const res = await fetch("/api/v1/medicine-companies");
      if (!res.ok) return { data: [] };
      return res.json();
    },
  });

  React.useEffect(() => {
    const item = existingQuery.data?.data;
    if (!item) return;
    setMedicineId(item.MedicineId);
    setBrandName(item.BrandName);
    setGenericName(item.GenericName);
    setStoreSku(item.StoreSku ?? "");
    setBatchNumber(item.BatchNumber ?? "");
    setExpiryDate(item.ExpiryDate ? item.ExpiryDate.slice(0, 10) : "");
    setQuantity(String(item.Quantity));
    setLowStockThreshold(String(item.LowStockThreshold));
    setMrp(item.MRP !== null ? String(item.MRP) : "");
    setPtr(item.PTR !== null && item.PTR !== undefined ? String(item.PTR) : "");
    setSellingPrice(item.SellingPrice !== null ? String(item.SellingPrice) : "");
    setIsAvailable(item.IsAvailable);
    setRackLocation(item.RackLocation ?? "");
    setInternalNotes(item.InternalNotes ?? "");
  }, [existingQuery.data]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (isEdit && storeMedicineId) {
        const res = await fetch(`/api/v1/stores/${storeId}/inventory/${storeMedicineId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            storeSku: storeSku || null,
            batchNumber: batchNumber || null,
            expiryDate: expiryDate || null,
            quantity: Number(quantity),
            lowStockThreshold: Number(lowStockThreshold),
            mrp: mrp === "" ? null : Number(mrp),
            ptr: ptr === "" ? null : Number(ptr),
            sellingPrice: sellingPrice === "" ? null : Number(sellingPrice),
            isAvailable,
            rackLocation: rackLocation || null,
            internalNotes: internalNotes || null,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          toast.error(json?.error?.message || "Failed to update medicine.");
          return;
        }
        toast.success("Inventory record updated.");
      } else {
        let resolvedMedId = medicineId;
        if (mode === "new") {
          if (!brandName.trim() || !genericName.trim()) {
            toast.error("Brand name and generic name are required.");
            return;
          }
          const medRes = await fetch("/api/v1/medicines", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              brandName: brandName.trim(),
              genericName: genericName.trim(),
              categoryId: categoryId || null,
              companyId: companyId || null,
              dosageForm: dosageForm || null,
              strength: strength || null,
              packSize: packSize || null,
              requiresPrescription,
            }),
          });
          const medJson = await medRes.json().catch(() => ({}));
          if (!medRes.ok) {
            toast.error(medJson?.error?.message || "Failed to add master medicine.");
            return;
          }
          resolvedMedId = medJson.data.MedicineId;
        }

        if (!resolvedMedId) {
          toast.error("Select a medicine from the catalog or switch to 'Create new'.");
          return;
        }

        const invRes = await fetch(`/api/v1/stores/${storeId}/inventory`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            medicineId: resolvedMedId,
            storeSku: storeSku || null,
            batchNumber: batchNumber || null,
            expiryDate: expiryDate || null,
            quantity: Number(quantity),
            lowStockThreshold: Number(lowStockThreshold),
            mrp: mrp === "" ? null : Number(mrp),
            ptr: ptr === "" ? null : Number(ptr),
            sellingPrice: sellingPrice === "" ? null : Number(sellingPrice),
            isAvailable,
            rackLocation: rackLocation || null,
            internalNotes: internalNotes || null,
          }),
        });
        const invJson = await invRes.json().catch(() => ({}));
        if (!invRes.ok) {
          toast.error(invJson?.error?.message || "Failed to save inventory record.");
          return;
        }
        toast.success("Medicine added to your store inventory.");
      }

      qc.invalidateQueries({ queryKey: ["v1-store-inventory", storeId] });
      qc.invalidateQueries({ queryKey: ["v1-store-dashboard", storeId] });
      router.push("/store/inventory");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {!isEdit ? (
        <Card>
          <CardHeader>
            <CardTitle>Select Medicine</CardTitle>
            <CardDescription>
              Link to an existing global catalog medicine or register a new one.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={mode === "existing" ? "default" : "outline"}
                onClick={() => setMode("existing")}
              >
                Pick from catalog
              </Button>
              <Button
                type="button"
                size="sm"
                variant={mode === "new" ? "default" : "outline"}
                onClick={() => setMode("new")}
              >
                Create new medicine
              </Button>
            </div>

            {mode === "existing" ? (
              <div className="space-y-1.5">
                <Label htmlFor="medicineId">Master Medicine *</Label>
                <Select
                  id="medicineId"
                  value={medicineId}
                  onChange={(e) => setMedicineId(e.target.value)}
                >
                  <option value="">Choose a medicine...</option>
                  {(catalogQuery.data?.data ?? []).map((m) => (
                    <option key={m.MedicineId} value={m.MedicineId}>
                      {m.BrandName} â€” {m.GenericName} {m.Strength ? `(${m.Strength})` : ""}
                    </option>
                  ))}
                </Select>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="brandName">Brand / Medicine Name *</Label>
                  <Input id="brandName" value={brandName} onChange={(e) => setBrandName(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="genericName">Generic / Salt Name *</Label>
                  <Input id="genericName" value={genericName} onChange={(e) => setGenericName(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="catId">Category</Label>
                    <Link href="/store/categories" className="text-[11px] text-primary hover:underline">
                      + Manage
                    </Link>
                  </div>
                  <Select id="catId" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                    <option value="">Select category...</option>
                    {(catsQuery.data?.data ?? []).map((c) => (
                      <option key={c.CategoryId} value={c.CategoryId}>{c.CategoryName}</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="compId">Company / Manufacturer</Label>
                    <Link href="/store/companies" className="text-[11px] text-primary hover:underline">
                      + Manage
                    </Link>
                  </div>
                  <Select id="compId" value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
                    <option value="">Select company...</option>
                    {(compsQuery.data?.data ?? []).map((c) => (
                      <option key={c.CompanyId} value={c.CompanyId}>{c.CompanyName}</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dosageForm">Dosage Form</Label>
                  <Select id="dosageForm" value={dosageForm} onChange={(e) => setDosageForm(e.target.value)}>
                    <option value="">Select form...</option>
                    {DOSAGE_FORMS.map((f) => <option key={f} value={f}>{f}</option>)}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="strength">Strength</Label>
                  <Input id="strength" placeholder="e.g. 500 mg" value={strength} onChange={(e) => setStrength(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="packSize">Pack Size</Label>
                  <Input id="packSize" placeholder="e.g. Strip of 10" value={packSize} onChange={(e) => setPackSize(e.target.value)} />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <span className="text-sm font-medium">Prescription Required (Rx)</span>
                  <Switch checked={requiresPrescription} onCheckedChange={setRequiresPrescription} />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{brandName || "Loading..."}</CardTitle>
            <CardDescription>{genericName}</CardDescription>
          </CardHeader>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Store Batch, Stock &amp; Pricing</CardTitle>
          <CardDescription>
            Stored strictly for your store. Batch, expiry, rack, and notes stay private from customers.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="batchNumber">Batch Number</Label>
              <Input id="batchNumber" placeholder="e.g. DL26-01" value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="expiryDate">Expiry Date</Label>
              <Input id="expiryDate" type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="storeSku">Store SKU / Code</Label>
              <Input id="storeSku" placeholder="Optional unique code" value={storeSku} onChange={(e) => setStoreSku(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="quantity">Available Quantity *</Label>
              <Input id="quantity" type="number" min={0} value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lowStockThreshold">Low Stock Alert At</Label>
              <Input id="lowStockThreshold" type="number" min={0} value={lowStockThreshold} onChange={(e) => setLowStockThreshold(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rackLocation">Rack Location (Private)</Label>
              <Input id="rackLocation" placeholder="e.g. A-04" value={rackLocation} onChange={(e) => setRackLocation(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mrp">MRP (â‚¹)</Label>
              <Input id="mrp" type="number" step="0.01" min={0} placeholder="0.00" value={mrp} onChange={(e) => setMrp(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ptr">PTR â€” Purchase Rate (â‚¹)</Label>
              <Input id="ptr" type="number" step="0.01" min={0} placeholder="0.00" value={ptr} onChange={(e) => setPtr(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sellingPrice">PTC / Selling Price (â‚¹)</Label>
              <Input id="sellingPrice" type="number" step="0.01" min={0} placeholder="0.00" value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="internalNotes">Internal Notes (Private)</Label>
              <Input id="internalNotes" value={internalNotes} onChange={(e) => setInternalNotes(e.target.value)} />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border p-3.5">
            <div>
              <p className="text-sm font-medium">Available for customers</p>
              <p className="text-xs text-muted-foreground">Auto-marked unavailable when quantity is 0.</p>
            </div>
            <Switch checked={isAvailable} onCheckedChange={setIsAvailable} />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Link
          href="/store/inventory"
          className="inline-flex h-9 items-center justify-center rounded-lg border border-input bg-card px-4 text-sm font-medium hover:bg-secondary"
        >
          Cancel
        </Link>
        <Button type="submit" isLoading={saving}>
          {isEdit ? "Save changes" : "Add to inventory"}
        </Button>
      </div>
    </form>
  );
}
