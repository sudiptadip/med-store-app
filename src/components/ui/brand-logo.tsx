import { cn } from "@/lib/utils";

interface BrandLogoProps {
  subtitle?: string;
  theme?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: { img: "h-8 w-8", title: "text-sm", sub: "text-[11px]" },
  md: { img: "h-9 w-9", title: "text-[16px]", sub: "text-[11px]" },
  lg: { img: "h-10 w-10", title: "text-lg", sub: "text-xs" },
} as const;

export function BrandLogo({
  subtitle,
  theme = "light",
  size = "md",
  className,
}: BrandLogoProps) {
  const s = SIZE_MAP[size];

  return (
    <div className={cn("flex items-center gap-2.5 min-w-0", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/upgrade-pharma-logo.png"
        alt="Upgrade Pharma logo"
        className={cn(s.img, "shrink-0 rounded-lg object-cover")}
      />
      <div className="min-w-0 leading-none">
        <p
          className={cn(
            s.title,
            "truncate font-semibold tracking-tight",
            theme === "dark" ? "text-white" : "text-[#0b1622]"
          )}
        >
          Upgrade Pharma
        </p>
        {subtitle && (
          <p
            className={cn(
              s.sub,
              "mt-0.5 truncate",
              theme === "dark" ? "text-slate-400" : "text-slate-500"
            )}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
