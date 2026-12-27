"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { MinusIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { FormMessage, SelectField, SubmitButton, TextAreaField, TextField } from "@/components/ui/form";
import { Card, EmptyState } from "@/components/ui/primitives";
import { useFormAction } from "@/components/ui/use-form-action";
import { ORDER_TYPE_LABEL, PAYMENT_LABEL, TABLE_STATUS_LABEL } from "@/domain/labels";
import { calculateTotals } from "@/domain/orders";
import { OrderType, PaymentMethod, type TableStatus } from "@/domain/types";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/format";
import { createOrderAction } from "@/server/actions/orders";

type MenuProduct = {
  id: string;
  name: string;
  price: number;
  available: boolean;
  description: string | null;
};
type MenuCategory = { id: string; name: string; products: MenuProduct[] };
type CartLine = { product: MenuProduct; quantity: number; notes: string };
type TableOption = { id: string; number: number; seats: number; zone: string | null; status: TableStatus };

export function PointOfSale({
  menu,
  tables,
  initialTableId,
}: {
  menu: MenuCategory[];
  tables: TableOption[];
  initialTableId?: string;
}) {
  const [categoryId, setCategoryId] = useState<string | "all">("all");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [type, setType] = useState<OrderType>("DINE_IN");
  const [deliveryFee, setDeliveryFee] = useState("");
  const { state, pending, onSubmit } = useFormAction(createOrderAction);
  // En móvil, el atajo "Ver pedido" se oculta cuando el formulario ya está a la vista.
  const formRef = useRef<HTMLFormElement>(null);
  const [formVisible, setFormVisible] = useState(false);
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const observer = new IntersectionObserver(([entry]) => setFormVisible(entry.isIntersecting), {
      threshold: 0.05,
    });
    observer.observe(form);
    return () => observer.disconnect();
  }, []);
  const errors = state.fieldErrors ?? {};

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("es");
    return menu
      .filter((c) => categoryId === "all" || c.id === categoryId)
      .flatMap((c) => c.products)
      .filter((p) => !q || p.name.toLocaleLowerCase("es").includes(q));
  }, [menu, categoryId, query]);

  const fee = type === "DELIVERY" ? Number(deliveryFee) || 0 : 0;
  const totals = calculateTotals(
    cart.map((l) => ({ unitPrice: l.product.price, quantity: l.quantity })),
    fee,
  );
  const itemCount = cart.reduce((n, l) => n + l.quantity, 0);

  function add(product: MenuProduct) {
    setCart((lines) => {
      const existing = lines.find((l) => l.product.id === product.id);
      if (existing) {
        return lines.map((l) =>
          l.product.id === product.id ? { ...l, quantity: Math.min(99, l.quantity + 1) } : l,
        );
      }
      return [...lines, { product, quantity: 1, notes: "" }];
    });
  }

  function update(productId: string, patch: Partial<Omit<CartLine, "product">>) {
    setCart((lines) =>
      lines
        .map((l) => (l.product.id === productId ? { ...l, ...patch } : l))
        .filter((l) => l.quantity > 0),
    );
  }

  const itemsJson = JSON.stringify(
    cart.map((l) => ({
      productId: l.product.id,
      quantity: l.quantity,
      notes: l.notes.trim() || undefined,
    })),
  );

  if (menu.length === 0) {
    return (
      <EmptyState
        title="El menú está vacío"
        description="Crea categorías y productos en la sección Menú para empezar a vender."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_24rem] lg:items-start">
      {/* Catálogo */}
      <section aria-label="Productos" className="min-w-0">
        <div className="mb-4 space-y-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar producto…"
            aria-label="Buscar producto"
            className="block h-11 w-full rounded-lg border border-ink-900/15 bg-white px-3"
          />
          <div className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
            <div role="group" aria-label="Categorías" className="flex gap-2">
              {[{ id: "all", name: "Todo" }, ...menu].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={categoryId === c.id}
                  onClick={() => setCategoryId(c.id)}
                  className={cn(
                    "h-9 rounded-full border px-4 text-sm font-medium whitespace-nowrap",
                    categoryId === c.id
                      ? "border-ink-900 bg-ink-900 text-white"
                      : "border-ink-900/15 bg-white hover:bg-ink-900/5",
                  )}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {visible.length === 0 ? (
          <EmptyState title="Sin resultados" />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {visible.map((p) => {
              const inCart = cart.find((l) => l.product.id === p.id)?.quantity ?? 0;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    disabled={!p.available}
                    onClick={() => add(p)}
                    className={cn(
                      "relative flex h-full min-h-28 w-full flex-col justify-between rounded-xl border bg-white p-3 text-left shadow-xs transition",
                      "hover:border-brand-600/50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
                      inCart ? "border-brand-600 ring-1 ring-brand-600" : "border-ink-900/10",
                    )}
                  >
                    <span className="text-sm leading-snug font-medium">{p.name}</span>
                    <span className="mt-2 text-sm font-semibold text-brand-700 tabular-nums">
                      {p.available ? formatCOP(p.price) : "Agotado"}
                    </span>
                    {inCart > 0 && (
                      <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-brand-600 text-xs font-semibold text-white">
                        {inCart}
                        <span className="sr-only"> en el pedido</span>
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Pedido */}
      <form ref={formRef} method="post" onSubmit={onSubmit} id="pedido" noValidate className="lg:sticky lg:top-6">
        <Card className="p-4 sm:p-5">
          <h2 className="mb-3 font-semibold">
            Pedido {itemCount > 0 && <span className="text-ink-700/70">({itemCount})</span>}
          </h2>

          {cart.length === 0 ? (
            <p className="rounded-lg bg-ink-900/[0.03] px-3 py-6 text-center text-sm text-ink-700/80">
              Toca un producto para agregarlo.
            </p>
          ) : (
            <ul className="max-h-[40vh] divide-y divide-ink-900/10 overflow-y-auto">
              {cart.map((l) => (
                <li key={l.product.id} className="py-3">
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 text-sm font-medium">{l.product.name}</span>
                    <span className="text-sm tabular-nums">{formatCOP(l.product.price * l.quantity)}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      aria-label={`Quitar uno de ${l.product.name}`}
                      onClick={() => update(l.product.id, { quantity: l.quantity - 1 })}
                    >
                      {l.quantity === 1 ? <TrashIcon className="size-4" /> : <MinusIcon className="size-4" />}
                    </Button>
                    <span className="w-6 text-center font-semibold tabular-nums" aria-live="polite">
                      {l.quantity}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      aria-label={`Agregar uno de ${l.product.name}`}
                      onClick={() => update(l.product.id, { quantity: Math.min(99, l.quantity + 1) })}
                    >
                      <PlusIcon className="size-4" />
                    </Button>
                    <input
                      value={l.notes}
                      onChange={(e) => update(l.product.id, { notes: e.target.value })}
                      maxLength={120}
                      placeholder="Nota (sin cebolla…)"
                      aria-label={`Nota para ${l.product.name}`}
                      className="h-9 min-w-0 flex-1 rounded-lg border border-ink-900/15 px-2 text-sm"
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
          {errors.items && <p className="mt-2 text-sm text-red-700">{errors.items[0]}</p>}

          <fieldset className="mt-4">
            <legend className="mb-2 text-sm font-medium text-ink-800">Tipo de pedido</legend>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-ink-900/5 p-1">
              {Object.values(OrderType).map((t) => (
                <label
                  key={t}
                  className={cn(
                    "cursor-pointer rounded-md py-2 text-center text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-brand-600",
                    type === t ? "bg-white shadow-xs" : "text-ink-700",
                  )}
                >
                  <input
                    type="radio"
                    name="type"
                    value={t}
                    checked={type === t}
                    onChange={() => setType(t)}
                    className="sr-only"
                  />
                  {ORDER_TYPE_LABEL[t]}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-4 grid grid-cols-2 gap-3">
            {type === "DINE_IN" && (
              tables.length > 0 ? (
                <SelectField
                  label="Mesa"
                  name="tableId"
                  placeholder="Selecciona la mesa"
                  defaultValue={initialTableId ?? ""}
                  options={tables.map((t) => ({
                    value: t.id,
                    label: `Mesa ${t.number}${t.zone ? ` · ${t.zone}` : ""} · ${TABLE_STATUS_LABEL[t.status]}`,
                  }))}
                  hint="Si la mesa está ocupada, el pedido se suma a su cuenta."
                  error={errors.tableId}
                  className="col-span-2"
                />
              ) : (
                <p className="col-span-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  No hay mesas configuradas.{" "}
                  <Link href="/mesas" className="font-medium underline">
                    Ve a Mesas
                  </Link>{" "}
                  para crearlas.
                </p>
              )
            )}
            {type !== "DINE_IN" && (
              <>
                <TextField label="Cliente" name="customerName" autoComplete="off" error={errors.customerName} />
                <TextField label="Teléfono" name="customerPhone" type="tel" error={errors.customerPhone} />
              </>
            )}
            {type === "DELIVERY" && (
              <>
                <TextField label="Dirección" name="address" error={errors.address} className="col-span-2" />
                <TextField
                  label="Valor domicilio"
                  name="deliveryFee"
                  inputMode="numeric"
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(e.target.value.replace(/\D/g, ""))}
                  error={errors.deliveryFee}
                  className="col-span-2"
                />
              </>
            )}
          </div>

          <fieldset className="mt-4">
            <legend className="mb-2 text-sm font-medium text-ink-800">Medio de pago</legend>
            <div className="grid grid-cols-3 gap-2">
              {Object.values(PaymentMethod).map((m, i) => (
                <label
                  key={m}
                  className="flex cursor-pointer items-center justify-center rounded-lg border border-ink-900/15 py-2 text-sm font-medium has-checked:border-brand-600 has-checked:bg-brand-50 has-checked:text-brand-700 has-focus-visible:outline-2 has-focus-visible:outline-brand-600"
                >
                  <input type="radio" name="paymentMethod" value={m} defaultChecked={i === 0} className="sr-only" />
                  {PAYMENT_LABEL[m]}
                </label>
              ))}
            </div>
          </fieldset>

          <TextAreaField label="Notas del pedido" name="notes" rows={2} className="mt-4" error={errors.notes} />

          <dl className="mt-4 space-y-1 border-t border-ink-900/10 pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-700">Subtotal</dt>
              <dd className="tabular-nums">{formatCOP(totals.subtotal)}</dd>
            </div>
            {type === "DELIVERY" && (
              <div className="flex justify-between">
                <dt className="text-ink-700">Domicilio</dt>
                <dd className="tabular-nums">{formatCOP(totals.deliveryFee)}</dd>
              </div>
            )}
            <div className="flex justify-between text-lg font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatCOP(totals.total)}</dd>
            </div>
          </dl>

          <input type="hidden" name="items" value={itemsJson} />
          <div className="mt-4 space-y-3">
            {state.ok === false && <FormMessage state={state} />}
            <SubmitButton
              pending={pending}
              size="lg"
              className="w-full"
              disabled={cart.length === 0 || pending}
              pendingText="Creando pedido…"
            >
              Crear pedido · {formatCOP(totals.total)}
            </SubmitButton>
          </div>
        </Card>
      </form>

      {/* Atajo móvil al resumen del pedido */}
      {cart.length > 0 && !formVisible && (
        <a
          href="#pedido"
          className="fixed inset-x-4 bottom-20 z-10 flex h-12 items-center justify-between rounded-xl bg-ink-900 px-4 text-sm font-medium text-white shadow-lg lg:hidden"
        >
          <span>Ver pedido ({itemCount})</span>
          <span className="tabular-nums">{formatCOP(totals.total)}</span>
        </a>
      )}
    </div>
  );
}
