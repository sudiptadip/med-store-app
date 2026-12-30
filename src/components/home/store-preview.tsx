"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileBadge2,
  FileSpreadsheet,
  Pill,
  Search,
  ShieldCheck,
  UserRound,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

type PreviewTab = "stock" | "compliance" | "excel";

interface SampleMedicine {
  brand: string;
  salt: string;
  company: string;
  form: string;
  mrp: string;
  ptr: string;
  ptc: string;
  status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
  rx: boolean;
}

const SAMPLE_STOCK: SampleMedicine[] = [
  {
    brand: "Dolo 650",
    salt: "Paracetamol 650 mg",
    company: "Micro Labs",
    form: "Strip of 15",
    mrp: "34.50",
    ptr: "22.50",
    ptc: "31.00",
    status: "IN_STOCK",
    rx: false,
  },
  {
    brand: "Allegra 120 mg",
    salt: "Fexofenadine HCl",
    company: "Sanofi",
    form: "Strip of 10",
    mrp: "272.00",
    ptr: "208.00",
    ptc: "255.00",
    status: "IN_STOCK",
    rx: false,
  },
  {
    brand: "Pan-D",
    salt: "Pantoprazole + Domperidone",
    company: "Alkem Labs",
    form: "Strip of 15",
    mrp: "215.00",
    ptr: "154.00",
    ptc: "198.00",
    status: "IN_STOCK",
    rx: true,
  },
  {
    brand: "Azithral 500",
    salt: "Azithromycin 500 mg",
    company: "Alembic Pharma",
    form: "Strip of 5",
    mrp: "132.00",
    ptr: "94.00",
    ptc: "120.00",
    status: "LOW_STOCK",
    rx: true,
  },
  {
    brand: "Augmentin 625 Duo",
    salt: "Amoxicillin + Clavulanic Acid",
    company: "GSK",
    form: "Strip of 10",
    mrp: "223.00",
    ptr: "168.00",
    ptc: "205.00",
    status: "IN_STOCK",
    rx: true,
  },
  {
    brand: "Glycomet-GP 2",
    salt: "Glimepiride + Metformin",
    company: "USV",
    form: "Strip of 15",
    mrp: "165.00",
    ptr: "118.00",
    ptc: "150.00",
    status: "OUT_OF_STOCK",
    rx: true,
  },
];

const SAMPLE_EXCEL_ROWS = [
  {
    row: 2,
    name: "Dolo 650",
    batch: "DL26-01",
    expiry: "2028-06-30",
    qty: "180",
    mrp: "34.50",
    state: "Ready",
    note: "Insert new",
  },
  {
    row: 3,
    name: "Pan-D",
    batch: "PD26-11",
    expiry: "2027-11-30",
    qty: "92",
    mrp: "215.00",
    state: "Ready",
    note: "Update stock",
  },
  {
    row: 4,
    name: "Azithral 500",
    batch: "AZ26-14",
    expiry: "2027-08-31",
    qty: "-4",
    mrp: "132.00",
    state: "Error",
    note: "Quantity must be >= 0",
  },
  {
    row: 5,
    name: "Shelcal 500",
    batch: "SC26-05",
    expiry: "2028-03-31",
    qty: "40",
    mrp: "144.00",
    state: "Ready",
    note: "Insert new",
  },
];

export function StorePreview() {
  const [tab, setTab] = React.useState<PreviewTab>("stock");
  const [query, setQuery] = React.useState("");
  const [inStockOnly, setInStockOnly] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return SAMPLE_STOCK.filter((item) => {
      if (inStockOnly && item.status === "OUT_OF_STOCK") return false;
      if (!q) return true;
      return (
        item.brand.toLowerCase().includes(q) ||
        item.salt.toLowerCase().includes(q) ||
        item.company.toLowerCase().includes(q)
      );
    });
  }, [query, inStockOnly]);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_12px_36px_rgba(11,22,34,0.06)]">
      {/* Window chrome */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          </div>
          <div className="ml-2 truncate rounded border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] text-slate-600">
            yourpharmacy.com/store/kaveri-medical-store
          </div>
        </div>
        <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
          Interactive sample
        </span>
      </div>

      {/* Store header band inside preview */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#0b1622] px-5 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0f766e] text-white">
            <Pill className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight tracking-tight">
              Kaveri Medical Store
            </p>
            <p className="text-[11px] text-slate-300">
              Main Market Road, Lucknow · Open 9:00 AM – 9:30 PM
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-teal-200">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Licence &amp; stock published weekly</span>
        </div>
      </div>

      {/* Tab switcher */}
      <div className="flex overflow-x-auto border-b border-slate-200 bg-white px-5">
        {(
          [
            { id: "stock", label: "Customer Stock View", icon: Pill },
            { id: "compliance", label: "Licence & Pharmacist", icon: FileBadge2 },
            { id: "excel", label: "Excel Import Check", icon: FileSpreadsheet },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-medium transition-colors",
              tab === id
                ? "border-[#0f766e] text-[#0f766e]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab body */}
      <div className="p-4 sm:p-5">
        {tab === "stock" && (
          <div className="space-y-4">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Try searching Dolo, Pan-D, Paracetamol..."
                  aria-label="Search sample medicines"
                  className="h-8.5 w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 accent-[#0f766e]"
                />
                In stock only
              </label>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-3.5 py-2.5">Medicine / Salt</th>
                    <th className="px-3.5 py-2.5">Company</th>
                    <th className="px-3.5 py-2.5 text-right">MRP ₹</th>
                    <th className="px-3.5 py-2.5 text-right">PTR ₹</th>
                    <th className="px-3.5 py-2.5 text-right">PTC ₹</th>
                    <th className="px-3.5 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                        No sample medicines match &ldquo;{query}&rdquo;.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => (
                      <tr key={item.brand} className="hover:bg-slate-50/70">
                        <td className="px-3.5 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-slate-900">{item.brand}</span>
                            {item.rx && (
                              <span className="rounded bg-amber-50 px-1 py-0.5 text-[9px] font-semibold text-amber-800 border border-amber-200">
                                Rx
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {item.salt} · {item.form}
                          </p>
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-600">{item.company}</td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                          {item.mrp}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-500">
                          {item.ptr}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {item.ptc}
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          {item.status === "IN_STOCK" && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" /> In stock
                            </span>
                          )}
                          {item.status === "LOW_STOCK" && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">
                              <AlertTriangle className="h-3 w-3" /> Low stock
                            </span>
                          )}
                          {item.status === "OUT_OF_STOCK" && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-700">
                              <XCircle className="h-3 w-3" /> Out of stock
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-slate-500">
              You control whether MRP/PTR/PTC prices and exact quantities are shown publicly or hidden.
            </p>
          </div>
        )}

        {tab === "compliance" && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Drug Licences
                </p>
                <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                  Active
                </span>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                <div className="flex items-center justify-between py-2">
                  <div>
                    <p className="font-mono font-semibold text-slate-900">RLF20UP2026008142</p>
                    <p className="text-[11px] text-slate-500">Form 20 · Retail Licence</p>
                  </div>
                  <span className="text-[11px] text-slate-500 tabular-nums">Valid till 2031</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <div>
                    <p className="font-mono font-semibold text-slate-900">RLF21UP2026008143</p>
                    <p className="text-[11px] text-slate-500">Form 21 · Schedule C &amp; C1</p>
                  </div>
                  <span className="text-[11px] text-slate-500 tabular-nums">Valid till 2031</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                GSTIN: <span className="font-mono text-slate-700">09AABCK4321F1Z5</span>
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 p-4 flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 border border-slate-200">
                <UserRound className="h-6 w-6" />
              </div>
              <div className="space-y-1 text-xs">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Registered Pharmacist
                </p>
                <p className="text-sm font-semibold text-slate-900">Sunita Mishra</p>
                <p className="text-slate-600">B.Pharm · State Pharmacy Council</p>
                <p className="font-mono text-[11px] text-slate-500">Reg. No. REG/2021/049218</p>
                <p className="pt-1 text-[11px] text-[#0f766e] font-medium">
                  Duty hours: 9:00 AM – 9:30 PM
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === "excel" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <p className="text-slate-700 font-medium">
                Previewing <span className="font-mono">dec-stock-sheet.xlsx</span> before commit
              </p>
              <div className="flex items-center gap-3 text-[11px] font-medium tabular-nums">
                <span className="text-emerald-700">3 valid rows</span>
                <span className="text-rose-700">1 row flagged</span>
              </div>
            </div>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[580px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Medicine</th>
                    <th className="px-3 py-2">Batch</th>
                    <th className="px-3 py-2">Expiry</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">MRP ₹</th>
                    <th className="px-3 py-2">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {SAMPLE_EXCEL_ROWS.map((r) => (
                    <tr
                      key={r.row}
                      className={r.state === "Error" ? "bg-rose-50/50" : undefined}
                    >
                      <td className="px-3 py-2 font-mono text-slate-500 tabular-nums">{r.row}</td>
                      <td className="px-3 py-2 font-medium text-slate-900">{r.name}</td>
                      <td className="px-3 py-2 font-mono text-slate-600">{r.batch}</td>
                      <td className="px-3 py-2 font-mono text-slate-600 tabular-nums">{r.expiry}</td>
                      <td
                        className={cn(
                          "px-3 py-2 text-right font-mono tabular-nums",
                          r.state === "Error" ? "font-semibold text-rose-700" : "text-slate-700"
                        )}
                      >
                        {r.qty}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700">
                        {r.mrp}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={cn(
                            "text-[11px] font-medium",
                            r.state === "Error" ? "text-rose-700" : "text-emerald-700"
                          )}
                        >
                          {r.note}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-slate-500">
              Invalid rows are skipped cleanly and exported as a downloadable Excel error report so your valid stock publishes without delay.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
