"use client";

import React from "react";
import { Users, UserCheck, Store, ShieldAlert, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/admin/ui/card";

interface UserStatsCardsProps {
  total: number;
  customersCount: number;
  verifiedPartnersCount: number;
  adminStaffCount: number;
  bannedOrInactiveCount: number;
}

export function UserStatsCards({
  total,
  customersCount,
  verifiedPartnersCount,
  adminStaffCount,
  bannedOrInactiveCount,
}: UserStatsCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      <Card className="border-border">
        <CardContent className="p-4 flex items-center gap-3">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Users className="size-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Tổng tài khoản</p>
            <h3 className="text-xl font-bold text-foreground tabular-nums">{total.toLocaleString()}</h3>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardContent className="p-4 flex items-center gap-3">
          <div className="size-10 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center shrink-0">
            <UserCheck className="size-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Tài khoản USER</p>
            <h3 className="text-xl font-bold text-foreground tabular-nums">{customersCount.toLocaleString()}</h3>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardContent className="p-4 flex items-center gap-3">
          <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
            <Store className="size-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Quán đã xác minh</p>
            <h3 className="text-xl font-bold text-foreground tabular-nums">{verifiedPartnersCount.toLocaleString()}</h3>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardContent className="p-4 flex items-center gap-3">
          <div className="size-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Quyền quản trị</p>
            <h3 className="text-xl font-bold text-foreground tabular-nums">{adminStaffCount.toLocaleString()}</h3>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardContent className="p-4 flex items-center gap-3">
          <div className="size-10 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
            <ShieldAlert className="size-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Tạm dừng / Khóa</p>
            <h3 className="text-xl font-bold text-foreground tabular-nums">{bannedOrInactiveCount.toLocaleString()}</h3>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
