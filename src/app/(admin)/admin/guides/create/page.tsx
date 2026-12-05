"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import GuideForm from "@/components/admin/GuideForm";
import { ROUTES } from "@/constants/routes";

export default function CreateGuidePage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={ROUTES.ADMIN_GUIDES}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">New guide</h1>
          <p className="mt-1 text-muted-foreground">Saved as a draft until you tick Published.</p>
        </div>
      </div>
      <GuideForm />
    </div>
  );
}
