"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export function BillBackButton() {
  const router = useRouter();

  function handleBack() {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/live");
    }
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label="Go back"
      className="inline-flex min-h-11 items-center gap-2 self-start rounded-control px-3 text-sm font-medium text-ink-2 transition-colors hover:bg-raised hover:text-ink print:hidden"
    >
      <ArrowLeft size={18} strokeWidth={1.5} aria-hidden />
      <span>Back</span>
    </button>
  );
}
