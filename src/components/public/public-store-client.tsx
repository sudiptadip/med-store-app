"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  Search,
  Pill,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  X,
  Loader2,
  Phone,
  Menu,
  UserRound,
  Table2,
  LayoutGrid,
  History,
  MessageSquare,
  AlertOctagon,
  ShieldCheck,
  Building2,
  Tags,
  FileBadge2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatDate } from "@/lib/utils";
import type {
  PublicAvailabilityStatus,
  PublicMedicineItem,
  PublicStoreProfile,
} from "@/modules/public-store/public-store-v1.service";

interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

type Lang = "en" | "hi";

const COPY: Record<
  Lang,
  {
    toggleLang: string;
    drugLicence: string;
    disclosurePrefix: string;
    firmName: string;
    licensedPremises: string;
    licenceNumber: string;
    form: string;
    licenceHolder: string;
    validUntil: string;
    status: string;
    pharmacist: string;
    regNo: string;
    onDuty: string;
    stockAndPrices: string;
    lastUpdated: string;
    weekOf: string;
    weeklyNote: string;
    previousWeeks: string;
    searchPlaceholder: string;
    searchBtn: string;
    inStockOnly: string;
    all: string;
    tableView: string;
    cardView: string;
    colMedicine: string;
    colBrand: string;
    colMrp: string;
    colPtr: string;
    colPtc: string;
    colStatus: string;
    previous: string;
    next: string;
    noMedicines: string;
    noMedicinesDesc: string;
    clearFilters: string;
    priceDisclaimer: string;
    checksumLabel: string;
    quickLinks: string;
    feedback: string;
    registerComplaint: string;
    fsdaDisclosure: string;
    fsdaFooterText: string;
    storeLogin: string;
    partnerNote: string;
    showing: string;
    of: string;
    medicines: string;
    nameAsc: string;
    nameDesc: string;
    priceAsc: string;
    priceDesc: string;
    available: string;
    rxRequired: string;
  }
> = {
  en: {
    toggleLang: "à¤¹à¤¿à¤¨à¥à¤¦à¥€",
    drugLicence: "Drug Licence",
    disclosurePrefix: "Disclosure as per the order of the",
    firmName: "Firm name",
    licensedPremises: "Licensed premises",
    licenceNumber: "Licence number",
    form: "Form",
    licenceHolder: "Licence holder",
    validUntil: "Valid until",
    status: "Status",
    pharmacist: "Registered Pharmacist",
    regNo: "Reg. No.",
    onDuty: "On duty:",
    stockAndPrices: "Medicine stock & prices",
    lastUpdated: "Last updated:",
    weekOf: "Week of",
    weeklyNote: "Updated weekly as required by the",
    previousWeeks: "Previous weeks",
    searchPlaceholder: "Search medicine or salt",
    searchBtn: "Search",
    inStockOnly: "In stock only",
    all: "All",
    tableView: "Table",
    cardView: "Cards",
    colMedicine: "MEDICINE",
    colBrand: "BRAND / MANUFACTURER",
    colMrp: "MRP â‚¹",
    colPtr: "PTR",
    colPtc: "PTC",
    colStatus: "STATUS",
    previous: "Â« Previous",
    next: "Next Â»",
    noMedicines: "No medicines found",
    noMedicinesDesc: "Try searching a different medicine name, salt, or manufacturer.",
    clearFilters: "Clear filters",
    priceDisclaimer:
      "Prices in â‚¹ including taxes. Availability can change during the week; please confirm with the store. PTR = rate at which this pharmacy purchased the medicine; PTC = price charged to the patient.",
    checksumLabel: "Record checksum:",
    quickLinks: "Quick links",
    feedback: "Feedback",
    registerComplaint: "Register a complaint",
    fsdaDisclosure: "FSDA disclosure",
    fsdaFooterText:
      "Licence, pharmacist and weekly stock are published here by the store under the order of the Food Safety & Drug Administration. Prices and availability are self-declared.",
    storeLogin: "Store login",
    partnerNote: "Aushadhi Darpan Â· Powered by MedVerify",
    showing: "Showing",
    of: "of",
    medicines: "medicines",
    nameAsc: "Name: A to Z",
    nameDesc: "Name: Z to A",
    priceAsc: "PTC: Low to High",
    priceDesc: "PTC: High to Low",
    available: "available",
    rxRequired: "Rx Required",
  },
  hi: {
    toggleLang: "English",
    drugLicence: "à¤”à¤·à¤§à¤¿ à¤²à¤¾à¤‡à¤¸à¥‡à¤‚à¤¸",
    disclosurePrefix: "à¤•à¥‡ à¤†à¤¦à¥‡à¤¶ à¤•à¥‡ à¤…à¤¨à¥à¤¸à¤¾à¤° à¤ªà¥à¤°à¤•à¤Ÿà¥€à¤•à¤°à¤£:",
    firmName: "à¤«à¤°à¥à¤® à¤•à¤¾ à¤¨à¤¾à¤®",
    licensedPremises: "à¤²à¤¾à¤‡à¤¸à¥‡à¤‚à¤¸ à¤ªà¥à¤°à¤¾à¤ªà¥à¤¤ à¤ªà¤°à¤¿à¤¸à¤°",
    licenceNumber: "à¤²à¤¾à¤‡à¤¸à¥‡à¤‚à¤¸ à¤¸à¤‚à¤–à¥à¤¯à¤¾",
    form: "à¤ªà¥à¤°à¤ªà¤¤à¥à¤°",
    licenceHolder: "à¤²à¤¾à¤‡à¤¸à¥‡à¤‚à¤¸ à¤§à¤¾à¤°à¤•",
    validUntil: "à¤µà¥ˆà¤§à¤¤à¤¾",
    status: "à¤¸à¥à¤¥à¤¿à¤¤à¤¿",
    pharmacist: "à¤ªà¤‚à¤œà¥€à¤•à¥ƒà¤¤ à¤«à¤¾à¤°à¥à¤®à¤¾à¤¸à¤¿à¤¸à¥à¤Ÿ",
    regNo: "à¤ªà¤‚à¤œà¥€à¤•à¤°à¤£ à¤¸à¤‚.",
    onDuty: "à¤¡à¥à¤¯à¥‚à¤Ÿà¥€ à¤¸à¤®à¤¯:",
    stockAndPrices: "à¤¦à¤µà¤¾à¤“à¤‚ à¤•à¤¾ à¤¸à¥à¤Ÿà¥‰à¤• à¤”à¤° à¤®à¥‚à¤²à¥à¤¯",
    lastUpdated: "à¤…à¤‚à¤¤à¤¿à¤® à¤…à¤ªà¤¡à¥‡à¤Ÿ:",
    weekOf: "à¤¸à¤ªà¥à¤¤à¤¾à¤¹:",
    weeklyNote: "à¤¸à¤¾à¤ªà¥à¤¤à¤¾à¤¹à¤¿à¤• à¤…à¤ªà¤¡à¥‡à¤Ÿ â€” à¤†à¤µà¤¶à¥à¤¯à¤• à¤¨à¤¿à¤°à¥à¤¦à¥‡à¤¶:",
    previousWeeks: "à¤ªà¤¿à¤›à¤²à¥‡ à¤¸à¤ªà¥à¤¤à¤¾à¤¹",
    searchPlaceholder: "à¤¦à¤µà¤¾ à¤¯à¤¾ à¤¸à¤¾à¤²à¥à¤Ÿ à¤•à¤¾ à¤¨à¤¾à¤® à¤–à¥‹à¤œà¥‡à¤‚",
    searchBtn: "à¤–à¥‹à¤œà¥‡à¤‚",
    inStockOnly: "à¤•à¥‡à¤µà¤² à¤‰à¤ªà¤²à¤¬à¥à¤§",
    all: "à¤¸à¤­à¥€",
    tableView: "à¤¤à¤¾à¤²à¤¿à¤•à¤¾",
    cardView: "à¤•à¤¾à¤°à¥à¤¡",
    colMedicine: "à¤¦à¤µà¤¾ (MEDICINE)",
    colBrand: "à¤•à¤‚à¤ªà¤¨à¥€ / à¤¨à¤¿à¤°à¥à¤®à¤¾à¤¤à¤¾",
    colMrp: "MRP â‚¹",
    colPtr: "PTR",
    colPtc: "PTC",
    colStatus: "à¤¸à¥à¤¥à¤¿à¤¤à¤¿",
    previous: "Â« à¤ªà¤¿à¤›à¤²à¤¾",
    next: "à¤…à¤—à¤²à¤¾ Â»",
    noMedicines: "à¤•à¥‹à¤ˆ à¤¦à¤µà¤¾ à¤¨à¤¹à¥€à¤‚ à¤®à¤¿à¤²à¥€",
    noMedicinesDesc: "à¤•à¥ƒà¤ªà¤¯à¤¾ à¤•à¤¿à¤¸à¥€ à¤…à¤¨à¥à¤¯ à¤¦à¤µà¤¾, à¤¸à¤¾à¤²à¥à¤Ÿ à¤¯à¤¾ à¤•à¤‚à¤ªà¤¨à¥€ à¤•à¥‡ à¤¨à¤¾à¤® à¤¸à¥‡ à¤–à¥‹à¤œà¥‡à¤‚à¥¤",
    clearFilters: "à¤«à¤¼à¤¿à¤²à¥à¤Ÿà¤° à¤¹à¤Ÿà¤¾à¤à¤",
    priceDisclaimer:
      "à¤®à¥‚à¤²à¥à¤¯ â‚¹ à¤®à¥‡à¤‚ à¤•à¤° à¤¸à¤¹à¤¿à¤¤à¥¤ à¤¸à¤ªà¥à¤¤à¤¾à¤¹ à¤•à¥‡ à¤¦à¥Œà¤°à¤¾à¤¨ à¤‰à¤ªà¤²à¤¬à¥à¤§à¤¤à¤¾ à¤¬à¤¦à¤² à¤¸à¤•à¤¤à¥€ à¤¹à¥ˆ; à¤•à¥ƒà¤ªà¤¯à¤¾ à¤¸à¥à¤Ÿà¥‹à¤° à¤¸à¥‡ à¤ªà¥à¤·à¥à¤Ÿà¤¿ à¤•à¤°à¥‡à¤‚à¥¤ PTR = à¤«à¤¼à¤¾à¤°à¥à¤®à¥‡à¤¸à¥€ à¤¦à¥à¤µà¤¾à¤°à¤¾ à¤–à¤°à¥€à¤¦ à¤¦à¤°; PTC = à¤°à¥‹à¤—à¥€ à¤¸à¥‡ à¤²à¤¿à¤¯à¤¾ à¤œà¤¾à¤¨à¥‡ à¤µà¤¾à¤²à¤¾ à¤®à¥‚à¤²à¥à¤¯à¥¤",
    checksumLabel: "à¤°à¤¿à¤•à¥‰à¤°à¥à¤¡ à¤šà¥‡à¤•à¤¸à¤®:",
    quickLinks: "à¤¤à¥à¤µà¤°à¤¿à¤¤ à¤²à¤¿à¤‚à¤•",
    feedback: "à¤ªà¥à¤°à¤¤à¤¿à¤•à¥à¤°à¤¿à¤¯à¤¾",
    registerComplaint: "à¤¶à¤¿à¤•à¤¾à¤¯à¤¤ à¤¦à¤°à¥à¤œ à¤•à¤°à¥‡à¤‚",
    fsdaDisclosure: "FSDA à¤ªà¥à¤°à¤•à¤Ÿà¥€à¤•à¤°à¤£",
    fsdaFooterText:
      "à¤²à¤¾à¤‡à¤¸à¥‡à¤‚à¤¸, à¤«à¤¾à¤°à¥à¤®à¤¾à¤¸à¤¿à¤¸à¥à¤Ÿ à¤”à¤° à¤¸à¤¾à¤ªà¥à¤¤à¤¾à¤¹à¤¿à¤• à¤¸à¥à¤Ÿà¥‰à¤• à¤–à¤¾à¤¦à¥à¤¯ à¤¸à¥à¤°à¤•à¥à¤·à¤¾ à¤à¤µà¤‚ à¤”à¤·à¤§à¤¿ à¤ªà¥à¤°à¤¶à¤¾à¤¸à¤¨ à¤•à¥‡ à¤†à¤¦à¥‡à¤¶ à¤•à¥‡ à¤¤à¤¹à¤¤ à¤¸à¥à¤Ÿà¥‹à¤° à¤¦à¥à¤µà¤¾à¤°à¤¾ à¤ªà¥à¤°à¤•à¤¾à¤¶à¤¿à¤¤ à¤•à¤¿à¤ à¤—à¤ à¤¹à¥ˆà¤‚à¥¤ à¤®à¥‚à¤²à¥à¤¯ à¤”à¤° à¤‰à¤ªà¤²à¤¬à¥à¤§à¤¤à¤¾ à¤¸à¥à¤µ-à¤˜à¥‹à¤·à¤¿à¤¤ à¤¹à¥ˆà¤‚à¥¤",
    storeLogin: "à¤¸à¥à¤Ÿà¥‹à¤° à¤²à¥‰à¤—à¤¿à¤¨",
    partnerNote: "à¤”à¤·à¤§à¤¿ à¤¦à¤°à¥à¤ªà¤£ Â· MedVerify à¤¦à¥à¤µà¤¾à¤°à¤¾ à¤¸à¤‚à¤šà¤¾à¤²à¤¿à¤¤",
    showing: "à¤¦à¤¿à¤–à¤¾à¤¯à¤¾ à¤œà¤¾ à¤°à¤¹à¤¾ à¤¹à¥ˆ",
    of: "à¤®à¥‡à¤‚ à¤¸à¥‡",
    medicines: "à¤¦à¤µà¤¾à¤à¤",
    nameAsc: "à¤¨à¤¾à¤®: A à¤¸à¥‡ Z",
    nameDesc: "à¤¨à¤¾à¤®: Z à¤¸à¥‡ A",
    priceAsc: "PTC: à¤•à¤® à¤¸à¥‡ à¤œà¤¼à¥à¤¯à¤¾à¤¦à¤¾",
    priceDesc: "PTC: à¤œà¤¼à¥à¤¯à¤¾à¤¦à¤¾ à¤¸à¥‡ à¤•à¤®",
    available: "à¤‰à¤ªà¤²à¤¬à¥à¤§",
    rxRequired: "à¤ªà¤°à¥à¤šà¥€ à¤†à¤µà¤¶à¥à¤¯à¤•",
  },
};

const STATUS_META: Record<
  PublicAvailabilityStatus,
  {
    labelEn: string;
    labelHi: string;
    className: string;
    icon: React.ElementType;
  }
> = {
  IN_STOCK: {
    labelEn: "In Stock",
    labelHi: "à¤‰à¤ªà¤²à¤¬à¥à¤§",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
    icon: CheckCircle2,
  },
  LIMITED_STOCK: {
    labelEn: "Limited",
    labelHi: "à¤¸à¥€à¤®à¤¿à¤¤ à¤¸à¥à¤Ÿà¥‰à¤•",
    className: "border-amber-200 bg-amber-50 text-amber-800",
    icon: AlertTriangle,
  },
  OUT_OF_STOCK: {
    labelEn: "Out of Stock",
    labelHi: "à¤¸à¥à¤Ÿà¥‰à¤• à¤¸à¤®à¤¾à¤ªà¥à¤¤",
    className: "border-rose-200 bg-rose-50 text-rose-800",
    icon: XCircle,
  },
  UNKNOWN: {
    labelEn: "Unknown",
    labelHi: "à¤…à¤œà¥à¤žà¤¾à¤¤",
    className: "border-slate-200 bg-slate-100 text-slate-700",
    icon: HelpCircle,
  },
};

function formatPriceNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "â€”";
  return Number(value).toFixed(2);
}

function formatPublishedTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(d);
}

function formatWeekDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

function buildPageHref(
  slug: string,
  state: {
    q: string;
    category: string;
    inStockOnly: boolean;
    sortBy: string;
    sortDir: string;
    page: number;
  }
) {
  const sp = new URLSearchParams();
  if (state.q.trim()) sp.set("q", state.q.trim());
  if (state.category && state.category !== "all") sp.set("category", state.category);
  if (state.inStockOnly) sp.set("inStockOnly", "true");
  if (state.sortBy !== "brandName" || state.sortDir !== "asc") {
    sp.set("sortBy", state.sortBy);
    sp.set("sortDir", state.sortDir);
  }
  if (state.page > 1) sp.set("page", String(state.page));
  const qs = sp.toString();
  return qs ? `/store/${encodeURIComponent(slug)}?${qs}` : `/store/${encodeURIComponent(slug)}`;
}

function getInitials(name: string): string {
  const clean = name.trim();
  if (!clean) return "M";
  return clean[0].toUpperCase();
}

export function PublicStoreClient({
  store,
  initialItems,
  initialMeta,
  initialFilters,
}: {
  store: PublicStoreProfile;
  initialItems: PublicMedicineItem[];
  initialMeta: PaginationMeta;
  initialFilters: {
    q: string;
    category: string;
    inStockOnly: boolean;
    sortBy: "brandName" | "sellingPrice";
    sortDir: "asc" | "desc";
    page: number;
  };
}) {
  const router = useRouter();
  const [lang, setLang] = React.useState<Lang>("en");
  const t = COPY[lang];

  const [viewMode, setViewMode] = React.useState<"table" | "cards">("table");
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [weeksOpen, setWeeksOpen] = React.useState(false);
  const [feedbackModal, setFeedbackModal] = React.useState<"FEEDBACK" | "COMPLAINT" | null>(null);

  const [searchInput, setSearchInput] = React.useState(initialFilters.q);
  const [q, setQ] = React.useState(initialFilters.q);
  const [category, setCategory] = React.useState(initialFilters.category || "all");
  const [inStockOnly, setInStockOnly] = React.useState(initialFilters.inStockOnly);
  const [sortBy, setSortBy] = React.useState<"brandName" | "sellingPrice">(
    initialFilters.sortBy
  );
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">(initialFilters.sortDir);
  const [page, setPage] = React.useState(initialFilters.page);
  const pageSize = initialMeta.pageSize || 12;

  const isInitialFilterState =
    q === initialFilters.q &&
    category === (initialFilters.category || "all") &&
    inStockOnly === initialFilters.inStockOnly &&
    sortBy === initialFilters.sortBy &&
    sortDir === initialFilters.sortDir &&
    page === initialFilters.page;

  const isFirstRender = React.useRef(true);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim();
      if (next !== q) {
        setQ(next);
        setPage(1);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, q]);

  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    router.replace(
      buildPageHref(store.slug, { q, category, inStockOnly, sortBy, sortDir, page }),
      { scroll: false }
    );
  }, [q, category, inStockOnly, sortBy, sortDir, page, store.slug, router]);

  const searchQuery = useQuery<{
    data: PublicMedicineItem[];
    meta: PaginationMeta;
  }>({
    queryKey: [
      "v1-public-store-medicines",
      store.slug,
      q,
      category,
      inStockOnly,
      sortBy,
      sortDir,
      page,
      pageSize,
    ],
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    initialData: isInitialFilterState
      ? { data: initialItems, meta: initialMeta }
      : undefined,
    queryFn: async ({ signal }) => {
      const apiSp = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        sortBy,
        sortDir,
      });
      if (q) apiSp.set("q", q);
      if (category && category !== "all") apiSp.set("category", category);
      if (inStockOnly) apiSp.set("inStockOnly", "true");

      const res = await fetch(
        `/api/v1/public/stores/${encodeURIComponent(store.slug)}/medicines?${apiSp.toString()}`,
        { signal }
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message || "Unable to search medicines right now.");
      }
      return json as { data: PublicMedicineItem[]; meta: PaginationMeta };
    },
  });

  const items = searchQuery.data?.data ?? initialItems;
  const meta = searchQuery.data?.meta ?? initialMeta;
  const loading = searchQuery.isFetching && !searchQuery.isPending;
  const errorMsg = searchQuery.isError
    ? (searchQuery.error as Error)?.message || "Network error while loading medicines."
    : null;

  const fullAddress = [
    store.addressLine1,
    store.addressLine2,
    store.city,
    store.state,
    store.postalCode,
  ]
    .filter(Boolean)
    .join(", ");

  const licensedPremises = store.licensedPremises || fullAddress;
  const storeSubtitle = [store.storeType, store.city || store.district]
    .filter(Boolean)
    .join(" Â· ");
  const hasActiveFilters = Boolean(q || category !== "all" || inStockOnly);

  function clearFilters() {
    setSearchInput("");
    setQ("");
    setCategory("all");
    setInStockOnly(false);
    setSortBy("brandName");
    setSortDir("asc");
    setPage(1);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setQ(searchInput.trim());
    setPage(1);
  }

  function scrollToSection(id: string) {
    setMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const currentYear = 2026;

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f7f8] text-slate-900">
      {/* Top Dark Compliance Brand Bar */}
      <div className="bg-[#0b1622] text-white">
        <div className="mx-auto flex h-9 max-w-5xl items-center justify-between px-4 text-xs sm:px-6">
          <div className="flex items-center gap-1.5 font-medium tracking-wide">
            <span>à¤”à¤·à¤§à¤¿ à¤¦à¤°à¥à¤ªà¤£</span>
            <span className="text-slate-400">Â·</span>
            <span className="text-slate-100">Aushadhi Darpan</span>
          </div>
          <button
            type="button"
            onClick={() => setLang((prev) => (prev === "en" ? "hi" : "en"))}
            className="rounded px-2 py-0.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            {t.toggleLang}
          </button>
        </div>
      </div>

      {/* Sticky Store Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white shadow-2xs">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {store.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={store.logoUrl}
                alt={`${store.storeName} logo`}
                className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0b6e65] text-lg font-bold text-white shadow-xs">
                {getInitials(store.storeName)}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold uppercase tracking-tight text-[#0b6e65] sm:text-lg">
                {store.storeName}
              </h1>
              {storeSubtitle && (
                <p className="truncate text-xs text-slate-500">{storeSubtitle}</p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {store.phone && (
              <a
                href={`tel:${store.phone.replace(/[^+\d]/g, "")}`}
                aria-label={`Call ${store.storeName}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0b6e65] transition-colors hover:bg-teal-50"
              >
                <Phone className="h-4 w-4" />
              </a>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#0b6e65] transition-colors hover:bg-teal-50 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-3 py-5 sm:px-6 sm:py-7">
        {/* Card 1: Drug Licence */}
        <section
          id="drug-licence"
          className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6"
        >
          <div className="flex items-center gap-2.5 border-l-4 border-[#0b6e65] pl-3">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              {t.drugLicence}
            </h2>
          </div>

          {store.disclosureAuthority && (
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              {t.disclosurePrefix} {store.disclosureAuthority}
            </p>
          )}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-slate-500">{t.firmName}</p>
              <p className="mt-0.5 text-sm font-semibold uppercase tracking-wide text-slate-900">
                {store.firmName || store.storeName}
              </p>
            </div>
            {licensedPremises && (
              <div>
                <p className="text-xs font-medium text-slate-500">{t.licensedPremises}</p>
                <p className="mt-0.5 text-sm leading-snug text-slate-800">{licensedPremises}</p>
              </div>
            )}
          </div>

          {store.licences.length > 0 && (
            <div className="mt-5 overflow-x-auto rounded-lg border border-slate-100">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="px-3.5 py-2.5 whitespace-nowrap">{t.licenceNumber}</th>
                    <th className="px-3.5 py-2.5 whitespace-nowrap">{t.form}</th>
                    <th className="px-3.5 py-2.5 whitespace-nowrap">{t.licenceHolder}</th>
                    <th className="px-3.5 py-2.5 whitespace-nowrap">{t.validUntil}</th>
                    <th className="px-3.5 py-2.5 whitespace-nowrap">{t.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {store.licences.map((lic) => (
                    <tr key={lic.licenceId} className="hover:bg-slate-50/60">
                      <td className="px-3.5 py-2.5 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap sm:text-sm">
                        {lic.licenceNumber}
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-700 whitespace-nowrap">
                        {lic.formType}
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-800 whitespace-nowrap">
                        {lic.licenceHolder}
                      </td>
                      <td className="px-3.5 py-2.5 text-xs text-slate-600 whitespace-nowrap">
                        {lic.validUntil ? formatDate(lic.validUntil) : "â€”"}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200/80">
                          <FileBadge2 className="h-3 w-3" />
                          {lic.status || "Active"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Card 2: Registered Pharmacist */}
        {store.pharmacist && (
          <section
            id="registered-pharmacist"
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6"
          >
            <div className="flex items-center gap-2.5 border-l-4 border-[#0b6e65] pl-3">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                {t.pharmacist}
              </h2>
            </div>

            <div className="mt-4 flex items-start gap-4 sm:gap-5">
              {store.pharmacist.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={store.pharmacist.photoUrl}
                  alt={`${store.pharmacist.name} - Registered Pharmacist`}
                  className="h-28 w-24 shrink-0 rounded-xl border border-slate-200 bg-sky-100 object-cover object-top shadow-xs sm:h-32 sm:w-28"
                />
              ) : (
                <div className="flex h-28 w-24 shrink-0 flex-col items-center justify-center rounded-xl border border-slate-200 bg-sky-50 text-[#0b6e65] sm:h-32 sm:w-28">
                  <UserRound className="h-10 w-10" />
                  <span className="mt-1 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                    Pharmacist
                  </span>
                </div>
              )}

              <div className="min-w-0 space-y-1 text-sm">
                <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                  {store.pharmacist.name}
                </h3>
                {store.pharmacist.qualification && (
                  <p className="font-medium text-slate-700">{store.pharmacist.qualification}</p>
                )}
                {store.pharmacist.regNo && (
                  <p className="font-mono text-xs text-slate-800 sm:text-sm">
                    {t.regNo} {store.pharmacist.regNo}
                  </p>
                )}
                {store.pharmacist.council && (
                  <p className="text-slate-500">{store.pharmacist.council}</p>
                )}
                {store.pharmacist.dutyHours && (
                  <p className="pt-0.5 text-slate-600">
                    <span className="font-medium">{t.onDuty}</span> {store.pharmacist.dutyHours}
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Card 3: Medicine stock & prices */}
        <section
          id="stock-prices"
          className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6"
        >
          <div className="border-l-4 border-[#0b6e65] pl-3">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              {t.stockAndPrices}
            </h2>
            <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-slate-500 sm:text-sm">
              {store.storeName}
            </p>
          </div>

          <div className="mt-3 space-y-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
            <p>
              {t.lastUpdated}{" "}
              <strong className="text-slate-900">
                {formatPublishedTimestamp(store.lastStockPublishedAt)}
              </strong>{" "}
              Â· {t.weekOf} {formatWeekDate(store.stockWeekOf)}
            </p>
            <p>
              {t.weeklyNote} {store.disclosureAuthority || "Food Safety & Drug Administration"}.{" "}
              <button
                type="button"
                onClick={() => setWeeksOpen(true)}
                className="font-medium text-slate-800 underline underline-offset-2 hover:text-[#0b6e65] cursor-pointer"
              >
                {t.previousWeeks}
              </button>
            </p>
          </div>

          {/* Search Bar matching screenshot */}
          <form onSubmit={handleSearchSubmit} className="mt-4 flex gap-2">
            <div className="relative flex-1">
              <Input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="h-11 rounded-lg border-slate-300 bg-white pr-9 text-sm sm:text-base"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setQ("");
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <Button
              type="submit"
              className="h-11 shrink-0 rounded-lg bg-[#0b6e65] px-5 text-sm font-semibold text-white hover:bg-[#095952]"
            >
              <Search className="mr-1.5 h-4 w-4 sm:hidden" />
              {t.searchBtn}
            </Button>
          </form>

          {/* Compact Filter & View Switch Bar */}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setInStockOnly((v) => !v);
                  setPage(1);
                }}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer",
                  inStockOnly
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                )}
              >
                <CheckCircle2 className={cn("h-3.5 w-3.5", inStockOnly ? "text-emerald-700" : "text-slate-400")} />
                {t.inStockOnly}
              </button>

              <Select
                value={`${sortBy}:${sortDir}`}
                aria-label="Sort medicines"
                className="h-8 w-40 rounded-lg text-xs"
                onChange={(e) => {
                  const [field, dir] = e.target.value.split(":") as [
                    "brandName" | "sellingPrice",
                    "asc" | "desc",
                  ];
                  setSortBy(field);
                  setSortDir(dir);
                  setPage(1);
                }}
              >
                <option value="brandName:asc">{t.nameAsc}</option>
                <option value="brandName:desc">{t.nameDesc}</option>
                {store.showPricesPublicly && (
                  <>
                    <option value="sellingPrice:asc">{t.priceAsc}</option>
                    <option value="sellingPrice:desc">{t.priceDesc}</option>
                  </>
                )}
              </Select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  {t.clearFilters}
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <span className="text-xs text-slate-500">
                {loading ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0b6e65]" />
                    Loading...
                  </span>
                ) : (
                  <>
                    {t.showing} <strong className="text-slate-900">{items.length}</strong> {t.of}{" "}
                    <strong className="text-slate-900">{meta.total}</strong> {t.medicines}
                  </>
                )}
              </span>

              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={cn(
                    "inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer",
                    viewMode === "table"
                      ? "bg-white text-[#0b6e65] shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  {t.tableView}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className={cn(
                    "inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer",
                    viewMode === "cards"
                      ? "bg-white text-[#0b6e65] shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  {t.cardView}
                </button>
              </div>
            </div>
          </div>

          {/* Category Filter Chips */}
          {store.categories.length > 0 && (
            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => {
                  setCategory("all");
                  setPage(1);
                }}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  category === "all"
                    ? "border-[#0b6e65] bg-[#0b6e65] text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                )}
              >
                {t.all} ({store.totalMedicines})
              </button>
              {store.categories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => {
                    setCategory(cat.slug);
                    setPage(1);
                  }}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                    category === cat.slug
                      ? "border-[#0b6e65] bg-[#0b6e65] text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  )}
                >
                  {cat.name} ({cat.count})
                </button>
              ))}
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {errorMsg}
            </div>
          )}

          {/* Medicine Results */}
          {items.length === 0 ? (
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/50 p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-400 shadow-2xs">
                <Pill className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-base font-semibold text-slate-900">{t.noMedicines}</h3>
              <p className="mt-1 text-sm text-slate-500">{t.noMedicinesDesc}</p>
              {hasActiveFilters && (
                <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
                  {t.clearFilters}
                </Button>
              )}
            </div>
          ) : viewMode === "table" ? (
            /* TABLE VIEW (Default â€” matches uploaded screenshots) */
            <div
              className={cn(
                "mt-4 overflow-x-auto rounded-lg border border-slate-200 transition-opacity",
                loading ? "opacity-60" : "opacity-100"
              )}
            >
              <table className="w-full min-w-[680px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">{t.colMedicine}</th>
                    <th className="px-4 py-3">{t.colBrand}</th>
                    {store.showPricesPublicly && (
                      <>
                        <th className="px-4 py-3 text-right whitespace-nowrap">{t.colMrp}</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">{t.colPtr}</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">{t.colPtc}</th>
                      </>
                    )}
                    <th className="px-4 py-3 text-right whitespace-nowrap">{t.colStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {items.map((med) => {
                    const st = STATUS_META[med.availabilityStatus] ?? STATUS_META.UNKNOWN;
                    const StatusIcon = st.icon;
                    return (
                      <tr key={med.medicineId} className="transition-colors hover:bg-teal-50/30">
                        <td className="px-4 py-3 align-top">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-semibold uppercase tracking-tight text-slate-900">
                              {med.brandName}
                            </span>
                            {med.requiresPrescription && (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                Rx
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs uppercase text-slate-500">
                            {med.genericName}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-middle text-xs font-medium uppercase tracking-wide text-slate-600 sm:text-sm">
                          {med.companyName || "â€”"}
                        </td>
                        {store.showPricesPublicly && (
                          <>
                            <td className="px-4 py-3 text-right align-middle font-mono text-sm tabular-nums text-slate-800 whitespace-nowrap">
                              {formatPriceNumber(med.mrp)}
                            </td>
                            <td className="px-4 py-3 text-right align-middle font-mono text-sm tabular-nums text-slate-600 whitespace-nowrap">
                              {formatPriceNumber(med.ptr)}
                            </td>
                            <td className="px-4 py-3 text-right align-middle font-mono text-sm font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                              {formatPriceNumber(med.sellingPrice ?? med.mrp)}
                            </td>
                          </>
                        )}
                        <td className="px-4 py-3 text-right align-middle whitespace-nowrap">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                              st.className
                            )}
                          >
                            <StatusIcon className="h-3 w-3" />
                            {lang === "hi" ? st.labelHi : st.labelEn}
                          </span>
                          {store.showExactQtyPublicly && med.quantity !== null && (
                            <p className="mt-0.5 text-[10px] text-slate-500 tabular-nums">
                              {med.quantity} {t.available}
                            </p>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            /* OPTIONAL CARDS VIEW */
            <div
              className={cn(
                "mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 transition-opacity",
                loading ? "opacity-60" : "opacity-100"
              )}
            >
              {items.map((med) => {
                const st = STATUS_META[med.availabilityStatus] ?? STATUS_META.UNKNOWN;
                const StatusIcon = st.icon;
                return (
                  <div
                    key={med.medicineId}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-shadow hover:shadow-sm"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold uppercase text-slate-900">
                          {med.brandName}
                        </h3>
                        <span
                          className={cn(
                            "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                            st.className
                          )}
                        >
                          <StatusIcon className="h-3 w-3" />
                          {lang === "hi" ? st.labelHi : st.labelEn}
                        </span>
                      </div>
                      <p className="text-xs uppercase text-slate-500">{med.genericName}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                        {med.companyName && (
                          <span className="inline-flex items-center gap-1 uppercase">
                            <Building2 className="h-3 w-3" />
                            {med.companyName}
                          </span>
                        )}
                        {med.categoryName && (
                          <span className="inline-flex items-center gap-1">
                            <Tags className="h-3 w-3" />
                            {med.categoryName}
                          </span>
                        )}
                      </div>
                      {med.requiresPrescription && (
                        <Badge variant="warning" className="text-[10px]">
                          <ShieldCheck className="mr-1 h-2.5 w-2.5" />
                          {t.rxRequired}
                        </Badge>
                      )}
                    </div>

                    {store.showPricesPublicly && (
                      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-2.5 text-xs">
                        <div>
                          <span className="block text-[10px] uppercase text-slate-400">MRP â‚¹</span>
                          <span className="font-mono font-medium tabular-nums text-slate-700">
                            {formatPriceNumber(med.mrp)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] uppercase text-slate-400">PTR</span>
                          <span className="font-mono font-medium tabular-nums text-slate-600">
                            {formatPriceNumber(med.ptr)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="block text-[10px] uppercase text-slate-400">PTC</span>
                          <span className="font-mono font-bold tabular-nums text-slate-900">
                            {formatPriceNumber(med.sellingPrice ?? med.mrp)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination (Â« Previous / Next Â») */}
          <div className="mt-5 flex items-center justify-between gap-3">
            {meta.page > 1 ? (
              <Link
                href={buildPageHref(store.slug, {
                  q,
                  category,
                  inStockOnly,
                  sortBy,
                  sortDir,
                  page: meta.page - 1,
                })}
                onClick={(e) => {
                  e.preventDefault();
                  setPage(meta.page - 1);
                  scrollToSection("stock-prices");
                }}
                className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                {t.previous}
              </Link>
            ) : (
              <span className="inline-flex h-10 items-center rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-400">
                {t.previous}
              </span>
            )}

            <span className="text-xs text-slate-500 tabular-nums">
              {meta.page} / {meta.totalPages}
            </span>

            {meta.page < meta.totalPages ? (
              <Link
                href={buildPageHref(store.slug, {
                  q,
                  category,
                  inStockOnly,
                  sortBy,
                  sortDir,
                  page: meta.page + 1,
                })}
                onClick={(e) => {
                  e.preventDefault();
                  setPage(meta.page + 1);
                  scrollToSection("stock-prices");
                }}
                className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                {t.next}
              </Link>
            ) : (
              <span className="inline-flex h-10 items-center rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-400">
                {t.next}
              </span>
            )}
          </div>

          {/* Compliance Disclaimer & Record Checksum */}
          <div className="mt-5 space-y-1.5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
            <p>{t.priceDisclaimer}</p>
            <p className="font-mono text-[11px] text-slate-500 break-all">
              {t.checksumLabel} {store.recordChecksum}
            </p>
          </div>
        </section>
      </main>

      {/* Dark Navy Footer (matches uploaded screenshot) */}
      <footer className="mt-6 bg-[#0b1622] text-slate-300">
        <div className="mx-auto max-w-5xl space-y-7 px-5 py-9 sm:px-6">
          <div className="grid gap-7 md:grid-cols-3">
            {/* Store Details */}
            <div className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wide text-white">
                {store.storeName}
              </h3>
              {fullAddress && (
                <p className="text-sm leading-relaxed text-slate-300">{fullAddress}</p>
              )}
              {store.phone && (
                <p className="text-sm">
                  <a
                    href={`tel:${store.phone.replace(/[^+\d]/g, "")}`}
                    className="text-slate-200 hover:text-white hover:underline"
                  >
                    {store.phone}
                  </a>
                </p>
              )}
              {store.gstNumber && (
                <p className="text-xs font-mono tracking-wide text-slate-400">
                  GSTIN {store.gstNumber}
                </p>
              )}
            </div>

            {/* Quick Links */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-white">{t.quickLinks}</h3>
              <ul className="space-y-2 text-sm text-slate-300">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection("stock-prices")}
                    className="hover:text-white hover:underline cursor-pointer"
                  >
                    {lang === "hi" ? "à¤¸à¥à¤Ÿà¥‰à¤• à¤”à¤° à¤®à¥‚à¤²à¥à¤¯" : "Stock & prices"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setWeeksOpen(true)}
                    className="hover:text-white hover:underline cursor-pointer"
                  >
                    {t.previousWeeks}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setFeedbackModal("FEEDBACK")}
                    className="hover:text-white hover:underline cursor-pointer"
                  >
                    {t.feedback}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setFeedbackModal("COMPLAINT")}
                    className="hover:text-white hover:underline cursor-pointer"
                  >
                    {t.registerComplaint}
                  </button>
                </li>
              </ul>
            </div>

            {/* FSDA Disclosure */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-white">{t.fsdaDisclosure}</h3>
              <p className="text-sm leading-relaxed text-slate-300">
                {store.disclosureAuthority
                  ? lang === "hi"
                    ? t.fsdaFooterText
                    : `Licence, pharmacist and weekly stock are published here by the store under the order of the ${store.disclosureAuthority}. Prices and availability are self-declared.`
                  : t.fsdaFooterText}
              </p>
            </div>
          </div>

          <div className="space-y-1 border-t border-slate-800 pt-5 text-xs text-slate-400">
            <p>
              Â© {currentYear} {store.storeName.toUpperCase()} Â·{" "}
              <Link href="/login" className="text-slate-300 hover:text-white hover:underline">
                {t.storeLogin}
              </Link>
            </p>
            <p>{t.partnerNote}</p>
          </div>
        </div>
      </footer>

      {/* Mobile/Desktop Slide-over Navigation Menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[1px]">
          <div className="flex h-full w-72 flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <span className="text-sm font-bold uppercase text-[#0b6e65]">
                {store.storeName}
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-4 text-sm">
              <button
                type="button"
                onClick={() => scrollToSection("drug-licence")}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left font-medium text-slate-700 hover:bg-teal-50 hover:text-[#0b6e65] cursor-pointer"
              >
                <FileBadge2 className="h-4 w-4" />
                {t.drugLicence}
              </button>
              {store.pharmacist && (
                <button
                  type="button"
                  onClick={() => scrollToSection("registered-pharmacist")}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left font-medium text-slate-700 hover:bg-teal-50 hover:text-[#0b6e65] cursor-pointer"
                >
                  <UserRound className="h-4 w-4" />
                  {t.pharmacist}
                </button>
              )}
              <button
                type="button"
                onClick={() => scrollToSection("stock-prices")}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left font-medium text-slate-700 hover:bg-teal-50 hover:text-[#0b6e65] cursor-pointer"
              >
                <Table2 className="h-4 w-4" />
                {t.stockAndPrices}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setWeeksOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left font-medium text-slate-700 hover:bg-teal-50 hover:text-[#0b6e65] cursor-pointer"
              >
                <History className="h-4 w-4" />
                {t.previousWeeks}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setFeedbackModal("FEEDBACK");
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left font-medium text-slate-700 hover:bg-teal-50 hover:text-[#0b6e65] cursor-pointer"
              >
                <MessageSquare className="h-4 w-4" />
                {t.feedback}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setFeedbackModal("COMPLAINT");
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
              >
                <AlertOctagon className="h-4 w-4" />
                {t.registerComplaint}
              </button>
              <div className="my-3 border-t border-slate-200" />
              <Link
                href="/login"
                className="flex w-full items-center gap-2.5 rounded-lg bg-[#0b6e65] px-3 py-2.5 font-medium text-white hover:bg-[#095952]"
              >
                {t.storeLogin}
              </Link>
            </nav>
          </div>
        </div>
      )}

      {/* Previous Weeks Snapshot Modal */}
      {weeksOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">{t.previousWeeks}</h3>
                <p className="text-xs text-slate-500">{store.storeName}</p>
              </div>
              <button
                type="button"
                onClick={() => setWeeksOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-96 space-y-3 overflow-y-auto p-5">
              {store.weeklySnapshots.map((snap, i) => (
                <div
                  key={`${snap.checksum}-${i}`}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">{snap.label}</span>
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-[#0b6e65]">
                      {snap.itemCount} items
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600">
                    {t.weekOf} {formatWeekDate(snap.weekOf)} Â· Published{" "}
                    {formatPublishedTimestamp(snap.publishedAt)}
                  </p>
                  <p className="mt-1.5 font-mono text-[10px] text-slate-500 break-all">
                    Checksum: {snap.checksum}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Feedback & Register Complaint Modal */}
      {feedbackModal && (
        <FeedbackModal
          slug={store.slug}
          storeName={store.storeName}
          type={feedbackModal}
          onClose={() => setFeedbackModal(null)}
        />
      )}
    </div>
  );
}

function FeedbackModal({
  slug,
  storeName,
  type,
  onClose,
}: {
  slug: string;
  storeName: string;
  type: "FEEDBACK" | "COMPLAINT";
  onClose: () => void;
}) {
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const isComplaint = type === "COMPLAINT";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/public/stores/${encodeURIComponent(slug)}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionType: type,
          customerName: name.trim(),
          phone: phone.trim() || null,
          email: email.trim() || null,
          subject: subject.trim() || null,
          message: message.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || "Could not submit. Please check your details.");
        return;
      }
      toast.success(
        isComplaint
          ? "Complaint registered successfully. The store team will review it."
          : "Thank you for your feedback!"
      );
      onClose();
    } catch {
      toast.error("Network error while submitting. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {isComplaint ? "Register a complaint" : "Share feedback"}
            </h3>
            <p className="text-xs text-slate-500">{storeName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
          <div className="space-y-1">
            <Label htmlFor="fb-name">Your name *</Label>
            <Input
              id="fb-name"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter full name"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="fb-phone">Phone</Label>
              <Input
                id="fb-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 ..."
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="fb-email">Email</Label>
              <Input
                id="fb-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="fb-subject">Subject</Label>
            <Input
              id="fb-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={isComplaint ? "e.g. Price discrepancy / Stock issue" : "e.g. Store experience"}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="fb-msg">Message *</Label>
            <Textarea
              id="fb-msg"
              required
              minLength={8}
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                isComplaint
                  ? "Describe your issue with medicine name or bill details..."
                  : "Tell us how we can improve..."
              }
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={submitting}
              className={
                isComplaint
                  ? "bg-rose-600 text-white hover:bg-rose-700"
                  : "bg-[#0b6e65] text-white hover:bg-[#095952]"
              }
            >
              {isComplaint ? "Submit complaint" : "Send feedback"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
