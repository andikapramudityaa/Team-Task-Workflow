"use client";

import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyInviteLinkButton({ url }: { url: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Invite link copied");
    } catch {
      toast.error("Could not copy link. Select and copy it manually.");
    }
  }

  return (
    <Button
      type="button"
      onClick={copy}
      className="h-11 shrink-0 rounded-md px-4 text-[13px] font-semibold shadow-xs hover:bg-primary-hover"
    >
      <Copy className="size-4" />
      Copy link
    </Button>
  );
}
