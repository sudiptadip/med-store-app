"use client";

import * as React from "react";
import { Copy, Check, ExternalLink, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";

export function PublicUrlShare({ slug, storeName }: { slug: string; storeName: string }) {
  const [copied, setCopied] = React.useState(false);
  const [showQr, setShowQr] = React.useState(false);
  const [origin, setOrigin] = React.useState("");

  React.useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const path = `/s/${slug}`;
  const fullUrl = origin ? `${origin}${path}` : path;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      toast.success("Public store link copied.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link.");
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <code className="flex-1 truncate rounded-lg border border-border bg-slate-50 px-3 py-2 text-xs font-mono text-foreground">
          {fullUrl}
        </code>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowQr((prev) => !prev)}
          >
            <QrCode className="h-3.5 w-3.5" />
            QR
          </Button>
          <a
            href={path}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground shadow-xs hover:bg-teal-800"
          >
            Open
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {showQr && (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-border bg-white p-4 sm:w-fit">
          <QRCodeSVG value={fullUrl} size={156} level="M" includeMargin />
          <p className="text-xs font-medium text-muted-foreground">
            Scan to check medicine availability at {storeName}
          </p>
        </div>
      )}
    </div>
  );
}
