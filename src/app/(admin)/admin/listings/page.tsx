"use client";

import React, { useState } from "react";
import { ManagementThumbnail } from "@/components/common/ManagementThumbnail";
import { AdminPageHeader, AdminEmptyState, AdminStatCard } from "@/components/admin";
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
import { ListingDTO, ListingStatus, FoodCategory } from "@/types/contract";
import {
  useGetAdminListingsQuery,
  useAdminTakedownListingMutation,
  useAdminRestoreListingMutation,
} from "@/redux/api/listingApi";
import { toast } from "sonner";
import {
  UtensilsCrossed,
  Search,
  Loader2,
  Clock,
  Sparkles,
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Eye,
  ShieldAlert,
} from "lucide-react";

const CATEGORY_LABELS: Record<FoodCategory, string> = {
  COOKED_MEAL: "Cơm & Món nóng",
  BAKERY: "Bánh mì & Bánh ngọt",
  FRUITS: "Rau củ & Trái cây",
  GROCERIES: "Thực phẩm tạp hóa",
  DRINKS: "Đồ uống & Trà",
  OTHER: "Món khác",
};

const STATUS_LABELS: Record<ListingStatus, string> = {
  AVAILABLE: "Đang mở bán",
  EXPIRING_SOON: "Sắp hết hạn",
  SOLD_OUT: "Đã bán hết",
  EXPIRED: "Đã hết hạn",
  UNAVAILABLE: "Tạm ngừng",
};

export default function AdminListingsPage() {
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<ListingStatus | "ALL">("ALL");
  const [selectedCategory, setSelectedCategory] = useState<FoodCategory | "ALL">("ALL");
  const [selectedBlockReason, setSelectedBlockReason] = useState<string>("ALL");
  const [page, setPage] = useState(1);

  // Dialog States
  const [detailItem, setDetailItem] = useState<ListingDTO | null>(null);
  const [takedownTarget, setTakedownTarget] = useState<ListingDTO | null>(null);
  const [takedownReasonCode, setTakedownReasonCode] = useState("VIOLATION_SAFETY");
  const [takedownPublicReason, setTakedownPublicReason] = useState("");
  const [takedownInternalNote, setTakedownInternalNote] = useState("");

  const [restoreResultInfo, setRestoreResultInfo] = useState<{
    listingTitle: string;
    remainingBlockers: Array<{ code: string; label: string }>;
    openOrdersCount: number;
  } | null>(null);

  const { data, isLoading, isFetching, isError, refetch } = useGetAdminListingsQuery({
    search: search.trim() || undefined,
    status: selectedStatus !== "ALL" ? selectedStatus : undefined,
    category: selectedCategory !== "ALL" ? selectedCategory : undefined,
    blockReason: selectedBlockReason !== "ALL" ? selectedBlockReason : undefined,
    page,
    limit: 20,
  });

  const [adminTakedown, { isLoading: isTakingDown }] = useAdminTakedownListingMutation();
  const [adminRestore, { isLoading: isRestoring }] = useAdminRestoreListingMutation();

  const listings = data?.listings || [];
  const meta = data?.meta || { total: 0, page: 1, limit: 20, totalPages: 1 };
  const stats = meta.stats || { total: 0, available: 0, expiringSoon: 0, blocked: 0 };

  const handleConfirmTakedown = async () => {
    if (!takedownTarget) return;
    if (!takedownPublicReason.trim()) {
      toast.error("Vui lòng nhập lý do công khai gửi đối tác.");
      return;
    }

    try {
      await adminTakedown({
        id: takedownTarget.id,
        reasonCode: takedownReasonCode,
        publicReason: takedownPublicReason.trim(),
        internalNote: takedownInternalNote.trim() || undefined,
        expectedVersion: takedownTarget.version,
      }).unwrap();
      toast.success(`Đã gỡ lô "${takedownTarget.title}" theo quyền quản trị.`);
      setTakedownTarget(null);
      setTakedownPublicReason("");
      setTakedownInternalNote("");
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Không thể gỡ bài món ăn");
      if (err?.status === 409) refetch();
    }
  };

  const handleRestoreListing = async (item: ListingDTO) => {
    try {
      const res = await adminRestore({
        id: item.id,
        expectedVersion: item.version,
      }).unwrap();

      if (res.restoredToSale) {
        toast.success(`Đã mở lại quyền hiển thị cho lô "${item.title}".`);
      } else {
        setRestoreResultInfo({
          listingTitle: item.title,
          remainingBlockers: res.remainingBlockers || [],
          openOrdersCount: res.openOrdersCount || 0,
        });
      }
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Không thể khôi phục trạng thái lô");
      if (err?.status === 409) refetch();
    }
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6">
      <AdminPageHeader
        title="Kiểm duyệt lô món ăn toàn sàn"
        description="Lọc toàn bộ dữ liệu trước phân trang, phân biệt rõ nguyên nhân chặn và ghi nhận căn cứ gỡ theo quyền quản trị."
      />

      {isError && (
        <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 text-xs text-destructive">
          Không thể tải danh sách lô món ăn. Vui lòng thử lại.
        </div>
      )}

      {/* Global Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          title="Tổng số lô toàn sàn"
          value={stats.total}
          icon={<UtensilsCrossed className="size-5" />}
          iconClassName="bg-primary/10 text-primary"
          description="Thống kê toàn bộ dữ liệu"
        />
        <AdminStatCard
          title="Đang mở bán đủ điều kiện"
          value={stats.available}
          icon={<CheckCircle2 className="size-5" />}
          iconClassName="bg-emerald-500/10 text-emerald-600"
          description="Còn hạn, còn tồn & không bị chặn"
        />
        <AdminStatCard
          title="Sắp hết hạn mở bán"
          value={stats.expiringSoon}
          icon={<Clock className="size-5" />}
          iconClassName="bg-amber-500/10 text-amber-600"
          description="EXPIRING_SOON đủ điều kiện"
        />
        <AdminStatCard
          title="Đang bị ẩn / đình chỉ"
          value={stats.blocked}
          icon={<ShieldAlert className="size-5" />}
          iconClassName="bg-destructive/10 text-destructive"
          description="Admin gỡ, ATTP hoặc tạm ngừng"
        />
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <Select
            value={selectedStatus}
            onValueChange={(val) => {
              setSelectedStatus(val as ListingStatus | "ALL");
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[160px] text-xs">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              <SelectItem value="AVAILABLE">Đang mở bán</SelectItem>
              <SelectItem value="EXPIRING_SOON">Sắp hết hạn</SelectItem>
              <SelectItem value="SOLD_OUT">Đã bán hết</SelectItem>
              <SelectItem value="EXPIRED">Đã hết hạn</SelectItem>
              <SelectItem value="UNAVAILABLE">Tạm ngừng</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={selectedCategory}
            onValueChange={(val) => {
              setSelectedCategory(val as FoodCategory | "ALL");
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[175px] text-xs">
              <SelectValue placeholder="Danh mục" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả danh mục</SelectItem>
              <SelectItem value="COOKED_MEAL">Cơm &amp; Món nóng</SelectItem>
              <SelectItem value="BAKERY">Bánh mì &amp; Bánh ngọt</SelectItem>
              <SelectItem value="FRUITS">Rau củ &amp; Trái cây</SelectItem>
              <SelectItem value="GROCERIES">Thực phẩm tạp hóa</SelectItem>
              <SelectItem value="DRINKS">Đồ uống &amp; Trà</SelectItem>
              <SelectItem value="OTHER">Món khác</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={selectedBlockReason}
            onValueChange={(val) => {
              setSelectedBlockReason(val);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[185px] text-xs">
              <SelectValue placeholder="Nguyên nhân chặn" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Mọi nguyên nhân</SelectItem>
              <SelectItem value="ADMIN_HIDDEN">Admin gỡ</SelectItem>
              <SelectItem value="SAFETY_SUSPENDED">Đình chỉ ATTP</SelectItem>
              <SelectItem value="PARTNER_CLOSED">Quán tạm ngừng</SelectItem>
              <SelectItem value="PARTNER_SUSPENDED">Quán đình chỉ hậu kiểm</SelectItem>
              <SelectItem value="SOLD_OUT">Hết tồn</SelectItem>
              <SelectItem value="EXPIRED">Hết hạn</SelectItem>
            </SelectContent>
          </Select>

          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Tìm theo tên lô, mã lô, tên quán..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-8 text-xs"
            />
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="shrink-0 text-xs"
        >
          {isFetching ? <Loader2 className="size-4 animate-spin mr-1.5" /> : null}
          Làm mới
        </Button>
      </div>

      {/* Listings Table Card */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="py-16 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
              <Loader2 className="size-6 animate-spin text-primary" />
              <span className="text-sm">Đang tải danh sách lô món ăn...</span>
            </div>
          ) : listings.length === 0 ? (
            <div className="p-8">
              <AdminEmptyState
                title="Không tìm thấy lô món ăn nào"
                description="Không có món ăn nào phù hợp với điều kiện tìm kiếm và bộ lọc hiện tại."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[260px]">Lô món ăn</TableHead>
                    <TableHead>Đối tác F&amp;B</TableHead>
                    <TableHead>Giá &amp; Tồn</TableHead>
                    <TableHead>Hạn dùng</TableHead>
                    <TableHead>Trạng thái &amp; Nguyên nhân chặn</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {listings.map((item) => {
                    const reasons = Array.isArray(item.blockReasons) ? item.blockReasons : [];
                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <ManagementThumbnail
                              src={item.imageUrls?.[0]}
                              className="size-11"
                              fallback={<UtensilsCrossed className="size-5" />}
                            />
                            <div className="min-w-0">
                              <span className="block font-semibold text-foreground text-sm truncate max-w-[180px]">
                                {item.title}
                              </span>
                              <span className="text-[11px] text-muted-foreground block font-mono">
                                {CATEGORY_LABELS[item.category] || item.category} • v{item.version ?? 1}
                              </span>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex items-center gap-1.5 font-medium text-foreground text-xs">
                            <Building2 className="size-3.5 text-muted-foreground shrink-0" />
                            <span className="truncate max-w-[160px]">{item.partnerName || "Quán đối tác"}</span>
                          </div>
                          {(item.openOrdersCount ?? 0) > 0 && (
                            <span className="text-[11px] text-amber-600 font-medium block pl-5">
                              {item.openOrdersCount} đơn đang mở
                            </span>
                          )}
                        </TableCell>

                        <TableCell className="text-xs">
                          <strong className="block">{item.discountPrice.toLocaleString("vi-VN")}đ</strong>
                          <span className="text-muted-foreground">
                            Còn {item.quantity} {item.unit || "phần"}
                          </span>
                        </TableCell>

                        <TableCell className="text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Clock className="size-3" />
                            <span>{item.pickupStartTime} - {item.pickupEndTime}</span>
                          </div>
                          <div className="flex items-center gap-1 text-[11px]">
                            <Calendar className="size-3" />
                            <span>{new Date(item.expiryAt).toLocaleString("vi-VN")}</span>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            <Badge variant="outline" className="text-[10px]">
                              {STATUS_LABELS[item.status] || item.status}
                            </Badge>
                            {reasons.map((r: any, idx: number) => (
                              <Badge
                                key={idx}
                                variant={
                                  r.code === "ADMIN_HIDDEN" || r.code === "SAFETY_SUSPENDED"
                                    ? "destructive"
                                    : "secondary"
                                }
                                className="text-[10px]"
                              >
                                {typeof r === "string" ? r : r.label}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="secondary"
                              size="sm"
                              className="h-8 text-xs"
                              onClick={() => setDetailItem(item)}
                            >
                              <Eye className="size-3.5 mr-1" />
                              Chi tiết
                            </Button>

                            {!item.hiddenByAdmin ? (
                              <Button
                                variant="destructive"
                                size="sm"
                                className="h-8 text-xs"
                                onClick={() => {
                                  setTakedownTarget(item);
                                  setTakedownPublicReason("");
                                  setTakedownInternalNote("");
                                }}
                              >
                                Gỡ bài
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs"
                                onClick={() => handleRestoreListing(item)}
                                disabled={isRestoring}
                              >
                                Gỡ ẩn Admin
                              </Button>
                            )}
                          </div>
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
          <span>
            Trang {meta.page} / {meta.totalPages} (Tổng {meta.total} kết quả khớp bộ lọc)
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={meta.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Trang trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={meta.page >= meta.totalPages}
              onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
            >
              Trang sau
            </Button>
          </div>
        </div>
      )}

      {/* Dialog Chi tiết lô & Căn cứ gỡ */}
      <Dialog open={!!detailItem} onOpenChange={(open) => !open && setDetailItem(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {detailItem && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base">{detailItem.title}</DialogTitle>
                <DialogDescription className="text-xs font-mono">
                  Mã lô: {detailItem.id} • Phiên bản: v{detailItem.version ?? 1}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 text-xs">
                {Array.isArray(detailItem.imageUrls) && detailItem.imageUrls.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {detailItem.imageUrls.map((url, index) => (
                      <ManagementThumbnail
                        key={`${url}-${index}`}
                        src={url}
                        alt={`Ảnh ${index + 1} của ${detailItem.title}`}
                        className="aspect-[4/3] h-auto w-full"
                      />
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3 p-3 bg-muted/40 rounded-lg border">
                  <div>
                    <span className="text-muted-foreground block">Đối tác</span>
                    <strong>{detailItem.partnerName}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Đơn đang mở</span>
                    <strong>{detailItem.openOrdersCount ?? 0} đơn</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Giá bán / Giá gốc</span>
                    <strong>
                      {detailItem.discountPrice.toLocaleString("vi-VN")}đ /{" "}
                      {detailItem.originalPrice.toLocaleString("vi-VN")}đ
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Chỉ số AI</span>
                    <strong>
                      <Sparkles className="size-3 inline mr-1 text-amber-500" />
                      {detailItem.urgencyScore ?? "—"} ({detailItem.wasteRisk || "N/A"})
                    </strong>
                  </div>
                </div>

                {detailItem.hiddenByAdmin && (
                  <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 space-y-1">
                    <strong className="text-destructive block">Thông tin quyết định gỡ của Admin</strong>
                    <div>Mã lý do: <span className="font-mono">{detailItem.adminTakedownReasonCode || "—"}</span></div>
                    <div>Lý do công khai: {detailItem.adminTakedownPublicReason || "—"}</div>
                    {detailItem.adminTakedownInternalNote && (
                      <div className="text-muted-foreground">Ghi chú nội bộ: {detailItem.adminTakedownInternalNote}</div>
                    )}
                    {detailItem.adminTakedownAt && (
                      <div className="text-[11px] text-muted-foreground">
                        Thời điểm: {new Date(detailItem.adminTakedownAt).toLocaleString("vi-VN")}
                        {detailItem.adminTakedownBy ? ` • Người xử lý: ${detailItem.adminTakedownBy}` : ""}
                      </div>
                    )}
                  </div>
                )}

                {detailItem.safetyNotes && (
                  <div className="p-3 rounded-lg border bg-amber-50/40 text-amber-900">
                    <AlertTriangle className="size-3.5 inline mr-1" />
                    {detailItem.safetyNotes}
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setDetailItem(null)}>
                  Đóng
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog Gỡ bài có lý do công khai + ghi chú nội bộ */}
      <Dialog open={!!takedownTarget} onOpenChange={(open) => !open && setTakedownTarget(null)}>
        <DialogContent className="max-w-md">
          {takedownTarget && (
            <>
              <DialogHeader>
                <DialogTitle className="text-destructive text-base">Gỡ bỏ lô món ăn theo quyền Admin</DialogTitle>
                <DialogDescription className="text-xs">
                  Chặn mua mới trên Tìm kiếm, Bản đồ, Chat và trang Chi tiết. Lịch sử của người đã đặt vẫn được giữ.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 text-xs">
                <div className="p-3 bg-muted/40 rounded-lg border">
                  <div className="font-bold">{takedownTarget.title}</div>
                  <div className="text-muted-foreground">
                    Mã lô: <span className="font-mono">{takedownTarget.id}</span> • Quán: {takedownTarget.partnerName}
                  </div>
                </div>

                <div>
                  <label className="font-semibold block mb-1">Nhóm lý do *</label>
                  <Select value={takedownReasonCode} onValueChange={setTakedownReasonCode}>
                    <SelectTrigger className="text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="VIOLATION_SAFETY">Nghi ngờ vi phạm ATTP</SelectItem>
                      <SelectItem value="MISLEADING_INFO">Mô tả / hình ảnh sai lệch</SelectItem>
                      <SelectItem value="EXPIRED_ITEM">Thực phẩm cận giờ hỏng</SelectItem>
                      <SelectItem value="PRICE_IRREGULARITY">Giá bán bất thường</SelectItem>
                      <SelectItem value="OTHER">Lý do quản trị khác</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="font-semibold block mb-1">Lý do công khai gửi quán *</label>
                  <Input
                    value={takedownPublicReason}
                    onChange={(e) => setTakedownPublicReason(e.target.value)}
                    placeholder="Ví dụ: Hình ảnh không khớp món thực tế, vui lòng cập nhật lại."
                    className="text-xs"
                  />
                </div>

                <div>
                  <label className="font-semibold block mb-1">Ghi chú nội bộ (chỉ BQT xem)</label>
                  <Input
                    value={takedownInternalNote}
                    onChange={(e) => setTakedownInternalNote(e.target.value)}
                    placeholder="Ghi chú căn cứ kiểm tra..."
                    className="text-xs"
                  />
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setTakedownTarget(null)}>
                  Hủy
                </Button>
                <Button variant="destructive" size="sm" disabled={isTakingDown} onClick={handleConfirmTakedown}>
                  {isTakingDown ? <Loader2 className="size-4 animate-spin mr-1.5" /> : null}
                  Xác nhận gỡ lô
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog Thông báo rào cản còn lại sau khi gỡ ẩn Admin */}
      <Dialog open={!!restoreResultInfo} onOpenChange={(open) => !open && setRestoreResultInfo(null)}>
        <DialogContent className="max-w-md">
          {restoreResultInfo && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base">Đã gỡ ẩn Admin, lô vẫn chưa mở bán</DialogTitle>
                <DialogDescription className="text-xs">
                  Lô &ldquo;{restoreResultInfo.listingTitle}&rdquo; vẫn còn các điều kiện chặn độc lập khác:
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2 text-xs">
                <div className="flex flex-wrap gap-1.5">
                  {restoreResultInfo.remainingBlockers.map((b) => (
                    <Badge key={b.code} variant="destructive">{b.label}</Badge>
                  ))}
                </div>
                {restoreResultInfo.openOrdersCount > 0 && (
                  <p className="text-muted-foreground">
                    Hiện còn <strong>{restoreResultInfo.openOrdersCount}</strong> đơn đang mở (không tự hủy).
                  </p>
                )}
              </div>
              <DialogFooter>
                <Button size="sm" onClick={() => setRestoreResultInfo(null)}>Đã hiểu</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
