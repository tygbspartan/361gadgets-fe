"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import GuideForm from "@/components/admin/GuideForm";
import { useGetGuideByIdQuery } from "@/lib/redux/features/guides/guidesApi";
import { ROUTES } from "@/constants/routes";

export default function EditGuidePage() {
  const params = useParams();
  const id = parseInt(params.id as string);
  const { data, isLoading } = useGetGuideByIdQuery(id, { skip: !Number.isFinite(id) });
  const guide = data?.data;

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }
  if (!guide) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
        <AlertCircle className="h-10 w-10 text-primary" />
        <p className="text-lg font-semibold">Guide not found</p>
        <Link href={ROUTES.ADMIN_GUIDES}>
          <Button>Back to guides</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={ROUTES.ADMIN_GUIDES}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>
        <div className="min-w-0">
          <h1 className="text-3xl font-bold">Edit guide</h1>
          <p className="mt-1 truncate text-muted-foreground">{guide.title}</p>
        </div>
      </div>
      {/* key: a fresh form when a different guide loads. */}
      <GuideForm key={guide.id} guide={guide} />
    </div>
  );
}
