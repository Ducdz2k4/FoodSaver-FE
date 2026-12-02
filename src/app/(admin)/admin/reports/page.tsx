"use client";

import React, { useState } from "react";
import { AdminPageHeader, AdminStatCard } from "@/components/admin";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/admin/ui/card";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/admin/ui/table";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { Badge } from "@/components/admin/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/admin/ui/select";
import { UtensilsCrossed, Leaf, DollarSign, Download, Loader2, AlertTriangle } from "lucide-react";
import { useGetAdminESGReportsQuery } from "@/redux/api/admin/adminDashboardApi";
import { toast } from "sonner";

export default function AdminReportsPage() {
  const [year, setYear] = useState("ALL");
  const [fromMonth, setFromMonth] = useState("");
  const [toMonth, setToMonth] = useState("");

  const { data: esgData, isLoading, isError } = useGetAdminESGReportsQuery({
    year,
    fromMonth: fromMonth || undefined,
    toMonth: toMonth || undefined,
  });
  const [isExporting, setIsExporting] = useState(false);

  const handleExportCsv = async () => {
    try {
      setIsExporting(true);
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const params = new URLSearchParams();
      if (year && year !== "ALL") params.set("year", year);
      if (fromMonth) params.set("fromMonth", fromMonth);
      if (toMonth) params.set("toMonth", toMonth);
      const qs = params.toString();

      const res = await fetch(`${apiBase}/api/v1/admin/reports/export${qs ? `?${qs}` : ""}`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        let message = "Không thể kết xuất báo cáo CSV";
        try {
          const errJson = await res.json();
          if (errJson?.message) message = errJson.message;
        } catch {
          // ignore non-json error
        }
        throw new Error(message);
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `foodsaver-esg-report-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      toast.success("Đã tải xuống file báo cáo CSV thành công!");
    } catch (err: any) {
      toast.error(err?.message || "Lỗi khi tải file báo cáo");
    } finally {
      setIsExporting(false);
    }
  };

  const summary = esgData?.summary;
  const assumptions = esgData?.assumptions;
  const monthlyData = esgData?.monthlyBreakdown || [];

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6">
      <AdminPageHeader
        title="Báo cáo phát triển & Tác động ESG"
        description="Phân tích theo ngày hoàn tất tại Việt Nam (UTC+7), dùng giá tham chiếu tại thời điểm đơn và làm tròn cuối kỳ."
      >
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 text-xs h-9 cursor-pointer"
          disabled={isExporting}
          onClick={handleExportCsv}
        >
          {isExporting ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
          <span>{isExporting ? "Đang xuất CSV..." : "Xuất CSV đúng bộ lọc"}</span>
        </Button>
      </AdminPageHeader>

      {isError && (
        <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 text-xs text-destructive">
          Không thể tải dữ liệu báo cáo ESG.
        </div>
      )}

      {/* Bộ lọc kỳ báo cáo */}
      <Card>
        <CardContent className="p-4 flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold">Năm:</span>
            <Select value={year} onValueChange={setYear}>
              <SelectTrigger className="w-28 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả</SelectItem>
                <SelectItem value="2025">2025</SelectItem>
                <SelectItem value="2026">2026</SelectItem>
                <SelectItem value="2027">2027</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold">Từ tháng:</span>
            <Input
              type="month"
              value={fromMonth}
              onChange={(e) => setFromMonth(e.target.value)}
              className="w-40 h-8 text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold">Đến tháng:</span>
            <Input
              type="month"
              value={toMonth}
              onChange={(e) => setToMonth(e.target.value)}
              className="w-40 h-8 text-xs"
            />
          </div>

          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-xs"
            onClick={() => {
              setYear("ALL");
              setFromMonth("");
              setToMonth("");
            }}
          >
            Đặt lại
          </Button>
        </CardContent>
      </Card>

      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <AdminStatCard
          title="Ước tính thực phẩm giải cứu"
          value={summary ? `${summary.totalKgRescued.toLocaleString("vi-VN")} kg` : "—"}
          icon={<UtensilsCrossed className="size-5" />}
          description={
            summary
              ? `${summary.totalPortions} phần từ ${summary.completedOrdersCount} đơn hoàn tất`
              : "Đang tải"
          }
        />

        <AdminStatCard
          title="Ước tính CO₂ giảm phát thải"
          value={summary ? `${summary.totalCo2Avoided.toLocaleString("vi-VN")} kg CO₂e` : "—"}
          icon={<Leaf className="size-5" />}
          description={
            summary
              ? `~${summary.treesEquivalent} cây xanh • Hệ số ${assumptions?.co2KgPerKg ?? 2.5} kg/kg`
              : "Đang tải"
          }
        />

        <AdminStatCard
          title="Tiết kiệm cho người mua"
          value={summary ? `${summary.totalSavedMoney.toLocaleString("vi-VN")}₫` : "—"}
          icon={<DollarSign className="size-5" />}
          description={
            summary && summary.missingReferencePriceCount > 0
              ? `Có ${summary.missingReferencePriceCount} đơn cũ thiếu giá tham chiếu gốc`
              : "Tính theo giá gốc & giá mua tại thời điểm đơn"
          }
        />
      </div>

      {/* Ghi chú thiếu dữ liệu tham chiếu + Phương pháp ước tính */}
      {summary && summary.missingReferencePriceCount > 0 && (
        <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-50/40 text-xs text-amber-900 flex items-center gap-2">
          <AlertTriangle className="size-4 text-amber-600 shrink-0" />
          <span>
            Có <strong>{summary.missingReferencePriceCount}</strong> đơn hoàn tất ({summary.missingReferencePortions} phần) được tạo trước khi lưu snapshot giá gốc nên tách riêng vào nhóm thiếu dữ liệu tham chiếu (không tự suy diễn từ giá hiện tại của lô).
          </span>
        </div>
      )}

      {/* Monthly Breakdown Table */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Chi tiết theo tháng hoàn tất (Giờ Việt Nam)</CardTitle>
              <CardDescription className="text-xs">
                {assumptions?.note} {assumptions?.roundingRule}
              </CardDescription>
            </div>
            {assumptions && (
              <Badge variant="outline" className="font-mono text-[11px]">
                {assumptions.version} • {assumptions.kgPerPortion}kg/phần • Chốt:{" "}
                {esgData?.snapshotAt ? new Date(esgData.snapshotAt).toLocaleTimeString("vi-VN") : "—"}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kỳ (VN)</TableHead>
                <TableHead className="text-right">Đơn / Phần</TableHead>
                <TableHead className="text-right">Khối lượng (kg)</TableHead>
                <TableHead className="text-right">CO₂e (kg)</TableHead>
                <TableHead className="text-right">Cây tương đương</TableHead>
                <TableHead className="text-right">Tiết kiệm (VND)</TableHead>
                <TableHead className="text-right">Thiếu giá gốc</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-xs text-muted-foreground">
                    Đang tổng hợp báo cáo ESG...
                  </TableCell>
                </TableRow>
              ) : monthlyData.length > 0 ? (
                monthlyData.map((row) => (
                  <TableRow key={row.month} className="text-xs">
                    <TableCell className="font-semibold font-mono">{row.month}</TableCell>
                    <TableCell className="text-right font-mono">
                      {row.ordersCount} đơn / {row.portions} phần
                    </TableCell>
                    <TableCell className="text-right font-mono">{row.kg} kg</TableCell>
                    <TableCell className="text-right font-mono">{row.co2} kg</TableCell>
                    <TableCell className="text-right font-mono">{row.treesEquivalent}</TableCell>
                    <TableCell className="text-right font-semibold">
                      {row.saved.toLocaleString("vi-VN")}₫
                    </TableCell>
                    <TableCell className="text-right font-mono text-muted-foreground">
                      {row.missingReferencePriceCount} đơn
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-xs text-muted-foreground">
                    Không có đơn hoàn tất trong kỳ đã chọn (CSV xuất sẽ gồm tiêu đề và dòng tổng 0).
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
