"use client";

import { Landmark } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/admin/ui/avatar";
import { findBankBrand } from "@/lib/banks";

type BankProps = { bank?: string | null; code?: string | null };

export function BankLogo({ bank, code }: BankProps) {
  const brand = findBankBrand(code, bank);

  return (
    <Avatar aria-hidden="true" className="h-8 w-16 overflow-hidden rounded-md border border-stone-200 bg-white after:hidden">
      {brand && <AvatarImage src={brand.logo} alt="" className="aspect-auto rounded-none object-contain p-1" />}
      <AvatarFallback className="rounded-none bg-stone-100 text-stone-500">
        <Landmark className="size-4" />
      </AvatarFallback>
    </Avatar>
  );
}

export function BankIdentity({ bank, code }: BankProps) {
  const name = findBankBrand(code, bank)?.name || bank?.trim() || "Chưa rõ ngân hàng";
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <BankLogo bank={bank} code={code} />
      <span className="truncate font-medium" title={name}>{name}</span>
    </span>
  );
}
