"use client";

import React, { useState } from "react";
import { ChartAreaInteractive } from "@/components/chart-area-interactive";
import { SectionCards } from "@/components/section-cards";
import { RecentSales, AdminOrderTimelineDialog } from "@/components/admin";
import { Input } from "@/components/admin/ui/input";
import { Button } from "@/components/admin/ui/button";
import { Search } from "lucide-react";

export default function AdminDashboardPage() {
  const [lookupInput, setLookupInput] = useState("");
  const [lookupTarget, setLookupTarget] = useState<string | null>(null);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupInput.trim().replace(/^#/, "");
    if (!cleaned) return;
    setLookupTarget(cleaned);
  };

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-6 py-4 md:py-6">
        {/* Thanh tra cứu nhanh dòng thời gian đơn hàng */}
        <div className="px-4 lg:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">Tổng quan vận hành hệ thống</h1>
            <p className="text-xs text-muted-foreground">
              Số liệu cộng dồn theo múi giờ Việt Nam (UTC+7), đối chiếu trực tiếp từ đơn hoàn tất và Sổ cái kép.
            </p>
          </div>

          <form onSubmit={handleLookup} className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Tra cứu đơn #FS... hoặc ID"
                className="pl-8 h-9 text-xs font-mono"
              />
            </div>
            <Button type="submit" size="sm" variant="outline" className="h-9 text-xs">
              Tra cứu dòng thời gian
            </Button>
          </form>
        </div>

        {/* Top KPI Metrics & Pending Queues */}
        <SectionCards />

        {/* Analytics Chart & Recent Activity Side-by-Side */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 px-4 lg:px-6 items-start">
          <div className="lg:col-span-7 xl:col-span-8">
            <ChartAreaInteractive />
          </div>
          <div className="lg:col-span-5 xl:col-span-4">
            <RecentSales />
          </div>
        </div>
      </div>

      <AdminOrderTimelineDialog
        orderIdOrNumber={lookupTarget}
        onClose={() => setLookupTarget(null)}
      />
    </div>
  );
}
