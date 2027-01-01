import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StoreRegisterForm } from "@/components/auth/store-register-form";

export const metadata: Metadata = {
  title: "Register Your Medical Store",
  description:
    "Create your pharmacy account, claim your private store link, and publish medicine availability and prices online in minutes.",
  alternates: {
    canonical: "/register",
  },
  openGraph: {
    title: "Register Your Medical Store | Upgrade Pharma",
    description:
      "Claim your private pharmacy link, upload your Excel stock sheet, and publish drug licence and medicine availability online.",
    url: "/register",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Register Your Medical Store | Upgrade Pharma",
    description:
      "Claim your private pharmacy link, upload your Excel stock sheet, and publish drug licence and medicine availability online.",
  },
};

export default function RegisterPage() {
  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="text-center pb-4">
        <CardTitle className="text-xl">Register your medical store</CardTitle>
        <CardDescription>
          Get your own store link, dashboard, and Excel stock uploader right away.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <StoreRegisterForm idPrefix="page-reg" />
      </CardContent>
    </Card>
  );
}
