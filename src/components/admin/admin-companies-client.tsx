"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Factory, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

interface CompanyRow {
  CompanyId: string;
  CompanyName: string;
  Slug: string;
  ShortCode: string | null;
  Country: string | null;
  WebsiteUrl: string | null;
  IsActive: boolean;
}

export function AdminCompaniesClient() {
  const qc = useQueryClient();
  const [name, setName] = React.useState("");
  const [shortCode, setShortCode] = React.useState("");
  const [country, setCountry] = React.useState("India");
  const [saving, setSaving] = React.useState(false);

  const query = useQuery<{ data: CompanyRow[] }>({
    queryKey: ["v1-medicine-companies"],
    queryFn: async () => {
      const res = await fetch("/api/v1/medicine-companies");
      if (!res.ok) throw new Error("Failed to load companies");
      return res.json();
    },
  });

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Enter a company name.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/v1/medicine-companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: name.trim(),
          shortCode: shortCode.trim() || null,
          country: country.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to add company.");
        return;
      }
      setName("");
      setShortCode("");
      toast.success("Company created.");
      qc.invalidateQueries({ queryKey: ["v1-medicine-companies"] });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(comp: CompanyRow) {
    const res = await fetch(`/api/v1/medicine-companies/${comp.CompanyId}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Could not deactivate company.");
      return;
    }
    toast.success(`Deactivated ${comp.CompanyName}.`);
    qc.invalidateQueries({ queryKey: ["v1-medicine-companies"] });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Add Pharmaceutical Company</CardTitle>
          <CardDescription>Master manufacturer list referenced by global medicines.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="compName">Company Name *</Label>
              <Input id="compName" placeholder="e.g. Sun Pharma" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="compCode">Short Code</Label>
              <Input id="compCode" placeholder="SUNP" value={shortCode} onChange={(e) => setShortCode(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="compCountry">Country</Label>
              <Input id="compCountry" value={country} onChange={(e) => setCountry(e.target.value)} />
            </div>
            <div className="flex justify-end sm:col-span-4">
              <Button type="submit" isLoading={saving}>
                <Plus className="h-4 w-4" />
                Add company
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        {query.isLoading ? (
          <div className="space-y-3 p-6">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
        ) : !query.data || query.data.data.length === 0 ? (
          <EmptyState
            className="border-0 rounded-none"
            icon={<Factory className="h-6 w-6" />}
            title="No medicine companies"
            description="Register manufacturers to keep your global medicine catalog normalized."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Company</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Country</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.data.map((comp) => (
                <TableRow key={comp.CompanyId}>
                  <TableCell className="font-medium">{comp.CompanyName}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{comp.ShortCode || "â€”"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{comp.Country || "â€”"}</TableCell>
                  <TableCell>
                    <Badge variant={comp.IsActive ? "success" : "secondary"}>
                      {comp.IsActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-rose-600" onClick={() => handleDeactivate(comp)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
