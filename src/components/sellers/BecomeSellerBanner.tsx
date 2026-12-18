import { Mail, Phone, Store } from "lucide-react";
import { CONTACT } from "@/config/brand";

// Anchor on /contact the footer's "Sell on 361 Gadgets" link jumps to.
export const BECOME_SELLER_ID = "sell";

// Email opens with a subject and the details we need to get back to them.
const mailHref = `mailto:${CONTACT.email}?subject=${encodeURIComponent("Selling on 361 Gadgets")}&body=${encodeURIComponent(
  "Hi, I'd like to sell on 361 Gadgets.\n\nShop name:\nContact person:\nPhone:\nShop address:\nWhat we sell (brands / categories):\n"
)}`;

/* "Want to become a seller?" pitch with direct Call / Email actions. Shown on
   /contact (with the anchor the footer links to) and at the end of /vendors. */
export default function BecomeSellerBanner({ id, className = "" }: { id?: string; className?: string }) {
  return (
    <section
      id={id}
      aria-labelledby="become-seller-heading"
      className={`mx-auto max-w-5xl scroll-mt-40 rounded-2xl bg-surface-2 px-6 py-8 lg:flex lg:items-center lg:justify-between lg:gap-10 lg:px-10 ${className}`}
    >
      <div className="max-w-2xl">
        <Store className="h-6 w-6 text-(--brand-accent)" aria-hidden />
        <h2
          id="become-seller-heading"
          className="mt-3 font-montserrat text-[18px] font-semibold leading-tight text-ink lg:text-[22px]"
        >
          Want to become a seller?
        </h2>
        <p className="mt-2 font-inter text-[14px] leading-6 text-ink-2 lg:text-[15px]">
          Have a gadget shop? List your products on 361 Gadgets and reach buyers across Nepal. It&apos;s free to
          join and you only pay a commission when you sell. We take care of payment and delivery.
        </p>
      </div>

      <div className="mt-5 flex flex-wrap gap-3 lg:mt-0 lg:shrink-0 lg:flex-col">
        <a
          href={`tel:${CONTACT.phone.tel}`}
          className="btn-accent inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 font-inter text-[13px] font-semibold uppercase tracking-wide"
        >
          <Phone className="h-4 w-4" aria-hidden />
          Call {CONTACT.phone.label}
        </a>
        <a
          href={mailHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-ink px-5 font-inter text-[13px] font-semibold uppercase tracking-wide text-ink transition-colors hover:bg-ink hover:text-on-ink"
        >
          <Mail className="h-4 w-4" aria-hidden />
          Email us
        </a>
      </div>
    </section>
  );
}
