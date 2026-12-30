"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { HOME_FAQ_ITEMS } from "@/lib/home-content";

export function HomeFaq() {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);

  return (
    <div className="divide-y divide-slate-200 border-y border-slate-200">
      {HOME_FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.q}>
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-[#0f766e]"
            >
              <span className="text-[15px] font-semibold text-slate-900">{item.q}</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150",
                  isOpen && "rotate-180 text-[#0f766e]"
                )}
              />
            </button>
            {isOpen && (
              <p className="pb-5 pr-8 text-sm leading-relaxed text-slate-600">
                {item.a}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
