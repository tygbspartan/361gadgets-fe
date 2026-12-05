"use client";

import Link from "next/link";
import { AlertCircle, BookOpen, Edit, ExternalLink, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDeleteGuideMutation, useGetAdminGuidesQuery } from "@/lib/redux/features/guides/guidesApi";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { useToastHelpers } from "@/components/ui/ToastStack";
import { ROUTES } from "@/constants/routes";

/** The API's error message, if the request reached it. */
const apiMessage = (err: unknown) => (err as { data?: { message?: string } })?.data?.message;

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

export default function GuidesAdminPage() {
  const { data, isLoading, error } = useGetAdminGuidesQuery();
  const [deleteGuide, { isLoading: isDeleting }] = useDeleteGuideMutation();
  const confirm = useConfirm();
  const { toastSuccess, toastError } = useToastHelpers();
  const guides = data?.data ?? [];

  const handleDelete = async (id: number, title: string) => {
    const ok = await confirm({
      title: "Delete guide",
      message: `Delete "${title}"? This can't be undone. To take it off the site but keep it, untick Published instead.`,
      confirmText: "Delete",
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteGuide(id).unwrap();
      toastSuccess("Guide deleted");
    } catch (err) {
      toastError(apiMessage(err) || "Failed to delete the guide");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Guides</h1>
          <p className="mt-1 text-muted-foreground">
            Buying guides and how-tos at /guides. They bring in search traffic and link to products.
          </p>
        </div>
        <Link href={`${ROUTES.ADMIN_GUIDES}/create`}>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New guide
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All guides</CardTitle>
          <CardDescription>
            {guides.length} guide{guides.length === 1 ? "" : "s"}, {guides.filter((g) => g.isPublished).length} published
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : error ? (
            <div className="flex items-center gap-2 py-8 text-primary">
              <AlertCircle className="h-5 w-5" /> Failed to load guides
            </div>
          ) : guides.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <BookOpen className="h-10 w-10 text-gray-400" />
              <p className="font-medium">No guides yet</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                Start with the buying guide your customers ask about most, such as the best earbuds for each budget.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-3 pr-4 font-medium">Guide</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium whitespace-nowrap">Last edited</th>
                    <th className="py-3 pl-4 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {guides.map((g) => (
                    <tr key={g.id} className="border-b last:border-0">
                      <td className="py-3 pr-4">
                        <Link href={`${ROUTES.ADMIN_GUIDES}/${g.id}/edit`} className="font-medium hover:underline">
                          {g.title}
                        </Link>
                        <p className="text-xs text-muted-foreground">/guides/{g.slug}</p>
                      </td>
                      <td className="px-4 py-3">
                        {g.isPublished ? (
                          <Badge className="border-green-300 bg-green-100 text-green-800">Published</Badge>
                        ) : (
                          <Badge variant="outline">Draft</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{formatDate(g.updatedAt)}</td>
                      <td className="py-3 pl-4">
                        <div className="flex justify-end gap-1">
                          {g.isPublished && (
                            <Link href={`${ROUTES.GUIDES}/${g.slug}`} target="_blank" aria-label={`View ${g.title} on the site`}>
                              <Button variant="ghost" size="sm"><ExternalLink className="h-4 w-4" /></Button>
                            </Link>
                          )}
                          <Link href={`${ROUTES.ADMIN_GUIDES}/${g.id}/edit`} aria-label={`Edit ${g.title}`}>
                            <Button variant="ghost" size="sm"><Edit className="h-4 w-4" /></Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isDeleting}
                            onClick={() => handleDelete(g.id, g.title)}
                            aria-label={`Delete ${g.title}`}
                            className="text-primary hover:bg-primary/5 hover:text-primary"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
