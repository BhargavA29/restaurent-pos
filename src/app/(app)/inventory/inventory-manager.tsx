"use client";

import { Minus, Plus, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  MAX_STOCK,
  STOCK_GROUPS,
  formatQty,
  parseQtyInput,
  roundQty,
  stockLevel,
  type InventoryItemInput,
  type InventoryItemRow,
  type StockLevel,
} from "@/lib/inventory";
import {
  deleteInventoryItem,
  saveInventoryItem,
  seedStarterStock,
  setStockQuantity,
  type ActionResult,
} from "./actions";
import { StockItemModal } from "./inventory-modal";

type ActiveModal = { item: InventoryItemRow | null } | null;
type Filter = "all" | "low";

// Taps and slider drags are batched; only the settled value is sent.
const SAVE_DELAY_MS = 600;

function clampQty(value: number) {
  return Math.min(MAX_STOCK, Math.max(0, roundQty(value)));
}

const LEVEL_LABEL: Record<Exclude<StockLevel, "ok">, string> = {
  out: "Out of stock",
  low: "Running low",
};

function LevelBadge({ level }: { level: StockLevel }) {
  if (level === "ok") return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded bg-negative/10 px-2 py-0.5 text-xs font-medium text-negative">
      <span aria-hidden className="size-1.5 rounded-full bg-negative" />
      {LEVEL_LABEL[level]}
    </span>
  );
}

/** Typed quantity. Shows the live value until focused, then commits on Enter or blur. */
function QtyField({
  value,
  label,
  onCommit,
}: {
  value: number;
  label: string;
  onCommit: (next: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const invalid = draft !== null && Number.isNaN(parseQtyInput(draft));

  function commit() {
    if (draft === null) return;
    const parsed = parseQtyInput(draft);
    setDraft(null);
    if (!Number.isNaN(parsed) && parsed !== value) onCommit(parsed);
  }

  return (
    <input
      type="text"
      inputMode="decimal"
      enterKeyHint="done"
      aria-label={label}
      aria-invalid={invalid || undefined}
      value={draft ?? String(value)}
      onFocus={(e) => {
        setDraft(String(value));
        e.currentTarget.select();
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.nativeEvent.isComposing) {
          e.preventDefault();
          e.currentTarget.blur();
        } else if (e.key === "Escape") {
          // Keep Escape from closing anything else and drop the draft.
          e.preventDefault();
          setDraft(null);
          e.currentTarget.blur();
        }
      }}
      className="h-11 w-16 min-w-0 bg-transparent text-center font-mono text-base text-ink outline-none aria-[invalid=true]:text-negative"
    />
  );
}

function StockRow({
  item,
  onQuantity,
  onEdit,
}: {
  item: InventoryItemRow;
  onQuantity: (next: number) => void;
  onEdit: () => void;
}) {
  const level = stockLevel(item);
  const sliderMax = Math.max(item.fullAt, item.quantity);
  const qtyText = `${formatQty(item.quantity)} ${item.unit}`;

  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-3 px-4 py-4 md:grid-cols-[minmax(11rem,15rem)_1fr_auto_auto] md:gap-x-5">
      <div className="col-span-2 min-w-0 md:col-span-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-ink">{item.name}</span>
          <LevelBadge level={level} />
        </div>
        <p className="mt-0.5 text-xs text-ink-3">
          Low at {formatQty(item.lowAt)} · full {formatQty(item.fullAt)} {item.unit}
        </p>
      </div>

      <input
        type="range"
        min={0}
        max={sliderMax}
        step={item.step}
        value={item.quantity}
        onChange={(e) => onQuantity(Number(e.target.value))}
        aria-label={`${item.name} level`}
        aria-valuetext={qtyText}
        data-level={level}
        style={
          {
            "--control-value": item.quantity,
            "--attr-min": 0,
            "--attr-max": sliderMax,
          } as React.CSSProperties
        }
        className="stock-slider col-span-2 md:col-span-1"
      />

      <div
        role="group"
        aria-label={`${item.name} stock`}
        className="flex w-fit items-center rounded-control border border-hairline-strong bg-card"
      >
        <button
          type="button"
          onClick={() => onQuantity(item.quantity - item.step)}
          disabled={item.quantity <= 0}
          aria-label={`Remove ${formatQty(item.step)} ${item.unit}`}
          className="grid size-11 place-items-center rounded-s-control text-ink-2 transition-colors hover:bg-raised hover:text-ink active:bg-raised disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <Minus size={18} strokeWidth={1.75} aria-hidden />
        </button>
        <QtyField
          value={item.quantity}
          label={`${item.name}, in ${item.unit}`}
          onCommit={onQuantity}
        />
        <span className="pe-1 text-xs text-ink-3">{item.unit}</span>
        <button
          type="button"
          onClick={() => onQuantity(item.quantity + item.step)}
          disabled={item.quantity >= MAX_STOCK}
          aria-label={`Add ${formatQty(item.step)} ${item.unit}`}
          className="grid size-11 place-items-center rounded-e-control text-ink-2 transition-colors hover:bg-raised hover:text-ink active:bg-raised disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <Plus size={18} strokeWidth={1.75} aria-hidden />
        </button>
      </div>

      <button
        type="button"
        onClick={onEdit}
        className="btn btn-secondary min-h-11 justify-self-end px-3 text-xs"
      >
        Edit
      </button>
    </li>
  );
}

export function InventoryManager({ items: initialItems }: { items: InventoryItemRow[] }) {
  const [items, setItems] = useState(initialItems);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [pendingSaves, setPendingSaves] = useState(0);
  const [seedPending, startSeedTransition] = useTransition();

  // Per-item save bookkeeping lives in refs: it never affects what is drawn.
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const queued = useRef(new Map<string, number>());
  const chains = useRef(new Map<string, Promise<void>>());
  const confirmed = useRef(new Map(initialItems.map((i) => [i.id, i.quantity])));

  function persistQuantity(id: string, quantity: number) {
    setPendingSaves((n) => n + 1);
    const previous = chains.current.get(id) ?? Promise.resolve();
    function rollBack(message: string) {
      // Only undo on screen if nothing newer is waiting to be sent.
      if (!timers.current.has(id)) {
        const fallback = confirmed.current.get(id);
        if (fallback !== undefined) {
          setItems((prev) => prev.map((i) => (i.id === id ? { ...i, quantity: fallback } : i)));
        }
      }
      setErrorBanner(message);
    }
    const next = previous
      .then(() => setStockQuantity(id, quantity))
      .then((res) => {
        if (res.error) rollBack(res.error);
        else confirmed.current.set(id, quantity);
      })
      .catch(() => rollBack("Could not reach the server. Stock was not saved."))
      .finally(() => setPendingSaves((n) => n - 1));
    chains.current.set(id, next);
  }

  function flushQuantity(id: string) {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
    const quantity = queued.current.get(id);
    queued.current.delete(id);
    if (quantity !== undefined) persistQuantity(id, quantity);
  }

  function changeQuantity(id: string, raw: number) {
    const quantity = clampQty(raw);
    setErrorBanner(null);
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, quantity } : i)));
    queued.current.set(id, quantity);
    const existing = timers.current.get(id);
    if (existing) clearTimeout(existing);
    timers.current.set(
      id,
      setTimeout(() => flushQuantity(id), SAVE_DELAY_MS),
    );
  }

  function dropQueued(id: string) {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
    queued.current.delete(id);
  }

  // Send anything still waiting when leaving the page.
  useEffect(() => {
    const pendingTimers = timers.current;
    const pendingQueue = queued.current;
    return () => {
      for (const [id, timer] of pendingTimers) {
        clearTimeout(timer);
        const quantity = pendingQueue.get(id);
        if (quantity !== undefined) void setStockQuantity(id, quantity);
      }
      pendingTimers.clear();
      pendingQueue.clear();
    };
  }, []);

  // Warn before closing the tab while a save is in flight.
  useEffect(() => {
    if (pendingSaves === 0) return;
    function onBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [pendingSaves]);

  function runOptimistic(
    apply: (prev: InventoryItemRow[]) => InventoryItemRow[],
    persist: () => Promise<ActionResult>,
  ) {
    const snapshot = items;
    setErrorBanner(null);
    setModal(null);
    setItems(apply(snapshot));
    void persist()
      .then((res) => {
        if (res.error) {
          setItems(snapshot);
          setErrorBanner(res.error);
        }
      })
      .catch(() => {
        setItems(snapshot);
        setErrorBanner("Could not reach the server. Changes were reverted.");
      });
  }

  function handleSave(input: InventoryItemInput) {
    dropQueued(input.id);
    runOptimistic(
      (prev) => {
        const exists = prev.some((i) => i.id === input.id);
        const next = exists
          ? prev.map((i) => (i.id === input.id ? input : i))
          : [...prev, input];
        return next.sort((a, b) => a.name.localeCompare(b.name));
      },
      async () => {
        // Let any quantity save for this item land first, so the form wins.
        await chains.current.get(input.id);
        const res = await saveInventoryItem(input);
        if (!res.error) confirmed.current.set(input.id, input.quantity);
        return res;
      },
    );
  }

  function handleDelete(id: string) {
    dropQueued(id);
    runOptimistic(
      (prev) => prev.filter((i) => i.id !== id),
      () => deleteInventoryItem(id),
    );
  }

  const lowCount = useMemo(
    () => items.filter((i) => stockLevel(i) !== "ok").length,
    [items],
  );

  const sections = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const visible = items.filter(
      (i) =>
        (filter === "all" || stockLevel(i) !== "ok") &&
        (needle === "" || i.name.toLowerCase().includes(needle)),
    );
    return STOCK_GROUPS.map((g) => ({
      ...g,
      items: visible.filter((i) => i.group === g.id),
    })).filter((g) => g.items.length > 0);
  }, [items, query, filter]);

  return (
    <div className="flex flex-col gap-8">
      {errorBanner ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-card border border-negative/40 bg-negative/10 px-4 py-3 text-sm text-negative"
        >
          <span>{errorBanner}</span>
          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setErrorBanner(null)}
            className="grid size-8 shrink-0 place-items-center rounded-lg hover:bg-negative/15"
          >
            <X size={16} strokeWidth={1.5} aria-hidden />
          </button>
        </div>
      ) : null}

      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-normal leading-tight">Inventory</h1>
          <p className="mt-1 font-mono text-sm text-ink-2">
            {items.length} {items.length === 1 ? "item" : "items"}
            {lowCount > 0 ? (
              <span className="text-negative"> · {lowCount} running low</span>
            ) : null}
            <span role="status" className="text-ink-3">
              {pendingSaves > 0 ? " · Saving…" : ""}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModal({ item: null })}
          className="btn btn-primary self-start px-4 text-sm md:self-auto"
        >
          <Plus size={16} strokeWidth={1.5} aria-hidden />
          New stock item
        </button>
      </header>

      {items.length === 0 ? (
        <section className="rounded-card border border-hairline bg-card p-6 md:p-8">
          <h2 className="text-lg font-medium">No stock items yet</h2>
          <p className="mt-1.5 max-w-xl text-sm text-ink-2">
            Load a starter list (fries packets, oil, peri peri mix, salt, sauces and packaging) at
            zero, then count what is on the shelf. Or add items one by one.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={seedPending}
              onClick={() =>
                startSeedTransition(async () => {
                  const res = await seedStarterStock();
                  if (res.error) setErrorBanner(res.error);
                })
              }
              className="btn btn-primary px-5 text-sm"
            >
              {seedPending ? "Loading starter list…" : "Load starter list"}
            </button>
            <button
              type="button"
              onClick={() => setModal({ item: null })}
              className="btn btn-secondary px-4 text-sm"
            >
              New stock item
            </button>
          </div>
        </section>
      ) : (
        <>
          <search className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="sr-only" htmlFor="stock-search">
              Search stock
            </label>
            <input
              id="stock-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stock"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
              className="field sm:max-w-xs"
            />
            <div className="flex gap-2" role="group" aria-label="Show">
              <button
                type="button"
                aria-pressed={filter === "all"}
                onClick={() => setFilter("all")}
                className="btn btn-secondary min-h-11 px-4 text-sm aria-pressed:border-ink aria-pressed:bg-card"
              >
                All
              </button>
              <button
                type="button"
                aria-pressed={filter === "low"}
                onClick={() => setFilter("low")}
                className="btn btn-secondary min-h-11 px-4 text-sm aria-pressed:border-ink aria-pressed:bg-card"
              >
                Running low
                <span className="font-mono text-xs text-ink-3">{lowCount}</span>
              </button>
            </div>
          </search>

          {sections.length === 0 ? (
            <p className="rounded-card border border-hairline bg-card px-4 py-4 text-sm text-ink-3">
              {filter === "low" && query.trim() === ""
                ? "Nothing is running low."
                : "No stock items match."}
            </p>
          ) : (
            <div className="flex flex-col gap-8">
              {sections.map((section) => (
                <section key={section.id} className="flex flex-col gap-3">
                  <div className="flex items-baseline gap-2.5">
                    <h2 className="text-base font-medium">{section.label}</h2>
                    <span className="font-mono text-xs text-ink-3">{section.items.length}</span>
                  </div>
                  <ul className="divide-y divide-hairline rounded-card border border-hairline bg-card">
                    {section.items.map((item) => (
                      <StockRow
                        key={item.id}
                        item={item}
                        onQuantity={(next) => changeQuantity(item.id, next)}
                        onEdit={() => {
                          flushQuantity(item.id);
                          setModal({ item });
                        }}
                      />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      <StockItemModal
        open={modal !== null}
        item={modal?.item ?? null}
        onSave={handleSave}
        onDelete={handleDelete}
        onClose={() => setModal(null)}
      />
    </div>
  );
}
