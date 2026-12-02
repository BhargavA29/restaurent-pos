"use client";

import { Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { Modal } from "@/components/modal";
import {
  STOCK_GROUPS,
  STOCK_UNITS,
  formatQty,
  inventoryItemSchema,
  parseQtyInput,
  type InventoryItemInput,
  type InventoryItemRow,
  type StockGroup,
} from "@/lib/inventory";

type FormProps = {
  item: InventoryItemRow | null;
  onSave: (data: InventoryItemInput) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
};

function toField(value: number | undefined, fallback: string) {
  return value === undefined ? fallback : String(value);
}

function StockItemForm({ item, onSave, onDelete, onClose }: FormProps) {
  const nameId = useId();
  const groupId = useId();
  const unitId = useId();
  const unitListId = useId();
  const qtyId = useId();
  const stepId = useId();
  const lowId = useId();
  const fullId = useId();
  const hintId = useId();

  const [id] = useState(() => item?.id ?? crypto.randomUUID());
  const [name, setName] = useState(item?.name ?? "");
  const [group, setGroup] = useState<StockGroup>(item?.group ?? "other");
  const [unit, setUnit] = useState(item?.unit ?? "");
  const [quantity, setQuantity] = useState(toField(item?.quantity, "0"));
  const [step, setStep] = useState(toField(item?.step, "1"));
  const [lowAt, setLowAt] = useState(toField(item?.lowAt, ""));
  const [fullAt, setFullAt] = useState(toField(item?.fullAt, ""));
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = inventoryItemSchema.safeParse({
      id,
      name,
      group,
      unit,
      quantity: parseQtyInput(quantity),
      step: parseQtyInput(step),
      lowAt: parseQtyInput(lowAt),
      fullAt: parseQtyInput(fullAt),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the stock item details");
      return;
    }
    setError(null);
    onSave(parsed.data);
  }

  const unitLabel = unit.trim() || "units";

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={nameId} className="text-sm text-ink-2">
          Item name
        </label>
        <input
          id={nameId}
          name="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Peri peri mix"
          maxLength={60}
          required
          autoFocus
          autoComplete="off"
          enterKeyHint="next"
          className="field"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={groupId} className="text-sm text-ink-2">
            Group
          </label>
          <select
            id={groupId}
            name="group"
            value={group}
            onChange={(e) => setGroup(e.target.value as StockGroup)}
            className="field"
          >
            {STOCK_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={unitId} className="text-sm text-ink-2">
            Counted in
          </label>
          <input
            id={unitId}
            name="unit"
            type="text"
            list={unitListId}
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="packets"
            maxLength={20}
            required
            autoComplete="off"
            autoCapitalize="none"
            className="field"
          />
          <datalist id={unitListId}>
            {STOCK_UNITS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={qtyId} className="text-sm text-ink-2">
            In stock now
          </label>
          <input
            id={qtyId}
            name="quantity"
            type="text"
            inputMode="decimal"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
            className="field font-mono"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={stepId} className="text-sm text-ink-2">
            Each − / + tap
          </label>
          <input
            id={stepId}
            name="step"
            type="text"
            inputMode="decimal"
            value={step}
            onChange={(e) => setStep(e.target.value)}
            required
            className="field font-mono"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={lowId} className="text-sm text-ink-2">
            Running low at
          </label>
          <input
            id={lowId}
            name="lowAt"
            type="text"
            inputMode="decimal"
            value={lowAt}
            onChange={(e) => setLowAt(e.target.value)}
            placeholder="4"
            required
            aria-describedby={hintId}
            className="field font-mono"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={fullId} className="text-sm text-ink-2">
            Full shelf
          </label>
          <input
            id={fullId}
            name="fullAt"
            type="text"
            inputMode="decimal"
            value={fullAt}
            onChange={(e) => setFullAt(e.target.value)}
            placeholder="20"
            required
            aria-describedby={hintId}
            className="field font-mono"
          />
        </div>
      </div>

      <p id={hintId} className="text-xs text-ink-3">
        All amounts in {unitLabel}. Up to 2 decimals, like 2.5. The item is flagged at or below
        “running low”; “full shelf” sets the end of the slider.
        {item ? ` Currently ${formatQty(item.quantity)} ${item.unit}.` : ""}
      </p>

      <div className="mt-2 flex flex-col gap-4 border-t border-hairline pt-4">
        {error ? (
          <p role="alert" className="text-sm text-negative">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          {item ? (
            <button
              type="button"
              onClick={() => {
                if (!confirmDelete) {
                  setConfirmDelete(true);
                  return;
                }
                onDelete(item.id);
              }}
              className="btn btn-danger px-4 text-sm"
            >
              <Trash2 size={16} strokeWidth={1.5} aria-hidden />
              {confirmDelete ? "Confirm delete" : "Delete"}
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="btn btn-secondary px-4 text-sm">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary px-5 text-sm">
              {item ? "Save changes" : "Add item"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

export function StockItemModal({
  open,
  item,
  onSave,
  onDelete,
  onClose,
}: FormProps & { open: boolean }) {
  const titleId = useId();
  return (
    <Modal
      open={open}
      onClose={onClose}
      titleId={titleId}
      title={item ? "Edit stock item" : "New stock item"}
    >
      <StockItemForm
        key={item?.id ?? "new-stock-item"}
        item={item}
        onSave={onSave}
        onDelete={onDelete}
        onClose={onClose}
      />
    </Modal>
  );
}
