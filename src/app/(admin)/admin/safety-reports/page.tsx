"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminPageHeader, AdminEmptyState, AdminStatCard, AdminOrderTimelineDialog } from "@/components/admin";
import { Card, CardContent } from "@/components/admin/ui/card";
import { ManagementThumbnail } from "@/components/common/ManagementThumbnail";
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
  useGetAdminSafetyReportsQuery,
  useLazyGetAdminSafetyReportByIdQuery,
  useUpdateAdminSafetyReportMutation,
} from "@/redux/api/admin/adminSafetyReportApi";
import {
  FoodSafetyReportDTO,
  SafetyReportIssueType,
  SafetyReportStatus,
} from "@/types/contract";
import { toast } from "sonner";
import {
  ShieldAlert,
  Clock,
  CheckCircle2,
  FileText,
  AlertTriangle,
  Loader2,
  ExternalLink,
  Bell,
} from "lucide-react";

const ISSUE_TYPE_LABELS: Record<SafetyReportIssueType, string> = {
  EXPIRED_FOOD: "Món hết hạn / biến chất",
  STRANGE_ODOR_MOLD: "Mùi lạ / ôi thiu / mốc",
  DAMAGED_PACKAGING: "Bao bì rách / hở niêm phong",
  FOREIGN_OBJECT: "Dị vật trong món",
  HEALTH_SYMPTOM: "Triệu chứng bất thường",
  OTHER: "Sự cố khác",
};

const STATUS_LABELS: Record<SafetyReportStatus, string> = {
  OPEN: "Chờ tiếp nhận",
  REVIEWING: "Đang thẩm định",
  RESOLVED: "Đã giải quyết",
  REJECTED: "Đã bác bỏ",
};

export default function AdminSafetyReportsPage() {
  const [selectedStatus, setSelectedStatus] = useState<SafetyReportStatus | "ALL">("ALL");
  const [selectedIssueType, setSelectedIssueType] = useState<SafetyReportIssueType | "ALL">("ALL");
  const [page, setPage] = useState(1);

  const [selectedReport, setSelectedReport] = useState<FoodSafetyReportDTO | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<SafetyReportStatus>("REVIEWING");
  const [customerMessage, setCustomerMessage] = useState("");
  const [partnerNotice, setPartnerNotice] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [temporaryMeasure, setTemporaryMeasure] = useState<"NONE" | "HIDE_LISTING_TEMP">("NONE");
  const [actionOnListing, setActionOnListing] = useState<"HIDE_LISTING" | "KEEP" | "RELEASE_SAFETY_SUSPENSION">("KEEP");
  const [timelineOrder, setTimelineOrder] = useState<string | null>(null);

  const { data, isLoading, isFetching, isError, refetch } = useGetAdminSafetyReportsQuery({
    status: selectedStatus,
    issueType: selectedIssueType,
    page,
    limit: 20,
  });

  const [updateSafetyReportMutation, { isLoading: isUpdating }] = useUpdateAdminSafetyReportMutation();

  const reports = data?.reports || [];
  const meta = data?.meta || { total: 0, page: 1, limit: 20, totalPages: 1 };
  const stats = meta.stats || { total: meta.total, open: 0, reviewing: 0, resolved: 0, rejected: 0 };

  const [fetchReport] = useLazyGetAdminSafetyReportByIdQuery();
  const handleOpenDialog = useCallback((report: FoodSafetyReportDTO) => {
    setSelectedReport(report);
    setNewStatus(report.status === "OPEN" ? "REVIEWING" : report.status);
    setCustomerMessage(report.customerMessage || report.resolution || "");
    setPartnerNotice(report.partnerNotice || "");
    setInternalNotes(report.internalNotes || report.adminNotes || "");
    setTemporaryMeasure(report.temporaryMeasure === "HIDE_LISTING_TEMP" ? "HIDE_LISTING_TEMP" : "NONE");
    setActionOnListing("KEEP");
    setIsDialogOpen(true);
  }, []);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("reportId");
    if (!id) return;
    let active = true;
    fetchReport(id).unwrap().then((report) => { if (active) handleOpenDialog(report); })
      .catch(() => { if (active) toast.error("Không mở được hồ sơ ATTP."); });
    return () => { active = false; };
  }, [fetchReport, handleOpenDialog]);

  const handleSaveResolution = async () => {
    if (!selectedReport) return;

    if ((newStatus === "RESOLVED" || newStatus === "REJECTED") && !customerMessage.trim()) {
      toast.error("Vui lòng nhập căn cứ / nội dung kết luận gửi khách hàng.");
      return;
    }

    try {
      const res = await updateSafetyReportMutation({
        id: selectedReport.id,
        status: newStatus,
        customerMessage: customerMessage.trim() || undefined,
        partnerNotice: partnerNotice.trim() || undefined,
        internalNotes: internalNotes.trim() || undefined,
        temporaryMeasure,
        actionOnListing,
        expectedVersion: selectedReport.version,
      }).unwrap();

      if (res.releaseBlockedByOtherReports && res.releaseBlockedByOtherReports > 0) {
        toast.warning(
          `Đã cập nhật #${selectedReport.reportNumber}, nhưng lô vẫn bị đình chỉ vì còn ${res.releaseBlockedByOtherReports} sự cố ATTP khác chưa kết luận.`
        );
      } else if (res.notificationStatus === "FAILED") {
        toast.warning(
          `Đã lưu kết luận #${selectedReport.reportNumber}, nhưng gửi thông báo thất bại (${res.notificationError || "lỗi kênh gửi"}).`
        );
      } else {
        toast.success(
          `Đã cập nhật sự cố #${selectedReport.reportNumber} sang: ${STATUS_LABELS[newStatus]}`
        );
      }
      setIsDialogOpen(false);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Không thể cập nhật báo cáo sự cố");
      if (err?.status === 409) refetch();
    }
  };

  const isSelectedConcluded = selectedReport?.status === "RESOLVED" || selectedReport?.status === "REJECTED";

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6">
      <AdminPageHeader
        title="Quản lý sự cố An toàn thực phẩm (ATTP)"
        description="Tiếp nhận, thẩm định đa sự cố độc lập trên từng lô, kiểm chứng hoàn tiền sổ cái và tách biệt thông báo."
      />

      {isError && (
        <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 text-xs text-destructive">
          Không thể tải hàng chờ sự cố ATTP.
        </div>
      )}

      {/* Global Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          title="Tổng số sự cố ghi nhận"
          value={stats.total}
          icon={<ShieldAlert className="size-5" />}
          iconClassName="bg-destructive/10 text-destructive"
          description="Toàn bộ báo cáo ATTP trong hệ thống"
        />
        <AdminStatCard
          title="Chờ tiếp nhận (OPEN)"
          value={stats.open}
          icon={<AlertTriangle className="size-5" />}
          iconClassName="bg-amber-500/10 text-amber-600"
          description="Cần phân công thẩm tra gấp"
        />
        <AdminStatCard
          title="Đang thẩm định (REVIEWING)"
          value={stats.reviewing}
          icon={<Clock className="size-5" />}
          iconClassName="bg-sky-500/10 text-sky-600"
          description="Có thể tạm dừng bán lô khẩn cấp"
        />
        <AdminStatCard
          title="Đã giải quyết (RESOLVED)"
          value={stats.resolved}
          icon={<CheckCircle2 className="size-5" />}
          iconClassName="bg-emerald-500/10 text-emerald-600"
          description={`${stats.rejected} vụ đã bác bỏ`}
        />
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={selectedStatus}
            onValueChange={(val) => {
              setSelectedStatus(val as SafetyReportStatus | "ALL");
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[180px] text-xs">
              <SelectValue placeholder="Lọc trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              <SelectItem value="OPEN">Chờ tiếp nhận</SelectItem>
              <SelectItem value="REVIEWING">Đang thẩm định</SelectItem>
              <SelectItem value="RESOLVED">Đã giải quyết</SelectItem>
              <SelectItem value="REJECTED">Đã bác bỏ</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={selectedIssueType}
            onValueChange={(val) => {
              setSelectedIssueType(val as SafetyReportIssueType | "ALL");
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[220px] text-xs">
              <SelectValue placeholder="Lọc loại sự cố" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả loại sự cố</SelectItem>
              <SelectItem value="EXPIRED_FOOD">Món hết hạn / biến chất</SelectItem>
              <SelectItem value="STRANGE_ODOR_MOLD">Mùi lạ / ôi thiu / mốc</SelectItem>
              <SelectItem value="DAMAGED_PACKAGING">Bao bì rách / hở niêm phong</SelectItem>
              <SelectItem value="FOREIGN_OBJECT">Dị vật trong món</SelectItem>
              <SelectItem value="HEALTH_SYMPTOM">Triệu chứng bất thường</SelectItem>
              <SelectItem value="OTHER">Sự cố khác</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching} className="text-xs">
          {isFetching ? <Loader2 className="size-4 animate-spin mr-1.5" /> : null}
          Làm mới dữ liệu
        </Button>
      </div>

      {/* Table Card */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="py-16 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
              <Loader2 className="size-6 animate-spin text-primary" />
              <span className="text-sm">Đang tải danh sách sự cố...</span>
            </div>
          ) : reports.length === 0 ? (
            <div className="p-8">
              <AdminEmptyState
                title="Không có sự cố nào"
                description="Không tìm thấy báo cáo sự cố ATTP phù hợp với bộ lọc hiện tại."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã sự cố</TableHead>
                    <TableHead>Đơn / Lô / Quán</TableHead>
                    <TableHead>Bằng chứng</TableHead>
                    <TableHead>Loại sự cố</TableHead>
                    <TableHead>Phụ trách</TableHead>
                    <TableHead>Trạng thái &amp; TB</TableHead>
                    <TableHead className="text-right">Hành động</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.map((report) => {
                    const evidenceCount = Array.isArray(report.evidenceUrls) ? report.evidenceUrls.length : 0;
                    return (
                      <TableRow key={report.id}>
                        <TableCell className="font-mono font-bold text-xs">
                          #{report.reportNumber}
                          <span className="block text-[10px] font-normal text-muted-foreground">
                            {new Date(report.createdAt).toLocaleDateString("vi-VN")}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="font-medium text-foreground line-clamp-1">
                            {report.listing?.title || "Món ăn"}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            {report.order?.orderNumber && (
                              <button
                                type="button"
                                onClick={() => setTimelineOrder(report.order!.orderNumber)}
                                className="font-mono text-primary hover:underline cursor-pointer"
                              >
                                Đơn #{report.order.orderNumber}
                              </button>
                            )}
                            <span className="text-muted-foreground">• {report.partner?.businessName}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">
                          {evidenceCount > 0 ? (
                            <div className="flex items-center gap-1">
                              <ManagementThumbnail
                                src={report.evidenceUrls![0]}
                                className="size-9"
                                fallback={<FileText className="size-4" />}
                              />
                              {evidenceCount > 1 && (
                                <Badge variant="outline" className="text-[10px]">+{evidenceCount - 1}</Badge>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">Không ảnh</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-[11px]">
                            {ISSUE_TYPE_LABELS[report.issueType] || report.issueType}
                          </Badge>
                          {report.listing?.safetySuspended && (
                            <Badge variant="destructive" className="block w-fit mt-1 text-[10px]">
                              Lô đang đình chỉ ATTP
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {report.assignedAdmin?.fullName || report.assignedAdmin?.email || "Chưa phân công"}
                        </TableCell>
                        <TableCell className="text-xs">
                          <Badge
                            variant={
                              report.status === "RESOLVED"
                                ? "default"
                                : report.status === "OPEN"
                                ? "destructive"
                                : report.status === "REVIEWING"
                                ? "secondary"
                                : "outline"
                            }
                            className="text-[10px]"
                          >
                            {STATUS_LABELS[report.status] || report.status}
                          </Badge>
                          {report.notificationStatus && (
                            <span className="block text-[10px] text-muted-foreground mt-1">
                              <Bell className="size-2.5 inline mr-0.5" />
                              TB: {report.notificationStatus}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="secondary" size="sm" onClick={() => handleOpenDialog(report)}>
                            Xem &amp; Xử lý
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Trang {meta.page} / {meta.totalPages} (Tổng {meta.total} báo cáo)</span>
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

      {/* Dialog Xử Lý Chi Tiết Báo Cáo ATTP */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedReport && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="size-5 text-destructive" />
                    <DialogTitle>
                      Sự cố #{selectedReport.reportNumber} (v{selectedReport.version ?? 1})
                    </DialogTitle>
                  </div>
                  {selectedReport.order?.orderNumber && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs h-7"
                      onClick={() => setTimelineOrder(selectedReport.order!.orderNumber)}
                    >
                      Tra cứu đơn #{selectedReport.order.orderNumber}
                    </Button>
                  )}
                </div>
                <DialogDescription className="text-xs">
                  Phân tách nội dung trả khách, hướng dẫn quán và ghi chú nội bộ; kiểm tra đối chiếu hoàn tiền trước khi kết luận.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3 p-3 bg-muted/40 rounded-lg border">
                  <div>
                    <span className="text-muted-foreground block">Món ăn / Trạng thái ATTP:</span>
                    <strong>{selectedReport.listing?.title}</strong>
                    <span className="block text-[11px] text-muted-foreground">
                      {selectedReport.listing?.safetySuspended ? "Đang đình chỉ ATTP" : "Chưa đình chỉ"}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Đối chiếu thanh toán/hoàn tiền:</span>
                    <Badge variant={selectedReport.refundVerified ? "default" : "outline"} className="mt-1">
                      {selectedReport.refundVerified ? "Đã có giao dịch hoàn tiền" : "Chưa ghi nhận hoàn tiền"}
                    </Badge>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Cửa hàng đối tác:</span>
                    <strong>{selectedReport.partner?.businessName}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Trạng thái gửi thông báo:</span>
                    <Badge variant={selectedReport.notificationStatus === "FAILED" ? "destructive" : "secondary"}>
                      {selectedReport.notificationStatus || "PENDING"}
                    </Badge>
                    {selectedReport.notificationError && (
                      <span className="block text-destructive mt-0.5">{selectedReport.notificationError}</span>
                    )}
                  </div>
                </div>

                <div className="p-3 bg-card border rounded-lg italic">
                  &ldquo;{selectedReport.description}&rdquo;
                </div>

                {Array.isArray(selectedReport.evidenceUrls) && selectedReport.evidenceUrls.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {selectedReport.evidenceUrls.map((url, i) => (
                      <a
                        key={i}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="grid gap-1.5 rounded-lg border p-1.5 hover:bg-muted/50"
                      >
                        <ManagementThumbnail
                          src={url}
                          className="aspect-[4/3] h-auto w-full"
                          fallback={<FileText className="size-6" />}
                        />
                        <span className="flex items-center justify-between gap-1 px-1 text-[11px] font-medium">
                          Bằng chứng {i + 1}
                          <ExternalLink aria-hidden="true" className="size-3 shrink-0" />
                        </span>
                      </a>
                    ))}
                  </div>
                )}

                <div className="border-t pt-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Trạng thái cập nhật *</label>
                      <Select
                        value={newStatus}
                        onValueChange={(val) => setNewStatus(val as SafetyReportStatus)}
                      >
                        <SelectTrigger className="w-full text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {!isSelectedConcluded && (
                            <SelectItem value="REVIEWING">Đang thẩm định (REVIEWING)</SelectItem>
                          )}
                          <SelectItem value="RESOLVED">Đã giải quyết (RESOLVED)</SelectItem>
                          <SelectItem value="REJECTED">Đã bác bỏ (REJECTED)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">Biện pháp tạm thời trước kết luận</label>
                      <Select
                        value={temporaryMeasure}
                        onValueChange={(val) => setTemporaryMeasure(val as any)}
                      >
                        <SelectTrigger className="w-full text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">Chưa áp dụng biện pháp tạm</SelectItem>
                          <SelectItem value="HIDE_LISTING_TEMP">Ngừng bán tạm thời lô (ATTP)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">
                      Nội dung trả khách hàng {(newStatus === "RESOLVED" || newStatus === "REJECTED") ? "*" : ""}
                    </label>
                    <textarea
                      rows={2}
                      value={customerMessage}
                      onChange={(e) => setCustomerMessage(e.target.value)}
                      placeholder="Chỉ ghi 'đã hoàn tiền' khi hệ thống đã đối chiếu có giao dịch hoàn tiền tương ứng..."
                      className="w-full p-2 rounded-md border text-xs bg-background"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">
                      Nội dung quán cần biết (tách biệt, không lộ PII khách)
                    </label>
                    <textarea
                      rows={2}
                      value={partnerNotice}
                      onChange={(e) => setPartnerNotice(e.target.value)}
                      placeholder="Yêu cầu quán kiểm tra quy trình bảo quản hoặc giải trình lô hàng..."
                      className="w-full p-2 rounded-md border text-xs bg-background"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Ghi chú nội bộ Admin</label>
                    <textarea
                      rows={2}
                      value={internalNotes}
                      onChange={(e) => setInternalNotes(e.target.value)}
                      placeholder="Ghi chú nội bộ BQT..."
                      className="w-full p-2 rounded-md border text-xs bg-background"
                    />
                  </div>

                  <div className="p-3 bg-destructive/5 rounded-lg border border-destructive/20 flex items-center justify-between gap-3">
                    <div>
                      <strong className="text-destructive block">Tác động lên lô món ăn</strong>
                      <span className="text-[11px] text-muted-foreground">
                        Gỡ đình chỉ ATTP chỉ có hiệu lực khi toàn bộ sự cố khác của cùng lô đã kết thúc.
                      </span>
                    </div>
                    <Select value={actionOnListing} onValueChange={(val) => setActionOnListing(val as any)}>
                      <SelectTrigger className="w-[180px] text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="KEEP">Giữ nguyên trạng thái lô</SelectItem>
                        <SelectItem value="HIDE_LISTING">Đình chỉ ATTP lô</SelectItem>
                        <SelectItem value="RELEASE_SAFETY_SUSPENSION">Gỡ đình chỉ ATTP (nếu hết vụ)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <DialogFooter className="mt-4 gap-2">
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Đóng</Button>
                <Button onClick={handleSaveResolution} disabled={isUpdating}>
                  {isUpdating ? <Loader2 className="size-4 animate-spin mr-1.5" /> : null}
                  Lưu quyết định &amp; Gửi thông báo
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AdminOrderTimelineDialog
        orderIdOrNumber={timelineOrder}
        onClose={() => setTimelineOrder(null)}
      />
    </div>
  );
}
