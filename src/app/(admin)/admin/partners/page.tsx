"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Coins, Store, Wallet } from "lucide-react";
import { toast } from "sonner";
import { AdminEmptyState, AdminPageHeader, AdminStatCard } from "@/components/admin";
import { Button } from "@/components/admin/ui/button";
import { Badge } from "@/components/admin/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/admin/ui/card";
import { Checkbox } from "@/components/admin/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/admin/ui/dialog";
import { Input } from "@/components/admin/ui/input";
import { Label } from "@/components/admin/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/admin/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/admin/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/ui/table";
import { ManagementThumbnail } from "@/components/common/ManagementThumbnail";
import { BUSINESS_LABELS, count, formatDate, initialPeriod, PartnerStatus, PeriodPicker, rankValue, RANK_LABELS, ReportPagination, vnd } from "@/components/admin/partners/PartnerReportControls";
import { PartnerTrend, RankingChart } from "@/components/admin/partners/PartnerCharts";
import { useGetPartnerPortfolioQuery, type PartnerPortfolioRow, type PortfolioView, type RankMetric } from "@/redux/api/admin/adminPartnerPortfolioApi";
import { useGetAdminSettingsQuery, useUpdateAdminSettingsMutation } from "@/redux/api/admin/adminDashboardApi";
import { useAppSelector } from "@/redux/hooks";

const defaultFilters = { search: "", area: "", businessType: "", verificationStatus: "" };

function WalletAutomation({ enabled }: { enabled: boolean }) {
  const isSysAdmin = useAppSelector((state) => state.auth.user?.role === "SYS_ADMIN");
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [previewPage, setPreviewPage] = useState(1);
  const [updateSettings, { isLoading }] = useUpdateAdminSettingsMutation();
  const { currentData: preview, isFetching, isError } = useGetPartnerPortfolioQuery({
    ...defaultFilters, view: "debt", metric: "feeNet", page: previewPage
  }, { skip: !open || enabled, refetchOnMountOrArgChange: true });
  const { currentData: settings, isFetching: settingsLoading } = useGetAdminSettingsQuery(undefined, {
    skip: !open, refetchOnMountOrArgChange: true
  });

  async function save() {
    if (!settings || isLoading) return;
    try {
      await updateSettings({
        partnerWalletAutomation: !enabled, walletPreviewConfirmed: confirmed,
        changeReason: reason.trim(), expectedVersion: settings.version
      }).unwrap();
      toast.success(enabled ? "Đã tắt tự động cấn phí COD." : "Đã bật tự động giải phóng tiền và cấn phí COD.");
      setOpen(false);
    } catch {
      toast.error("Không lưu được chính sách. Vui lòng tải lại để xem phiên bản mới nhất.");
    }
  }

  return <>
    <Button variant="outline" size="sm" disabled={!isSysAdmin} onClick={() => {
      setReason(""); setConfirmed(false); setPreviewPage(1); setOpen(true);
    }}>{enabled ? "Tắt cấn phí tự động" : "Xem trước và bật"}</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{enabled ? "Tắt tự động xử lý ví" : "Xem trước cấn phí COD toàn hệ thống"}</DialogTitle>
          <DialogDescription>{enabled
            ? "Tạm dừng giải phóng và cấn phí tự động. Các bút toán đã ghi vẫn hiện trong lịch sử."
            : "Số liệu xem trước dùng ví khả dụng hiện tại. Khi xử lý, hệ thống kiểm tra lại số dư từng quán."}</DialogDescription>
        </DialogHeader>
        {!enabled && (isError ? <p role="alert" className="text-destructive">Không tải được đối chiếu.</p> : !preview ? <p>Đang tải đối chiếu…</p> : <>
          <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted p-3 text-sm">
            <div><p className="text-muted-foreground">Nợ COD</p><strong>{vnd(preview.totals.debt)}</strong></div>
            <div><p className="text-muted-foreground">Cấn được</p><strong>{vnd(preview.totals.projectedOffset)}</strong></div>
            <div><p className="text-muted-foreground">Cần đối soát</p><strong>{preview.totals.needsReconciliation} quán</strong></div>
          </div>
          {preview.rows.length > 0 && <div className="rounded-lg border">
            <Table>
              <TableHeader><TableRow><TableHead>Quán có nợ</TableHead><TableHead className="text-right">Nợ</TableHead><TableHead className="text-right">Có thể cấn</TableHead></TableRow></TableHeader>
              <TableBody>{preview.rows.map((row) => <TableRow key={row.id}><TableCell>{row.name}</TableCell><TableCell className="text-right">{vnd(row.finance.debt)}</TableCell><TableCell className="text-right">{row.finance.needsReconciliation ? "Chờ đối soát" : vnd(row.finance.projectedOffset)}</TableCell></TableRow>)}</TableBody>
            </Table>
            <ReportPagination page={previewPage} hasNext={previewPage < preview.meta.totalPages} onPage={setPreviewPage} />
          </div>}
          <div className="flex items-center gap-2">
            <Checkbox id="wallet-policy-confirm" checked={confirmed} onCheckedChange={(value) => setConfirmed(value === true)} />
            <Label htmlFor="wallet-policy-confirm">Đã xem đối chiếu và đồng ý bật cho toàn hệ thống</Label>
          </div>
        </>)}
        <div className="space-y-1">
          <Label htmlFor="wallet-policy-reason">Lý do thay đổi</Label>
          <Input id="wallet-policy-reason" maxLength={255} value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Đóng</Button>
          <Button onClick={save} disabled={isLoading || settingsLoading || !settings || !reason.trim() || (!enabled && (!confirmed || !preview || isFetching || isError))}>
            {isLoading ? "Đang lưu…" : enabled ? "Xác nhận tắt" : "Bật toàn hệ thống"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}

export default function PartnerPortfolioPage() {
  const [view, setView] = useState<PortfolioView>("directory");
  const [metric, setMetric] = useState<RankMetric>("feeNet");
  const [period, setPeriod] = useState(() => initialPeriod());
  const [draft, setDraft] = useState(defaultFilters);
  const [filters, setFilters] = useState(defaultFilters);
  const [page, setPage] = useState(1);
  const { currentData: data, isFetching, isError, refetch } = useGetPartnerPortfolioQuery({
    ...filters, ...period, view, metric, page
  }, { pollingInterval: 60000, refetchOnMountOrArgChange: true });
  const totals = data?.totals;
  const statusText = (row: PartnerPortfolioRow) => row.finance.needsReconciliation ? "Cần đối soát sổ cái"
    : row.finance.limitReached ? "Chạm hạn mức COD"
    : row.finance.reason === "NO_AVAILABLE_BALANCE" ? "Chưa có ví khả dụng"
    : data?.automationEnabled ? "Chờ cấn" : "Thu tự động đang tắt";

  return <main className="flex flex-col gap-5 p-4 md:p-6">
    <AdminPageHeader title="Quản lý đối tác" description="Hiệu quả kinh doanh, đóng góp phí và công nợ COD của từng quán.">
      <Button variant="outline" asChild><Link href="/admin/partners/pending">Duyệt và hậu kiểm</Link></Button>
    </AdminPageHeader>
    <Card><CardContent className="grid gap-4">
      <PeriodPicker period={period} onChange={(next) => { setPeriod(next); setPage(1); }} />
      <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); setFilters(draft); setPage(1); }}>
        <div className="space-y-1"><Label htmlFor="partner-search">Tìm quán</Label>
          <Input id="partner-search" value={draft.search} maxLength={100} placeholder="Tên, mã hoặc số liên hệ" onChange={(e) => setDraft({ ...draft, search: e.target.value })} />
        </div>
        <div className="space-y-1"><Label htmlFor="partner-area">Khu vực</Label>
          <Input id="partner-area" value={draft.area} maxLength={100} placeholder="Ví dụ: Hải Châu" onChange={(e) => setDraft({ ...draft, area: e.target.value })} />
        </div>
        <Select value={draft.businessType || "ALL"} onValueChange={(v) => setDraft({ ...draft, businessType: v === "ALL" ? "" : v })}>
          <SelectTrigger aria-label="Loại hình"><SelectValue /></SelectTrigger><SelectContent>
            <SelectItem value="ALL">Mọi loại hình</SelectItem>
            {Object.entries(BUSINESS_LABELS).map(([v, label]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={draft.verificationStatus || "ALL"} onValueChange={(v) => setDraft({ ...draft, verificationStatus: v === "ALL" ? "" : v })}>
          <SelectTrigger aria-label="Trạng thái hồ sơ"><SelectValue /></SelectTrigger><SelectContent>
            <SelectItem value="ALL">Mọi hồ sơ</SelectItem><SelectItem value="VERIFIED">Đã xác minh</SelectItem>
            <SelectItem value="PENDING">Chờ duyệt</SelectItem><SelectItem value="REJECTED">Từ chối</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="secondary" type="submit">Lọc quán</Button>
      </form>
    </CardContent></Card>

    <Tabs value={view} onValueChange={(value) => { setView(value as PortfolioView); setPage(1); }}>
      <TabsList><TabsTrigger value="directory">Danh sách quán</TabsTrigger><TabsTrigger value="ranking">Xếp hạng</TabsTrigger><TabsTrigger value="debt">Công nợ COD</TabsTrigger></TabsList>
    </Tabs>
    {view === "ranking" && <Select value={metric} onValueChange={(value) => { setMetric(value as RankMetric); setPage(1); }}>
      <SelectTrigger aria-label="Chỉ số xếp hạng"><SelectValue /></SelectTrigger>
      <SelectContent>{Object.entries(RANK_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
    </Select>}

    {isError ? <Card><CardContent className="flex items-center gap-3"><p role="alert">Không tải được báo cáo đối tác.</p><Button variant="outline" onClick={refetch}>Thử lại</Button></CardContent></Card>
      : !data || !totals ? <p role="status" className="text-sm text-muted-foreground">Đang tổng hợp báo cáo…</p> : <>
      {isFetching && <span role="status" className="text-xs text-muted-foreground">Đang làm mới…</span>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {view === "debt" ? <>
          <AdminStatCard title="Nợ COD hiện tại" value={vnd(totals.debt)} icon={<Wallet />} />
          <AdminStatCard title="Nợ phát sinh trong kỳ" value={vnd(totals.codAccrued)} icon={<Coins />} />
          <AdminStatCard title="Đã cấn trong kỳ" value={vnd(totals.codOffset)} icon={<ArrowUpRight />} />
          <AdminStatCard title="Quán chạm hạn mức" value={count(totals.atLimit)} icon={<Store />} />
        </> : <>
          <AdminStatCard title="Quán trong phạm vi lọc" value={count(totals.partnerCount)} icon={<Store />} />
          <AdminStatCard title="GMV hoàn tất" value={vnd(totals.gmv)} icon={<Coins />} />
          <AdminStatCard title="Phí ròng ghi nhận" value={vnd(totals.feeNet)} icon={<ArrowUpRight />} />
          <AdminStatCard title="Phí đã thu" value={vnd(totals.feeCollected)} icon={<Wallet />} />
        </>}
      </div>
      {Boolean(data.unallocatedFee) && <p className="text-xs text-muted-foreground">Phí sổ cái chưa phân bổ về quán: {vnd(data.unallocatedFee)}.</p>}
      {view === "ranking" && <RankingChart rows={data.top} metric={metric} period={period} />}
      {view === "debt" && <>
        <Card><CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle>Chính sách cấn phí COD</CardTitle>
          <div className="flex items-center gap-2"><Badge variant="outline">{data.automationEnabled ? "Đang bật" : "Đang tắt"}</Badge>
            <WalletAutomation enabled={data.automationEnabled} />
          </div>
        </CardHeader><CardContent className="text-sm text-muted-foreground">
          Chốt số dư {formatDate(data.period.asOf)} (giờ VN) · {totals.needsReconciliation} quán cần đối soát số dư.
        </CardContent></Card>
        <PartnerTrend title="Công nợ phát sinh và đã cấn" data={data.series} keys={[["codAccrued", "Phát sinh"], ["codOffset", "Đã cấn"]]} money />
      </>}
      <Card className="overflow-hidden py-0">
        {!data.rows.length ? <div className="p-5"><AdminEmptyState title="Không có quán trong phạm vi lọc" /></div> : <>
          <Table>
            <TableHeader><TableRow>
              {view === "ranking" && <TableHead>Hạng</TableHead>}
              <TableHead>Đối tác</TableHead><TableHead>Tình trạng</TableHead>
              {view === "debt" ? <>
                <TableHead className="text-right">Nợ / hạn mức</TableHead><TableHead className="text-right">Ví khả dụng</TableHead><TableHead>Lần cấn gần nhất</TableHead>
              </> : view === "ranking" ? <>
                <TableHead className="text-right">{RANK_LABELS[metric]}</TableHead><TableHead>Cỡ mẫu</TableHead>
              </> : <>
                <TableHead className="text-right">Đơn / Phần</TableHead><TableHead className="text-right">GMV</TableHead>
                <TableHead className="text-right">Phí ghi nhận / Đã thu</TableHead><TableHead className="text-right">Nợ COD</TableHead>
              </>}
            </TableRow></TableHeader>
            <TableBody>{data.rows.map((row) => <TableRow key={row.id}>
              {view === "ranking" && <TableCell className="tabular-nums">{row.rank ?? "—"}</TableCell>}
              <TableCell><Link className="flex items-center gap-2.5 hover:underline" href={{ pathname: `/admin/partners/${row.id}`, query: period }}>
                <ManagementThumbnail src={row.avatar} fallback={<span className="font-semibold">{row.name.slice(0, 1)}</span>} />
                <span className="max-w-56"><span className="block truncate font-semibold">{row.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{BUSINESS_LABELS[row.businessType] ?? row.businessType} · {row.address}</span>
                </span>
              </Link></TableCell>
              <TableCell><PartnerStatus partner={row} />{view === "debt" && <p className="mt-1 text-xs text-muted-foreground">{statusText(row)}</p>}</TableCell>
              {view === "debt" ? <>
                <TableCell className="text-right tabular-nums">{vnd(row.finance.debt)} / {vnd(row.finance.debtLimit)}</TableCell>
                <TableCell className="text-right tabular-nums">{vnd(row.finance.available)}</TableCell><TableCell>{formatDate(row.finance.lastOffsetAt)}</TableCell>
              </> : view === "ranking" ? <>
                <TableCell className="text-right tabular-nums">{rankValue(metric, row.metrics[metric])}</TableCell>
                <TableCell>{row.sampleSize ?? 0}{row.rank == null && <p className="text-xs text-muted-foreground">{row.sampleSize === 0 ? "Chưa phát sinh" : "Chưa đủ điều kiện xếp hạng"}</p>}</TableCell>
              </> : <>
                <TableCell className="text-right tabular-nums">{row.metrics.orders} / {row.metrics.portions}</TableCell>
                <TableCell className="text-right tabular-nums">{vnd(row.metrics.gmv)}</TableCell>
                <TableCell className="text-right tabular-nums">{vnd(row.metrics.feeNet)} / {vnd(row.metrics.feeCollected)}</TableCell>
                <TableCell className="text-right tabular-nums">{vnd(row.finance.debt)}</TableCell>
              </>}
            </TableRow>)}</TableBody>
          </Table>
          <ReportPagination page={page} total={data.meta.total} hasNext={page < data.meta.totalPages} onPage={setPage} />
        </>}
      </Card>
    </>}
  </main>;
}
