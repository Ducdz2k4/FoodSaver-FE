"use client";

import type { ReactNode } from "react";
import { ImageIcon } from "lucide-react";
import { cn } from "cn";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/admin/ui/avatar";

export function ManagementThumbnail({
  src,
  alt = "",
  className,
  fallback,
}: {
  src?: string | null;
  alt?: string;
  className?: string;
  fallback?: ReactNode;
}) {
  const url = typeof src === "string" ? src.trim() : "";
  const canPreview = url && /^(https?:\/\/|\/(?!\/))/i.test(url) && !/\.pdf(?:$|[?#])/i.test(url);

  return (
    <Avatar className={cn("size-10 overflow-hidden rounded-lg border bg-muted after:hidden", className)}>
      {canPreview && <AvatarImage src={url} alt={alt} className="aspect-auto rounded-none object-cover" />}
      <AvatarFallback aria-hidden="true" className="rounded-none bg-muted text-muted-foreground">
        {fallback ?? <ImageIcon className="size-4" />}
      </AvatarFallback>
    </Avatar>
  );
}
