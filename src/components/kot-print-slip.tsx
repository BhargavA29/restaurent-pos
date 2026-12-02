import { CAFE_INSTAGRAM, CAFE_NAME } from "@/lib/brand";
import type { OrderType } from "@/lib/cart";
import { formatIstDateTime, ORDER_TYPE_LABEL } from "@/lib/format";

export type KotOrder = {
  billNo: number;
  queuedOffline?: boolean;
  type: OrderType;
  customerName: string | null;
  placedAtIso: string;
  items: {
    id: string;
    name: string;
    variantName: string | null;
    qty: number;
    addons: { name: string }[];
  }[];
};

export function KotPrintSlip({ order }: { order: KotOrder | null }) {
  if (!order) return null;

  return (
    <div id="kot-print-slip" className="hidden text-xs text-black print:block">
      <div className="text-center">
        <p className="text-lg font-bold">{CAFE_NAME}</p>
        <p className="font-mono">{CAFE_INSTAGRAM}</p>
        <p className="mt-2">Kitchen order ticket</p>
        <p className="font-mono text-xl font-bold">
          {order.queuedOffline ? `#OFF-${order.billNo}` : `#${order.billNo}`}
        </p>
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
            <p className="text-sm [overflow-wrap:anywhere]">
              {item.qty}x {item.name}
              {item.variantName ? ` (${item.variantName})` : ""}
            </p>
            {item.addons.map((addon, idx) => (
              <p key={`${item.id}-addon-${idx}`} className="mt-0.5 ps-4 [overflow-wrap:anywhere]">
                + {addon.name}
              </p>
            ))}
          </li>
        ))}
      </ul>
      <div className="break-inside-avoid">
        <div aria-hidden="true" className="h-[10mm]" />
        <p className="text-center text-xs">Eat. Fry. Repeat</p>
      </div>
    </div>
  );
}
