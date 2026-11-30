"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, Plus, Edit, Trash2, Eye, EyeOff, Package, AlertCircle, Rocket, CircleStop } from "lucide-react";
import { useAppSelector } from "@/lib/redux/hooks";
import { isSuper } from "@/constants/roles";
import { ROUTES } from "@/constants/routes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToastHelpers } from "@/components/ui/ToastStack";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { useGetAdminProductsQuery } from "@/lib/redux/features/products/productsApi";
import {
  useDeleteOfferMutation,
  useGetOffersQuery,
  useUpdateOfferMutation,
  type ManagedOffer,
  type OfferStatusFilter,
} from "@/lib/redux/features/offers/offersApi";
import OfferFormDialog, { type OfferFormProduct, type OfferFormValues } from "@/components/admin/OfferFormDialog";
import { formatPrice } from "@/lib/utils";
import RequestCatalogButton from "@/components/admin/RequestCatalogButton";
import BoostPanel, { BoostDialog } from "@/components/admin/BoostPanel";
import { useStopBoostMutation } from "@/lib/redux/features/offers/boostsApi";

/*
 * Vendor offers. A vendor lists products from the catalogue with their own
 * price and stock ("Find products to sell"), and manages them here ("My
 * offers"). The superadmin sees every vendor's offers and can hide any.
 */

type Tab = "offers" | "catalogue" | "boosts";

const TAB_LABEL: Record<Tab, string> = {
  offers: "My offers",
  catalogue: "Find products to sell",
  boosts: "Boosts",
};

const STATUS_FILTERS: { value: OfferStatusFilter; label: string }[] = [
  { value: "", label: "All" },
  { value: "active", label: "Showing" },
  { value: "hidden", label: "Hidden" },
  { value: "low_stock", label: "Low stock" },
  { value: "out_of_stock", label: "Out of stock" },
  { value: "sponsored", label: "Boosted" },
];

export default function OffersPage() {
  const role = useAppSelector((s) => s.auth.user?.role);
  const superadmin = isSuper(role);
  const [tab, setTab] = useState<Tab>("offers");

  // Dialog state: which product, and which offer (edit) if any.
  const [dialogProduct, setDialogProduct] = useState<OfferFormProduct | null>(null);
  const [dialogOffer, setDialogOffer] = useState<OfferFormValues | null>(null);
  const openNew = (product: OfferFormProduct) => {
    setDialogOffer(null);
    setDialogProduct(product);
  };
  const openEdit = (offer: ManagedOffer) => {
    setDialogOffer(offer);
    setDialogProduct({ id: offer.product.id, name: offer.product.name, colors: offer.product.colors });
  };
  const [boostOffer, setBoostOffer] = useState<{ id: number; productName: string; sponsoredUntil: string | null } | null>(null);
  const tabs: Tab[] = superadmin ? ["offers", "boosts"] : ["offers", "catalogue", "boosts"];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{superadmin ? "Vendor offers" : "My offers"}</h1>
          <p className="text-muted-foreground">
            {superadmin
              ? "Every vendor's price and stock for the catalogue. Hide an offer to take it off the store."
              : "Your price and stock for each product you sell. Customers see the 5 best offers on each product page."}
          </p>
        </div>
        {(
          <div className="inline-flex rounded-lg border p-1" role="tablist">
            {tabs.map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {t === "offers" && superadmin ? "All offers" : TAB_LABEL[t]}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === "boosts" ? (
        <BoostPanel superadmin={superadmin} />
      ) : tab === "offers" || superadmin ? (
        <OfferList
          superadmin={superadmin}
          onEdit={openEdit}
          onFind={() => setTab("catalogue")}
          onBoost={(o) => setBoostOffer({ id: o.id, productName: o.product.name, sponsoredUntil: o.sponsoredUntil })}
        />
      ) : (
        <CatalogueList onSell={openNew} onShowMine={() => setTab("offers")} />
      )}

      <BoostDialog offer={boostOffer} onClose={() => setBoostOffer(null)} />

      <OfferFormDialog
        open={!!dialogProduct}
        onClose={() => setDialogProduct(null)}
        product={dialogProduct}
        offer={dialogOffer}
      />
    </div>
  );
}

function OfferList({
  superadmin,
  onEdit,
  onFind,
  onBoost,
}: {
  superadmin: boolean;
  onEdit: (o: ManagedOffer) => void;
  onFind: () => void;
  onBoost: (o: ManagedOffer) => void;
}) {
  const [stopBoost] = useStopBoostMutation();
  const { toastSuccess, toastError } = useToastHelpers();
  const confirm = useConfirm();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const [status, setStatus] = useState<OfferStatusFilter>("");
  const { data, isLoading, error } = useGetOffersQuery({ page, limit: 20, q: q || undefined, status });
  const [updateOffer] = useUpdateOfferMutation();
  const [deleteOffer] = useDeleteOfferMutation();

  const offers = data?.data.offers ?? [];
  const pagination = data?.data.pagination;

  const toggleActive = async (o: ManagedOffer) => {
    try {
      await updateOffer({ id: o.id, data: { isActive: !o.isActive } }).unwrap();
      toastSuccess(o.isActive ? "Offer hidden" : "Offer showing", o.product.name);
    } catch (err: any) {
      toastError(err?.data?.message || "Couldn't update the offer");
    }
  };

  const remove = async (o: ManagedOffer) => {
    const ok = await confirm({
      title: "Remove offer",
      message: `Stop selling "${o.product.name}"${superadmin ? ` for ${o.vendor.companyName ?? o.vendor.email}` : ""}? Past orders are kept.`,
      confirmText: "Remove",
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteOffer(o.id).unwrap();
      toastSuccess("Offer removed", o.product.name);
    } catch (err: any) {
      toastError(err?.data?.message || "Couldn't remove the offer");
    }
  };

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>{pagination ? `${pagination.total} offer${pagination.total === 1 ? "" : "s"}` : "Offers"}</CardTitle>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setQ(qInput);
              setPage(1);
            }}
            className="flex gap-2"
          >
            <Input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Search products" className="w-56" />
            <Button type="submit" variant="outline" size="icon" aria-label="Search">
              <Search className="h-4 w-4" />
            </Button>
          </form>
        </div>
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <Button
              key={f.value || "all"}
              size="sm"
              variant={status === f.value ? "default" : "outline"}
              onClick={() => {
                setStatus(f.value);
                setPage(1);
              }}
            >
              {f.label}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="py-10 text-center text-muted-foreground">Loading offers…</p>
        ) : error ? (
          <p className="flex items-center justify-center gap-2 py-10 text-destructive">
            <AlertCircle className="h-4 w-4" /> Couldn&apos;t load offers.
          </p>
        ) : offers.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <Package className="h-10 w-10 text-muted-foreground" />
            <p className="text-muted-foreground">
              {superadmin ? "No offers match." : "You aren't selling anything yet."}
            </p>
            {!superadmin && (
              <Button onClick={onFind}>
                <Plus className="mr-2 h-4 w-4" /> Find products to sell
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Product</th>
                  {superadmin && <th className="py-2 pr-3 font-medium">Vendor</th>}
                  <th className="py-2 pr-3 font-medium">Price</th>
                  <th className="py-2 pr-3 font-medium">Stock</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {offers.map((o) => {
                  const img = o.product.images[0]?.imageUrl;
                  const oos = o.stockQuantity <= 0;
                  const low = !oos && o.stockQuantity <= o.lowStockThreshold;
                  return (
                    <tr key={o.id} className="border-b last:border-0">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-3">
                          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-muted">
                            {img && <Image src={img} alt="" fill className="object-cover" sizes="40px" />}
                          </div>
                          <div className="min-w-0">
                            <Link href={`${ROUTES.PRODUCT}/${o.product.slug}`} target="_blank" className="font-medium hover:underline">
                              {o.product.name}
                            </Link>
                            <div className="text-xs text-muted-foreground">
                              {o.product._count.offers} seller{o.product._count.offers === 1 ? "" : "s"}
                              {!o.product.isActive && " · product hidden by the store"}
                            </div>
                          </div>
                        </div>
                      </td>
                      {superadmin && (
                        <td className="py-3 pr-3">
                          {o.vendor.companyName ?? o.vendor.email}
                          {o.vendor.isAuthorized && <span className="ml-1 text-xs text-green-700">✓</span>}
                        </td>
                      )}
                      <td className="py-3 pr-3 whitespace-nowrap">
                        {formatPrice(Number(o.price))}
                        {o.originalPrice != null && (
                          <span className="ml-1 text-xs text-muted-foreground line-through">{formatPrice(Number(o.originalPrice))}</span>
                        )}
                      </td>
                      <td className={`py-3 pr-3 ${oos ? "text-destructive" : low ? "text-amber-600" : ""}`}>
                        {o.stockQuantity}
                        {o.colorStocks.length > 0 && <span className="text-xs text-muted-foreground"> ({o.colorStocks.length} colours)</span>}
                      </td>
                      <td className="py-3 pr-3">
                        {o.isActive ? (
                          <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-800">Showing</span>
                        ) : (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">Hidden</span>
                        )}
                        {o.sponsoredUntil && new Date(o.sponsoredUntil) > new Date() && (
                          <span
                            className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800"
                            title={`Sponsored until ${new Date(o.sponsoredUntil).toLocaleDateString()}`}
                          >
                            Sponsored
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <Button variant="ghost" size="icon" onClick={() => onEdit(o)} aria-label="Edit offer">
                          <Edit className="h-4 w-4" />
                        </Button>
                        {!superadmin && o.isActive && (
                          <Button variant="ghost" size="icon" onClick={() => onBoost(o)} aria-label="Boost offer" title="Request a boost">
                            <Rocket className="h-4 w-4" />
                          </Button>
                        )}
                        {superadmin && o.sponsoredUntil && new Date(o.sponsoredUntil) > new Date() && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Stop boost"
                            title="Stop this boost now"
                            onClick={async () => {
                              const ok = await confirm({
                                title: "Stop boost",
                                message: `End the boost on "${o.product.name}" now? It's sponsored until ${new Date(o.sponsoredUntil!).toLocaleDateString()}.`,
                                confirmText: "Stop boost",
                                destructive: true,
                              });
                              if (!ok) return;
                              try {
                                await stopBoost(o.id).unwrap();
                                toastSuccess("Boost stopped", o.product.name);
                              } catch (err: any) {
                                toastError(err?.data?.message || "Couldn't stop the boost");
                              }
                            }}
                          >
                            <CircleStop className="h-4 w-4 text-amber-600" />
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" onClick={() => toggleActive(o)} aria-label={o.isActive ? "Hide offer" : "Show offer"}>
                          {o.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => remove(o)} aria-label="Remove offer">
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {pagination && pagination.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {pagination.totalPages}
            </span>
            <Button variant="outline" size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CatalogueList({ onSell, onShowMine }: { onSell: (p: OfferFormProduct) => void; onShowMine: () => void }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [input, setInput] = useState("");
  const { data, isLoading } = useGetAdminProductsQuery({ page, limit: 20, search: search || undefined });
  const products = data?.data.data ?? [];
  const pagination = data?.data.pagination;

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Catalogue</CardTitle>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSearch(input);
              setPage(1);
            }}
            className="flex gap-2"
          >
            <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search by name or SKU" className="w-56" />
            <Button type="submit" variant="outline" size="icon" aria-label="Search">
              <Search className="h-4 w-4" />
            </Button>
          </form>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            Can&apos;t find a product? Request it and the store will add it to the catalogue.
          </p>
          <RequestCatalogButton type="product" />
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="py-10 text-center text-muted-foreground">Loading catalogue…</p>
        ) : products.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">No products match.</p>
        ) : (
          <ul className="divide-y">
            {products.map((p) => {
              const img = p.images?.find((i) => i.isPrimary)?.imageUrl ?? p.images?.[0]?.imageUrl;
              return (
                <li key={p.id} className="flex items-center gap-3 py-3">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded bg-muted">
                    {img && <Image src={img} alt="" fill className="object-cover" sizes="48px" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {[p.brand?.name, p.category?.name].filter(Boolean).join(" · ")}
                      {" · "}
                      {p.offerCount ? `${p.offerCount} seller${p.offerCount === 1 ? "" : "s"}, from ${formatPrice(Number(p.price))}` : "No sellers yet"}
                    </div>
                  </div>
                  {p.myOffer ? (
                    <Button variant="outline" size="sm" onClick={onShowMine}>
                      You sell this
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() =>
                        onSell({ id: p.id, name: p.name, colors: (p.colors ?? []).map((c) => ({ id: c.id, name: c.name, hexCode: c.hexCode })) })
                      }
                    >
                      <Plus className="mr-1 h-4 w-4" /> Sell this
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {pagination && pagination.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((x) => x - 1)}>
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {pagination.totalPages}
            </span>
            <Button variant="outline" size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage((x) => x + 1)}>
              Next
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
