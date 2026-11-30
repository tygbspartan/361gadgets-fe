"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateOfferMutation, useUpdateOfferMutation, type OfferInput } from "@/lib/redux/features/offers/offersApi";
import { useToastHelpers } from "@/components/ui/ToastStack";

/*
 * Add or edit a vendor's offer for one product: price, "was" price, stock
 * (one number, or per colour when the product has colours) and terms.
 */

export interface OfferFormProduct {
  id: number;
  name: string;
  colors: { id: number; name: string; hexCode: string | null }[];
}

export interface OfferFormValues {
  id?: number;
  price?: number | string;
  originalPrice?: number | string | null;
  stockQuantity?: number;
  lowStockThreshold?: number;
  colorStocks?: { colorId: number; stockQuantity: number }[];
  sku?: string | null;
  deliveryNote?: string | null;
  warrantyNote?: string | null;
  isActive?: boolean;
}

interface Props {
  open: boolean;
  onClose: () => void;
  product: OfferFormProduct | null;
  /** Existing offer to edit; omit to add a new one. */
  offer?: OfferFormValues | null;
}

const str = (v: unknown) => (v == null ? "" : String(v));

export default function OfferFormDialog({ open, onClose, product, offer }: Props) {
  const { toastSuccess, toastError } = useToastHelpers();
  const [createOffer, { isLoading: creating }] = useCreateOfferMutation();
  const [updateOffer, { isLoading: updating }] = useUpdateOfferMutation();
  const editing = !!offer?.id;
  const colors = product?.colors ?? [];

  const [price, setPrice] = useState("");
  const [was, setWas] = useState("");
  const [stock, setStock] = useState("");
  const [colorStock, setColorStock] = useState<Record<number, string>>({});
  const [lowStock, setLowStock] = useState("5");
  const [sku, setSku] = useState("");
  const [delivery, setDelivery] = useState("");
  const [warranty, setWarranty] = useState("");
  const [active, setActive] = useState(true);
  const [error, setError] = useState("");

  // Load the offer (or blanks) each time the dialog opens.
  useEffect(() => {
    if (!open) return;
    setPrice(str(offer?.price));
    setWas(str(offer?.originalPrice));
    setStock(str(offer?.stockQuantity ?? ""));
    setColorStock(Object.fromEntries((offer?.colorStocks ?? []).map((c) => [c.colorId, String(c.stockQuantity)])));
    setLowStock(str(offer?.lowStockThreshold ?? 5));
    setSku(str(offer?.sku));
    setDelivery(str(offer?.deliveryNote));
    setWarranty(str(offer?.warrantyNote));
    setActive(offer?.isActive ?? true);
    setError("");
  }, [open, offer]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    const p = parseFloat(price);
    const w = was.trim() ? parseFloat(was) : null;
    if (!(p > 0)) return setError("Enter a price above 0.");
    if (w != null && !(w > p)) return setError('The "was" price must be higher than the price, or leave it empty.');

    const data: OfferInput = {
      price: p,
      originalPrice: w,
      lowStockThreshold: parseInt(lowStock) || 0,
      sku: sku.trim() || null,
      deliveryNote: delivery.trim() || null,
      warrantyNote: warranty.trim() || null,
      isActive: active,
      ...(colors.length
        ? { colorStocks: colors.map((c) => ({ colorId: c.id, stockQuantity: Math.max(0, parseInt(colorStock[c.id] ?? "0") || 0) })) }
        : { stockQuantity: Math.max(0, parseInt(stock) || 0) }),
    };

    try {
      if (editing) await updateOffer({ id: offer!.id!, data }).unwrap();
      else await createOffer({ ...data, productId: product.id }).unwrap();
      toastSuccess(editing ? "Offer updated" : "Offer added", product.name);
      onClose();
    } catch (err: any) {
      setError(err?.data?.message || "Couldn't save the offer. Please try again.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit your offer" : "Sell this product"}</DialogTitle>
            <DialogDescription>{product?.name}</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="offer-price">Price (Rs) *</Label>
              <Input id="offer-price" type="number" min="1" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="offer-was">&ldquo;Was&rdquo; price (Rs)</Label>
              <Input id="offer-was" type="number" min="1" step="0.01" value={was} onChange={(e) => setWas(e.target.value)} placeholder="Optional" />
            </div>
          </div>

          {colors.length ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Stock per colour</legend>
              <div className="grid grid-cols-2 gap-2">
                {colors.map((c) => (
                  <label key={c.id} className="flex items-center gap-2 rounded-md border p-2 text-sm">
                    <span className="h-4 w-4 shrink-0 rounded-full border" style={{ backgroundColor: c.hexCode || "#e5e7eb" }} />
                    <span className="min-w-0 flex-1 truncate">{c.name}</span>
                    <Input
                      type="number"
                      min="0"
                      className="h-8 w-20"
                      value={colorStock[c.id] ?? ""}
                      placeholder="0"
                      onChange={(e) => setColorStock((s) => ({ ...s, [c.id]: e.target.value }))}
                      aria-label={`Stock for ${c.name}`}
                    />
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="offer-stock">Stock *</Label>
              <Input id="offer-stock" type="number" min="0" value={stock} onChange={(e) => setStock(e.target.value)} placeholder="0" />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="offer-low">Low stock warning at</Label>
              <Input id="offer-low" type="number" min="0" value={lowStock} onChange={(e) => setLowStock(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="offer-sku">Your SKU</Label>
              <Input id="offer-sku" value={sku} onChange={(e) => setSku(e.target.value)} placeholder="Optional" maxLength={80} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="offer-delivery">Delivery note</Label>
            <Input id="offer-delivery" value={delivery} onChange={(e) => setDelivery(e.target.value)} placeholder="e.g. Kathmandu same day, outside valley 2–4 days" maxLength={160} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="offer-warranty">Warranty note</Label>
            <Input id="offer-warranty" value={warranty} onChange={(e) => setWarranty(e.target.value)} placeholder="e.g. 1 year official warranty" maxLength={160} />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-4 w-4" />
            Show this offer in the store
          </label>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={creating || updating}>
              {creating || updating ? "Saving…" : editing ? "Save offer" : "Add offer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
