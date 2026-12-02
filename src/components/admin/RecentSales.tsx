"use client";

import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/admin/ui/card";
import { Badge } from "@/components/admin/ui/badge";
import { ManagementThumbnail } from "@/components/common/ManagementThumbnail";
import { AdminOrderTimelineDialog } from "@/components/admin/AdminOrderTimelineDialog";
import { useGetAdminDashboardMetricsQuery } from "@/redux/api/admin/adminDashboardApi";

export function RecentSales() {
  const { data: metrics, isError } = useGetAdminDashboardMetricsQuery();
  const [selectedOrderNumber, setSelectedOrderNumber] = useState<string | null>(null);
  const recentActivity = metrics?.recentActivity;
  const recentError = metrics?.errors?.recentActivity;

  const orders = (recentActivity || []).map((a) => {
    const initials = (a.customerName || "KH")
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(-2)
      .toUpperCase();
    const time = new Date(a.createdAt).toLocaleTimeString("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      hour: "2-digit",
      minute: "2-digit",
    });
    return {
      id: a.id,
      orderNumber: a.orderNumber,
      store: `#${a.orderNumber}`,
      item: a.listingTitle,
      image: a.listingImage,
      customer: a.customerName,
      amount: `+${a.amount.toLocaleString("vi-VN")}₫`,
      merchandiseTotal: a.merchandiseTotal,
      serviceFee: a.serviceFee,
      shippingFee: a.shippingFee,
      status: a.status,
      initials,
      time,
    };
  });

  return (
    <>
      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold text-foreground">
            Đơn Hàng Gần Đây (Giờ VN)
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground">
            Bấm vào đơn để mở dòng thời gian, thanh toán &amp; bút toán sổ cái.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 pt-1">
          {isError || recentError ? (
            <p className="py-6 text-center text-xs text-destructive">
              {recentError || "Không thể tải danh sách đơn gần đây."}
            </p>
          ) : orders.length > 0 ? (
            orders.map((order) => (
              <button
                key={order.id}
                type="button"
                onClick={() => setSelectedOrderNumber(order.orderNumber)}
                className="w-full text-left flex items-center justify-between gap-3 text-sm p-2 rounded-lg hover:bg-muted/60 transition cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ManagementThumbnail
                    src={order.image}
                    className="size-11"
                    fallback={<span className="text-xs font-bold text-primary">{order.initials}</span>}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-xs text-foreground truncate">
                      {order.customer}{" "}
                      <span className="text-muted-foreground font-normal font-mono">
                        • {order.store}
                      </span>
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {order.item}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 space-y-0.5">
                  <span className="font-bold text-xs text-foreground block">
                    {order.amount}
                  </span>
                  <div className="flex items-center justify-end gap-1">
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-mono">
                      {order.status}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground">
                      {order.time}
                    </span>
                  </div>
                </div>
              </button>
            ))
          ) : (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Chưa có giao dịch gần đây.
            </p>
          )}
        </CardContent>
      </Card>

      <AdminOrderTimelineDialog
        orderIdOrNumber={selectedOrderNumber}
        onClose={() => setSelectedOrderNumber(null)}
      />
    </>
  );
}
