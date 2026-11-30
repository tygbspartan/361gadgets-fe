"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, X, Rocket, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToastHelpers } from "@/components/ui/ToastStack";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { ROUTES } from "@/constants/routes";
import {
  BOOST_DAYS,
  useApproveBoostMutation,
  useCancelBoostMutation,
  useGetBoostsQuery,
  useRejectBoostMutation,
  useRequestBoostMutation,
  type BoostStatus,
} from "@/lib/redux/features/offers/boostsApi";

/*
 * Boosts. Vendors ask to sponsor an offer for 7, 15 or 30 days (payment is
 * arranged with the store directly) and can withdraw a request until it's
 * reviewed. The superadmin approves or rejects requests here.
 */

const fmt = (d: string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

const STATUS_STYLE: Record<BoostStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  cancelled: "bg-muted text-muted-foreground",
};

/** Vendor: ask to boost one offer. */
export function BoostDialog({
  offer,
  onClose,
}: {
  offer: { id: number; productName: string; sponsoredUntil: string | null } | null;
  onClose: () => void;
}) {
  const { toastSuccess } = useToastHelpers();
  const [requestBoost, { isLoading }] = useRequestBoostMutation();
  const [days, setDays] = useState<number>(7);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (offer) {
      setDays(7);
      setNote("");
      setError("");
    }
  }, [offer]);

  const running = offer?.sponsoredUntil && new Date(offer.sponsoredUntil) > new Date();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offer) return;
    try {
      await requestBoost({ offerId: offer.id, days, note: note.trim() || undefined }).unwrap();
      toastSuccess("Boost requested", "The store will review it and contact you about payment.");
      onClose();
    } catch (err: any) {
      setError(err?.data?.message || "Couldn't send the request.");
    }
  };

  return (
    <Dialog open={!!offer} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Boost this offer</DialogTitle>
            <DialogDescription>{offer?.productName}</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            A boosted offer is labelled &ldquo;Sponsored&rdquo; and shown first on the product page while it&apos;s in
            stock. The store reviews each request and arranges payment with you.
            {running && ` This offer is already boosted until ${fmt(offer!.sponsoredUntil)}; a new boost starts after that.`}
          </p>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">How long?</legend>
            <div className="flex gap-2">
              {BOOST_DAYS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  aria-pressed={days === d}
                  className={`flex-1 rounded-md border px-3 py-2 text-sm font-medium ${days === d ? "border-primary bg-primary text-primary-foreground" : "hover:border-foreground"}`}
                >
                  {d} days
                </button>
              ))}
            </div>
          </fieldset>
          <div className="space-y-1.5">
            <Label htmlFor="boost-note">Note for the store (optional)</Label>
            <Input id="boost-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="e.g. Dashain sale" />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={isLoading}>{isLoading ? "Sending…" : "Request boost"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** List of boost requests: the vendor's own, or every vendor's for the superadmin. */
export default function BoostPanel({ superadmin }: { superadmin: boolean }) {
  const { toastSuccess, toastError } = useToastHelpers();
  const confirm = useConfirm();
  const [status, setStatus] = useState<BoostStatus | "">(superadmin ? "pending" : "");
  const [page, setPage] = useState(1);
  const { data, isLoading } = useGetBoostsQuery({ status, page });
  const [approve] = useApproveBoostMutation();
  const [reject] = useRejectBoostMutation();
  const [cancel] = useCancelBoostMutation();
  const [rejecting, setRejecting] = useState<number | null>(null);
  const [reason, setReason] = useState("");

  const boosts = data?.data.boosts ?? [];
  const pagination = data?.data.pagination;

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      toastSuccess(ok);
    } catch (err: any) {
      toastError(err?.data?.message || "Something went wrong");
    }
  };

  return (
    <Card>
      <CardHeader className="space-y-3">
        <CardTitle className="flex items-center gap-2">
          <Rocket className="h-5 w-5" /> {superadmin ? "Boost requests" : "My boosts"}
        </CardTitle>
        <div className="flex flex-wrap gap-2">
          {(["", "pending", "approved", "rejected", "cancelled"] as const).map((s) => (
            <Button
              key={s || "all"}
              size="sm"
              variant={status === s ? "default" : "outline"}
              onClick={() => {
                setStatus(s);
                setPage(1);
              }}
            >
              {s ? s[0].toUpperCase() + s.slice(1) : "All"}
            </Button>
          ))}
        </div>
        {!superadmin && (
          <p className="text-sm text-muted-foreground">Request a boost from the rocket button on any offer in My offers.</p>
        )}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="py-10 text-center text-muted-foreground">Loading…</p>
        ) : boosts.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">
            {status === "pending" ? "No requests waiting." : "No boost requests yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Product</th>
                  {superadmin && <th className="py-2 pr-3 font-medium">Vendor</th>}
                  <th className="py-2 pr-3 font-medium">Length</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Dates</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {boosts.map((b) => (
                  <tr key={b.id} className="border-b align-top last:border-0">
                    <td className="py-3 pr-3">
                      <Link href={`${ROUTES.PRODUCT}/${b.offer.product.slug}`} target="_blank" className="font-medium hover:underline">
                        {b.offer.product.name}
                      </Link>
                      {b.note && <div className="mt-0.5 text-xs text-muted-foreground">“{b.note}”</div>}
                    </td>
                    {superadmin && <td className="py-3 pr-3">{b.vendor.companyName ?? b.vendor.email}</td>}
                    <td className="py-3 pr-3">{b.days} days</td>
                    <td className="py-3 pr-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[b.status]}`}>{b.status}</span>
                    </td>
                    <td className="py-3 pr-3 text-xs text-muted-foreground">
                      {b.status === "approved" ? (
                        <>
                          {fmt(b.startsAt)} → {fmt(b.endsAt)}
                          {b.endsAt && new Date(b.endsAt) > new Date() && b.offer.sponsoredUntil ? (
                            <div className="text-green-700">Running</div>
                          ) : b.endsAt && new Date(b.endsAt) <= new Date() ? (
                            <div>Ended</div>
                          ) : (
                            <div>Stopped early</div>
                          )}
                        </>
                      ) : (
                        <>Requested {fmt(b.createdAt)}</>
                      )}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      {b.status === "pending" && superadmin && (
                        rejecting === b.id ? (
                          <div className="flex items-center justify-end gap-1">
                            <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional)" className="h-8 w-40" maxLength={300} />
                            <Button size="sm" variant="destructive" onClick={() => run(() => reject({ id: b.id, note: reason.trim() || undefined }).unwrap(), "Request rejected").then(() => setRejecting(null))}>
                              Reject
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setRejecting(null)}>Back</Button>
                          </div>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              onClick={async () => {
                                const ok = await confirm({
                                  title: "Approve boost",
                                  message: `Sponsor "${b.offer.product.name}" from ${b.vendor.companyName ?? b.vendor.email} for ${b.days} days? Make sure payment is settled first.`,
                                  confirmText: "Approve",
                                });
                                if (ok) await run(() => approve(b.id).unwrap(), "Boost approved");
                              }}
                            >
                              <Check className="mr-1 h-4 w-4" /> Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setReason("");
                                setRejecting(b.id);
                              }}
                            >
                              <X className="mr-1 h-4 w-4" /> Reject
                            </Button>
                          </>
                        )
                      )}
                      {b.status === "pending" && !superadmin && (
                        <Button size="sm" variant="ghost" onClick={() => run(() => cancel(b.id).unwrap(), "Request withdrawn")}>
                          <Undo2 className="mr-1 h-4 w-4" /> Withdraw
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pagination && pagination.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <span className="text-sm text-muted-foreground">Page {page} of {pagination.totalPages}</span>
            <Button variant="outline" size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
