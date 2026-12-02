"use client";

import Link from "next/link";
import { Badge } from "@/components/admin/ui/badge";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/admin/ui/card";
import { Utensils, DollarSign, Store, ShieldCheck, AlertCircle, Landmark } from "lucide-react";
import { useGetAdminDashboardMetricsQuery } from "@/redux/api/admin/adminDashboardApi";

export function SectionCards() {
  const { data: metrics, isLoading, isError } = useGetAdminDashboardMetricsQuery();
  const kpi = metrics?.kpi;
  const errors = metrics?.errors || {};
  const periodLabel = metrics?.periodLabel || "Từ trước đến nay";

  const formatMoney = (val?: number) =>
    val !== undefined ? `${val.toLocaleString("vi-VN")}₫` : "—";

  return (
    <div className="space-y-4 px-4 lg:px-6">
      {/* Banner báo lỗi nguồn dữ liệu nếu API dashboard lỗi hoàn toàn */}
      {isError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive flex items-center gap-2">
          <AlertCircle className="size-4 shrink-0" />
          <span>Không thể tải dữ liệu tổng quan từ máy chủ Backend.</span>
        </div>
      )}

      {/* 4 KPI Chính */}
      <div className="grid grid-cols-1 gap-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card">
        {/* 1. GMV (Tiền hàng) & Phân tách 3 lớp tiền */}
        <Card className="@container/card border-border">
          <CardHeader>
            <CardDescription className="flex items-center justify-between text-xs font-medium">
              <span>GMV tiền hàng (VND)</span>
              <DollarSign className="size-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums @[250px]/card:text-3xl text-foreground">
              {errors.orders ? "Lỗi nguồn đơn" : isLoading ? "..." : formatMoney(kpi?.gmv)}
            </CardTitle>
            <CardAction>
              <Badge variant="outline" className="border-primary/30 text-primary font-semibold text-[11px]">
                {periodLabel}
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1 text-xs text-muted-foreground">
            {errors.orders ? (
              <span className="text-destructive">{errors.orders}</span>
            ) : (
              <>
                <div className="font-medium text-foreground">
                  Khách thanh toán: {formatMoney(kpi?.customerPaidTotal)}
                </div>
                <div>
                  Gồm ship {formatMoney(kpi?.shippingFeeTotal)} • Giảm {formatMoney(kpi?.discountTotal)}
                </div>
              </>
            )}
          </CardFooter>
        </Card>

        {/* 2. Phí nền tảng thực (Sổ cái) */}
        <Card className="@container/card border-border">
          <CardHeader>
            <CardDescription className="flex items-center justify-between text-xs font-medium">
              <span>Phí nền tảng ròng (Sổ cái)</span>
              <Landmark className="size-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums @[250px]/card:text-3xl text-foreground">
              {errors.ledger ? "Lỗi sổ cái" : isLoading ? "..." : formatMoney(kpi?.platformFeeNet)}
            </CardTitle>
            <CardAction>
              <Badge variant="outline" className="border-primary/30 text-primary font-semibold text-[11px]">
                {periodLabel}
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1 text-xs text-muted-foreground">
            {errors.ledger ? (
              <span className="text-destructive">{errors.ledger}</span>
            ) : (
              <>
                <div className="font-medium text-foreground">Credit trừ Debit trên platform_revenue</div>
                <div>Tách biệt hoàn toàn với GMV &amp; phí giao hàng</div>
              </>
            )}
          </CardFooter>
        </Card>

        {/* 3. Số phần / đơn hoàn tất */}
        <Card className="@container/card border-border">
          <CardHeader>
            <CardDescription className="flex items-center justify-between text-xs font-medium">
              <span>Phần ăn giải cứu (Phần)</span>
              <Utensils className="size-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums @[250px]/card:text-3xl text-foreground">
              {errors.orders
                ? "Lỗi nguồn đơn"
                : isLoading
                ? "..."
                : kpi
                ? `${kpi.totalMealsRescued.toLocaleString("vi-VN")} phần`
                : "—"}
            </CardTitle>
            <CardAction>
              <Badge variant="outline" className="border-primary/30 text-primary font-semibold text-[11px]">
                {kpi ? `${kpi.completedOrdersCount} đơn` : periodLabel}
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1 text-xs text-muted-foreground">
            {errors.orders ? (
              <span className="text-destructive">{errors.orders}</span>
            ) : (
              <>
                <div className="font-medium text-foreground">
                  Tiết kiệm cho khách: {formatMoney(kpi?.totalSavedByUsers)}
                </div>
                <div>
                  {kpi && kpi.missingReferencePriceCount > 0
                    ? `${kpi.missingReferencePriceCount} đơn cũ thiếu giá tham chiếu`
                    : `Ngày kinh doanh VN: ${metrics?.businessDateVn || "—"}`}
                </div>
              </>
            )}
          </CardFooter>
        </Card>

        {/* 4. Lô đang mở bán đủ điều kiện */}
        <Card className="@container/card border-border">
          <CardHeader>
            <CardDescription className="flex items-center justify-between text-xs font-medium">
              <span>Lô còn bán được (Hiện tại)</span>
              <ShieldCheck className="size-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums @[250px]/card:text-3xl text-foreground">
              {errors.listings
                ? "Lỗi nguồn lô"
                : isLoading
                ? "..."
                : kpi?.activeListingsCount !== undefined
                ? `${kpi.activeListingsCount} lô`
                : "—"}
            </CardTitle>
            <CardAction>
              <Badge variant="outline" className="border-primary/30 text-primary font-semibold text-[11px]">
                Hiện tại
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1 text-xs text-muted-foreground">
            {errors.listings ? (
              <span className="text-destructive">{errors.listings}</span>
            ) : (
              <>
                <div className="font-medium text-foreground">
                  {kpi?.verifiedPartnersCount ?? 0} quán mở bán ({kpi?.suspendedPartnersCount ?? 0} đình chỉ)
                </div>
                <div>AVAILABLE / EXPIRING_SOON, còn hạn &amp; tồn dương</div>
              </>
            )}
          </CardFooter>
        </Card>
      </div>

      {/* Hàng chờ duyệt thời điểm hiện tại - bấm đi thẳng tới danh sách tương ứng */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link
          href="/admin/partners/pending"
          className="flex items-center justify-between rounded-xl border bg-card px-4 py-3 text-xs hover:border-primary/50 transition"
        >
          <div className="flex items-center gap-2.5">
            <Store className="size-4 text-primary" />
            <div>
              <span className="font-semibold text-foreground block">Hồ sơ quán chờ duyệt</span>
              <span className="text-[11px] text-muted-foreground">Bấm để mở danh sách hiện tại</span>
            </div>
          </div>
          <Badge variant={kpi?.pendingPartnersCount ? "default" : "outline"} className="font-mono">
            {errors.queues ? "Lỗi" : kpi?.pendingPartnersCount ?? 0}
          </Badge>
        </Link>

        <Link
          href="/admin/safety-reports"
          className="flex items-center justify-between rounded-xl border bg-card px-4 py-3 text-xs hover:border-primary/50 transition"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="size-4 text-destructive" />
            <div>
              <span className="font-semibold text-foreground block">Sự cố ATTP đang mở</span>
              <span className="text-[11px] text-muted-foreground">OPEN + REVIEWING hiện tại</span>
            </div>
          </div>
          <Badge variant={kpi?.openSafetyReportsCount ? "destructive" : "outline"} className="font-mono">
            {errors.queues ? "Lỗi" : kpi?.openSafetyReportsCount ?? 0}
          </Badge>
        </Link>

        <Link
          href="/admin/payouts"
          className="flex items-center justify-between rounded-xl border bg-card px-4 py-3 text-xs hover:border-primary/50 transition"
        >
          <div className="flex items-center gap-2.5">
            <Landmark className="size-4 text-amber-600" />
            <div>
              <span className="font-semibold text-foreground block">Yêu cầu rút tiền chờ xử lý</span>
              <span className="text-[11px] text-muted-foreground">REQUESTED + PROCESSING + RECONCILING</span>
            </div>
          </div>
          <Badge variant={kpi?.pendingPayoutsCount ? "secondary" : "outline"} className="font-mono">
            {errors.queues ? "Lỗi" : kpi?.pendingPayoutsCount ?? 0}
          </Badge>
        </Link>
      </div>
    </div>
  );
}
