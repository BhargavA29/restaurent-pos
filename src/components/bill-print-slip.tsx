import { CAFE_INSTAGRAM, CAFE_NAME, CAFE_TAGLINE } from "@/lib/brand";
import type { OrderType } from "@/lib/cart";
import {
  formatIstDateTime,
  formatPaymentsSummary,
  formatRupees,
  ORDER_TYPE_LABEL,
} from "@/lib/format";
import type { PaymentMode } from "@/lib/validators";

export type PrintableBillOrder = {
  billNo: number;
  type: OrderType;
  customerName: string | null;
  subtotal: number;
  discountTotal: number;
  total: number;
  placedAtIso: string;
  items: {
    id: string;
    name: string;
    variantName: string | null;
    qty: number;
    addons: { name: string }[];
    discount: number;
    complimentary: boolean;
    lineTotal: number;
  }[];
  payments: { mode: PaymentMode; amount: number }[];
};

export function BillPrintSlip({ order }: { order: PrintableBillOrder | null }) {
  if (!order) return null;

  return (
    <div id="bill-print-slip" className="hidden text-xs text-black print:block">
      <div className="text-center">
        <p className="text-lg font-bold">{CAFE_NAME}</p>
        <p className="font-mono">{CAFE_INSTAGRAM}</p>
        <p className="mt-2">Bill number</p>
        <p className="font-mono text-xl font-bold">#{order.billNo}</p>
        <p className="mt-4">{ORDER_TYPE_LABEL[order.type]}</p>
        <p className="font-mono">{formatIstDateTime(order.placedAtIso)}</p>
        {order.customerName?.trim() ? (
          <p className="mt-1">Customer: {order.customerName}</p>
        ) : null}
      </div>

      <div className="my-4 border-t border-dashed border-black" />

      <ul className="flex flex-col gap-2.5 font-mono text-xs">
        {order.items.map((item) => (
          <li key={item.id}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {item.qty}x {item.name}
                {item.variantName ? ` (${item.variantName})` : ""}
              </span>
              <span className="shrink-0 font-medium">{formatRupees(item.lineTotal)}</span>
            </div>
            {item.addons.map((addon, idx) => (
              <div key={`${item.id}-addon-${idx}`} className="mt-0.5 ps-4 [overflow-wrap:anywhere]">
                + {addon.name}
              </div>
            ))}
            {item.complimentary ? (
              <div className="mt-0.5 ps-4">On the house</div>
            ) : item.discount > 0 ? (
              <div className="mt-0.5 ps-4">Discount -{formatRupees(item.discount)}</div>
            ) : null}
          </li>
        ))}
      </ul>

      <div className="my-4 border-t border-dashed border-black" />

      <div className="flex flex-col gap-1.5 font-mono text-xs">
        {order.discountTotal > 0 ? (
          <>
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatRupees(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Discounts</span>
              <span>-{formatRupees(order.discountTotal)}</span>
            </div>
          </>
        ) : null}
        <div className="mt-1 flex items-baseline justify-between text-base font-medium">
          <span>Total</span>
          <span className="font-mono text-xl">{formatRupees(order.total)}</span>
        </div>
        <p className="mt-1">Paid via {formatPaymentsSummary(order.payments)}</p>
      </div>

      <div className="break-inside-avoid">
        <div aria-hidden="true" className="h-[10mm]" />
        <p className="text-center text-xs">{CAFE_TAGLINE}</p>
      </div>
    </div>
  );
}
