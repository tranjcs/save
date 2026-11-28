"use client";

import { CameraIcon, CheckIcon, LockIcon, ReceiptTextIcon, ScanLineIcon, SparklesIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Ready } from "@/components/app/ready";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldHint, Input, Label, NativeSelect } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { getRetailer, RETAILERS } from "@/data/retailers";
import { SAMPLE_RECEIPTS } from "@/data/seed";
import { calendarDaysBetween, formatDate } from "@/lib/domain/dates";
import { windowEndsOn } from "@/lib/domain/evaluate";
import { CATEGORY_LABEL, IDENTIFIER_LABEL } from "@/lib/domain/labels";
import { parseMoney } from "@/lib/domain/money";
import type { Category, Channel, ProductIdentifiers } from "@/lib/domain/types";
import { daysAgoISO, todayISO, useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { MobilePageHeader } from "../shells/mobile-shell";
import { PageHeader } from "../shells/desktop-shell";

type Mode = "scan" | "manual";
type IdKey = Exclude<keyof ProductIdentifiers, "gtin">;

interface FormState {
  retailerId: string;
  productName: string;
  category: Category;
  identifierKey: IdKey;
  identifier: string;
  purchasedOn: string;
  price: string;
  quantity: string;
  orderNumber: string;
  channel: Channel;
}

const ID_KEYS: IdKey[] = ["sku", "upc", "asin", "retailerProductId"];

function blank(today: string): FormState {
  return {
    retailerId: "",
    productName: "",
    category: "other",
    identifierKey: "sku",
    identifier: "",
    purchasedOn: today,
    price: "",
    quantity: "1",
    orderNumber: "",
    channel: "online",
  };
}

export function AddPurchaseScreen({ variant }: { variant: "mobile" | "wide" }) {
  return variant === "mobile" ? (
    <>
      <MobilePageHeader title="Add a purchase" back />
      <Ready>
        <AddPurchase variant="mobile" />
      </Ready>
    </>
  ) : (
    <div className="mx-auto max-w-5xl space-y-6 p-6 lg:p-8">
      <PageHeader title="Add a purchase" subtitle="We'll watch the price and tell you if you can get money back." />
      <Ready>
        <AddPurchase variant="wide" />
      </Ready>
    </div>
  );
}

function AddPurchase({ variant }: { variant: "mobile" | "wide" }) {
  const router = useRouter();
  const offset = useAppStore((s) => s.clockOffsetDays);
  const today = todayISO(offset);
  const [mode, setMode] = useState<Mode>("scan");
  const [scan, setScan] = useState<"choose" | "reading" | "review">("choose");
  const [fileName, setFileName] = useState<string>();
  const [form, setForm] = useState<FormState>(() => blank(today));
  const [extracted, setExtracted] = useState(false);
  const [touched, setTouched] = useState(false);
  const sampleIndex = useRef(0);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const readReceipt = (name?: string) => {
    setFileName(name);
    setScan("reading");
    window.setTimeout(() => {
      const r = SAMPLE_RECEIPTS[sampleIndex.current++ % SAMPLE_RECEIPTS.length];
      setForm({
        retailerId: r.retailerId,
        productName: r.productName,
        category: r.category,
        identifierKey: r.identifierKey,
        identifier: r.identifier,
        purchasedOn: daysAgoISO(offset, r.daysAgo),
        price: r.price,
        quantity: "1",
        orderNumber: r.orderNumber,
        channel: r.channel,
      });
      setExtracted(true);
      setScan("review");
    }, 1400);
  };

  const price = parseMoney(form.price);
  const quantity = Number.parseInt(form.quantity, 10);
  const errors = {
    retailerId: !form.retailerId ? "Choose a store" : undefined,
    productName: form.productName.trim().length < 2 ? "Enter the product name" : undefined,
    price: !(price > 0) ? "Enter the price you paid" : undefined,
    purchasedOn: !form.purchasedOn
      ? "Enter the purchase date"
      : form.purchasedOn > today
        ? "Purchase date can't be in the future"
        : undefined,
    quantity: !(quantity >= 1 && quantity <= 99) ? "1–99" : undefined,
  };
  const valid = Object.values(errors).every((e) => !e);

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    setTouched(true);
    if (!valid) return;
    const id = useAppStore.getState().addPurchase({
      retailerId: form.retailerId,
      productName: form.productName,
      category: form.category,
      identifierKey: form.identifier.trim() ? form.identifierKey : undefined,
      identifier: form.identifier,
      purchasedOn: form.purchasedOn,
      unitPrice: price,
      quantity,
      orderNumber: form.orderNumber,
      channel: form.channel,
      source: mode === "scan" ? "receipt" : "manual",
    });
    toast.success("We're watching it now", { description: "We'll tell you if the price drops." });
    setForm(blank(today));
    setScan("choose");
    setExtracted(false);
    setTouched(false);
    router.push(`/purchases/${id}`);
  };

  const showForm = mode === "manual" || scan === "review";
  const wide = variant === "wide";

  const modeSwitch = (
    <Segmented
      className={cn("flex", !wide && "w-full [&>button]:flex-1 [&>button]:justify-center")}
      value={mode}
      onChange={(m) => {
        setMode(m);
        setTouched(false);
        if (m === "manual" && scan !== "review") setExtracted(false);
      }}
      options={[
        { value: "scan", label: "Scan a receipt" },
        { value: "manual", label: "Enter manually" },
      ]}
    />
  );

  const scanPanel = (
    <ScanPanel
      state={scan}
      fileName={fileName}
      onFile={(name) => readReceipt(name)}
      onSample={() => readReceipt()}
      onRescan={() => {
        setScan("choose");
        setExtracted(false);
        setForm(blank(today));
      }}
    />
  );

  const formFields = showForm && (
    <form id="add-purchase" onSubmit={submit} noValidate className="space-y-4">
      {extracted && mode === "scan" && (
        <div className="flex items-start gap-2 rounded-xl bg-primary-soft p-3 text-[13px] text-primary-strong">
          <SparklesIcon className="mt-0.5 size-4 shrink-0" />
          <p>We read these details from the receipt. Check them before we start watching.</p>
        </div>
      )}
      <Field label="Store" error={touched ? errors.retailerId : undefined} extracted={extracted}>
        {(id) => (
          <NativeSelect id={id} value={form.retailerId} onChange={(e) => set("retailerId", e.target.value)} aria-invalid={touched && !!errors.retailerId}>
            <option value="" disabled>
              Choose a store
            </option>
            {RETAILERS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>
      <Field label="Product" error={touched ? errors.productName : undefined} extracted={extracted}>
        {(id) => (
          <Input
            id={id}
            value={form.productName}
            onChange={(e) => set("productName", e.target.value)}
            placeholder="e.g. Lumen 55″ 4K TV"
            autoComplete="off"
            aria-invalid={touched && !!errors.productName}
          />
        )}
      </Field>
      <div className="grid grid-cols-[1fr_1.4fr] gap-3">
        <Field label="Code type">
          {(id) => (
            <NativeSelect id={id} value={form.identifierKey} onChange={(e) => set("identifierKey", e.target.value as IdKey)}>
              {ID_KEYS.map((k) => (
                <option key={k} value={k}>
                  {IDENTIFIER_LABEL[k]}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field label="Product code" extracted={extracted}>
          {(id) => (
            <Input id={id} value={form.identifier} onChange={(e) => set("identifier", e.target.value)} placeholder="From the receipt or box" autoComplete="off" />
          )}
        </Field>
      </div>
      <FieldHint className="-mt-2">Optional. A product code lets us confirm exact matches. Without one, we&apos;ll ask you to confirm before claiming.</FieldHint>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Price paid" error={touched ? errors.price : undefined} extracted={extracted}>
          {(id) => (
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">$</span>
              <Input
                id={id}
                inputMode="decimal"
                value={form.price}
                onChange={(e) => set("price", e.target.value)}
                placeholder="0.00"
                className="pl-7 tabular"
                aria-invalid={touched && !!errors.price}
              />
            </div>
          )}
        </Field>
        <Field label="Quantity" error={touched ? errors.quantity : undefined}>
          {(id) => (
            <Input id={id} inputMode="numeric" value={form.quantity} onChange={(e) => set("quantity", e.target.value.replace(/\D/g, ""))} className="tabular" />
          )}
        </Field>
      </div>
      <Field label="Purchase date" error={touched ? errors.purchasedOn : undefined} extracted={extracted}>
        {(id) => (
          <Input id={id} type="date" value={form.purchasedOn} max={today} onChange={(e) => set("purchasedOn", e.target.value)} aria-invalid={touched && !!errors.purchasedOn} />
        )}
      </Field>
      <WindowHint retailerId={form.retailerId} purchasedOn={form.purchasedOn} today={today} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Bought" extracted={extracted}>
          {(id) => (
            <NativeSelect id={id} value={form.channel} onChange={(e) => set("channel", e.target.value as Channel)}>
              <option value="online">Online</option>
              <option value="in_store">In store</option>
            </NativeSelect>
          )}
        </Field>
        <Field label="Category">
          {(id) => (
            <NativeSelect id={id} value={form.category} onChange={(e) => set("category", e.target.value as Category)}>
              {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABEL[c]}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
      </div>
      <Field label="Order or receipt number (optional)" extracted={extracted}>
        {(id) => <Input id={id} value={form.orderNumber} onChange={(e) => set("orderNumber", e.target.value)} autoComplete="off" />}
      </Field>
      {wide && (
        <div className="flex justify-end pt-2">
          <Button type="submit" size="lg">
            <CheckIcon /> Start watching
          </Button>
        </div>
      )}
    </form>
  );

  const privacy = (
    <p className="flex gap-2 text-xs leading-relaxed text-muted-foreground">
      <LockIcon className="mt-0.5 size-3.5 shrink-0" />
      We keep only the store, product, date, price and order number, saved in this browser. No account, no payment
      details, nothing sent anywhere.
    </p>
  );

  if (wide) {
    return (
      <div className="@container">
        <div className="grid gap-6 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <div className="space-y-4">
            {modeSwitch}
            {mode === "scan" ? scanPanel : <ManualIntro />}
            {privacy}
          </div>
          <Card className="p-6">
            {formFields || (
              <div className="grid h-full min-h-64 place-items-center text-center text-sm text-muted-foreground">
                <div>
                  <ReceiptTextIcon className="mx-auto mb-3 size-8 opacity-40" />
                  Scan a receipt and the details will appear here for you to check.
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-4 px-4", showForm ? "pb-28" : "pb-8")}>
      {modeSwitch}
      {mode === "scan" && scanPanel}
      {formFields}
      {privacy}
      {showForm && (
        <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[520px] border-t border-border bg-card/95 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur">
          <Button type="submit" form="add-purchase" size="lg" className="w-full">
            <CheckIcon /> Start watching
          </Button>
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  error,
  extracted,
  children,
}: {
  label: string;
  error?: string;
  extracted?: boolean;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {extracted && (
          <Badge variant="success" className="px-1.5 py-0 text-[10px]">
            From receipt
          </Badge>
        )}
      </div>
      {children(id)}
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}

function WindowHint({ retailerId, purchasedOn, today }: { retailerId: string; purchasedOn: string; today: string }) {
  if (!retailerId || !purchasedOn || purchasedOn > today) return null;
  const retailer = getRetailer(retailerId);
  const ends = windowEndsOn(purchasedOn, retailer.policy.windowDays);
  const left = calendarDaysBetween(today, ends);
  return (
    <p className={cn("-mt-2 text-xs", left < 0 ? "text-warning" : "text-muted-foreground")}>
      {left < 0
        ? `${retailer.shortName}'s ${retailer.policy.windowDays}-day window closed ${formatDate(ends)}. We'll save it, but there's nothing to claim.`
        : `${retailer.shortName} adjusts prices for ${retailer.policy.windowDays} days. We'll watch until ${formatDate(ends)}.`}
    </p>
  );
}

function ScanPanel({
  state,
  fileName,
  onFile,
  onSample,
  onRescan,
}: {
  state: "choose" | "reading" | "review";
  fileName?: string;
  onFile: (name: string) => void;
  onSample: () => void;
  onRescan: () => void;
}) {
  const inputId = useId();
  if (state === "reading") {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 text-center" aria-live="polite">
        <div className="relative mx-auto h-28 w-20 rounded-md border-2 border-border bg-subtle">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="mx-2 mt-3 h-1.5 rounded bg-muted" style={{ width: `${60 - i * 7}%` }} />
          ))}
          <ScanLineIcon className="absolute inset-x-0 -top-1 mx-auto size-6 animate-[scan_1.4s_ease-in-out_infinite] text-primary" />
        </div>
        <p className="mt-4 text-sm font-semibold">Reading receipt…</p>
        <p className="text-xs text-muted-foreground">{fileName ?? "Sample receipt"}</p>
      </div>
    );
  }
  if (state === "review") {
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 place-items-center rounded-full bg-primary-soft text-primary-strong">
            <CheckIcon className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">Receipt read</p>
            <p className="truncate text-xs text-muted-foreground">{fileName ?? "Sample receipt"}</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={onRescan}>
          Scan another
        </Button>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border-2 border-dashed border-border bg-card p-6 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary-soft text-primary-strong">
        <ReceiptTextIcon className="size-7" />
      </span>
      <p className="mt-3 text-base font-semibold">Snap or upload a receipt</p>
      <p className="mx-auto mt-1 max-w-xs text-xs text-muted-foreground">
        We pull out the store, product, date and price. You check them before we start watching.
      </p>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Button asChild size="lg">
          <label htmlFor={inputId} className="cursor-pointer">
            <CameraIcon /> Choose photo
          </label>
        </Button>
        <Button size="lg" variant="outline" onClick={onSample}>
          <SparklesIcon /> Try a sample receipt
        </Button>
      </div>
      <input
        id={inputId}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) onFile(f.name);
        }}
      />
      <p className="mt-4 text-[11px] text-muted-foreground">
        Demo: your photo stays on this device and isn&apos;t read. We fill in a sample receipt so you can try the flow.
      </p>
    </div>
  );
}

function ManualIntro() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <p className="text-sm font-semibold">What we need</p>
      <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
        {["Where you bought it", "What you bought (a product code helps)", "When, and what you paid"].map((t) => (
          <li key={t} className="flex gap-2">
            <CheckIcon className="mt-0.5 size-4 shrink-0 text-primary" />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}
