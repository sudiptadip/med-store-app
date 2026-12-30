"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { ArrowRight, Globe, LockKeyhole, Mail, Store, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { isReservedSlug, isValidSlugFormat, slugifyStoreName } from "@/lib/slug";

const formSchema = z
  .object({
    ownerName: z
      .string()
      .trim()
      .min(2, "Enter your full name.")
      .max(120, "Name is too long."),
    storeName: z
      .string()
      .trim()
      .min(2, "Enter your medical store name.")
      .max(150, "Store name is too long."),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, "Link must be at least 3 characters.")
      .max(64, "Link must be 64 characters or fewer.")
      .refine(isValidSlugFormat, "Use lowercase letters, numbers, and single hyphens only.")
      .refine((s) => !isReservedSlug(s), "This link name is reserved."),
    email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(160),
    phone: z.string().trim().max(30).optional(),
    city: z.string().trim().max(80).optional(),
    password: z
      .string()
      .min(8, "At least 8 characters.")
      .max(128)
      .regex(/[A-Z]/, "Add an uppercase letter.")
      .regex(/[a-z]/, "Add a lowercase letter.")
      .regex(/[0-9]/, "Add a number."),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof formSchema>;

interface StoreRegisterFormProps {
  compact?: boolean;
  idPrefix?: string;
}

export function StoreRegisterForm({ compact = false, idPrefix = "reg" }: StoreRegisterFormProps) {
  const router = useRouter();
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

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
      ownerName: "",
      storeName: "",
      slug: "",
      email: "",
      phone: "",
      city: "",
      password: "",
      confirmPassword: "",
    },
  });

  const storeName = useWatch({ control, name: "storeName" });
  const slugValue = useWatch({ control, name: "slug" });

  React.useEffect(() => {
    if (!slugTouched) {
      setValue("slug", slugifyStoreName(storeName || ""), { shouldValidate: false });
    }
  }, [storeName, slugTouched, setValue]);

  async function onSubmit(values: FormValues) {
    setFormError(null);
    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerName: values.ownerName,
          storeName: values.storeName,
          slug: values.slug,
          email: values.email,
          phone: values.phone || null,
          city: values.city || null,
          password: values.password,
          confirmPassword: values.confirmPassword,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status >= 500) {
          setFormError(
            "Unable to create your store right now. Please try again in a moment."
          );
        } else {
          setFormError(json?.error?.message || "Could not complete registration.");
          const fieldErrors = json?.error?.fieldErrors as Record<string, string[]> | undefined;
          if (fieldErrors) {
            for (const [k, msgs] of Object.entries(fieldErrors)) {
              if (msgs[0] && k !== "_root") {
                setError(k as keyof FormValues, { message: msgs[0] });
              }
            }
          }
        }
        return;
      }

      toast.success("Your store is live! Opening your dashboard...");
      router.push("/store");
      router.refresh();
    } catch {
      setFormError("Network error while creating your account. Please try again.");
    }
  }

  const fieldId = (name: string) => `${idPrefix}-${name}`;

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={compact ? "space-y-3.5" : "space-y-4"}
      noValidate
    >
      {formError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
        >
          {formError}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor={fieldId("ownerName")} className="text-xs font-medium text-slate-700">
            Your full name *
          </Label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              id={fieldId("ownerName")}
              autoComplete="name"
              placeholder="e.g. Rajesh Verma"
              className="pl-9"
              {...register("ownerName")}
            />
          </div>
          {errors.ownerName && (
            <p className="text-xs text-rose-600">{errors.ownerName.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <Label htmlFor={fieldId("storeName")} className="text-xs font-medium text-slate-700">
            Medical store name *
          </Label>
          <div className="relative">
            <Store className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              id={fieldId("storeName")}
              placeholder="e.g. Shree Care Medical"
              className="pl-9"
              {...register("storeName")}
            />
          </div>
          {errors.storeName && (
            <p className="text-xs text-rose-600">{errors.storeName.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor={fieldId("slug")} className="text-xs font-medium text-slate-700">
          Your public store link *
        </Label>
        <div className="flex items-stretch">
          <span className="inline-flex h-9 shrink-0 items-center gap-1 rounded-l-lg border border-r-0 border-input bg-slate-50 px-2.5 font-mono text-xs text-slate-500">
            <Globe className="h-3.5 w-3.5 text-teal-700" />
            /store/
          </span>
          <Input
            id={fieldId("slug")}
            placeholder="shree-care-medical"
            className="rounded-l-none font-mono text-xs"
            {...register("slug", {
              onChange: () => setSlugTouched(true),
            })}
          />
        </div>
        {errors.slug ? (
          <p className="text-xs text-rose-600">{errors.slug.message}</p>
        ) : (
          <p className="text-[11px] text-slate-500">
            Customers open{" "}
            <span className="font-mono text-slate-700">
              /store/{slugValue || "your-shop-name"}
            </span>{" "}
            to check stock &amp; prices.
          </p>
        )}
      </div>

      <div className="space-y-1">
        <Label htmlFor={fieldId("email")} className="text-xs font-medium text-slate-700">
          Email address *
        </Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            id={fieldId("email")}
            type="email"
            autoComplete="email"
            placeholder="owner@yourmedical.com"
            className="pl-9"
            {...register("email")}
          />
        </div>
        {errors.email && <p className="text-xs text-rose-600">{errors.email.message}</p>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor={fieldId("phone")} className="text-xs font-medium text-slate-700">
            Phone number <span className="font-normal text-slate-400">(optional)</span>
          </Label>
          <Input
            id={fieldId("phone")}
            type="tel"
            autoComplete="tel"
            placeholder="+91 98765 43210"
            {...register("phone")}
          />
          {errors.phone && <p className="text-xs text-rose-600">{errors.phone.message}</p>}
        </div>

        <div className="space-y-1">
          <Label htmlFor={fieldId("city")} className="text-xs font-medium text-slate-700">
            City <span className="font-normal text-slate-400">(optional)</span>
          </Label>
          <Input
            id={fieldId("city")}
            placeholder="e.g. Lucknow"
            {...register("city")}
          />
          {errors.city && <p className="text-xs text-rose-600">{errors.city.message}</p>}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor={fieldId("password")} className="text-xs font-medium text-slate-700">
            Password *
          </Label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3 top-2.5 z-10 h-4 w-4 text-slate-400" />
            <PasswordInput
              id={fieldId("password")}
              autoComplete="new-password"
              placeholder="Min. 8 chars"
              className="pl-9"
              {...register("password")}
            />
          </div>
          {errors.password && (
            <p className="text-xs text-rose-600">{errors.password.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <Label htmlFor={fieldId("confirmPassword")} className="text-xs font-medium text-slate-700">
            Confirm password *
          </Label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3 top-2.5 z-10 h-4 w-4 text-slate-400" />
            <PasswordInput
              id={fieldId("confirmPassword")}
              autoComplete="new-password"
              placeholder="Re-enter password"
              className="pl-9"
              {...register("confirmPassword")}
            />
          </div>
          {errors.confirmPassword && (
            <p className="text-xs text-rose-600">{errors.confirmPassword.message}</p>
          )}
        </div>
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full bg-[#0f766e] text-white hover:bg-[#115e59]"
        isLoading={isSubmitting}
      >
        Create store &amp; open dashboard
        <ArrowRight className="h-4 w-4" />
      </Button>

      <div className="space-y-1.5 pt-0.5 text-center text-xs text-slate-500">
        <p>Add drug licence, pharmacist details, and Excel stock sheet after sign-up.</p>
        <p>
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-[#0f766e] hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </form>
  );
}
