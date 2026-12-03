"use client";

import React, { useEffect, useState } from "react";
import { AdminPageHeader, AdminEmptyState, AdminStatCard, AdminOrderTimelineDialog } from "@/components/admin";
import { Card, CardContent } from "@/components/admin/ui/card";
import { BankIdentity } from "@/components/common/BankIdentity";
import { findBankBrand } from "@/lib/banks";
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
  useGetAdminPayoutsQuery,
  useLazyGetAdminPayoutByIdQuery,
  useProcessPayoutMutation,
  useReconcilePayoutMutation,
  useCompletePayoutMutation,
  useRejectPayoutMutation,
  AdminPayoutItem,
  PayoutStatus,
} from "@/redux/api/admin/adminPayoutApi";
import { toast } from "sonner";
import {
  Banknote,
  Clock,
  CheckCircle2,
  ArrowRightCircle,
  Loader2,
  Search,
  Building2,
  CreditCard,
  AlertTriangle,
  FileCheck2,
  QrCode,
  ShieldAlert,
} from "lucide-react";

const STATUS_LABELS: Record<PayoutStatus, string> = {
  REQUESTED: "Chờ xử lý",
  PROCESSING: "Đang xử lý chi",
  RECONCILING: "Đang đối soát NH",
  COMPLETED: "Đã hoàn tất",
  REJECTED: "Đã từ chối",
};

export default function AdminPayoutsPage() {
  const [selectedStatus, setSelectedStatus] = useState<PayoutStatus | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const [completeTarget, setCompleteTarget] = useState<AdminPayoutItem | null>(null);
  const [bankRefCode, setBankRefCode] = useState("");
  const [transferEvidence, setTransferEvidence] = useState("");
  const [showPayoutQr, setShowPayoutQr] = useState(false);
  const payoutBank = findBankBrand(completeTarget?.bankName);

  const [reconcileTarget, setReconcileTarget] = useState<AdminPayoutItem | null>(null);
  const [reconcileNote, setReconcileNote] = useState("");
  const [reconcileRefCode, setReconcileRefCode] = useState("");

  const [rejectTarget, setRejectTarget] = useState<AdminPayoutItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const [detailData, setDetailData] = useState<AdminPayoutItem | null>(null);
  const [timelineOrder, setTimelineOrder] = useState<string | null>(null);

  const { data, isLoading, isFetching, isError, refetch } = useGetAdminPayoutsQuery({
    status: selectedStatus,
    search: searchQuery,
    page,
    limit: 15,
  });

  const [fetchPayoutDetail, { isLoading: isLoadingDetail }] = useLazyGetAdminPayoutByIdQuery();
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("payoutId");
    if (!id) return;
    let active = true;
    fetchPayoutDetail(id).unwrap().then((payout) => { if (active) setDetailData(payout); })
      .catch(() => { if (active) toast.error("Không mở được yêu cầu rút tiền."); });
    return () => { active = false; };
  }, [fetchPayoutDetail]);
  const [processPayout, { isLoading: isProcessing }] = useProcessPayoutMutation();
  const [reconcilePayout, { isLoading: isReconciling }] = useReconcilePayoutMutation();
  const [completePayout, { isLoading: isCompleting }] = useCompletePayoutMutation();
  const [rejectPayout, { isLoading: isRejecting }] = useRejectPayoutMutation();

  const payouts = data?.payouts || [];
  const meta = data?.meta || { total: 0, page: 1, limit: 15, totalPages: 1 };
  const stats = meta.stats || { total: meta.total, requested: 0, processing: 0, reconciling: 0, completed: 0, rejected: 0 };

  const handleViewDetail = async (payout: AdminPayoutItem) => {
    try {
      const full = await fetchPayoutDetail(payout.id).unwrap();
      setDetailData(full);
    } catch (err: any) {
      toast.error(err?.data?.message || "Không thể tải chi tiết yêu cầu rút tiền");
    }
  };

  const handleProcess = async (payout: AdminPayoutItem) => {
    try {
      await processPayout({ id: payout.id, expectedVersion: payout.version }).unwrap();
      toast.success(`Yêu cầu #${payout.payoutNumber} đã chuyển sang Đang xử lý (PROCESSING)`);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Không thể tiếp nhận xử lý");
      if (err?.status === 409) refetch();
    }
  };

  const handleOpenCompleteDialog = async (payout: AdminPayoutItem, autoShowQr = false) => {
    try {
      const full = await fetchPayoutDetail(payout.id).unwrap();
      setCompleteTarget(full);
      setBankRefCode(full.bankReferenceCode || "");
      setTransferEvidence(full.transferEvidence || "");
      setShowPayoutQr(autoShowQr);
    } catch (err: any) {
      toast.error(err?.data?.message || "Không thể tải thông tin tài khoản nhận tiền");
    }
  };

  const handleTransferClick = async (payout: AdminPayoutItem) => {
    try {
      if (payout.status === "REQUESTED") {
        await processPayout({ id: payout.id, expectedVersion: payout.version }).unwrap();
        refetch();
      }
      await handleOpenCompleteDialog(payout, true);
    } catch (err: any) {
      toast.error(err?.data?.message || "Không thể mở giao diện chuyển tiền");
      if (err?.status === 409) refetch();
    }
  };

  const handleConfirmComplete = async () => {
    if (!completeTarget) return;
    if (!bankRefCode.trim()) {
      toast.error("Vui lòng nhập mã giao dịch ngân hàng / ủy nhiệm chi");
      return;
    }

    try {
      await completePayout({
        id: completeTarget.id,
        bankReferenceCode: bankRefCode.trim(),
        transferEvidence: transferEvidence.trim() || undefined,
        expectedVersion: completeTarget.version,
      }).unwrap();

      toast.success(`Hoàn tất chi trả #${completeTarget.payoutNumber} (${completeTarget.amount.toLocaleString("vi-VN")}đ)`);
      setCompleteTarget(null);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Thao tác hoàn tất rút tiền thất bại");
      if (err?.status === 409) refetch();
    }
  };

  const handleConfirmReconcile = async () => {
    if (!reconcileTarget) return;
    if (!reconcileNote.trim()) {
      toast.error("Vui lòng ghi rõ lý do giữ trạng thái đang đối soát");
      return;
    }
    try {
      await reconcilePayout({
        id: reconcileTarget.id,
        reconcileNote: reconcileNote.trim(),
        bankReferenceCode: reconcileRefCode.trim() || undefined,
        expectedVersion: reconcileTarget.version,
      }).unwrap();
      toast.warning(`Đã khóa #${reconcileTarget.payoutNumber} ở Đang đối soát ngân hàng.`);
      setReconcileTarget(null);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Không thể chuyển sang đang đối soát");
      if (err?.status === 409) refetch();
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    if (!rejectionReason.trim()) {
      toast.error("Vui lòng nêu rõ lý do từ chối yêu cầu rút tiền");
      return;
    }

    try {
      await rejectPayout({
        id: rejectTarget.id,
        rejectionReason: rejectionReason.trim(),
        expectedVersion: rejectTarget.version,
      }).unwrap();

      toast.success(
        `Đã từ chối #${rejectTarget.payoutNumber} và hoàn ${rejectTarget.amount.toLocaleString("vi-VN")}đ về ví khả dụng.`
      );
      setRejectTarget(null);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Không thể từ chối yêu cầu rút tiền");
      if (err?.status === 409) refetch();
    }
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6">
      <AdminPageHeader
        title="Quản lý đối soát & Duyệt rút tiền F&B"
        description="Che bớt số tài khoản trên danh sách, bắt buộc tiếp nhận xử lý trước khi chi và khóa an toàn khi đang đối soát ngân hàng."
      />

      {isError && (
        <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 text-xs text-destructive">
          Không thể tải danh sách yêu cầu rút tiền.
        </div>
      )}

      {/* Global Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          title="Tổng yêu cầu toàn hệ thống"
          value={stats.total}
          icon={<Banknote className="size-5" />}
          iconClassName="bg-primary/10 text-primary"
          description={`${stats.rejected} yêu cầu đã từ chối`}
        />
        <AdminStatCard
          title="Chờ tiếp nhận (REQUESTED)"
          value={stats.requested}
          icon={<Clock className="size-5" />}
          iconClassName="bg-amber-500/10 text-amber-600"
          description="Cần Admin nhận xử lý trước khi chi"
        />
        <AdminStatCard
          title="Đang xử lý / Đối soát"
          value={stats.processing + stats.reconciling}
          icon={<ArrowRightCircle className="size-5" />}
          iconClassName="bg-sky-500/10 text-sky-600"
          description={`${stats.processing} xử lý • ${stats.reconciling} đối soát NH`}
        />
        <AdminStatCard
          title="Đã chi trả (COMPLETED)"
          value={stats.completed}
          icon={<CheckCircle2 className="size-5" />}
          iconClassName="bg-emerald-500/10 text-emerald-600"
          description="Đã hạch toán sổ cái & ghi mã GD"
        />
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 max-w-2xl">
          <Select
            value={selectedStatus}
            onValueChange={(val) => {
              setSelectedStatus(val as PayoutStatus | "ALL");
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[190px] text-xs">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              <SelectItem value="REQUESTED">Chờ xử lý</SelectItem>
              <SelectItem value="PROCESSING">Đang xử lý chi</SelectItem>
              <SelectItem value="RECONCILING">Đang đối soát NH</SelectItem>
              <SelectItem value="COMPLETED">Đã hoàn tất</SelectItem>
              <SelectItem value="REJECTED">Đã từ chối</SelectItem>
            </SelectContent>
          </Select>

          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Tìm mã PO..., tên quán, mã GD..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="pl-8 text-xs"
            />
          </div>
        </div>

        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching} className="text-xs">
          {isFetching ? <Loader2 className="size-4 animate-spin mr-1.5" /> : null}
          Làm mới dữ liệu
        </Button>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="py-16 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
              <Loader2 className="size-6 animate-spin text-primary" />
              <span className="text-sm">Đang tải danh sách yêu cầu rút tiền...</span>
            </div>
          ) : payouts.length === 0 ? (
            <div className="p-8">
              <AdminEmptyState title="Không có yêu cầu rút tiền nào" description="Không tìm thấy bản ghi khớp bộ lọc." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã yêu cầu</TableHead>
                    <TableHead>Đối tác F&amp;B</TableHead>
                    <TableHead>Số tiền rút</TableHead>
                    <TableHead>Tài khoản (đã che)</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead>Mã GD Ngân hàng</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payouts.map((payout) => (
                    <TableRow key={payout.id}>
                      <TableCell className="font-mono font-bold text-xs">
                        #{payout.payoutNumber}
                        <span className="block text-[10px] font-normal text-muted-foreground">
                          {new Date(payout.createdAt).toLocaleDateString("vi-VN")}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-foreground text-xs flex items-center gap-1.5">
                          <Building2 className="size-3.5 text-muted-foreground shrink-0" />
                          <span>{payout.partner?.businessName || "Đối tác F&B"}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-bold text-sm">
                        {payout.amount.toLocaleString("vi-VN")}đ
                      </TableCell>
                      <TableCell className="text-xs">
                        <BankIdentity bank={payout.bankName} />
                        <div className="font-mono text-muted-foreground">
                          {payout.bankAccountNoMasked || payout.bankAccountNo} • {payout.bankAccountName}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            payout.status === "COMPLETED"
                              ? "default"
                              : payout.status === "RECONCILING" || payout.status === "REJECTED"
                              ? "destructive"
                              : "secondary"
                          }
                          className="text-[10px]"
                        >
                          {STATUS_LABELS[payout.status] || payout.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {payout.bankReferenceCode || "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isLoadingDetail}
                            onClick={() => handleViewDetail(payout)}
                            className="text-xs h-8"
                          >
                            Chi tiết
                          </Button>

                          {payout.status === "REQUESTED" && (
                            <>
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => handleTransferClick(payout)}
                                disabled={isProcessing}
                                className="text-xs h-8"
                              >
                                Chuyển tiền
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleProcess(payout)}
                                disabled={isProcessing}
                                className="text-xs h-8"
                              >
                                Nhận xử lý
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => {
                                  setRejectTarget(payout);
                                  setRejectionReason("");
                                }}
                                className="text-xs h-8"
                              >
                                Từ chối
                              </Button>
                            </>
                          )}

                          {payout.status === "PROCESSING" && (
                            <>
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => handleTransferClick(payout)}
                                className="text-xs h-8"
                              >
                                Chuyển tiền
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setReconcileTarget(payout);
                                  setReconcileNote("");
                                  setReconcileRefCode("");
                                }}
                                className="text-xs h-8"
                              >
                                Đang đối soát
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => {
                                  setRejectTarget(payout);
                                  setRejectionReason("");
                                }}
                                className="text-xs h-8"
                              >
                                Từ chối
                              </Button>
                            </>
                          )}

                          {payout.status === "RECONCILING" && (
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => handleOpenCompleteDialog(payout)}
                              className="text-xs h-8"
                            >
                              Xác nhận hoàn tất
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Trang {meta.page} / {meta.totalPages} (Tổng {meta.total} yêu cầu)</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={meta.page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              Trang trước
            </Button>
            <Button variant="outline" size="sm" disabled={meta.page >= meta.totalPages} onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}>
              Trang sau
            </Button>
          </div>
        </div>
      )}

      {/* Dialog Complete Payout */}
      <Dialog open={!!completeTarget} onOpenChange={(open) => !open && setCompleteTarget(null)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          {completeTarget && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-base">
                  <FileCheck2 className="size-4 text-primary" />
                  Xác nhận chi trả #{completeTarget.payoutNumber}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Bắt buộc có mã tham chiếu ngân hàng và căn cứ chuyển khoản trước khi kết toán sổ cái.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 text-xs">
                <div className="p-3 bg-muted/40 rounded-lg border space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Bên nhận:</span>
                    <strong>{completeTarget.partner?.businessName}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Số tiền chi:</span>
                    <strong className="text-sm text-primary">{completeTarget.amount.toLocaleString("vi-VN")}đ</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Ngân hàng / STK:</span>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <BankIdentity bank={completeTarget.bankName} />
                      <strong className="font-mono">{completeTarget.bankAccountNo}</strong>
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Chủ tài khoản:</span>
                    <strong>{completeTarget.bankAccountName}</strong>
                  </div>
                </div>

                <div className="p-2.5 bg-muted/30 rounded-lg border space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold flex items-center gap-1">
                      <QrCode className="size-3.5 text-primary" />
                      QR hỗ trợ lập lệnh chuyển khoản
                    </span>
                    <Button type="button" variant="ghost" size="sm" className="h-6 text-[11px]" disabled={!payoutBank || !completeTarget.bankAccountNo} onClick={() => setShowPayoutQr((p) => !p)}>
                      {showPayoutQr ? "Ẩn QR" : "Hiện QR"}
                    </Button>
                  </div>
                  {!payoutBank && <p className="text-muted-foreground">Chưa nhận diện được ngân hàng để tạo QR.</p>}
                  {showPayoutQr && payoutBank && completeTarget.bankAccountNo && (
                    <div className="text-center bg-white p-2 rounded border">
                      <img
                        src={`https://img.vietqr.io/image/${payoutBank.bin}-${encodeURIComponent(completeTarget.bankAccountNo)}-compact2.png?amount=${completeTarget.amount}&addInfo=RUT%20TIEN%20FS%20${completeTarget.payoutNumber}&accountName=${encodeURIComponent(completeTarget.bankAccountName || "")}`}
                        alt="VietQR hỗ trợ lập lệnh"
                        className="size-40 mx-auto object-contain"
                      />
                      <span className="text-[10px] text-muted-foreground block mt-1">
                        QR chỉ hỗ trợ lập lệnh; hoàn tất chỉ tính khi có mã tham chiếu ngân hàng.
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="font-semibold block mb-1">Mã tham chiếu ngân hàng *</label>
                  <Input
                    value={bankRefCode}
                    onChange={(e) => setBankRefCode(e.target.value)}
                    placeholder="Ví dụ: FT2403982847291"
                    className="font-mono text-xs uppercase"
                  />
                </div>

                <div>
                  <label className="font-semibold block mb-1">Căn cứ chuyển khoản / Ghi chú ủy nhiệm chi</label>
                  <Input
                    value={transferEvidence}
                    onChange={(e) => setTransferEvidence(e.target.value)}
                    placeholder="Bắt buộc nếu chưa có giao dịch khớp trong sổ ngân hàng"
                    className="text-xs"
                  />
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setCompleteTarget(null)}>Hủy</Button>
                <Button size="sm" disabled={isCompleting} onClick={handleConfirmComplete}>
                  {isCompleting ? <Loader2 className="size-4 animate-spin mr-1" /> : null}
                  Xác nhận hoàn tất
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog Reconciling */}
      <Dialog open={!!reconcileTarget} onOpenChange={(open) => !open && setReconcileTarget(null)}>
        <DialogContent className="max-w-md">
          {reconcileTarget && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-base">
                  <ShieldAlert className="size-4 text-amber-600" />
                  Giữ trạng thái Đang đối soát #{reconcileTarget.payoutNumber}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Sử dụng khi ngân hàng đã trừ tiền nhưng trạng thái chưa rõ, ngăn chi lại hoặc hoàn tiền vào ví lần nữa.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold block mb-1">Mã tham chiếu tạm thời (nếu có)</label>
                  <Input value={reconcileRefCode} onChange={(e) => setReconcileRefCode(e.target.value)} className="font-mono text-xs" />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Lý do &amp; Tình trạng đối soát *</label>
                  <Input
                    value={reconcileNote}
                    onChange={(e) => setReconcileNote(e.target.value)}
                    placeholder="Ví dụ: Ngân hàng báo trừ tiền nhưng chưa nhận mã xác nhận NAPAS..."
                    className="text-xs"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setReconcileTarget(null)}>Hủy</Button>
                <Button variant="destructive" size="sm" disabled={isReconciling} onClick={handleConfirmReconcile}>
                  Khóa ở Đang đối soát
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog Reject */}
      <Dialog open={!!rejectTarget} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent className="max-w-md">
          {rejectTarget && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-destructive text-base">
                  <AlertTriangle className="size-4" />
                  Từ chối yêu cầu rút #{rejectTarget.payoutNumber}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Chỉ thực hiện khi chưa chi tiền. Số tiền sẽ được hoàn về số dư khả dụng đúng một lần.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-xs">
                <div className="p-2.5 bg-destructive/10 border border-destructive/20 rounded-lg flex items-center gap-2">
                  <CreditCard className="size-4 text-destructive shrink-0" />
                  <span>Hoàn trả <strong>{rejectTarget.amount.toLocaleString("vi-VN")}đ</strong> về ví đối tác.</span>
                </div>
                <div>
                  <label className="font-semibold block mb-1">Lý do từ chối *</label>
                  <Input
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Ví dụ: Tên chủ tài khoản không khớp hồ sơ..."
                    className="text-xs"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setRejectTarget(null)}>Đóng</Button>
                <Button variant="destructive" size="sm" disabled={isRejecting} onClick={handleConfirmReject}>
                  Xác nhận từ chối
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog Chi tiết đầy đủ + Đơn liên quan của quán */}
      <Dialog open={!!detailData} onOpenChange={(open) => !open && setDetailData(null)}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          {detailData && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base">Chi tiết lệnh rút #{detailData.payoutNumber}</DialogTitle>
                <DialogDescription className="text-xs">
                  Thông tin đầy đủ cho quản trị viên được phép xem &amp; đơn hàng hoàn tất gần đây của quán.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-lg border bg-muted/30 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Bên nhận:</span>
                    <strong>{detailData.partner?.businessName}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Số tiền yêu cầu:</span>
                    <strong className="text-sm">{detailData.amount.toLocaleString("vi-VN")}đ</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tài khoản đầy đủ:</span>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <BankIdentity bank={detailData.bankName} />
                      <strong className="font-mono">{detailData.bankAccountNo} ({detailData.bankAccountName})</strong>
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Số dư ví hiện tại:</span>
                    <span>
                      Khả dụng {(detailData.partner?.availableBalance ?? 0).toLocaleString("vi-VN")}đ • Chờ đối soát{" "}
                      {(detailData.partner?.pendingBalance ?? 0).toLocaleString("vi-VN")}đ
                    </span>
                  </div>
                  {detailData.bankReferenceCode && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Mã tham chiếu NH:</span>
                      <span className="font-mono font-bold">{detailData.bankReferenceCode}</span>
                    </div>
                  )}
                  {detailData.reconcileNote && (
                    <div className="text-amber-800">Ghi chú đối soát: {detailData.reconcileNote}</div>
                  )}
                  {detailData.rejectionReason && (
                    <div className="text-destructive">Lý do từ chối: {detailData.rejectionReason}</div>
                  )}
                </div>

                {(detailData.recentCompletedOrders?.length || 0) > 0 && (
                  <div className="space-y-1">
                    <h4 className="font-bold">Đơn hoàn tất gần đây của quán (bấm để xem sổ cái)</h4>
                    <div className="border rounded-lg divide-y">
                      {detailData.recentCompletedOrders!.map((o: any) => (
                        <div key={o.id} className="p-2 flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => setTimelineOrder(o.orderNumber)}
                            className="font-mono text-primary hover:underline cursor-pointer"
                          >
                            #{o.orderNumber} ({o.paymentMethod})
                          </button>
                          <span>
                            Hàng: {o.merchandiseTotal.toLocaleString("vi-VN")}đ • Phí: {o.serviceFee.toLocaleString("vi-VN")}đ
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setDetailData(null)}>Đóng</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AdminOrderTimelineDialog orderIdOrNumber={timelineOrder} onClose={() => setTimelineOrder(null)} />
    </div>
  );
}
