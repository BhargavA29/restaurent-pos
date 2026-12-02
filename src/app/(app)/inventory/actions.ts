"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { inventoryItems } from "@/db/schema";
import { requireOwner } from "@/lib/auth";
import {
  STARTER_STOCK,
  inventoryItemSchema,
  stockQuantitySchema,
  type InventoryItemInput,
} from "@/lib/inventory";
import { uuidSchema } from "@/lib/validators";

export type ActionResult = { error?: string };

export async function saveInventoryItem(input: InventoryItemInput): Promise<ActionResult> {
  await requireOwner();
  const parsed = inventoryItemSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid stock item" };

  const { id, name, group, unit, quantity, step, lowAt, fullAt } = parsed.data;
  try {
    await getDb()
      .insert(inventoryItems)
      .values({ id, name, group, unit, quantity, step, lowAt, fullAt })
      .onConflictDoUpdate({
        target: inventoryItems.id,
        set: { name, group, unit, quantity, step, lowAt, fullAt, updatedAt: sql`now()` },
      });
    return {};
  } catch {
    return { error: "Could not save stock item" };
  }
}

/** Sets the absolute quantity, so repeated or retried taps can never double count. */
export async function setStockQuantity(id: string, quantity: number): Promise<ActionResult> {
  await requireOwner();
  const parsed = stockQuantitySchema.safeParse({ id, quantity });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid quantity" };

  try {
    await getDb()
      .update(inventoryItems)
      .set({ quantity: parsed.data.quantity, updatedAt: sql`now()` })
      .where(eq(inventoryItems.id, parsed.data.id));
    return {};
  } catch {
    return { error: "Could not update stock" };
  }
}

export async function deleteInventoryItem(id: string): Promise<ActionResult> {
  await requireOwner();
  if (!uuidSchema.safeParse(id).success) return { error: "Invalid stock item" };

  try {
    await getDb().delete(inventoryItems).where(eq(inventoryItems.id, id));
    return {};
  } catch {
    return { error: "Could not delete stock item" };
  }
}

export async function seedStarterStock(): Promise<ActionResult> {
  await requireOwner();
  const db = getDb();
  try {
    const existing = await db.select({ id: inventoryItems.id }).from(inventoryItems).limit(1);
    if (existing.length === 0) {
      await db.insert(inventoryItems).values(STARTER_STOCK.map((row) => ({ ...row, quantity: 0 })));
    }
    revalidatePath("/inventory");
    return {};
  } catch {
    return { error: "Could not load starter items" };
  }
}
