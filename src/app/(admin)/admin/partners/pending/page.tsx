"use client";

import React, { useState, useMemo, useEffect } from "react";
import { AdminPageHeader, AdminEmptyState, AdminOrderTimelineDialog } from "@/components/admin";
import { Card, CardContent } from "@/components/admin/ui/card";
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
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@/components/admin/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/admin/ui/dialog";
import { Input } from "@/components/admin/ui/input";
import { Checkbox } from "@/components/admin/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/admin/ui/select";
import { PartnerProfileDTO } from "@/types/contract";
import {
  useGetAllPartnersQuery,
  useVerifyPartnerMutation,
  useSuspendPartnerMutation,
  useRestorePartnerMutation,
} from "@/redux/api/partnerApi";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import {
  Loader2,
  ExternalLink,
  ShieldCheck,
  Clock,
  AlertCircle,
  FileText,
  Store,
  ShieldOff,
  History,
  Search,
  RefreshCw,
} from "lucide-react";

type TabFilter = "PENDING" | "VERIFIED" | "REJECTED" | "SUSPENDED" | "ALL";

const FIX_FIELD_OPTIONS = [
  { key: "businessLicenseUrl", label: "Ảnh Giấy phép kinh doanh mờ / thiếu" },
  { key: "foodSafetyCertUrl", label: "Chứng nhận ATTP mờ / hết hạn" },
  { key: "businessLicenseNo", label: "Mã số ĐKKD / MST không khớp" },
  { key: "address", label: "Địa chỉ cơ sở chưa khớp thực tế" },
];

export default function AdminPendingPartnersPage() {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<TabFilter>("PENDING");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const name = new URLSearchParams(window.location.search).get("search");
    if (name) { setSearch(name); setActiveTab("ALL"); }
  }, []);

  const queryParams = useMemo(() => {
    if (activeTab === "SUSPENDED") return { suspended: true, search: search.trim() || undefined };
    if (activeTab === "ALL") return { search: search.trim() || undefined };
    return { status: activeTab, search: search.trim() || undefined };
  }, [activeTab, search]);

  const { data, isLoading, isFetching, isError, refetch } = useGetAllPartnersQuery(queryParams);
  const [verifyPartnerMutation, { isLoading: isVerifying }] = useVerifyPartnerMutation();
  const [suspendPartnerMutation, { isLoading: isSuspending }] = useSuspendPartnerMutation();
  const [restorePartnerMutation, { isLoading: isRestoring }] = useRestorePartnerMutation();

  const [previewDoc, setPreviewDoc] = useState<{ url: string; title: string } | null>(null);
  const [detailTarget, setDetailTarget] = useState<PartnerProfileDTO | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PartnerProfileDTO | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [requiredFixFields, setRequiredFixFields] = useState<string[]>([]);

  const [suspendTarget, setSuspendTarget] = useState<PartnerProfileDTO | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [suspendScope, setSuspendScope] = useState<"ALL_SALES" | "NEW_LISTINGS" | "CASH_ORDERS">("ALL_SALES");
  const [canRestoreRole, setCanRestoreRole] = useState<"ADMIN" | "SYS_ADMIN">("ADMIN");

  const [restoreTarget, setRestoreTarget] = useState<PartnerProfileDTO | null>(null);
  const [restoreNote, setRestoreNote] = useState("");
  const [orderLookupTarget, setOrderLookupTarget] = useState<string | null>(null);

  const displayedList = data?.partners || [];
  const counts = data?.counts || { total: 0, pending: 0, verified: 0, rejected: 0, suspended: 0 };

  const handleApprove = async (partner: PartnerProfileDTO) => {
    try {
      await verifyPartnerMutation({
        id: partner.id,
        status: "VERIFIED",
        expectedVersion: partner.version,
      }).unwrap();
      toast.success(`Đã phê duyệt hồ sơ "${partner.businessName}" (v${partner.version ?? 1})!`);
      setDetailTarget(null);
      refetch();
    } catch (err: any) {
      if (err?.status === 409) {
        toast.error(err?.data?.message || "Hồ sơ đã có phiên bản mới. Vui lòng tải lại để xem trước khi duyệt.");
        refetch();
      } else {
        toast.error(err?.data?.message || "Phê duyệt hồ sơ thất bại");
      }
    }
  };

  const toggleFixField = (key: string) => {
    setRequiredFixFields((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    if (!rejectionReason.trim()) {
      toast.error("Vui lòng nêu rõ lý do từ chối hồ sơ.");
      return;
    }
    try {
      await verifyPartnerMutation({
        id: rejectTarget.id,
        status: "REJECTED",
        rejectionReason: rejectionReason.trim(),
        requiredFixFields,
        expectedVersion: rejectTarget.version,
      }).unwrap();
      toast.info("Đã từ chối hồ sơ và gửi hướng dẫn bổ sung tới đối tác.");
      setRejectTarget(null);
      setRejectionReason("");
      setRequiredFixFields([]);
      refetch();
    } catch (err: any) {
      if (err?.status === 409) {
        toast.error(err?.data?.message || "Hồ sơ đã thay đổi phiên bản. Đang tải lại...");
        refetch();
      } else {
        toast.error(err?.data?.message || "Từ chối hồ sơ thất bại");
      }
    }
  };

  const handleSuspend = async () => {
    if (!suspendTarget) return;
    if (!suspendReason.trim()) {
      toast.error("Vui lòng nhập lý do tạm đình chỉ quyền bán.");
      return;
    }
    try {
      const res = await suspendPartnerMutation({
        id: suspendTarget.id,
        reason: suspendReason.trim(),
        scope: suspendScope,
        canRestoreRole,
        expectedVersion: suspendTarget.version,
      }).unwrap();
      toast.warning(
        `Đã tạm đình chỉ bán đối với "${suspendTarget.businessName}". Có ${res.activeOpenOrdersCount} đơn đang mở cần theo dõi.`
      );
      setSuspendTarget(null);
      setSuspendReason("");
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Không thể tạm đình chỉ cửa hàng");
    }
  };

  const handleRestore = async () => {
    if (!restoreTarget) return;
    try {
      const res = await restorePartnerMutation({
        id: restoreTarget.id,
        reason: restoreNote.trim() || undefined,
        expectedVersion: restoreTarget.version,
      }).unwrap();
      const blockedCount = res.remainingBlockedListings?.length || 0;
      if (blockedCount > 0) {
        toast.info(
          `Đã khôi phục quyền quán, nhưng vẫn còn ${blockedCount} lô đang bị đình chỉ/gỡ riêng.`
        );
      } else {
        toast.success(`Đã khôi phục quyền bán cho "${restoreTarget.businessName}".`);
      }
      setRestoreTarget(null);
      setRestoreNote("");
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Không thể khôi phục quyền quán");
    }
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6">
      <AdminPageHeader
        title="Duyệt hồ sơ & Hậu kiểm đối tác F&B"
        badge={counts.pending > 0 ? `${counts.pending} chờ duyệt` : undefined}
        description="Kiểm tra đối chiếu giấy phép, xử lý đúng phiên bản chứng từ và tách biệt xác minh pháp lý với đình chỉ hậu kiểm."
      >
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching} className="gap-1.5 text-xs">
          <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin" : ""}`} />
          <span>Làm mới</span>
        </Button>
      </AdminPageHeader>

      {isError && (
        <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 text-xs text-destructive flex items-center gap-2">
          <AlertCircle className="size-4 shrink-0" />
          <span>Không thể tải danh sách hồ sơ đối tác. Vui lòng thử làm mới.</span>
        </div>
      )}

      {/* Tabs & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: "PENDING", label: "Chờ duyệt", count: counts.pending, icon: Clock },
            { key: "VERIFIED", label: "Đã duyệt", count: counts.verified, icon: ShieldCheck },
            { key: "REJECTED", label: "Bị từ chối", count: counts.rejected, icon: AlertCircle },
            { key: "SUSPENDED", label: "Đình chỉ hậu kiểm", count: counts.suspended, icon: ShieldOff },
            { key: "ALL", label: "Tất cả", count: counts.total, icon: Store },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <Button
                key={tab.key}
                type="button"
                variant={active ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveTab(tab.key as TabFilter)}
                className="gap-1.5 text-xs"
              >
                <Icon className="size-3.5" />
                <span>{tab.label}</span>
                <Badge variant={active ? "secondary" : "outline"} className="text-[10px] px-1.5 py-0">
                  {tab.count}
                </Badge>
              </Button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm tên quán, MST, địa chỉ..."
            className="pl-8 h-9 text-xs"
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center p-12 text-muted-foreground gap-2">
              <Loader2 className="size-5 animate-spin text-primary" />
              <span className="text-xs">Đang tải danh sách hồ sơ đối tác...</span>
            </div>
          ) : displayedList.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[240px]">Cơ sở kinh doanh</TableHead>
                    <TableHead>Mã ĐKKD &amp; Phiên bản</TableHead>
                    <TableHead>Địa chỉ</TableHead>
                    <TableHead>Xác minh / Hậu kiểm</TableHead>
                    <TableHead>Chứng từ</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayedList.map((partner) => (
                    <TableRow key={partner.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                          <Avatar className="size-10 rounded-xl border shrink-0 bg-muted">
                            {partner.user?.avatar ? (
                              <AvatarImage src={partner.user.avatar} alt={partner.businessName} className="object-cover" />
                            ) : null}
                            <AvatarFallback className="rounded-xl bg-primary/10 text-primary font-bold text-xs">
                              {partner.businessName ? partner.businessName.substring(0, 2).toUpperCase() : "FS"}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <span className="block font-semibold text-foreground truncate max-w-[175px]">
                              {partner.businessName}
                            </span>
                            <span className="text-[11px] text-muted-foreground block truncate max-w-[175px]">
                              {partner.phone || partner.user?.email}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="text-xs">
                        <span className="font-mono font-semibold block">{partner.businessLicenseNo}</span>
                        <span className="text-[11px] text-muted-foreground block">
                          Bản v{partner.version ?? 1} • Bổ sung {partner.resubmissionCount ?? 0} lần
                        </span>
                        {partner.lastSubmittedAt && (
                          <span className="text-[10px] text-muted-foreground block">
                            Nộp: {new Date(partner.lastSubmittedAt).toLocaleDateString("vi-VN")}
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground max-w-[230px]">
                        <div className="truncate">{partner.address}</div>
                        {(partner.branches?.length ?? 0) > 0 && (
                          <div className="mt-1 space-y-0.5">
                            <Badge variant="outline" className="text-[10px] font-semibold">
                              {partner.branches!.length} chi nhánh
                            </Badge>
                            {partner.branches!.slice(0, 3).map((b) => (
                              <div key={b.id} className="text-[10px] text-muted-foreground truncate">
                                • {b.branchName} ({b.phone})
                              </div>
                            ))}
                            {partner.branches!.length > 3 && (
                              <div className="text-[10px] text-muted-foreground">
                                +{partner.branches!.length - 3} chi nhánh khác
                              </div>
                            )}
                          </div>
                        )}
                      </TableCell>

                      <TableCell>
                        <div className="space-y-1">
                          {partner.verificationStatus === "VERIFIED" ? (
                            <Badge variant="default" className="text-[10px]">Đã xác minh</Badge>
                          ) : partner.verificationStatus === "REJECTED" ? (
                            <Badge variant="destructive" className="text-[10px]">Từ chối</Badge>
                          ) : (
                            <Badge variant="secondary" className="text-[10px]">Chờ duyệt</Badge>
                          )}
                          {partner.isSuspended && (
                            <Badge variant="destructive" className="block w-fit text-[10px]">
                              Đình chỉ ({partner.suspendedScope || "ALL_SALES"})
                            </Badge>
                          )}
                          {(partner.activeOpenOrdersCount ?? 0) > 0 && (
                            <span className="block text-[10px] text-muted-foreground">
                              {partner.activeOpenOrdersCount} đơn đang giữ
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-[11px]"
                            onClick={() =>
                              setPreviewDoc({
                                url: partner.businessLicenseUrl,
                                title: `Giấy phép kinh doanh - ${partner.businessName}`,
                              })
                            }
                          >
                            <FileText className="size-3 mr-1" />
                            GPKD
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-[11px]"
                            onClick={() =>
                              setPreviewDoc({
                                url: partner.foodSafetyCertUrl,
                                title: `Chứng nhận ATTP - ${partner.businessName}`,
                              })
                            }
                          >
                            <FileText className="size-3 mr-1" />
                            ATTP
                          </Button>
                        </div>
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => setDetailTarget(partner)}
                          >
                            <History className="size-3.5 mr-1" />
                            Chi tiết
                          </Button>

                          {partner.verificationStatus === "PENDING" && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isVerifying}
                                className="h-8 text-xs text-destructive"
                                onClick={() => {
                                  setRejectTarget(partner);
                                  setRejectionReason("");
                                  setRequiredFixFields([]);
                                }}
                              >
                                Từ chối
                              </Button>
                              <Button
                                size="sm"
                                disabled={isVerifying}
                                className="h-8 text-xs"
                                onClick={() => handleApprove(partner)}
                              >
                                Phê duyệt
                              </Button>
                            </>
                          )}

                          {partner.verificationStatus === "VERIFIED" && !partner.isSuspended && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs text-destructive"
                              onClick={() => {
                                setSuspendTarget(partner);
                                setSuspendReason("");
                              }}
                            >
                              Đình chỉ bán
                            </Button>
                          )}

                          {partner.verificationStatus === "VERIFIED" && partner.isSuspended && (
                            <Button
                              variant="default"
                              size="sm"
                              disabled={
                                partner.canRestoreBy === "SYS_ADMIN" &&
                                currentUser?.role?.toUpperCase() !== "SYS_ADMIN"
                              }
                              title={
                                partner.canRestoreBy === "SYS_ADMIN" &&
                                currentUser?.role?.toUpperCase() !== "SYS_ADMIN"
                                  ? "Chỉ SYS_ADMIN được phép khôi phục"
                                  : undefined
                              }
                              className="h-8 text-xs"
                              onClick={() => {
                                setRestoreTarget(partner);
                                setRestoreNote("");
                              }}
                            >
                              Khôi phục bán
                            </Button>
                          )}

                          {partner.verificationStatus === "REJECTED" && (
                            <Button
                              size="sm"
                              disabled={isVerifying}
                              className="h-8 text-xs"
                              onClick={() => handleApprove(partner)}
                            >
                              Duyệt lại
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <AdminEmptyState
              title="Không có hồ sơ đối tác phù hợp"
              description="Chưa có hồ sơ nào trong tab hoặc từ khóa tìm kiếm hiện tại."
            />
          )}
        </CardContent>
      </Card>

      {/* Modal Preview Document */}
      <Dialog open={!!previewDoc} onOpenChange={(open) => !open && setPreviewDoc(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-base">{previewDoc?.title}</DialogTitle>
          </DialogHeader>
          <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden border bg-muted/30 my-2 flex items-center justify-center">
            {previewDoc?.url ? (
              <img src={previewDoc.url} alt={previewDoc.title} className="w-full h-full object-contain" />
            ) : (
              <div className="text-center p-6 text-muted-foreground text-xs">
                Chưa có hình ảnh giấy tờ đính kèm.
              </div>
            )}
          </div>
          <DialogFooter className="flex items-center justify-between sm:justify-between w-full">
            {previewDoc?.url ? (
              <a
                href={previewDoc.url}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
              >
                <span>Mở trong tab mới</span>
                <ExternalLink className="size-3" />
              </a>
            ) : <div />}
            <Button variant="outline" size="sm" onClick={() => setPreviewDoc(null)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Chi tiết hồ sơ, lịch sử xét duyệt & đơn đang giữ */}
      <Dialog open={!!detailTarget} onOpenChange={(open) => !open && setDetailTarget(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {detailTarget && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base">
                  Hồ sơ: {detailTarget.businessName} (v{detailTarget.version ?? 1})
                </DialogTitle>
                <DialogDescription className="text-xs">
                  MST/ĐKKD: {detailTarget.businessLicenseNo} • Nộp lần đầu:{" "}
                  {detailTarget.submittedAt ? new Date(detailTarget.submittedAt).toLocaleString("vi-VN") : "—"}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3 p-3 rounded-lg border bg-muted/30">
                  <div>
                    <span className="text-muted-foreground block">Địa chỉ</span>
                    <strong>{detailTarget.address}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Liên hệ</span>
                    <strong>{detailTarget.phone} • {detailTarget.user?.email}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Xác minh pháp lý</span>
                    <strong>{detailTarget.verificationStatus}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Trạng thái hậu kiểm</span>
                    <strong>
                      {detailTarget.isSuspended
                        ? `Đình chỉ (${detailTarget.suspendedScope}) — Quyền khôi phục: ${detailTarget.canRestoreBy}`
                        : "Hoạt động bình thường"}
                    </strong>
                  </div>
                </div>

                {detailTarget.isSuspended && detailTarget.suspendedReason && (
                  <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 text-destructive">
                    <strong>Lý do đình chỉ hậu kiểm:</strong> {detailTarget.suspendedReason}
                  </div>
                )}

                {/* Đơn đang giữ cần xử lý */}
                {(detailTarget.activeOpenOrders?.length || 0) > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="font-bold">Đơn hàng đang giữ tại quán ({detailTarget.activeOpenOrdersCount})</h4>
                    <div className="border rounded-lg divide-y">
                      {detailTarget.activeOpenOrders!.map((o) => (
                        <div key={o.id} className="p-2 flex items-center justify-between">
                          <span className="font-mono">
                            #{o.orderNumber} • {o.status} • {o.totalPrice.toLocaleString("vi-VN")}đ
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs"
                            onClick={() => setOrderLookupTarget(o.orderNumber)}
                          >
                            Xem dòng thời gian
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Lô đang bị khóa riêng */}
                {(detailTarget.blockedListings?.length || 0) > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="font-bold">Lô đang có lệnh gỡ / đình chỉ riêng ({detailTarget.blockedListingsCount})</h4>
                    <div className="border rounded-lg divide-y">
                      {detailTarget.blockedListings!.map((l) => (
                        <div key={l.id} className="p-2 flex items-center justify-between">
                          <span>{l.title}</span>
                          <div className="flex gap-1">
                            {l.hiddenByAdmin && <Badge variant="destructive" className="text-[10px]">Admin gỡ</Badge>}
                            {l.safetySuspended && <Badge variant="destructive" className="text-[10px]">Đình chỉ ATTP</Badge>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Lịch sử các vòng xét duyệt */}
                <div className="space-y-1.5">
                  <h4 className="font-bold">Lịch sử xét duyệt &amp; bổ sung</h4>
                  <div className="border rounded-lg divide-y">
                    {(detailTarget.verificationHistory || []).length === 0 ? (
                      <div className="p-3 text-muted-foreground">Chưa có bản ghi lịch sử phiên bản.</div>
                    ) : (
                      detailTarget.verificationHistory!.map((h) => (
                        <div key={h.id} className="p-2.5 flex items-start justify-between gap-3">
                          <div>
                            <Badge variant="outline" className="mr-1.5 font-mono text-[10px]">
                              v{h.version} • {h.action}
                            </Badge>
                            {h.reason && <p className="mt-1 text-foreground">{h.reason}</p>}
                            {Array.isArray(h.requiredFixFields) && h.requiredFixFields.length > 0 && (
                              <p className="text-[11px] text-destructive mt-0.5">
                                Mục cần bổ sung: {h.requiredFixFields.join(", ")}
                              </p>
                            )}
                          </div>
                          <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                            {new Date(h.createdAt).toLocaleString("vi-VN")}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setDetailTarget(null)}>
                  Đóng
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal Từ chối hồ sơ kèm checklist mục thiếu */}
      <Dialog open={!!rejectTarget} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Từ chối / Yêu cầu bổ sung hồ sơ</DialogTitle>
            <DialogDescription className="text-xs">
              Chỉ rõ mục thiếu hoặc tài liệu không đọc được để quán sửa và mở vòng xét duyệt mới.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-2">
              <span className="font-semibold block">Mục cần bổ sung / khắc phục:</span>
              {FIX_FIELD_OPTIONS.map((opt) => (
                <label key={opt.key} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={requiredFixFields.includes(opt.label)}
                    onCheckedChange={() => toggleFixField(opt.label)}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
            <div className="space-y-1">
              <span className="font-semibold block">Lý do chi tiết gửi đối tác *</span>
              <Input
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Ví dụ: Ảnh chứng nhận ATTP bị lóa, vui lòng chụp lại rõ ngày hết hạn..."
                className="text-xs"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setRejectTarget(null)}>
              Hủy
            </Button>
            <Button variant="destructive" size="sm" disabled={isVerifying} onClick={handleReject}>
              Xác nhận từ chối
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Đình chỉ hậu kiểm */}
      <Dialog open={!!suspendTarget} onOpenChange={(open) => !open && setSuspendTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base text-destructive">Tạm đình chỉ quyền bán (Hậu kiểm)</DialogTitle>
            <DialogDescription className="text-xs">
              Tách khỏi trạng thái xác minh pháp lý. Quán vẫn giữ đường xem kết luận và đối soát tiền đã phát sinh.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            <div>
              <span className="font-semibold block mb-1">Phạm vi đình chỉ</span>
              <Select value={suspendScope} onValueChange={(v) => setSuspendScope(v as any)}>
                <SelectTrigger className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL_SALES">Tạm dừng toàn bộ bán mới (ALL_SALES)</SelectItem>
                  <SelectItem value="NEW_LISTINGS">Chặn đăng lô mới (NEW_LISTINGS)</SelectItem>
                  <SelectItem value="CASH_ORDERS">Tạm dừng nhận tiền mặt (CASH_ORDERS)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <span className="font-semibold block mb-1">Người có quyền khôi phục</span>
              <Select value={canRestoreRole} onValueChange={(v) => setCanRestoreRole(v as any)}>
                <SelectTrigger className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">Quản trị viên (ADMIN hoặc SYS_ADMIN)</SelectItem>
                  <SelectItem value="SYS_ADMIN">Chỉ Quản trị hệ thống (SYS_ADMIN)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <span className="font-semibold block mb-1">Lý do đình chỉ *</span>
              <Input
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                placeholder="Ví dụ: Phát hiện vi phạm bảo quản trong đợt hậu kiểm..."
                className="text-xs"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setSuspendTarget(null)}>
              Hủy
            </Button>
            <Button variant="destructive" size="sm" disabled={isSuspending} onClick={handleSuspend}>
              Xác nhận đình chỉ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Khôi phục quyền bán */}
      <Dialog open={!!restoreTarget} onOpenChange={(open) => !open && setRestoreTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Khôi phục quyền bán cho quán</DialogTitle>
            <DialogDescription className="text-xs">
              Các lô đang có lệnh đình chỉ ATTP hoặc bị Admin gỡ riêng sẽ không tự động mở lại.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-xs">
            <span className="font-semibold block">Ghi chú khôi phục</span>
            <Input
              value={restoreNote}
              onChange={(e) => setRestoreNote(e.target.value)}
              placeholder="Ví dụ: Quán đã bổ sung khắc phục đạt yêu cầu hậu kiểm"
              className="text-xs"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setRestoreTarget(null)}>
              Hủy
            </Button>
            <Button size="sm" disabled={isRestoring} onClick={handleRestore}>
              Xác nhận khôi phục
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AdminOrderTimelineDialog
        orderIdOrNumber={orderLookupTarget}
        onClose={() => setOrderLookupTarget(null)}
      />
    </div>
  );
}
