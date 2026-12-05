import Link from "next/link";
import type { ReactNode } from "react";
import ProductGridCard from "@/components/products/ProductGridCard";
import type { Product } from "@/types/product.types";

/*
 * A guide's text, written in the admin as plain text with light markdown:
 *   ## Heading / ### Smaller heading
 *   a blank line between paragraphs
 *   - bullet, 1. numbered step
 *   > a highlighted note (e.g. the quick answer)
 *   | a | table |  (first row = header, then a |---| line)
 *   **bold** and [link text](/product/slug or https://…)
 *   {{product:slug}} on its own line = that product's card; several lines in
 *   a row show side by side.
 * Rendered as React elements (never as HTML), so nothing typed can inject markup.
 */

type Block =
  | { kind: "h2" | "h3"; text: string; id: string }
  | { kind: "p" | "note"; text: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "table"; head: string[]; rows: string[][] }
  | { kind: "products"; slugs: string[] };

const PRODUCT_LINE = /^\{\{\s*product\s*:\s*([a-z0-9-]+)\s*\}\}$/i;

/** "What to look for" -> "what-to-look-for", for heading anchors. */
export function headingId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[*[\]()]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const cells = (line: string) =>
  line.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());

export function parseGuide(content: string): Block[] {
  const blocks: Block[] = [];
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join(" ") });
    para = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const last = blocks[blocks.length - 1];

    if (!line) {
      flush();
      continue;
    }
    const product = line.match(PRODUCT_LINE);
    if (product) {
      flush();
      const slug = product[1].toLowerCase();
      if (last?.kind === "products" && !para.length && lines[i - 1]?.trim()) last.slugs.push(slug);
      else blocks.push({ kind: "products", slugs: [slug] });
      continue;
    }
    if (line.startsWith("### ") || line.startsWith("## ")) {
      flush();
      const level = line.startsWith("### ") ? "h3" : "h2";
      const text = line.replace(/^#{2,3}\s+/, "").trim();
      blocks.push({ kind: level, text, id: headingId(text) });
      continue;
    }
    if (line.startsWith(">")) {
      flush();
      const text = line.replace(/^>\s?/, "");
      if (last?.kind === "note" && lines[i - 1]?.trim().startsWith(">")) last.text += ` ${text}`;
      else blocks.push({ kind: "note", text });
      continue;
    }
    if (/^[-*]\s+/.test(line) || /^\d+[.)]\s+/.test(line)) {
      flush();
      const kind = /^\d/.test(line) ? "ol" : "ul";
      const text = line.replace(/^([-*]|\d+[.)])\s+/, "");
      if (last?.kind === kind) last.items.push(text);
      else blocks.push({ kind, items: [text] });
      continue;
    }
    if (line.startsWith("|")) {
      flush();
      // Gather the whole table: consecutive "|" lines.
      const rows: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) rows.push(lines[i++].trim());
      i--;
      const body = rows.filter((r) => !/^\|?\s*:?-{2,}/.test(r));
      if (body.length) blocks.push({ kind: "table", head: cells(body[0]), rows: body.slice(1).map(cells) });
      continue;
    }
    para.push(line);
  }
  flush();
  return blocks;
}

/** Every product a guide shows as a card, in order, without repeats. */
export function guideProductSlugs(content: string): string[] {
  const slugs = parseGuide(content).flatMap((b) => (b.kind === "products" ? b.slugs : []));
  return [...new Set(slugs)];
}

/** The guide's ## headings, for the "In this guide" list. */
export function guideHeadings(content: string): { id: string; text: string }[] {
  return parseGuide(content).flatMap((b) => (b.kind === "h2" ? [{ id: b.id, text: b.text }] : []));
}

const LINK_CLASS = "font-medium text-ink underline underline-offset-2 hover:text-primary";

/** **bold** and [text](url). Links go to our own pages (/…) or https:// sites. */
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let at = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > at) out.push(text.slice(at, m.index));
    if (m[1] !== undefined) {
      out.push(
        <strong key={m.index} className="font-semibold text-ink">
          {m[1]}
        </strong>
      );
    } else {
      const [, , label, href] = m;
      if (href.startsWith("/") && !href.startsWith("//")) {
        out.push(
          <Link key={m.index} href={href} className={LINK_CLASS}>
            {label}
          </Link>
        );
      } else if (/^https?:\/\//i.test(href)) {
        out.push(
          <a key={m.index} href={href} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
            {label}
          </a>
        );
      } else {
        out.push(label);
      }
    }
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

export default function GuideBody({
  content,
  products,
}: {
  content: string;
  /** Products by slug; a card whose product is missing or hidden is skipped. */
  products: Record<string, Product>;
}) {
  const blocks = parseGuide(content);

  return (
    <div className="space-y-5 font-inter text-[15px] leading-7 text-ink-2 lg:text-[16px] lg:leading-8">
      {blocks.map((b, i) => {
        switch (b.kind) {
          case "h2":
            return (
              <h2
                key={i}
                id={b.id}
                className="scroll-mt-28 pt-4 font-montserrat text-[20px] font-semibold leading-tight text-ink lg:text-[26px]"
              >
                {b.text}
              </h2>
            );
          case "h3":
            return (
              <h3
                key={i}
                id={b.id}
                className="scroll-mt-28 pt-2 font-montserrat text-[17px] font-semibold leading-snug text-ink lg:text-[20px]"
              >
                {b.text}
              </h3>
            );
          case "note":
            return (
              <p key={i} className="rounded-xl border-l-4 border-primary bg-surface-2 px-5 py-4 text-ink">
                {inline(b.text)}
              </p>
            );
          case "ul":
            return (
              <ul key={i} className="list-disc space-y-2 pl-6">
                {b.items.map((item, j) => (
                  <li key={j}>{inline(item)}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={i} className="list-decimal space-y-2 pl-6">
                {b.items.map((item, j) => (
                  <li key={j}>{inline(item)}</li>
                ))}
              </ol>
            );
          case "table":
            return (
              <div key={i} className="overflow-x-auto rounded-xl border border-line-2">
                <table className="w-full min-w-120 border-collapse text-left text-[14px] leading-6">
                  <thead className="bg-surface-2 font-montserrat text-ink">
                    <tr>
                      {b.head.map((h, j) => (
                        <th key={j} scope="col" className="px-4 py-3 font-semibold">
                          {inline(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((row, r) => (
                      <tr key={r} className="border-t border-line-2">
                        {b.head.map((_, c) => (
                          <td key={c} className="px-4 py-3 align-top">
                            {inline(row[c] ?? "")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "products": {
            const found = b.slugs.map((s) => products[s]).filter(Boolean);
            if (!found.length) return null;
            return (
              <div
                key={i}
                className={`grid gap-4 ${
                  found.length === 1 ? "max-w-70 grid-cols-1" : "grid-cols-2 lg:grid-cols-3"
                }`}
              >
                {found.map((p) => (
                  <ProductGridCard key={p.id} product={p} />
                ))}
              </div>
            );
          }
          default:
            return <p key={i}>{inline(b.text)}</p>;
        }
      })}
    </div>
  );
}
