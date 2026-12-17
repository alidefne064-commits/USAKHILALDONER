import { Check, Minus, Plus, X, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { formatDateTime } from "@/lib/format";
import { STATUS_FLOW, statusLabel } from "@/lib/order-status";
import type { Order, OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon,
  title,
  text,
  children,
}: {
  icon: LucideIcon;
  title: string;
  text?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed px-6 py-12 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Icon className="size-6" />
      </span>
      <h3 className="mt-4 text-base font-bold">{title}</h3>
      {text ? <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p> : null}
      {children ? <div className="mt-5">{children}</div> : null}
    </div>
  );
}

export function QuantityStepper({
  quantity,
  onChange,
  label,
  size = "md",
}: {
  quantity: number;
  onChange: (q: number) => void;
  label: string;
  size?: "sm" | "md";
}) {
  const btn = cn(
    "flex items-center justify-center rounded-full text-primary transition-colors hover:bg-primary-soft",
    size === "sm" ? "size-7" : "size-8",
  );
  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-background p-0.5">
      <button type="button" className={btn} onClick={() => onChange(quantity - 1)} aria-label={`${label} azalt`}>
        <Minus className="size-4" />
      </button>
      <span className="min-w-5 text-center text-sm font-bold tabular-nums" aria-live="polite">
        {quantity}
      </span>
      <button type="button" className={btn} onClick={() => onChange(quantity + 1)} aria-label={`${label} artır`}>
        <Plus className="size-4" />
      </button>
    </div>
  );
}

const statusTone: Record<OrderStatus, string> = {
  received: "bg-info-soft text-info",
  confirmed: "bg-info-soft text-info",
  preparing: "bg-warning-soft text-warning",
  on_the_way: "bg-warning-soft text-warning",
  completed: "bg-success-soft text-success",
  cancelled: "bg-muted text-muted-foreground",
};

export function StatusBadge({ order }: { order: Pick<Order, "status" | "fulfillment"> }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap",
        statusTone[order.status],
      )}
    >
      {statusLabel(order.status, order.fulfillment)}
    </span>
  );
}

export function OrderTimeline({ order }: { order: Order }) {
  const at = (s: OrderStatus) => order.statusHistory.find((h) => h.status === s)?.at;
  if (order.status === "cancelled") {
    const cancelled = at("cancelled");
    return (
      <div className="flex items-center gap-3 rounded-xl bg-muted p-4">
        <span className="flex size-9 items-center justify-center rounded-full bg-foreground text-background">
          <X className="size-5" />
        </span>
        <div>
          <p className="font-bold">Sipariş iptal edildi</p>
          {cancelled ? <p className="text-sm text-muted-foreground">{formatDateTime(cancelled)}</p> : null}
        </div>
      </div>
    );
  }
  const current = STATUS_FLOW.indexOf(order.status);
  return (
    <ol className="space-y-0">
      {STATUS_FLOW.map((s, i) => {
        const done = i <= current;
        const time = at(s);
        return (
          <li key={s} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
                  done ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground",
                  i === current && "ring-4 ring-primary/20",
                )}
              >
                {done ? <Check className="size-4" /> : i + 1}
              </span>
              {i < STATUS_FLOW.length - 1 ? (
                <span className={cn("my-1 h-6 w-0.5", i < current ? "bg-primary" : "bg-border")} />
              ) : null}
            </div>
            <div className="pt-1">
              <p className={cn("text-sm font-bold", !done && "text-muted-foreground")}>
                {statusLabel(s, order.fulfillment)}
              </p>
              {time ? <p className="text-xs text-muted-foreground">{formatDateTime(time)}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function DemoBadge({ children = "Demo" }: { children?: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md bg-warning-soft px-1.5 py-0.5 text-[11px] font-bold tracking-wide text-warning uppercase">
      {children}
    </span>
  );
}