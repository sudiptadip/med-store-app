"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-toastify";
import { KeyRound } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { changePasswordV1Schema } from "@/modules/auth/auth-v1.schemas";
import type { z } from "zod";

type Values = z.infer<typeof changePasswordV1Schema>;

export default function ChangePasswordPage() {
  const router = useRouter();
  const [formError, setFormError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(changePasswordV1Schema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: Values) {
    setFormError(null);
    const res = await fetch("/api/v1/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setFormError(json?.error?.message || "Failed to update password.");
      const fieldErrors = json?.error?.fieldErrors as Record<string, string[]> | undefined;
      if (fieldErrors) {
        for (const [k, msgs] of Object.entries(fieldErrors)) {
          if (msgs[0]) setError(k as keyof Values, { message: msgs[0] });
        }
      }
      return;
    }

    toast.success("Password updated. Other active sessions have been signed out.");
    const meRes = await fetch("/api/v1/auth/me");
    const me = await meRes.json().catch(() => ({}));
    const roles = (me?.data?.user?.roles as string[] | undefined) ?? [];
    router.push(roles.includes("SUPER_ADMIN") ? "/admin" : "/store");
    router.refresh();
  }

  return (
    <Card className="shadow-sm">
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 text-primary">
          <KeyRound className="h-5 w-5" />
        </div>
        <CardTitle className="text-xl">Update your password</CardTitle>
        <CardDescription>
          Choose a strong password before accessing your dashboard.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {formError}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="currentPassword">Current / Temporary password</Label>
            <Input
              id="currentPassword"
              type="password"
              autoComplete="current-password"
              {...register("currentPassword")}
            />
            {errors.currentPassword && (
              <p className="text-xs text-rose-600">{errors.currentPassword.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="newPassword">New password</Label>
            <Input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Min. 8 chars, upper, lower & number"
              {...register("newPassword")}
            />
            {errors.newPassword && (
              <p className="text-xs text-rose-600">{errors.newPassword.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Confirm new password</Label>
            <Input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <p className="text-xs text-rose-600">{errors.confirmPassword.message}</p>
            )}
          </div>

          <Button type="submit" className="w-full" isLoading={isSubmitting}>
            Save new password
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
