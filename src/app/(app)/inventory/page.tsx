import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import { getDb } from "@/db";
import { inventoryItems } from "@/db/schema";
import { requireOwner } from "@/lib/auth";
import { stockGroupSchema, type InventoryItemRow } from "@/lib/inventory";
import { InventoryManager } from "./inventory-manager";

export const metadata: Metadata = { title: "Inventory" };

export default async function InventoryPage() {
  await requireOwner();

  const rows = await getDb()
    .select({
      id: inventoryItems.id,
      name: inventoryItems.name,
      group: inventoryItems.group,
      unit: inventoryItems.unit,
      quantity: inventoryItems.quantity,
      step: inventoryItems.step,
      lowAt: inventoryItems.lowAt,
      fullAt: inventoryItems.fullAt,
    })
    .from(inventoryItems)
    .orderBy(asc(inventoryItems.name));

  const items: InventoryItemRow[] = rows.map((row) => {
    const group = stockGroupSchema.safeParse(row.group);
    return { ...row, group: group.success ? group.data : "other" };
  });

  return <InventoryManager key={items.length === 0 ? "empty" : "stocked"} items={items} />;
}
