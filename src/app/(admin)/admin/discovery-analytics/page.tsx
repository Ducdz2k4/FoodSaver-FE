"use client";

import React, { useState } from "react";
import Link from "next/link";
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
import { Badge } from "@/components/admin/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/admin/ui/select";
import { Eye, MousePointerClick, UtensilsCrossed, Landmark, Play, Loader2, ExternalLink } from "lucide-react";
import {
  useGetAdminDiscoveryMetricsQuery,
  useRunAdminAbBenchmarkMutation,
  useGetAdminRescueAuditQuery,
} from "@/redux/api/admin/adminDashboardApi";
import { toast } from "sonner";

export default function AdminDiscoveryAnalyticsPage() {
  const [days, setDays] = useState<number>(30);
  const [areaKey, setAreaKey] = useState<string>("ALL");
  const [surface, setSurface] = useState<string>("ALL");
  const [variant, setVariant] = useState<string>("ALL");

  const { data: metrics, isLoading, isError } = useGetAdminDiscoveryMetricsQuery({
    days,
    areaKey,
    surface,
    variant,
  });
  const { data: rescueAuditData } = useGetAdminRescueAuditQuery({ limit: 50 });
  const [runBenchmark, { data: abResult, isLoading: isRunningAb }] = useRunAdminAbBenchmarkMutation();

  const summary = metrics?.summary;
  const fairness = metrics?.fairness;
  const cohorts = metrics?.cohorts || [];
  const areaBreakdown = metrics?.areaBreakdown || [];
  const directOrders = metrics?.directOrders;
  const rescueAudit = rescueAuditData?.proposals || [];

  const handleRunAb = async () => {
    try {
      await runBenchmark().unwrap();
      toast.success("Đã chạy xong thí nghiệm mô phỏng A/B/C trên cùng ứng viên & nhãn độc lập.");
    } catch {
      toast.error("Không thể chạy thí nghiệm đối chứng lúc này");
    }
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6">
      <AdminPageHeader
        title="Hiệu quả Gợi ý & Kiểm toán Cứu tồn"
        description="Áp cùng phạm vi kỳ / khu vực / kênh / biến thể cho cả mẫu số và đơn hàng, tách riêng mô phỏng Offline khỏi số liệu kinh doanh thực."
      >
        <div className="flex flex-wrap items-center gap-2">
          <Select value={String(days)} onValueChange={(v) => setDays(Number(v))}>
            <SelectTrigger className="w-36 h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 ngày gần nhất</SelectItem>
              <SelectItem value="14">14 ngày gần nhất</SelectItem>
              <SelectItem value="30">30 ngày gần nhất</SelectItem>
            </SelectContent>
          </Select>

          <Select value={areaKey} onValueChange={setAreaKey}>
            <SelectTrigger className="w-48 h-9 text-xs">
              <SelectValue placeholder="Khu vực" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả khu vực</SelectItem>
              <SelectItem value="lien_chieu">Liên Chiểu</SelectItem>
              <SelectItem value="hai_chau">Hải Châu</SelectItem>
              <SelectItem value="son_tra">Sơn Trà</SelectItem>
              <SelectItem value="thanh_khe">Thanh Khê</SelectItem>
              <SelectItem value="da_nang">Trung tâm Đà Nẵng</SelectItem>
              <SelectItem value="UNKNOWN">Không xác định</SelectItem>
            </SelectContent>
          </Select>

          <Select value={surface} onValueChange={setSurface}>
            <SelectTrigger className="w-36 h-9 text-xs">
              <SelectValue placeholder="Kênh" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Mọi kênh</SelectItem>
              <SelectItem value="HOME">HOME</SelectItem>
              <SelectItem value="SEARCH">SEARCH</SelectItem>
              <SelectItem value="MAP">MAP</SelectItem>
              <SelectItem value="CHAT">CHAT</SelectItem>
              <SelectItem value="DIRECT">DIRECT</SelectItem>
            </SelectContent>
          </Select>

          <Button size="sm" onClick={handleRunAb} disabled={isRunningAb} className="gap-1.5 text-xs h-9 cursor-pointer">
            {isRunningAb ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3.5" />}
            <span>Chạy mô phỏng A/B/C</span>
          </Button>
        </div>
      </AdminPageHeader>

      {isError && (
        <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 text-xs text-destructive">
          Không thể tải số liệu hiệu quả gợi ý.
        </div>
      )}

      {/* Live Business Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          title="Lượt thấy hợp lệ (Cỡ mẫu)"
          value={summary ? summary.impressions.toLocaleString("vi-VN") : "—"}
          icon={<Eye className="size-5" />}
          description={
            summary
              ? `${summary.requestsCount} truy vấn • p50 ${summary.p50LatencyMs}ms / p95 ${summary.p95LatencyMs}ms`
              : "Đang tải"
          }
        />
        <AdminStatCard
          title="Lượt bấm (Click / Nhanh)"
          value={summary ? `${summary.clicks} / ${summary.fastClicks}` : "—"}
          icon={<MousePointerClick className="size-5" />}
          description={
            summary
              ? `Đơn chờ chốt: ${summary.pendingOrders ?? 0} • Tranh chấp: ${summary.disputedOrders ?? 0}`
              : "—"
          }
        />
        <AdminStatCard
          title="Phần hoàn tất / 1.000 thấy"
          value={
            summary
              ? summary.mealsPer1kImpressions !== null
                ? `${summary.mealsPer1kImpressions}`
                : "—"
              : "—"
          }
          icon={<UtensilsCrossed className="size-5" />}
          description={
            summary?.emptyRateReason
              ? summary.emptyRateReason
              : summary
              ? `Tổng ${summary.completedPortions} phần hoàn tất trong phạm vi lọc`
              : "—"
          }
        />
        <AdminStatCard
          title="Phí ròng / 1.000 thấy (Sổ cái)"
          value={
            summary
              ? summary.netFeePer1kImpressions !== null
                ? `${summary.netFeePer1kImpressions.toLocaleString("vi-VN")}₫`
                : "—"
              : "—"
          }
          icon={<Landmark className="size-5" />}
          description={
            summary?.emptyRateReason
              ? summary.emptyRateReason
              : summary
              ? `Phí ròng phạm vi lọc: ${summary.netPlatformFee.toLocaleString("vi-VN")}₫`
              : "—"
          }
        />
      </div>

      {/* Store Concentration / Fairness */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Độ phủ &amp; Tập trung theo quán (Kết quả thực tế)</CardTitle>
          <CardDescription className="text-xs">
            Đo lường độ đa dạng cửa hàng trong phạm vi bộ lọc đang chọn.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="p-3 rounded-lg border bg-card">
            <span className="text-muted-foreground block">Quán đủ điều kiện bán</span>
            <strong className="text-lg font-bold">{fairness?.eligiblePartnersCount ?? "—"}</strong>
          </div>
          <div className="p-3 rounded-lg border bg-card">
            <span className="text-muted-foreground block">Quán xuất hiện Top 10</span>
            <strong className="text-lg font-bold">{fairness?.partnersInTop10Count ?? "—"}</strong>
          </div>
          <div className="p-3 rounded-lg border bg-card">
            <span className="text-muted-foreground block">Tỷ trọng quán lớn nhất</span>
            <strong className="text-lg font-bold">
              {fairness ? `${fairness.topPartnerImpressionSharePct}%` : "—"}
            </strong>
          </div>
          <div className="p-3 rounded-lg border bg-card">
            <span className="text-muted-foreground block">Lượt thấy ưu tiên giải cứu</span>
            <strong className="text-lg font-bold">{fairness?.promotedImpressionsCount ?? "—"}</strong>
          </div>
        </CardContent>
      </Card>

      {/* Cohort Attribution Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Phễu quy nguồn theo nhóm thuật toán &amp; kênh</CardTitle>
          <CardDescription className="text-xs">
            Tử số và mẫu số dùng chung bộ lọc khu vực ({areaKey}). Đơn vào thẳng (DIRECT) tách riêng, thiếu khu vực phân vào Không xác định.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Biến thể / Kênh</TableHead>
                <TableHead className="text-right">Lượt thấy</TableHead>
                <TableHead className="text-right">Lượt bấm</TableHead>
                <TableHead className="text-right">Đơn gắn nguồn</TableHead>
                <TableHead className="text-right">Phần hoàn tất</TableHead>
                <TableHead className="text-right">Chưa chốt / Tranh chấp</TableHead>
                <TableHead className="text-right">Phần / 1k thấy</TableHead>
                <TableHead className="text-right">Phí ròng / 1k thấy</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center text-xs text-muted-foreground">
                    Đang tải số liệu đối soát...
                  </TableCell>
                </TableRow>
              ) : (
                <>
                  {cohorts.map((c: any, idx: number) => (
                    <TableRow key={`${c.variant}-${c.surface}-${idx}`}>
                      <TableCell className="font-medium text-xs">
                        <Badge variant="outline" className="mr-1.5">{c.variant}</Badge>
                        <span className="text-muted-foreground">{c.surface}</span>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">{c.impressions}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{c.clicks}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{c.attributedOrders}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{c.completedPortions}</TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {c.pendingOrders} / {c.disputedOrders}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {c.mealsPer1kImpressions !== null ? c.mealsPer1kImpressions : "— (0 thấy)"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {c.netFeePer1kImpressions !== null
                          ? `${c.netFeePer1kImpressions.toLocaleString("vi-VN")}₫`
                          : "— (0 thấy)"}
                      </TableCell>
                    </TableRow>
                  ))}
                  {directOrders && (
                    <TableRow className="bg-muted/40">
                      <TableCell className="font-semibold text-xs">
                        <Badge variant="secondary" className="mr-1.5">DIRECT</Badge>
                        Mua trực tiếp (Thiếu khu vực: {directOrders.unknownAreaOrdersCount || 0})
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">—</TableCell>
                      <TableCell className="text-right font-mono text-xs">—</TableCell>
                      <TableCell className="text-right font-mono text-xs">{directOrders.ordersCount}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{directOrders.completedPortions}</TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {directOrders.pendingOrders} / {directOrders.disputedOrders}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">—</TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {directOrders.netPlatformFee.toLocaleString("vi-VN")}₫
                      </TableCell>
                    </TableRow>
                  )}
                </>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Area Breakdown */}
      {areaBreakdown.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Phân bổ theo khu vực</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Khu vực</TableHead>
                  <TableHead className="text-right">Lượt thấy</TableHead>
                  <TableHead className="text-right">Đơn trực tiếp</TableHead>
                  <TableHead className="text-right">Phần hoàn tất</TableHead>
                  <TableHead className="text-right">Chờ chốt / Tranh chấp</TableHead>
                  <TableHead className="text-right">Phí ròng</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {areaBreakdown.map((a: any) => (
                  <TableRow key={a.areaKey} className="text-xs">
                    <TableCell className="font-medium">
                      {a.areaLabel} <span className="font-mono text-muted-foreground">({a.areaKey})</span>
                    </TableCell>
                    <TableCell className="text-right font-mono">{a.impressions}</TableCell>
                    <TableCell className="text-right font-mono">{a.directOrders}</TableCell>
                    <TableCell className="text-right font-mono">{a.completedPortions}</TableCell>
                    <TableCell className="text-right font-mono">{a.pendingOrders} / {a.disputedOrders}</TableCell>
                    <TableCell className="text-right font-mono">{a.netPlatformFee.toLocaleString("vi-VN")}₫</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Offline Simulation Benchmark (Explicitly Separated from Business Results) */}
      {abResult && (
        <Card className="border-dashed">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">
                Chỉ số mô phỏng Offline A/B/C ({abResult.scenariosCount} kịch bản)
              </CardTitle>
              <Badge variant="outline">MÔ PHỎNG OFFLINE (TÁCH KHỎI DOANH SỐ THỰC)</Badge>
            </div>
            <CardDescription className="text-xs">
              Chạy trên cùng tập ứng viên, cùng đồng hồ ({new Date(abResult.evaluatedAt).toLocaleString("vi-VN")}) và nhãn độ liên quan độc lập. Phiên không có ứng viên/nhãn hợp lệ sẽ báo Thiếu dữ liệu.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Biến thể</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">NDCG@5 (Nhãn độc lập)</TableHead>
                  <TableHead className="text-right">Vi phạm cứng</TableHead>
                  <TableHead className="text-right">Số quán TB Top 10</TableHead>
                  <TableHead className="text-right">p50 / p95 (ms)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(abResult.results || []).map((r: any) => (
                  <TableRow key={r.variant} className="text-xs">
                    <TableCell className="font-semibold">{r.variant}</TableCell>
                    <TableCell>
                      <Badge variant={r.status === "OK" ? "default" : "secondary"} className="text-[10px]">
                        {r.status === "OK" ? `Hợp lệ (${r.validScenariosCount})` : "Thiếu dữ liệu"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {r.avgNdcgAt5 !== null ? r.avgNdcgAt5 : "Thiếu dữ liệu"}
                    </TableCell>
                    <TableCell className="text-right font-mono">{r.hardConstraintViolations}</TableCell>
                    <TableCell className="text-right font-mono">{r.avgPartnersInTop10}</TableCell>
                    <TableCell className="text-right font-mono">{r.p50LatencyMs} / {r.p95LatencyMs}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Rescue Proposals Audit */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Lịch sử kiểm toán đề xuất cứu tồn</CardTitle>
          <CardDescription className="text-xs">
            Theo dõi thời điểm đề xuất, phương án chọn, dự kiến so với thực tế sau quyết định và liên kết về lô / quán.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lô / Quán</TableHead>
                <TableHead>Thời điểm (Đề xuất / Quyết định)</TableHead>
                <TableHead>Phương án &amp; AI</TableHead>
                <TableHead className="text-right">Giá</TableHead>
                <TableHead className="text-right">Dự kiến / Thực tế</TableHead>
                <TableHead className="text-right">Liên kết</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rescueAudit.length > 0 ? (
                rescueAudit.map((p: any) => (
                  <TableRow key={p.id} className="text-xs">
                    <TableCell>
                      <strong className="block">{p.listingTitle}</strong>
                      <span className="text-muted-foreground">{p.partnerName}</span>
                    </TableCell>
                    <TableCell className="font-mono text-[11px] text-muted-foreground">
                      <div>ĐX: {new Date(p.computedAt).toLocaleString("vi-VN")}</div>
                      <div>QĐ: {p.decidedAt ? new Date(p.decidedAt).toLocaleString("vi-VN") : "Chưa chốt"}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="mr-1">{p.decisionAction || p.recommendedAction}</Badge>
                      <span className="text-[11px] text-muted-foreground block mt-0.5">
                        {p.status} • {p.reasonCode} • AI: {p.aiStatus}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {p.currentPrice.toLocaleString("vi-VN")}₫
                      {p.proposedPrice ? ` → ${p.proposedPrice.toLocaleString("vi-VN")}₫` : ""}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      <div>Dự kiến: {p.baselineForecastQty} phần ({p.baselinePartnerNet.toLocaleString("vi-VN")}₫)</div>
                      <div className="text-muted-foreground">
                        Thực tế: {p.actualSoldQty !== null ? `${p.actualSoldQty} phần` : "Chưa chốt ca"}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Link href="/admin/listings" className="inline-flex items-center gap-1 text-primary hover:underline">
                        <span>Xem lô</span>
                        <ExternalLink className="size-3" />
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-xs text-muted-foreground">
                    Chưa có đề xuất cứu tồn nào được ghi nhận.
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
