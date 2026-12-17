"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ExternalLink, ImageIcon, Plus, Search, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import FaqEditor, { cleanFaqs } from "@/components/admin/FaqEditor";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { useToastHelpers } from "@/components/ui/ToastStack";
import { useGetAdminProductsQuery } from "@/lib/redux/features/products/productsApi";
import {
  useCreateGuideMutation,
  useUpdateGuideMutation,
  useUploadGuideCoverMutation,
  useDeleteGuideCoverMutation,
} from "@/lib/redux/features/guides/guidesApi";
import { ROUTES } from "@/constants/routes";
import type { Guide } from "@/types/guide.types";
import type { Faq } from "@/types/product.types";

/** The API's error message, if the request reached it. */
const apiMessage = (err: unknown) => (err as { data?: { message?: string } })?.data?.message;

const textareaClass =
  "w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary";

const BODY_PLACEHOLDER = `> Quick answer: the best pick under Rs 5,000 is the Soundcore P30i.

## Best earbuds under Rs 5,000

### Soundcore P30i
Who it suits, what is good, one honest downside.

{{product:soundcore-p30i}}

## What to look for
- Noise cancelling
- Battery life

| Product | Best for | Battery |
| --- | --- | --- |
| Soundcore P20i | Students | 30 hours |`;

/** "12/60" with a warning colour past the recommended length. */
function Counter({ value, max }: { value: string; max: number }) {
  return (
    <span className={`text-xs ${value.length > max ? "text-primary font-medium" : "text-muted-foreground"}`}>
      {value.length}/{max}
    </span>
  );
}

/*
 * Search the catalogue and insert {{product:slug}} where the cursor is in the
 * guide text, so nobody has to look up slugs.
 */
function ProductInserter({ onInsert }: { onInsert: (slug: string) => void }) {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const t = window.setTimeout(() => setSearch(input.trim()), 300);
    return () => window.clearTimeout(t);
  }, [input]);
  const { data, isFetching } = useGetAdminProductsQuery(
    { page: 1, limit: 8, search: search || undefined },
    { skip: !search }
  );
  const results = search ? data?.data.data ?? [] : [];

  return (
    <div className="space-y-2 rounded-md border p-3">
      <Label htmlFor="guide-product-search" className="text-sm">Add a product card</Label>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input
          id="guide-product-search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Search products, e.g. P30i"
          className="pl-9"
        />
      </div>
      {search && (
        <ul className="max-h-60 divide-y overflow-y-auto rounded-md border">
          {isFetching && !results.length ? (
            <li className="px-3 py-2 text-sm text-gray-500">Searching…</li>
          ) : results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-gray-500">No products found</li>
          ) : (
            results.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className="min-w-0 truncate text-sm">{p.name}</span>
                <Button type="button" size="sm" variant="outline" onClick={() => onInsert(p.slug)}>
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Insert
                </Button>
              </li>
            ))
          )}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">
        Inserts the product&apos;s card at the cursor. Put several on consecutive lines to show them side by side.
      </p>
    </div>
  );
}

export default function GuideForm({ guide }: { guide?: Guide }) {
  const router = useRouter();
  const confirm = useConfirm();
  const { toastSuccess } = useToastHelpers();
  const [createGuide, { isLoading: isCreating }] = useCreateGuideMutation();
  const [updateGuide, { isLoading: isUpdating }] = useUpdateGuideMutation();
  const [uploadCover, { isLoading: isUploading }] = useUploadGuideCoverMutation();
  const [deleteCover, { isLoading: isDeletingCover }] = useDeleteGuideCoverMutation();

  const [form, setForm] = useState({
    title: guide?.title ?? "",
    slug: guide?.slug ?? "",
    excerpt: guide?.excerpt ?? "",
    authorName: guide?.authorName ?? "",
    metaTitle: guide?.metaTitle ?? "",
    metaDescription: guide?.metaDescription ?? "",
    body: guide?.body ?? "",
    isPublished: guide?.isPublished ?? false,
  });
  const [faqs, setFaqs] = useState<Faq[]>(Array.isArray(guide?.faqs) ? guide!.faqs! : []);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const busy = isCreating || isUpdating || isUploading;
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const insertProduct = (slug: string) => {
    const el = bodyRef.current;
    const line = `{{product:${slug}}}`;
    setForm((f) => {
      const at = el ? el.selectionStart : f.body.length;
      const before = f.body.slice(0, at);
      const after = f.body.slice(at);
      // On its own line.
      const pre = before && !before.endsWith("\n") ? "\n" : "";
      const post = after.startsWith("\n") ? "" : "\n";
      return { ...f, body: `${before}${pre}${line}${post}${after}` };
    });
    el?.focus();
  };

  const pickCover = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };
  const clearPicked = () => {
    setCoverFile(null);
    setCoverPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const removeCover = async () => {
    if (!guide) return;
    if (!(await confirm({ message: "Remove the cover image?", confirmText: "Remove", destructive: true }))) return;
    try {
      await deleteCover(guide.id).unwrap();
    } catch (err) {
      setError(apiMessage(err) || "Failed to remove the cover image");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.title.trim()) return setError("Title is required");
    if (!form.body.trim()) return setError("The guide text is empty");

    const payload = {
      title: form.title.trim(),
      // Sent only when typed or changed; the server tidies it and fills it from the title when blank.
      slug: form.slug.trim() && form.slug.trim() !== guide?.slug ? form.slug.trim() : undefined,
      excerpt: form.excerpt.trim() || null,
      authorName: form.authorName.trim() || null,
      metaTitle: form.metaTitle.trim() || null,
      metaDescription: form.metaDescription.trim() || null,
      body: form.body,
      faqs: cleanFaqs(faqs),
      isPublished: form.isPublished,
    };

    try {
      const saved = guide
        ? (await updateGuide({ id: guide.id, guide: payload }).unwrap()).data
        : (await createGuide(payload).unwrap()).data;
      if (coverFile) {
        const fd = new FormData();
        fd.append("cover", coverFile);
        await uploadCover({ id: saved.id, body: fd }).unwrap();
      }
      toastSuccess(guide ? "Guide saved" : "Guide created");
      router.push(ROUTES.ADMIN_GUIDES);
    } catch (err) {
      setError(apiMessage(err) || "Failed to save the guide");
    }
  };

  const currentCover = guide?.coverImageUrl;
  const liveUrl = guide?.isPublished ? `${ROUTES.GUIDES}/${guide.slug}` : null;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="flex items-start gap-2 rounded-md border border-primary/20 bg-primary/5 p-4">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <p className="text-sm text-primary">{error}</p>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Guide</CardTitle>
          <CardDescription>The title and summary show on the guide and on the Guides page.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">
              Title <span className="text-primary">*</span>
            </Label>
            <Input id="title" value={form.title} onChange={set("title")} placeholder="Best earbuds in Nepal for every budget" required />
            <p className="text-xs text-muted-foreground">The page&apos;s main heading (H1). Put the main search phrase in it.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="slug">URL slug</Label>
            <Input id="slug" value={form.slug} onChange={set("slug")} placeholder="Made from the title if left blank" />
            <p className="text-xs text-muted-foreground">
              361gadgets.com/guides/<strong>{form.slug || "…"}</strong>. Avoid changing it once published: old links would break.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="excerpt">Summary</Label>
              <Counter value={form.excerpt} max={200} />
            </div>
            <textarea id="excerpt" value={form.excerpt} onChange={set("excerpt")} className={`${textareaClass} min-h-20`} placeholder="One or two sentences on what the guide answers." />
            <p className="text-xs text-muted-foreground">Shown under the title and on the guide&apos;s card. Also the search description if Meta description is blank.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="authorName">Author</Label>
            <Input id="authorName" value={form.authorName} onChange={set("authorName")} placeholder="e.g. Grishan, 361 Gadgets" />
            <p className="text-xs text-muted-foreground">A real name builds trust with readers and search engines. Blank shows no byline.</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cover image</CardTitle>
          <CardDescription>Wide image, 1600 × 900 works best (JPEG, PNG or WebP, max 5 MB). Also used when the guide is shared.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {coverPreview || currentCover ? (
            <div className="flex flex-wrap items-start gap-3">
              <div className="aspect-[16/9] w-72 overflow-hidden rounded-lg border bg-gray-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={coverPreview ?? currentCover!} alt="" className="h-full w-full object-cover" />
              </div>
              {coverPreview ? (
                <Button type="button" variant="ghost" size="sm" onClick={clearPicked}>
                  <X className="mr-1 h-4 w-4" /> Cancel
                </Button>
              ) : (
                <Button type="button" variant="outline" size="sm" onClick={removeCover} disabled={isDeletingCover}>
                  <X className="mr-1 h-4 w-4" /> {isDeletingCover ? "Removing…" : "Remove"}
                </Button>
              )}
            </div>
          ) : (
            <div className="flex aspect-[16/9] w-72 items-center justify-center rounded-lg border bg-gray-100">
              <ImageIcon className="h-10 w-10 text-gray-400" />
            </div>
          )}
          <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="mr-2 h-4 w-4" />
            {currentCover || coverPreview ? "Replace image" : "Upload image"}
          </Button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={pickCover} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Guide text</CardTitle>
          <CardDescription>Write in plain text. The formatting below turns into headings, lists, tables and product cards.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
            <textarea
              ref={bodyRef}
              id="body"
              value={form.body}
              onChange={set("body")}
              placeholder={BODY_PLACEHOLDER}
              className={`${textareaClass} min-h-[560px] font-mono text-sm leading-6`}
              required
            />
            <div className="space-y-4">
              <ProductInserter onInsert={insertProduct} />
              <div className="space-y-1.5 rounded-md border p-3 text-xs text-gray-600">
                <p className="font-medium text-gray-800">Formatting</p>
                <p><code>## Heading</code> section heading</p>
                <p><code>### Heading</code> smaller heading</p>
                <p>Blank line = new paragraph</p>
                <p><code>- item</code> bullet, <code>1. item</code> numbered</p>
                <p><code>**bold**</code></p>
                <p><code>[text](/product/slug)</code> link</p>
                <p><code>&gt; text</code> highlighted note</p>
                <p><code>| a | b |</code> table row; second line <code>| --- | --- |</code></p>
                <p><code>{"{{product:slug}}"}</code> product card</p>
                <p className="pt-1">Three or more <code>##</code> headings add an &quot;In this guide&quot; list at the top.</p>
              </div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {form.body.trim() ? form.body.trim().split(/\s+/).length : 0} words
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Frequently asked questions</CardTitle>
          <CardDescription>Shown at the end of the guide, and as FAQ data for search engines.</CardDescription>
        </CardHeader>
        <CardContent>
          <FaqEditor value={faqs} onChange={setFaqs} idPrefix="guide-faq" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Search engines</CardTitle>
          <CardDescription>Optional. Blank uses the title and summary.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="metaTitle">Meta title</Label>
              <Counter value={form.metaTitle} max={60} />
            </div>
            <Input id="metaTitle" value={form.metaTitle} onChange={set("metaTitle")} placeholder="Best Earbuds in Nepal Under Rs 5,000 and Rs 10,000" />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="metaDescription">Meta description</Label>
              <Counter value={form.metaDescription} max={160} />
            </div>
            <textarea id="metaDescription" value={form.metaDescription} onChange={set("metaDescription")} className={`${textareaClass} min-h-20`} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-md border p-4">
            <span>
              <span className="block text-base font-medium">Published</span>
              <span className="block text-sm text-muted-foreground">
                Off = draft, only visible here. On = live at /guides and in the sitemap.
              </span>
            </span>
            <input
              type="checkbox"
              checked={form.isPublished}
              onChange={(e) => setForm((f) => ({ ...f, isPublished: e.target.checked }))}
              className="h-5 w-5 cursor-pointer"
            />
          </label>
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-end gap-3">
        {liveUrl && (
          <Link href={liveUrl} target="_blank">
            <Button type="button" variant="outline">
              <ExternalLink className="mr-2 h-4 w-4" /> View on site
            </Button>
          </Link>
        )}
        <Link href={ROUTES.ADMIN_GUIDES}>
          <Button type="button" variant="outline">Cancel</Button>
        </Link>
        <Button type="submit" disabled={busy}>
          {isUploading ? "Uploading image…" : busy ? "Saving…" : guide ? "Save guide" : "Create guide"}
        </Button>
      </div>
    </form>
  );
}
