import { z } from "zod";
import { optionalString, slugSchema } from "@/lib/validations/common";

export const loginV1Schema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(160),
  password: z.string().min(1, "Password is required.").max(128),
});

export const registerStoreV1Schema = z
  .object({
    ownerName: z
      .string()
      .trim()
      .min(2, "Enter your full name.")
      .max(120, "Name must be 120 characters or fewer."),
    storeName: z
      .string()
      .trim()
      .min(2, "Enter your medical store name.")
      .max(150, "Store name must be 150 characters or fewer."),
    slug: slugSchema,
    email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(160),
    phone: optionalString(30),
    city: optionalString(80),
    state: optionalString(80),
    licenseNumber: optionalString(80),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128)
      .regex(/[A-Z]/, "Include at least one uppercase letter.")
      .regex(/[a-z]/, "Include at least one lowercase letter.")
      .regex(/[0-9]/, "Include at least one number."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const changePasswordV1Schema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .max(128)
      .regex(/[A-Z]/, "Include at least one uppercase letter.")
      .regex(/[a-z]/, "Include at least one lowercase letter.")
      .regex(/[0-9]/, "Include at least one number."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "New password must be different from your current password.",
    path: ["newPassword"],
  });
