import { z } from "zod";

export const STOCK_GROUPS = [
  { id: "fries", label: "Fries" },
  { id: "oil", label: "Oil" },
  { id: "spices", label: "Spices & seasoning" },
  { id: "sauces", label: "Sauces & dips" },
  { id: "packaging", label: "Packaging" },
  { id: "other", label: "Other" },
] as const;

export type StockGroup = (typeof STOCK_GROUPS)[number]["id"];

export const stockGroupSchema = z.enum(
  STOCK_GROUPS.map((g) => g.id) as [StockGroup, ...StockGroup[]],
);

export const STOCK_GROUP_LABEL = Object.fromEntries(
  STOCK_GROUPS.map((g) => [g.id, g.label]),
) as Record<StockGroup, string>;

/** Common units offered as suggestions; any short text is accepted. */
export const STOCK_UNITS = [
  "packets",
  "kg",
  "g",
  "litres",
  "ml",
  "bottles",
  "tins",
  "boxes",
  "pcs",
] as const;

export const MAX_STOCK = 99_999;

/** Quantities keep at most two decimals (e.g. 2.5 litres). */
export function roundQty(value: number): number {
  return Math.round(value * 100) / 100;
}

const qtyFormatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export function formatQty(value: number): string {
  return qtyFormatter.format(value);
}

/** Parses a typed quantity like "12" or "2.5"; returns NaN for anything else. */
export function parseQtyInput(raw: string): number {
  const trimmed = raw.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return Number.NaN;
  return Number.parseFloat(trimmed);
}

export type StockLevel = "out" | "low" | "ok";

export function stockLevel(item: { quantity: number; lowAt: number }): StockLevel {
  if (item.quantity <= 0) return "out";
  if (item.quantity <= item.lowAt) return "low";
  return "ok";
}

const qtySchema = z
  .number({ error: "Enter a valid quantity" })
  .finite("Enter a valid quantity")
  .min(0, "Quantity cannot be negative")
  .max(MAX_STOCK, `Quantity cannot exceed ${MAX_STOCK}`)
  .transform(roundQty);

export const inventoryItemSchema = z
  .object({
    id: z.string().uuid("Invalid identifier"),
    name: z.string().trim().min(1, "Item name is required").max(60),
    group: stockGroupSchema,
    unit: z.string().trim().min(1, "Unit is required").max(20),
    quantity: qtySchema,
    step: qtySchema.refine((v) => v > 0, "Step must be more than 0"),
    lowAt: qtySchema,
    fullAt: qtySchema.refine((v) => v > 0, "Full stock level must be more than 0"),
  })
  .refine((d) => d.lowAt < d.fullAt, {
    message: "Low-stock alert must be below the full stock level",
    path: ["lowAt"],
  });

export const stockQuantitySchema = z.object({
  id: z.string().uuid("Invalid identifier"),
  quantity: qtySchema,
});

export type InventoryItemInput = z.infer<typeof inventoryItemSchema>;
export type InventoryItemRow = InventoryItemInput;

/** Starter list for a fries counter. Quantities start at zero so the first count is honest. */
export const STARTER_STOCK: Omit<InventoryItemInput, "id" | "quantity">[] = [
  { name: "Fries packets (2.5 kg)", group: "fries", unit: "packets", step: 1, lowAt: 4, fullAt: 20 },
  { name: "Frying oil", group: "oil", unit: "litres", step: 1, lowAt: 5, fullAt: 30 },
  { name: "Peri peri mix", group: "spices", unit: "kg", step: 0.25, lowAt: 0.5, fullAt: 5 },
  { name: "Cheese seasoning", group: "spices", unit: "kg", step: 0.25, lowAt: 0.5, fullAt: 5 },
  { name: "Salt", group: "spices", unit: "kg", step: 0.5, lowAt: 1, fullAt: 5 },
  { name: "Chilli flakes", group: "spices", unit: "kg", step: 0.25, lowAt: 0.25, fullAt: 2 },
  { name: "Tomato ketchup", group: "sauces", unit: "bottles", step: 1, lowAt: 2, fullAt: 12 },
  { name: "Mayonnaise", group: "sauces", unit: "kg", step: 0.5, lowAt: 1, fullAt: 10 },
  { name: "Cheese sauce", group: "sauces", unit: "kg", step: 0.5, lowAt: 1, fullAt: 10 },
  { name: "Fries boxes", group: "packaging", unit: "pcs", step: 25, lowAt: 100, fullAt: 1000 },
  { name: "Dip cups", group: "packaging", unit: "pcs", step: 25, lowAt: 100, fullAt: 1000 },
];
