"use client";

import React, { useState } from "react";
import { AdminPageHeader, AdminEmptyState, AdminStatCard, AdminOrderTimelineDialog } from "@/components/admin";
import { Card, CardContent } from "@/components/admin/ui/card";
import { BankIdentity } from "@/components/common/BankIdentity";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/admin/ui/table";
import { Badge } from "@/components/admin/ui/badge";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/admin/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/admin/ui/dialog";
import {
  useGetXGateTransactionsQuery,
  useSyncXGateTransactionsMutation,
  useResolveBankTransactionMutation,
  useGetBankConfigQuery,
  XGateTransaction,
  BankMatchStatus,
} from "@/redux/api/admin/adminTransactionApi";
import { toast } from "sonner";
import {
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Search,
  CreditCard,
  Copy,
  Check,
  ShieldCheck,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const MATCH_STATUS_LABELS: Record<BankMatchStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  MATCHED: { label: "Khớp đúng", variant: "default" },
  PROCESSED: { label: "Đã xử lý", variant: "secondary" },
  AMBIGUOUS: { label: "Nhiều ứng viên", variant: "destructive" },
  AMOUNT_MISMATCH: { label: "Sai số tiền", variant: "destructive" },
  UNMATCHED: { label: "Chưa tìm thấy", variant: "outline" },
  IGNORED: { label: "Đã bỏ qua", variant: "outline" },
};

export default function AdminTransactionsPage() {
  const [directionFilter, setDirectionFilter] = useState<"IN" | "OUT" | "">("");
  const [matchStatusFilter, setMatchStatusFilter] = useState<BankMatchStatus | "ALL">("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const [selectedTx, setSelectedTx] = useState<XGateTransaction | null>(null);
  const [resolveTarget, setResolveTarget] = useState<XGateTransaction | null>(null);
  const [manualOrderId, setManualOrderId] = useState("");
  const [resolveNote, setResolveNote] = useState("");
  const [timelineOrder, setTimelineOrder] = useState<string | null>(null);

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [configModalOpen, setConfigModalOpen] = useState(false);

  const {
    data: txResponse,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetXGateTransactionsQuery({
    direction: directionFilter,
    matchStatus: matchStatusFilter,
    search: searchTerm.trim() || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    page,
    limit: 50,
  });

  const { data: bankConfig } = useGetBankConfigQuery();
  const [syncXGate, { isLoading: isSyncing }] = useSyncXGateTransactionsMutation();
  const [resolveBankTx, { isLoading: isResolving }] = useResolveBankTransactionMutation();

  const transactions = txResponse?.transactions || [];
  const pagination = txResponse?.pagination;
  const periodSummary = txResponse?.periodSummary;
  const syncState = txResponse?.syncState;

  const handleCopy = (text: string, label: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(label);
      toast.success(`Đã sao chép ${label}!`);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const handleSync = async () => {
    try {
      const res = await syncXGate().unwrap();
      if (res.partial) {
        toast.warning(res.message);
      } else {
        toast.success(res.message);
      }
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Không thể đồng bộ giao dịch lúc này");
      refetch();
    }
  };

  const handleManualResolve = async (action: "MATCH_ORDER" | "CONFIRM_ORDER_REFUND" | "IGNORE", orderId?: string) => {
    if (!resolveTarget) return;
    try {
      await resolveBankTx({
        id: resolveTarget.id,
        action,
        orderId: orderId || manualOrderId.trim() || undefined,
        note: resolveNote.trim() || undefined,
      }).unwrap();
      toast.success("Đã cập nhật kết quả đối soát giao dịch!");
      setResolveTarget(null);
      setManualOrderId("");
      setResolveNote("");
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Đối soát thủ công thất bại");
    }
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6">
      <AdminPageHeader
        title="Sổ quỹ & Đối soát giao dịch ngân hàng"
        description="Hiển thị các giao dịch xGate có mã đối chiếu với đơn hàng, yêu cầu rút tiền hoặc khoản hoàn của FoodSaver."
      >
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setConfigModalOpen(true)} className="h-auto min-h-10 gap-2 py-1 text-xs">
            <BankIdentity bank={bankConfig?.bankName} code={bankConfig?.bankCode} />
            <span className="sr-only">Xem tài khoản nhận hệ thống</span>
          </Button>

          <Button size="sm" disabled={isSyncing || isFetching} onClick={handleSync} className="flex items-center gap-1.5 text-xs">
            <RefreshCw className={`size-4 ${isSyncing || isFetching ? "animate-spin" : ""}`} />
            <span>Đồng bộ giao dịch FoodSaver</span>
          </Button>
        </div>
      </AdminPageHeader>

      {/* Trạng thái đồng bộ & Lỗi nhà cung cấp */}
      {syncState?.lastError && (
        <div className="p-3 rounded-lg border border-amber-500/40 bg-amber-50/40 text-xs text-amber-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 text-amber-600 shrink-0" />
            <span>
              <strong>Lỗi nhà cung cấp lần gần nhất:</strong> {syncState.lastError}
            </span>
          </div>
          <span className="text-[11px] whitespace-nowrap">
            Mốc thành công gần nhất:{" "}
            {syncState.lastSuccessfulSyncAt
              ? new Date(syncState.lastSuccessfulSyncAt).toLocaleString("vi-VN")
              : "Chưa có"}
          </span>
        </div>
      )}

      {isError && (
        <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 text-xs text-destructive">
          Không thể tải sổ giao dịch ngân hàng.
        </div>
      )}

      {/* Stat Cards toàn kỳ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          title="Tổng tiền vào toàn kỳ (IN)"
          value={`${(periodSummary?.totalInflow ?? 0).toLocaleString("vi-VN")} đ`}
          description={`${periodSummary?.inCount ?? 0} giao dịch thu`}
          icon={<ArrowDownLeft className="size-5 text-emerald-600" />}
        />
        <AdminStatCard
          title="Tổng tiền ra toàn kỳ (OUT)"
          value={`${(periodSummary?.totalOutflow ?? 0).toLocaleString("vi-VN")} đ`}
          description={`${periodSummary?.outCount ?? 0} giao dịch chi`}
          icon={<ArrowUpRight className="size-5 text-amber-600" />}
        />
        <AdminStatCard
          title="Chênh lệch thu chi kỳ"
          value={`${(periodSummary?.netBalance ?? 0).toLocaleString("vi-VN")} đ`}
          description="Tính trên toàn bộ kỳ đang lọc"
          icon={<CreditCard className="size-5 text-primary" />}
        />
        <AdminStatCard
          title="Hàng chờ soát thủ công"
          value={(periodSummary?.ambiguousCount ?? 0) + (periodSummary?.mismatchCount ?? 0) + (periodSummary?.unmatchedCount ?? 0)}
          description={`${periodSummary?.ambiguousCount ?? 0} nhiều ứng viên • ${periodSummary?.mismatchCount ?? 0} sai tiền`}
          icon={<ShieldCheck className="size-5 text-destructive" />}
        />
      </div>

      {/* Filter Controls */}
      <Card>
        <CardContent className="p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Tìm mã GD, nội dung, số tài khoản..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                className="pl-9 h-9 text-xs"
              />
            </div>

            <Select
              value={directionFilter || "ALL"}
              onValueChange={(val) => {
                setDirectionFilter(val === "ALL" ? "" : (val as "IN" | "OUT"));
                setPage(1);
              }}
            >
              <SelectTrigger className="w-36 h-9 text-xs">
                <SelectValue placeholder="Chiều GD" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả chiều</SelectItem>
                <SelectItem value="IN">Tiền vào (IN)</SelectItem>
                <SelectItem value="OUT">Tiền ra (OUT)</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={matchStatusFilter}
              onValueChange={(val) => {
                setMatchStatusFilter(val as BankMatchStatus | "ALL");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-44 h-9 text-xs">
                <SelectValue placeholder="Kết quả đối chiếu" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả kết quả</SelectItem>
                <SelectItem value="MATCHED">Khớp đúng</SelectItem>
                <SelectItem value="PROCESSED">Đã xử lý</SelectItem>
                <SelectItem value="AMBIGUOUS">Nhiều ứng viên</SelectItem>
                <SelectItem value="AMOUNT_MISMATCH">Sai số tiền</SelectItem>
                <SelectItem value="UNMATCHED">Chưa tìm thấy</SelectItem>
                <SelectItem value="IGNORED">Đã bỏ qua</SelectItem>
              </SelectContent>
            </Select>

            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="w-36 h-9 text-xs"
            />
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="w-36 h-9 text-xs"
            />
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearchTerm("");
              setDirectionFilter("");
              setMatchStatusFilter("ALL");
              setDateFrom("");
              setDateTo("");
              setPage(1);
            }}
            className="text-xs"
          >
            Đặt lại
          </Button>
        </CardContent>
      </Card>

      {/* Transactions Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              <RefreshCw className="size-6 animate-spin mx-auto mb-2 text-primary" />
              Đang tải sổ giao dịch ngân hàng...
            </div>
          ) : transactions.length === 0 ? (
            <div className="p-8">
              <AdminEmptyState
                title="Chưa có giao dịch FoodSaver"
                description="Bấm 'Đồng bộ giao dịch FoodSaver' để kiểm tra các giao dịch có mã FoodSaver."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã ngoài &amp; Thời điểm</TableHead>
                    <TableHead>Ngân hàng / Chiều tiền</TableHead>
                    <TableHead className="text-right">Số tiền</TableHead>
                    <TableHead>Nội dung</TableHead>
                    <TableHead>Thực thể FoodSaver</TableHead>
                    <TableHead>Đối chiếu</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((tx) => {
                    const isIn = tx.direction === "IN";
                    const st = MATCH_STATUS_LABELS[tx.matchStatus] || { label: tx.matchStatus, variant: "outline" };
                    return (
                      <TableRow key={tx.id} className="text-xs">
                        <TableCell className="font-mono whitespace-nowrap">
                          <span className="font-bold block">{tx.externalId}</span>
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(tx.transactionDate).toLocaleString("vi-VN")}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex min-w-40 items-center justify-between gap-2">
                            <BankIdentity bank={isIn ? tx.senderBank : tx.receiverBank} />
                            <Badge variant={isIn ? "default" : "secondary"} className="text-[10px]">
                              {isIn ? "Tiền vào" : "Tiền ra"}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono font-bold whitespace-nowrap">
                          {isIn ? "+" : "-"}
                          {tx.amount.toLocaleString("vi-VN")} đ
                        </TableCell>
                        <TableCell className="max-w-xs">
                          <p className="line-clamp-2">{tx.content}</p>
                        </TableCell>
                        <TableCell>
                          {tx.matchedOrder ? (
                            <button
                              type="button"
                              onClick={() => setTimelineOrder(tx.matchedOrder!.orderNumber)}
                              className="font-mono font-bold text-primary hover:underline cursor-pointer"
                            >
                              Đơn #{tx.matchedOrder.orderNumber}
                            </button>
                          ) : tx.matchedPayout ? (
                            <span className="font-mono font-semibold">
                              Payout #{tx.matchedPayout.payoutNumber}
                            </span>
                          ) : Array.isArray(tx.candidateIds) && tx.candidateIds.length > 0 ? (
                            <span className="text-destructive font-medium">
                              {tx.candidateIds.length} ứng viên cần soát
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={st.variant} className="text-[10px]">{st.label}</Badge>
                        </TableCell>
                        <TableCell className="text-right space-x-1">
                          <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setSelectedTx(tx)}>
                            Chi tiết
                          </Button>
                          {["AMBIGUOUS", "AMOUNT_MISMATCH", "UNMATCHED"].includes(tx.matchStatus) && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs"
                              onClick={() => {
                                setResolveTarget(tx);
                                setManualOrderId(tx.matchedOrder?.id || "");
                                setResolveNote("");
                              }}
                            >
                              Soát
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {pagination && pagination.totalPages > 1 && (
            <div className="p-4 border-t flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Trang {pagination.page}/{pagination.totalPages} (Tổng {pagination.total} giao dịch)
              </span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  <ChevronLeft className="size-3.5" /> Trước
                </Button>
                <Button variant="outline" size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>
                  Sau <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Transaction Detail Modal */}
      <Dialog open={!!selectedTx} onOpenChange={(o) => !o && setSelectedTx(null)}>
        <DialogContent className="max-w-md">
          {selectedTx && (
            <>
              <DialogHeader>
                <DialogTitle className="text-sm font-bold">Giao dịch #{selectedTx.externalId}</DialogTitle>
                <DialogDescription className="text-xs">
                  Đồng bộ lúc {new Date(selectedTx.syncedAt).toLocaleString("vi-VN")}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-lg bg-muted/40 space-y-1">
                  <div>Chiều: <strong>{selectedTx.direction}</strong> • Số tiền: <strong>{selectedTx.amount.toLocaleString("vi-VN")}đ</strong></div>
                  <div>Kết quả: <strong>{MATCH_STATUS_LABELS[selectedTx.matchStatus]?.label}</strong></div>
                  {selectedTx.reconcileNote && <div>Ghi chú: {selectedTx.reconcileNote}</div>}
                </div>
                {(selectedTx.senderBank || selectedTx.receiverBank) && (
                  <div className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2">
                    {selectedTx.senderBank && (
                      <div className="space-y-1">
                        <p className="text-muted-foreground">Ngân hàng chuyển</p>
                        <BankIdentity bank={selectedTx.senderBank} />
                      </div>
                    )}
                    {selectedTx.receiverBank && (
                      <div className="space-y-1">
                        <p className="text-muted-foreground">Ngân hàng nhận</p>
                        <BankIdentity bank={selectedTx.receiverBank} />
                      </div>
                    )}
                  </div>
                )}
                <div className="p-2.5 border rounded-lg text-[11px]">{selectedTx.content}</div>
              </div>
              <DialogFooter>
                <Button size="sm" onClick={() => setSelectedTx(null)}>Đóng</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Manual Reconcile Modal */}
      <Dialog open={!!resolveTarget} onOpenChange={(o) => !o && setResolveTarget(null)}>
        <DialogContent className="max-w-md">
          {resolveTarget && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base">Soát thủ công giao dịch #{resolveTarget.externalId}</DialogTitle>
                <DialogDescription className="text-xs">
                  {resolveTarget.reconcileNote || "Chọn ứng viên phù hợp hoặc đánh dấu bỏ qua."}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-xs">
                {Array.isArray(resolveTarget.candidateIds) && resolveTarget.candidateIds.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="font-semibold block">Ứng viên gợi ý:</span>
                    {resolveTarget.candidateIds.map((c) => (
                      <div key={c.id} className="p-2 border rounded flex items-center justify-between">
                        <span className="font-mono">
                          {c.orderNumber ? `Đơn #${c.orderNumber}` : `Payout #${c.payoutNumber}`} ({c.amount.toLocaleString("vi-VN")}đ)
                        </span>
                        {c.orderNumber && resolveTarget.direction === "IN" && (
                          <Button size="sm" className="h-7 text-xs" disabled={isResolving} onClick={() => handleManualResolve("MATCH_ORDER", c.id)}>
                            Khớp đơn này
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <label className="font-semibold block mb-1">
                    {resolveTarget.direction === "OUT" ? "Order ID của khoản hoàn tiền" : "Hoặc nhập Order ID thủ công"}
                  </label>
                  <Input value={manualOrderId} onChange={(e) => setManualOrderId(e.target.value)} placeholder="Order ID..." className="text-xs font-mono" />
                </div>

                <div>
                  <label className="font-semibold block mb-1">Ghi chú đối soát</label>
                  <Input value={resolveNote} onChange={(e) => setResolveNote(e.target.value)} placeholder="Lý do / bằng chứng đối chiếu..." className="text-xs" />
                </div>
              </div>
              <DialogFooter className="gap-2">
                <Button variant="outline" size="sm" disabled={isResolving} onClick={() => handleManualResolve("IGNORE")}>
                  Bỏ qua dòng này
                </Button>
                {manualOrderId.trim() && (
                  <Button
                    size="sm"
                    disabled={isResolving || (resolveTarget.direction === "OUT" && !resolveNote.trim())}
                    onClick={() => handleManualResolve(resolveTarget.direction === "OUT" ? "CONFIRM_ORDER_REFUND" : "MATCH_ORDER")}
                  >
                    {resolveTarget.direction === "OUT" ? "Xác nhận khoản đã chi hoàn" : "Khớp Order ID"}
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Bank Config Modal */}
      <Dialog open={configModalOpen} onOpenChange={setConfigModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold">Thông tin tài khoản nhận hệ thống</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 text-xs p-3 bg-muted/40 rounded-lg border">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Ngân hàng:</span>
              <BankIdentity bank={bankConfig?.bankName} code={bankConfig?.bankCode} />
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Số tài khoản:</span>
              <button
                type="button"
                onClick={() => handleCopy(bankConfig?.accountNumber || "6240247363", "Số tài khoản")}
                className="font-mono font-bold flex items-center gap-1"
              >
                {bankConfig?.accountNumber || "6240247363"}
                {copiedField === "Số tài khoản" ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
              </button>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Chủ tài khoản:</span>
              <strong>{bankConfig?.accountName || "FOODSAVER"}</strong>
            </div>
          </div>
          <DialogFooter>
            <Button size="sm" onClick={() => setConfigModalOpen(false)}>Đóng</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AdminOrderTimelineDialog orderIdOrNumber={timelineOrder} onClose={() => setTimelineOrder(null)} />
    </div>
  );
}
