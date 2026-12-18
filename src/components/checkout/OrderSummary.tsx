"use client";

import Image from "next/image";
import { CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { CartItem } from "@/types/cart.types";
import ColorTag from "@/components/ui/ColorTag";
import { Input } from "@/components/ui/input";
import { rs } from "@/lib/utils";

const fmt = (price: number) =>
  `Rs. ${Math.round(price).toLocaleString("en-NP")}`;

interface AppliedDiscount {
  code: string;
  name: string;
  type: "percentage" | "fixed";
  value: number;
  discountAmount: number;
  eligibleSubtotal?: number;
}

interface Props {
  checkoutItems: CartItem[];
  isGuest?: boolean;
  subtotal: number;
  shippingCost: number;
  discountAmount: number;
  total: number;
  appliedDiscount: AppliedDiscount | null;
  discountCode: string;
  discountError: string;
  isValidatingDiscount: boolean;
  // Seconds left before Apply can be used again (0 = no cooldown).
  applyCooldown: number;
  isCheckingOut: boolean;
  // A cart change is still saving, so items and totals are about to change.
  isUpdating?: boolean;
  onDiscountCodeChange: (val: string) => void;
  onApplyDiscount: () => void;
  onRemoveDiscount: () => void;
  onCheckout: () => void;
}

export default function OrderSummary({
  checkoutItems,
  isGuest = false,
  subtotal,
  shippingCost,
  discountAmount,
  total,
  appliedDiscount,
  discountCode,
  discountError,
  isValidatingDiscount,
  applyCooldown,
  isCheckingOut,
  isUpdating = false,
  onDiscountCodeChange,
  onApplyDiscount,
  onRemoveDiscount,
  onCheckout,
}: Props) {
  return (
    <div className="border border-line rounded-lg p-6 flex flex-col gap-5" aria-busy={isUpdating}>
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-montserrat font-semibold text-[18px] lg:text-[20px] leading-none text-ink">
          Order Summary
        </h2>
        {isUpdating && (
          <span role="status" className="flex items-center gap-1.5 font-inter text-[11px] lg:text-[13px] leading-none text-ink-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Updating…
          </span>
        )}
      </div>

      {/* Items */}
      <div className={`flex flex-col transition-opacity duration-200 ${isUpdating ? "opacity-40" : ""}`}>
        {checkoutItems.map((item) => {
          const product = item.product;
          if (!product) return null;

          const primaryImg = product.images?.find((img) => img.isPrimary);
          const imageUrl = primaryImg?.imageUrl ?? product.images?.[0]?.imageUrl;
          const price =
            typeof product.price === "string"
              ? parseFloat(product.price as unknown as string)
              : product.price;
          const itemTotal = price * item.quantity;

          return (
            <div
              key={item.id}
              className="flex items-start gap-3.75 lg:gap-6 py-2.5 lg:py-4 border-b border-line-2"
            >
              {/* Image + quantity bubble */}
              <div className="relative shrink-0 w-17.5 h-17.5 lg:w-30 lg:h-30">
                <div className="relative w-full h-full border border-line overflow-hidden bg-photo">
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt={product.name}
                      fill
                      sizes="(min-width: 1024px) 120px, 70px"
                      className="object-contain"
                    />
                  ) : (
                    <div className="w-full h-full bg-gray-100" />
                  )}
                </div>
                {/* Quantity bubble */}
                <div className="absolute top-0 right-0 translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-primary flex items-center justify-center z-10">
                  <span className="font-inter font-normal text-[15px] leading-none text-primary-foreground">
                    {item.quantity}
                  </span>
                </div>
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0 flex flex-col gap-1.75 pt-1">
                <p className="font-montserrat font-medium text-[14px] lg:text-[16px] leading-tight text-foreground line-clamp-2">
                  {product.name}
                </p>
                {product.brand && (
                  <p className="font-montserrat font-medium text-[12px] lg:text-[16px] leading-none text-ink-2">
                    {product.brand.name}
                  </p>
                )}
                <ColorTag name={item.color?.name} hex={item.color?.hexCode} />
                <p className="font-montserrat font-medium text-[12px] lg:text-[16px] leading-none text-ink-2">
                  {rs(price)} × {item.quantity}
                </p>
                {item.offer?.vendor && (
                  <p className="font-inter text-[11px] lg:text-[13px] leading-none text-ink-3">
                    Sold by {item.offer.vendor.companyName || item.offer.vendor.firstName}
                  </p>
                )}
              </div>

              {/* Item total */}
              <div className="shrink-0 self-center">
                <span className="font-montserrat font-semibold text-[12px] lg:text-[16px] leading-none text-ink">
                  {rs(itemTotal)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Discount Code */}
      <div>
        <p className="font-inter font-normal text-[10px] lg:text-[14px] leading-none text-ink-2 mb-2">
          Discount Code
        </p>

        {appliedDiscount ? (
          <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
            <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-green-800">
                Code &ldquo;{appliedDiscount.code}&rdquo; applied
              </p>
              <p className="text-xs text-green-600">
                {appliedDiscount.name}
                {" · "}
                {appliedDiscount.type === "percentage"
                  ? `${appliedDiscount.value}% off`
                  : `Rs. ${appliedDiscount.value} off`}
                {" · "}
                You saved {fmt(appliedDiscount.discountAmount)}
              </p>
              {appliedDiscount.eligibleSubtotal != null &&
                appliedDiscount.eligibleSubtotal < subtotal && (
                  <p className="text-xs text-green-700/80">
                    Applies to some items in your cart only.
                  </p>
                )}
            </div>
            <button
              onClick={onRemoveDiscount}
              className="text-xs text-green-600 hover:text-green-700 font-medium shrink-0"
            >
              Remove
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Input
              id="discountCode"
              value={discountCode}
              onChange={(e) => onDiscountCodeChange(e.target.value.toUpperCase())}
              placeholder="Enter code"
              className={`h-6 lg:h-9 text-[12px] md:text-[12px] lg:text-sm ${discountError ? "border-red-500" : ""}`}
            />
            <button
              onClick={onApplyDiscount}
              disabled={isValidatingDiscount || applyCooldown > 0 || !discountCode.trim()}
              data-cursor-disabled={
                isValidatingDiscount
                  ? "Checking code…"
                  : applyCooldown > 0
                    ? `Try again in ${applyCooldown}s`
                    : "Enter a code first"
              }
              className="shrink-0 bg-primary text-primary-foreground font-inter font-medium text-[10px] lg:text-base leading-none lg:leading-6 uppercase rounded-[3px] h-6 lg:h-auto px-2 lg:px-2.5 py-0 lg:py-1.5 flex items-center justify-center gap-2.5 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-(--primary-hover) active:bg-(--primary-active) transition-colors"
            >
              {isValidatingDiscount ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : applyCooldown > 0 ? (
                <span className="tabular-nums">WAIT {applyCooldown}S</span>
              ) : (
                "APPLY CODE"
              )}
            </button>
          </div>
        )}

        {applyCooldown > 0 ? (
          <p className="text-xs text-red-600 mt-1 flex items-center gap-1" role="status">
            <AlertCircle className="h-3 w-3 shrink-0" />
            Too many attempts. You can try another code in {applyCooldown}s.
          </p>
        ) : (
          discountError && (
            <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {discountError}
            </p>
          )
        )}
      </div>

      {/* Price Breakdown */}
      <div className={`flex flex-col gap-2.5 pb-4 border-b border-line-2 transition-opacity duration-200 ${isUpdating ? "opacity-40" : ""}`}>
        <div className="flex justify-between items-center">
          <span className="font-inter font-medium text-[11px] lg:text-[16px] leading-none text-ink-2">
            Sub-Total
          </span>
          <span className="font-inter lg:font-montserrat font-medium lg:font-semibold text-[11px] lg:text-[16px] leading-none text-ink-2">
            {fmt(subtotal)}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="font-inter font-medium text-[11px] lg:text-[16px] leading-none text-ink-2">
            {appliedDiscount ? `Discount (${appliedDiscount.code})` : "Discount"}
          </span>
          <span className="font-inter lg:font-montserrat font-medium lg:font-semibold text-[11px] lg:text-[16px] leading-none text-ink-2">
            {appliedDiscount ? `- ${fmt(discountAmount)}` : fmt(0)}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="font-inter font-medium text-[11px] lg:text-[16px] leading-none text-ink-2">
            Shipping
          </span>
          <span className="font-inter lg:font-montserrat font-medium lg:font-semibold text-[11px] lg:text-[16px] leading-none text-ink-2">
            {fmt(shippingCost)}
          </span>
        </div>
      </div>

      {/* Total */}
      <div className={`flex justify-between items-center -mt-2.5 transition-opacity duration-200 ${isUpdating ? "opacity-40" : ""}`}>
        <span className="font-inter lg:font-montserrat font-bold text-[12px] lg:text-[20px] leading-none text-ink">
          Total
        </span>
        <span className="font-inter lg:font-montserrat font-bold text-[12px] lg:text-[20px] leading-none text-ink">
          {fmt(total)}
        </span>
      </div>

      {/* Guest notice — orders placed without an account can't be tracked */}
      {isGuest && (
        <div className="-mt-2.5 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-px" />
          <p className="font-inter text-[11px] lg:text-[12px] leading-snug text-amber-800">
            You&apos;re checking out as a guest. You won&apos;t be able to track this
            order or view it in an account.{" "}
            <span className="font-medium">Log in or create an account</span> to keep
            track of your orders.
          </p>
        </div>
      )}

      {/* Place Order */}
      <button
        onClick={onCheckout}
        disabled={isCheckingOut || isUpdating}
        data-cursor-disabled={isCheckingOut ? "Placing order…" : "Updating your order…"}
        className="-mt-2.5 w-full bg-primary text-primary-foreground font-inter font-medium text-[10px] lg:text-base leading-none lg:leading-6 uppercase rounded-[3px] h-6 lg:h-auto px-2 lg:px-2.5 py-0 lg:py-1.5 flex items-center justify-center gap-2.5 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-(--primary-hover) active:bg-(--primary-active) transition-colors"
      >
        {isCheckingOut ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Processing...
          </>
        ) : (
          `Place Order`
        )}
      </button>

      <p className="text-[11px] text-gray-500 text-center">
        By placing this order, you agree to our Terms &amp; Conditions
      </p>
    </div>
  );
}
