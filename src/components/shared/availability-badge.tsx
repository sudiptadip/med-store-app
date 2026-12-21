import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { AvailabilityStatus } from "@/lib/utils";

export function AvailabilityBadge({ status }: { status: AvailabilityStatus }) {
  if (status === "IN_STOCK") {
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3.5 w-3.5" />
        In Stock
      </Badge>
    );
  }
  if (status === "LOW_STOCK") {
    return (
      <Badge variant="warning">
        <AlertTriangle className="h-3.5 w-3.5" />
        Low Stock
      </Badge>
    );
  }
  return (
    <Badge variant="danger">
      <XCircle className="h-3.5 w-3.5" />
      Out of Stock
    </Badge>
  );
}
