"use client";

import React, { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Badge } from "@/components/ui/badge";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useGetPartnerRevenueAnalyticsQuery } from "@/redux/api/orderApi";
import { formatVietnamDateTime } from "@/lib/dateUtils";
import { Loader2, TrendingUp, Wallet, ShoppingBag, ReceiptText } from "lucide-react";

const revenueChartConfig = {
  gmv: {
    label: "Tiền hàng (GMV)",
    color: "#0ea5e9",
  },
  netRevenue: {
    label: "Quán thực nhận",
    color: "#00615f",
  },
} satisfies ChartConfig;

const ordersChartConfig = {
  ordersCount: {
    label: "Đơn hoàn tất",
    color: "#00615f",
  },
  portionsCount: {
    label: "Phần ăn đã cứu",
    color: "#10b981",
  },
} satisfies ChartConfig;

export default function PartnerAnalyticsPage() {
  const [period, setPeriod] = useState<"7d" | "30d" | "90d">("30d");
  const { data, isLoading, isFetching } = useGetPartnerRevenueAnalyticsQuery({ period });

  const summary = data?.summary || {
    totalGmv: 0,
    totalPlatformFee: 0,
    totalNetRevenue: 0,
    totalOrders: 0,
    totalPortions: 0,
    avgOrderValue: 0,
  };
  const paymentBreakdown = data?.paymentBreakdown || {
    onlineGmv: 0,
    onlineOrders: 0,
    codGmv: 0,
    codOrders: 0,
  };
  const dailySeries = data?.dailySeries || [];
  const topListings = data?.topListings || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#00615f] tracking-tight">
            Thống kê doanh thu
          </h1>
          <p className="text-xs sm:text-sm text-stone-500">
            Theo dõi doanh thu GMV, phí nền tảng và tiền quán thực nhận theo từng ngày (giờ Việt Nam).
          </p>
        </div>

        <div className="flex items-center gap-3">
          {data?.asOf && (
            <span className="text-[11px] text-stone-500 hidden md:inline">
              Cập nhật: <strong>{formatVietnamDateTime(data.asOf)}</strong>
            </span>
          )}
          <ToggleGroup
            type="single"
            value={period}
            onValueChange={(val) => {
              if (val === "7d" || val === "30d" || val === "90d") setPeriod(val);
            }}
            variant="outline"
            className="bg-white"
          >
            <ToggleGroupItem value="7d" className="text-xs font-bold px-3">
              7 ngày
            </ToggleGroupItem>
            <ToggleGroupItem value="30d" className="text-xs font-bold px-3">
              30 ngày
            </ToggleGroupItem>
            <ToggleGroupItem value="90d" className="text-xs font-bold px-3">
              90 ngày
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      {/* KPI Summary Cards (shadcn/ui Card) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-2xl border-stone-200/90 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-bold text-stone-500 flex items-center justify-between">
              <span>Tổng tiền hàng (GMV)</span>
              <TrendingUp className="size-4 text-sky-600" />
            </CardDescription>
            <CardTitle className="text-2xl font-black text-stone-900">
              {summary.totalGmv.toLocaleString("vi-VN")}đ
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-stone-500">
            Trung bình {summary.avgOrderValue.toLocaleString("vi-VN")}đ / đơn
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-stone-200/90 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-bold text-stone-500 flex items-center justify-between">
              <span>Quán thực nhận</span>
              <Wallet className="size-4 text-[#00615f]" />
            </CardDescription>
            <CardTitle className="text-2xl font-black text-[#00615f]">
              {summary.totalNetRevenue.toLocaleString("vi-VN")}đ
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-stone-500">
            Sau trừ phí sàn {summary.totalPlatformFee.toLocaleString("vi-VN")}đ
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-stone-200/90 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-bold text-stone-500 flex items-center justify-between">
              <span>Đơn hoàn tất &amp; Suất cứu</span>
              <ShoppingBag className="size-4 text-emerald-600" />
            </CardDescription>
            <CardTitle className="text-2xl font-black text-stone-900">
              {summary.totalOrders} đơn
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-stone-500">
            Tổng {summary.totalPortions} suất ăn đã giải cứu
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-stone-200/90 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-bold text-stone-500 flex items-center justify-between">
              <span>Cơ cấu thanh toán</span>
              <ReceiptText className="size-4 text-amber-600" />
            </CardDescription>
            <CardTitle className="text-base font-black text-stone-900">
              Online: {paymentBreakdown.onlineOrders} · COD: {paymentBreakdown.codOrders}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-stone-500 space-y-0.5">
            <div>Online: {paymentBreakdown.onlineGmv.toLocaleString("vi-VN")}đ</div>
            <div>COD: {paymentBreakdown.codGmv.toLocaleString("vi-VN")}đ</div>
          </CardContent>
        </Card>
      </div>

      {/* Area Chart: Doanh thu GMV vs Quán thực nhận */}
      <Card className="rounded-3xl border-stone-200/90 shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-black text-stone-900">
                Biểu đồ doanh thu theo ngày ({period === "7d" ? "7 ngày" : period === "90d" ? "90 ngày" : "30 ngày"})
              </CardTitle>
              <CardDescription className="text-xs">
                So sánh tổng tiền hàng (GMV) và doanh thu thực nhận của quán mỗi ngày
              </CardDescription>
            </div>
            <CardAction>
              {isFetching && <Loader2 className="size-4 animate-spin text-[#00615f]" />}
            </CardAction>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="h-[280px] flex items-center justify-center">
              <Loader2 className="size-6 animate-spin text-[#00615f]" />
            </div>
          ) : (
            <ChartContainer config={revenueChartConfig} className="h-[280px] w-full">
              <AreaChart data={dailySeries} margin={{ left: 8, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="fillGmv" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-gmv)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--color-gmv)" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="fillNet" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-netRevenue)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="var(--color-netRevenue)" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={24}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={64}
                  tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      indicator="dot"
                      formatter={(value, name) => (
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-muted-foreground">{name}</span>
                          <span className="font-mono font-bold">
                            {Number(value).toLocaleString("vi-VN")}đ
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Area
                  dataKey="gmv"
                  type="monotone"
                  fill="url(#fillGmv)"
                  stroke="var(--color-gmv)"
                  strokeWidth={2}
                />
                <Area
                  dataKey="netRevenue"
                  type="monotone"
                  fill="url(#fillNet)"
                  stroke="var(--color-netRevenue)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      {/* Bottom Grid: Bar Chart (Orders & Portions) + Top Selling Listings Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-6 rounded-3xl border-stone-200/90 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-black text-stone-900">
              Sản lượng đơn &amp; suất giải cứu
            </CardTitle>
            <CardDescription className="text-xs">
              Số lượng đơn hoàn tất và phần ăn giải cứu mỗi ngày
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={ordersChartConfig} className="h-[240px] w-full">
              <BarChart data={dailySeries} margin={{ left: 4, right: 4, top: 8 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={32} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="ordersCount" fill="var(--color-ordersCount)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="portionsCount" fill="var(--color-portionsCount)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6 rounded-3xl border-stone-200/90 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-black text-stone-900">
              Top món đóng góp doanh thu cao nhất
            </CardTitle>
            <CardDescription className="text-xs">
              Xếp hạng theo tiền quán thực nhận trong kỳ đã chọn
            </CardDescription>
          </CardHeader>
          <CardContent>
            {topListings.length === 0 ? (
              <p className="text-xs text-stone-500 py-8 text-center">
                Chưa có đơn hoàn tất trong khoảng thời gian này.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Món ăn</TableHead>
                    <TableHead className="text-right">Suất</TableHead>
                    <TableHead className="text-right">Thực nhận</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topListings.map((item, idx) => (
                    <TableRow key={item.listingId}>
                      <TableCell className="font-medium text-xs">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px]">
                            #{idx + 1}
                          </Badge>
                          <span className="truncate max-w-[200px]">{item.title}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right text-xs font-bold">
                        {item.portionsCount}
                      </TableCell>
                      <TableCell className="text-right text-xs font-black text-[#00615f]">
                        {item.netRevenue.toLocaleString("vi-VN")}đ
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
