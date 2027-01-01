"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { LockKeyhole, Mail } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { useNavigationProgress } from "@/components/shared/navigation-progress";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <Card>
          <CardHeader>
            <CardTitle>Sign in</CardTitle>
            <CardDescription>Loading sign-in form...</CardDescription>
          </CardHeader>
        </Card>
      }
    >
      <LoginForm />
    </React.Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { start: startProgress } = useNavigationProgress();
  const nextParam = searchParams.get("next");
  const [formError, setFormError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginValues) {
    setFormError(null);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (res.status >= 500) {
          setFormError(
            "Server or database error while signing in. Verify SQL Server TCP/IP and PLATFORM_DATABASE_URL in .env.local."
          );
        } else {
          setFormError(json?.error?.message || "Invalid email or password.");
        }
        return;
      }

      const user = json?.data?.user as
        | {
            roles?: string[];
            mustChangePassword?: boolean;
            stores?: Array<{ storeSlug: string }>;
          }
        | undefined;

      toast.success("Welcome back!");

      if (user?.mustChangePassword) {
        startProgress();
        router.push("/change-password");
        router.refresh();
        return;
      }

      const safeNext =
        nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
          ? nextParam
          : null;

      startProgress();
      if (user?.roles?.includes("SUPER_ADMIN")) {
        router.push(safeNext?.startsWith("/admin") ? safeNext : "/admin");
      } else {
        router.push(safeNext?.startsWith("/store") ? safeNext : "/store");
      }
      router.refresh();
    } catch {
      setFormError("Network error while signing in. Please try again.");
    }
  }

  return (
    <Card className="shadow-sm">
      <CardHeader className="text-center">
        <CardTitle className="text-xl">Sign in to your portal</CardTitle>
        <CardDescription>
          Super Admin, Store Admin, and Store Staff sign in here.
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
            <Label htmlFor="email">Email address</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="superadmin@medrx.local"
                className="pl-9"
                {...register("email")}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-rose-600">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3 top-2.5 z-10 h-4 w-4 text-muted-foreground" />
              <PasswordInput
                id="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                className="pl-9"
                {...register("password")}
              />
            </div>
            {errors.password && (
              <p className="text-xs text-rose-600">{errors.password.message}</p>
            )}
          </div>

          <Button type="submit" className="w-full" isLoading={isSubmitting}>
            Sign in
          </Button>

          <p className="pt-1 text-center text-xs text-muted-foreground">
            New medical store?{" "}
            <Link href="/register" className="font-semibold text-primary hover:underline">
              Register your pharmacy
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
