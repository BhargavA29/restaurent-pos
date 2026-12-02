"use client";

import { Printer } from "lucide-react";
import { printSlip } from "@/lib/print-slip";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => printSlip("bill-print-slip")}
      className="btn btn-secondary flex-1 text-sm"
    >
      <Printer size={16} strokeWidth={1.5} aria-hidden />
      Save PDF / Print
    </button>
  );
}
