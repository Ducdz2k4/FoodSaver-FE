"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Coins, PackageCheck, Star, Wallet } from "lucide-react";
import { AdminEmptyState, AdminOrderTimelineDialog, AdminPageHeader, AdminStatCard } from "@/components/admin";
import { Button } from "@/components/admin/ui/button";
import { Badge } from "@/components/admin/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/admin/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/admin/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/admin/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/ui/table";
import { ManagementThumbnail } from "@/components/common/ManagementThumbnail";
import { BankIdentity } from "@/components/common/BankIdentity";
import { useGetPartnerInsightsQuery, type InsightsTab, type PeriodInput } from "@/redux/api/admin/adminPartnerPortfolioApi";
import { BUSINESS_LABELS, count, formatDate, initialPeriod, PartnerStatus, PeriodPicker, rankValue, ReportPagination, vnd } from "./PartnerReportControls";
import { PartnerTrend } from "./PartnerCharts";

const orderStates: Record<string, string> = {
  PENDING: "Chờ quán", AWAITING_PAYMENT: "Chờ thanh toán", PAID: "Đã thanh toán", ACCEPTED: "Quán đã nhận",
  PREPARING: "Đang chuẩn bị", READY: "Sẵn sàng", HANDED_OVER: "Đã bàn giao", COMPLETED: "Hoàn tất",
  CANCELLED: "Đã hủy", REJECTED: "Bị từ chối", EXPIRED: "Hết hạn", DISPUTED: "Tranh chấp",
};
const ledgerLabels: Record<string, string> = {
  ORDER_SETTLEMENT: "Quyết toán đơn online", CASH_RECEIVABLE_BOOKING: "Ghi nợ phí COD",
  COD_WALLET_OFFSET: "Cấn phí COD", RELEASE_PENDING_TO_AVAILABLE: "Chuyển sang ví khả dụng",
  REFUND_TRANSACTION: "Ghi nhận phải hoàn", REFUND_PAID: "Đã chi hoàn",
  PAYOUT_REQUEST: "Giữ tiền chờ chi", PAYOUT_COMPLETED: "Hoàn tất rút", PAYOUT_REVERSAL: "Hoàn tiền giữ cho payout",
};
const holdLabels: Record<string, string> = {
  OPEN_SAFETY_REPORT: "Còn sự cố ATTP mở", REFUND_RECONCILIATION: "Đơn có khoản hoàn cần đối chiếu",
  WALLET_LEDGER_MISMATCH: "Số dư chưa khớp sổ cái", MISSING_OR_DUPLICATE_SETTLEMENT: "Thiếu hoặc trùng bút toán quyết toán",
  MISSING_PARTNER_CREDIT: "Thiếu khoản có của quán", LEGACY_RELEASE_UNALLOCATED: "Khoản giải phóng cũ chưa truy được về đơn",
};
const caseLabels: Record<string, string> = { OPEN: "Mới tiếp nhận", REVIEWING: "Đang xem xét", RESOLVED: "Đã giải quyết", REJECTED: "Bác bỏ" };

function comparison(current: number, previous: number, format: (value: number) => string) {
  const delta = current - previous;
  if (!previous) return `${delta > 0 ? "+" : ""}${format(delta)} so với kỳ trước`;
  return `${delta > 0 ? "+" : ""}${count(delta / Math.abs(previous) * 100)}% so với kỳ trước`;
}

export function PartnerInsightsView({ id, suppliedPeriod }: { id: string; suppliedPeriod?: PeriodInput }) {
  const [period, setPeriod] = useState(() => suppliedPeriod ?? initialPeriod());
  const [tab, setTab] = useState<InsightsTab>("overview");
  const [page, setPage] = useState(1);
  const [casePage, setCasePage] = useState(1);
  const [orderStatus, setOrderStatus] = useState("");
  const [timeline, setTimeline] = useState<string | null>(null);
  const { currentData: report, isError, isFetching, refetch } = useGetPartnerInsightsQuery({
    id, ...period, tab, page, casePage, orderStatus,
  }, { refetchOnMountOrArgChange: true, pollingInterval: 60000 });
  const partner = report?.partner;
  const metrics = report?.metrics;
  const activity = report?.activity;
  const finance = report?.finance;

  return <main className="flex flex-col gap-5 p-4 md:p-6">
    <Button asChild variant="ghost" className="w-fit"><Link href="/admin/partners"><ArrowLeft /> Quản lý đối tác</Link></Button>
    <AdminPageHeader title={partner?.name ?? "Hồ sơ kinh doanh"} description={partner?.address}>
      {partner && <PartnerStatus partner={partner} />}
    </AdminPageHeader>
    {partner && <Card><CardContent className="flex flex-wrap items-center gap-3 text-sm">
      <ManagementThumbnail src={partner.avatar} fallback={<span>{partner.name.slice(0, 1)}</span>} className="size-12" />
      <div className="flex-1">
        <p className="font-semibold">{BUSINESS_LABELS[partner.businessType] ?? partner.businessType}</p>
        <p className="text-xs text-muted-foreground">{partner.phone || "Chưa có số liên hệ"} · Xác minh {formatDate(partner.verifiedAt)}</p>
        {partner.suspendedReason && <p className="mt-1 text-xs text-destructive">{partner.suspendedReason}</p>}
      </div>
      <Button asChild variant="outline" size="sm"><Link href={{ pathname: "/admin/partners/pending", query: { search: partner.name } }}>Hồ sơ và hậu kiểm</Link></Button>
    </CardContent></Card>}
    <Card><CardContent><PeriodPicker period={period} onChange={(next) => { setPeriod(next); setPage(1); setCasePage(1); }} /></CardContent></Card>
    <Tabs value={tab} onValueChange={(value) => { setTab(value as InsightsTab); setPage(1); setCasePage(1); }}>
      <TabsList className="max-w-full">
        <TabsTrigger value="overview">Tổng quan</TabsTrigger><TabsTrigger value="orders">Đơn và lô</TabsTrigger>
        <TabsTrigger value="finance">Phí và ví</TabsTrigger><TabsTrigger value="quality">Đánh giá &amp; ATTP</TabsTrigger>
      </TabsList>
    </Tabs>
    {tab === "orders" && <Select value={orderStatus || "ALL"} onValueChange={(value) => { setOrderStatus(value === "ALL" ? "" : value); setPage(1); }}>
      <SelectTrigger aria-label="Trạng thái đơn"><SelectValue /></SelectTrigger>
      <SelectContent><SelectItem value="ALL">Mọi trạng thái đơn</SelectItem>{Object.entries(orderStates).map(([value, label]) =>
        <SelectItem value={value} key={value}>{label}</SelectItem>
      )}</SelectContent>
    </Select>}
    {isError ? <Card><CardContent className="flex items-center gap-3">
      <p role="alert">Không tải được hồ sơ hoặc bộ lọc không hợp lệ.</p><Button variant="outline" onClick={refetch}>Thử lại</Button>
    </CardContent></Card> : !report || !activity || !metrics || !finance ? <p role="status" className="text-sm text-muted-foreground">Đang tải hồ sơ…</p> : <>
      {isFetching && <p role="status" className="text-xs text-muted-foreground">Đang làm mới…</p>}

      {activity.tab === "overview" && <>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard title="GMV hoàn tất" value={vnd(metrics.gmv)} description={comparison(metrics.gmv, report.previous.gmv, vnd)} icon={<Coins />} />
          <AdminStatCard title="Đơn hoàn tất" value={count(metrics.orders)} description={comparison(metrics.orders, report.previous.orders, count)} icon={<PackageCheck />} />
          <AdminStatCard title="Phần đã giải cứu" value={count(metrics.portions)} description={comparison(metrics.portions, report.previous.portions, count)} icon={<PackageCheck />} />
          <AdminStatCard title="Đánh giá công khai" value={rankValue("rating", metrics.rating)} description={`${metrics.reviews} đánh giá`} icon={<Star />} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <PartnerTrend title="Tiền hàng hoàn tất theo kỳ (VND)" data={report.series} keys={[["gmv", "GMV"]]} money />
          <PartnerTrend title="Đơn hoàn tất và phần giải cứu" data={report.series} keys={[["orders", "Đơn"], ["portions", "Phần"]]} />
        </div>
        <Card><CardHeader><CardTitle>Phương thức thanh toán của đơn hoàn tất</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <div className="flex flex-wrap justify-between gap-2 text-sm"><span>COD · {count(metrics.codOrders)} đơn</span><span>Online · {count(metrics.onlineOrders)} đơn</span></div>
            {metrics.orders > 0 && <div className="flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <div className="bg-chart-1" style={{ width: `${metrics.codOrders / metrics.orders * 100}%` }} />
              <div className="bg-chart-2" style={{ width: `${metrics.onlineOrders / metrics.orders * 100}%` }} />
            </div>}
          </CardContent></Card>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard title="Tiết kiệm theo giá món" value={vnd(metrics.savings)} description={`${metrics.missingReferenceOrders} đơn thiếu giá tham chiếu`} icon={<Coins />} />
          <AdminStatCard title="Voucher checkout" value={vnd(metrics.vouchers)} description="Theo số tiền giảm trên đơn" icon={<Coins />} />
          <AdminStatCard title="Tỷ lệ hoàn tất" value={rankValue("completionRate", metrics.completionRate)} description={`${metrics.terminalOrders} đơn đã có kết quả · ${metrics.cohortOpen} đơn đang xử lý`} icon={<PackageCheck />} />
          <AdminStatCard title="Tỷ lệ bán hết" value={rankValue("sellThrough", metrics.sellThrough)} description={`${metrics.closedShifts} ca đủ dữ liệu`} icon={<PackageCheck />} />
        </div>
      </>}

      {activity.tab === "orders" && <>
        <Card className="overflow-hidden py-0">
          {activity.rows.length ? <Table>
            <TableHeader><TableRow><TableHead>Món và mã đơn</TableHead><TableHead>Tình trạng</TableHead><TableHead>Phương thức</TableHead>
              <TableHead>Số phần</TableHead><TableHead className="text-right">Tổng đơn</TableHead><TableHead>Thời điểm</TableHead></TableRow></TableHeader>
            <TableBody>{activity.rows.map((row) => <TableRow key={row.id}>
              <TableCell><button className="flex items-center gap-2 text-left hover:underline" type="button" onClick={() => setTimeline(row.orderNumber)}>
                <ManagementThumbnail src={row.listing.imageUrls?.[0]} /><span><strong className="block">{row.listing.title}</strong><span className="text-xs text-muted-foreground">{row.orderNumber}</span></span>
              </button></TableCell>
              <TableCell><Badge variant="outline">{orderStates[row.status] ?? row.status}</Badge></TableCell>
              <TableCell>{["COD", "CASH"].includes(row.paymentMethod) ? "COD" : "Online"}</TableCell>
              <TableCell>{row.quantity}</TableCell><TableCell className="text-right">{vnd(row.totalPrice)}</TableCell><TableCell>{formatDate(row.completedAt ?? row.createdAt)}</TableCell>
            </TableRow>)}</TableBody>
          </Table> : <AdminEmptyState title="Chưa có đơn theo bộ lọc" />}
          <ReportPagination page={page} total={activity.meta.total} hasNext={page < activity.meta.totalPages} onPage={setPage} />
        </Card>
        <div className="grid gap-4 lg:grid-cols-2">
          {[{ title: "Lô bàn giao nhiều nhất", rows: activity.lots }, { title: "Lô còn dư nhiều nhất", rows: activity.remainingLots }].map(({ title, rows }) => <Card key={title}>
            <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
            <CardContent>{rows.length ? <ul className="divide-y">{rows.map((lot) => <li className="flex items-center gap-3 py-2" key={lot.id}>
              <ManagementThumbnail src={lot.listing.imageUrls?.[0]} />
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{lot.listing.title}</p><p className="text-xs text-muted-foreground">Đóng ca {formatDate(lot.closedAt)}</p></div>
              <span className="text-right text-xs">Bàn giao {lot.handedOverQuantity}/{lot.initialQuantity + lot.addedQuantity}<br />Còn {lot.remainingQuantity}</span>
            </li>)}</ul> : <AdminEmptyState title="Chưa có ca theo bộ lọc" />}</CardContent>
          </Card>)}
        </div>
      </>}

      {activity.tab === "finance" && <>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard title="Phí ròng ghi nhận" value={vnd(metrics.feeNet)} description={`Gộp ${vnd(metrics.feeGross)} · Điều chỉnh ${vnd(metrics.feeAdjustments)}`} icon={<Coins />} />
          <AdminStatCard title="Phí đã thu" value={vnd(metrics.feeCollected)} description={`Online ${vnd(metrics.onlineCollected)} · Cấn COD ${vnd(metrics.codOffset)}`} icon={<Wallet />} />
          <AdminStatCard title="Nợ COD hiện tại" value={vnd(finance.debt)} description={`Hạn mức ${vnd(finance.debtLimit)}`} icon={<Coins />} />
          <AdminStatCard title="Ví khả dụng" value={vnd(finance.available)} description={`Chờ đối soát ${vnd(finance.pending)}`} icon={<Wallet />} />
        </div>
        <p className="text-xs text-muted-foreground">Chốt số dư {formatDate(report.period.asOf)} · Giữ cho payout {vnd(finance.payoutHeld)}{metrics.feeRate != null ? ` · Tỷ lệ phí gộp ${count(metrics.feeRate * 100)}%` : ""}.</p>
        {finance.needsReconciliation && <p role="alert" className="rounded-lg border border-destructive p-3 text-sm text-destructive">Số dư quán đang lệch sổ cái và cần đối soát.</p>}
        <div className="grid gap-4 lg:grid-cols-2">
          <PartnerTrend title="Phí ghi nhận và phí đã thu (VND)" data={report.series} keys={[["feeNet", "Phí ghi nhận"], ["feeCollected", "Phí đã thu"]]} money />
          <PartnerTrend title="Nợ COD phát sinh và đã cấn (VND)" data={report.series} keys={[["codAccrued", "Nợ phát sinh"], ["codOffset", "Đã cấn"]]} money />
        </div>
        {activity.heldOrders.length > 0 && <Card><CardHeader><CardTitle>Đơn đến hạn chuyển ví đang chờ</CardTitle></CardHeader><CardContent>
          <ul className="space-y-2 text-sm">{activity.heldOrders.map((row) => <li className="flex flex-wrap items-center justify-between gap-2" key={row.id}>
            <Button variant="link" onClick={() => setTimeline(row.orderNumber)}>{row.orderNumber}</Button>
            <span>{row.walletReleaseHold ? holdLabels[row.walletReleaseHold] ?? row.walletReleaseHold : "Chờ kiểm tra điều kiện"} · {formatDate(row.completedAt)}</span>
          </li>)}</ul>
        </CardContent></Card>}
        <Card><CardHeader><CardTitle>Bút toán của quán</CardTitle></CardHeader><CardContent className="px-0">
          {activity.rows.length ? <Table>
            <TableHeader><TableRow><TableHead>Mã và thời điểm</TableHead><TableHead>Nghiệp vụ</TableHead><TableHead>Đơn</TableHead><TableHead className="text-right">Giá trị bút toán</TableHead><TableHead className="text-right">Phí nền tảng</TableHead></TableRow></TableHeader>
            <TableBody>{activity.rows.map((row) => <TableRow key={row.id}>
              <TableCell><strong>{row.transactionNo}</strong><div className="text-xs text-muted-foreground">{formatDate(row.createdAt)}</div></TableCell>
              <TableCell>{ledgerLabels[row.type] ?? row.description ?? row.type}</TableCell>
              <TableCell>{row.orderNumber ? <Button variant="link" onClick={() => setTimeline(row.orderNumber)}>{row.orderNumber}</Button> : "—"}</TableCell>
              <TableCell className="text-right">{vnd(row.amount)}</TableCell><TableCell className="text-right">{vnd(row.platformFee)}</TableCell>
            </TableRow>)}</TableBody>
          </Table> : <AdminEmptyState title="Chưa có bút toán trong kỳ" />}
          <ReportPagination page={page} hasNext={activity.meta.hasNext} onPage={setPage} />
        </CardContent></Card>
        {activity.payouts.length > 0 && <Card><CardHeader><CardTitle>Yêu cầu rút tiền gần đây</CardTitle></CardHeader><CardContent>
          <ul className="space-y-2">{activity.payouts.map((payout) => <li key={payout.id} className="flex flex-wrap items-center gap-2 rounded-lg border p-2 text-sm">
            <BankIdentity bank={payout.bankName} /><Link className="hover:underline" href={{ pathname: "/admin/payouts", query: { payoutId: payout.id } }}>{payout.payoutNumber}</Link><span className="ml-auto">{vnd(payout.amount)}</span>
            <Badge variant="outline">{({ REQUESTED: "Chờ duyệt", PROCESSING: "Đang xử lý", RECONCILING: "Đối soát", COMPLETED: "Đã chi", REJECTED: "Từ chối" } as Record<string, string>)[payout.status] ?? payout.status}</Badge>
          </li>)}</ul>
        </CardContent></Card>}
      </>}

      {activity.tab === "quality" && <div className="grid gap-4 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Đánh giá · {rankValue("rating", metrics.rating)}</CardTitle></CardHeader><CardContent className="space-y-4">
          {metrics.reviews > 0 && <ul className="space-y-1">{[5, 4, 3, 2, 1].map((stars) => {
            const amount = activity.ratingDistribution.find((row) => row.rating === stars)?._count._all ?? 0;
            return <li className="grid grid-cols-[3rem_1fr_2rem] items-center gap-2 text-xs" key={stars}><span>{stars} sao</span>
              <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-chart-1" style={{ width: `${amount / metrics.reviews * 100}%` }} /></div>
              <span className="text-right">{amount}</span>
            </li>;
          })}</ul>}
          {activity.reviews.length ? <ul className="space-y-2">{activity.reviews.map((row) => <li className="flex gap-3 rounded-lg border p-2" key={row.id}>
            <ManagementThumbnail src={row.customer.avatar} />
            <div className="min-w-0 text-sm"><strong>{row.customer.fullName}</strong> · {row.rating}/5
              <p className="whitespace-pre-wrap break-words text-xs text-muted-foreground">{row.comment}</p>
            </div>
          </li>)}</ul> : <AdminEmptyState title="Chưa có đánh giá công khai trong kỳ" />}
          <ReportPagination page={page} hasNext={page < activity.meta.totalPages} total={activity.meta.total} onPage={setPage} />
        </CardContent></Card>
        <Card><CardHeader><CardTitle>Sự cố an toàn thực phẩm</CardTitle></CardHeader><CardContent className="space-y-4">
          <div className="flex flex-wrap gap-1">{activity.casesByStatus.map((row) => <Badge key={row.status} variant="outline">{caseLabels[row.status] ?? row.status} · {row._count._all}</Badge>)}</div>
          {activity.cases.length ? <ul className="space-y-2">{activity.cases.map((row) => <li className="flex items-center gap-3 rounded-lg border p-2" key={row.id}>
            <ManagementThumbnail src={row.evidenceUrls?.[0]} />
            <div className="text-sm"><Link className="font-semibold hover:underline" href={{ pathname: "/admin/safety-reports", query: { reportId: row.id } }}>{row.reportNumber}</Link>
              <p className="text-xs text-muted-foreground">{caseLabels[row.status] ?? row.status} · {formatDate(row.createdAt)}</p>
            </div>
          </li>)}</ul> : <AdminEmptyState title="Chưa có sự cố trong kỳ" />}
          <ReportPagination page={casePage} hasNext={casePage < activity.caseMeta.totalPages} total={activity.caseMeta.total} onPage={setCasePage} />
        </CardContent></Card>
      </div>}
    </>}
    <AdminOrderTimelineDialog orderIdOrNumber={timeline} onClose={() => setTimeline(null)} />
  </main>;
}
