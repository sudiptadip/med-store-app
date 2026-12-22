"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Tags, Trash2 } from "lucide-react";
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

interface CategoryRow {
  CategoryId: string;
  CategoryName: string;
  Slug: string;
  Description: string | null;
  IsActive: boolean;
}

export function AdminCategoriesClient() {
  const qc = useQueryClient();
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const query = useQuery<{ data: CategoryRow[] }>({
    queryKey: ["v1-medicine-categories"],
    queryFn: async () => {
      const res = await fetch("/api/v1/medicine-categories");
      if (!res.ok) throw new Error("Failed to load categories");
      return res.json();
    },
  });

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Enter a category name.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/v1/medicine-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryName: name.trim(), description: description.trim() || null }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || "Failed to add category.");
        return;
      }
      setName("");
      setDescription("");
      toast.success("Category created.");
      qc.invalidateQueries({ queryKey: ["v1-medicine-categories"] });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(cat: CategoryRow) {
    const res = await fetch(`/api/v1/medicine-categories/${cat.CategoryId}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Could not deactivate category.");
      return;
    }
    toast.success(`Deactivated ${cat.CategoryName}.`);
    qc.invalidateQueries({ queryKey: ["v1-medicine-categories"] });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Add Medicine Category</CardTitle>
          <CardDescription>Shared categories used across all stores and Excel imports.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="catName">Category Name *</Label>
              <Input id="catName" placeholder="e.g. Cardiac Care" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="catDesc">Description</Label>
              <Input id="catDesc" placeholder="Short therapeutic description" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="flex items-end">
              <Button type="submit" isLoading={saving}>
                <Plus className="h-4 w-4" />
                Add category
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
            icon={<Tags className="h-6 w-6" />}
            title="No medicine categories"
            description="Create categories to standardize store medicine catalogs."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.data.map((cat) => (
                <TableRow key={cat.CategoryId}>
                  <TableCell className="font-medium">{cat.CategoryName}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{cat.Slug}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{cat.Description || "â€”"}</TableCell>
                  <TableCell>
                    <Badge variant={cat.IsActive ? "success" : "secondary"}>
                      {cat.IsActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-rose-600" onClick={() => handleDeactivate(cat)}>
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
