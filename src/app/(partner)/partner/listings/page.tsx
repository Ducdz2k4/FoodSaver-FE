"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PlusCircle, Search, Edit3, Power, Loader2, CopyPlus, AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";
import { ExpiryCountdown } from "@/components/common/ExpiryCountdown";
import { ListingDTO, ListingStatus } from "@/types/contract";
import { useGetPartnerListingsPagedQuery, useToggleListingStatusMutation } from "@/redux/api/listingApi";
import { toast } from "sonner";

type PartnerListingRow = ListingDTO & { reservedQuantity?: number };

export default function PartnerListingsPage() {
  const [filterStatus, setFilterStatus] = useState<ListingStatus | "ALL">("ALL");
  const [searchText, setSearchText] = useState("");
  const [blockReason, setBlockReason] = useState<"ALL" | "ADMIN_HIDDEN" | "SAFETY_SUSPENDED">("ALL");
  const [page, setPage] = useState(1);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [confirmPauseTarget, setConfirmPauseTarget] = useState<PartnerListingRow | null>(null);

  const { data, isLoading, isFetching, isError, refetch } = useGetPartnerListingsPagedQuery({
    status: filterStatus,
    search: searchText || undefined,
    blockReason: blockReason !== "ALL" ? blockReason : undefined,
    page,
    limit: 20,
  });

  const [toggleStatusMutation] = useToggleListingStatusMutation();

  const listings = (data?.listings || []) as PartnerListingRow[];
  const meta = data?.meta || { total: 0, page: 1, limit: 20, totalPages: 1 };

  const executeToggle = async (id: string, nextStatus: ListingStatus) => {
    setTogglingId(id);
    try {
      await toggleStatusMutation({ id, status: nextStatus }).unwrap();
      toast.success(
        `Đã chuyển trạng thái lô sang: ${
          nextStatus === "AVAILABLE" ? "Mở bán" : "Tạm ngừng"
        }`
      );
    } catch (err: any) {
      toast.error(
        err?.data?.message ||
          "Trạng thái chưa cập nhật. Không thể thay đổi trạng thái lô lúc này.",
        {
          action: {
            label: "Thử lại",
            onClick: () => {
              void executeToggle(id, nextStatus);
            },
          },
        }
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleToggleClick = (item: PartnerListingRow) => {
    const isSelling = item.status === "AVAILABLE" || item.status === "EXPIRING_SOON";
    const nextStatus: ListingStatus = isSelling ? "UNAVAILABLE" : "AVAILABLE";

    if (isSelling && (item.reservedQuantity || 0) > 0) {
      setConfirmPauseTarget(item);
      return;
    }

    void executeToggle(item.id, nextStatus);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#00615f] tracking-tight">
            Quản lý món ăn giải cứu
          </h1>
          <p className="text-xs sm:text-sm text-stone-500">
            Kiểm soát tồn khả dụng, phần đang giữ, khung nhận và trạng thái hiển thị của toàn bộ lô.
          </p>
        </div>

        <Link
          href="/partner/listings/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#00615f] hover:bg-[#089184] text-white text-xs font-bold shadow-md transition shrink-0 active:scale-95"
        >
          <PlusCircle className="size-4" />
          <span>+ Đăng món mới</span>
        </Link>
      </div>

      {/* Search & Block Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="size-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm theo tên món hoặc mã lô..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-stone-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#00615f]/20"
          />
        </div>
        <select
          value={blockReason}
          onChange={(e) => {
            setBlockReason(e.target.value as any);
            setPage(1);
          }}
          className="px-4 py-2.5 rounded-2xl bg-white border border-stone-200 text-xs font-bold text-stone-700"
        >
          <option value="ALL">Mọi ràng buộc quản trị</option>
          <option value="ADMIN_HIDDEN">Bị Admin gỡ</option>
          <option value="SAFETY_SUSPENDED">Đình chỉ ATTP</option>
        </select>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(["ALL", "AVAILABLE", "EXPIRING_SOON", "SOLD_OUT", "UNAVAILABLE", "EXPIRED"] as const).map(
          (status) => (
            <button
              key={status}
              type="button"
              onClick={() => {
                setFilterStatus(status);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                filterStatus === status
                  ? "bg-[#00615f] text-white shadow-sm"
                  : "bg-white text-stone-600 hover:bg-stone-100 border border-stone-200"
              }`}
            >
              {status === "ALL" && "Tất cả lô"}
              {status === "AVAILABLE" && "Đang mở bán"}
              {status === "EXPIRING_SOON" && "Sắp hết hạn"}
              {status === "SOLD_OUT" && "Đã bán hết"}
              {status === "UNAVAILABLE" && "Tạm ngưng"}
              {status === "EXPIRED" && "Đã hết hạn"}
            </button>
          )
        )}
      </div>

      {isError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3 text-xs text-rose-800">
          <span className="font-bold">Không tải được danh sách lô món ăn.</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-bold hover:bg-rose-700 transition"
          >
            Tải lại
          </button>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center p-16">
            <Loader2 className="size-6 animate-spin text-[#00615f]" />
          </div>
        ) : listings.length === 0 ? (
          <div className="p-12 text-center text-xs sm:text-sm text-stone-500">
            Không có lô món ăn nào khớp bộ lọc hiện tại.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-4 pl-6">Món ăn</th>
                  <th className="p-4">Giá gốc / Giải cứu</th>
                  <th className="p-4">Tồn khả dụng / Đang giữ</th>
                  <th className="p-4">Khung nhận & Hạn dùng</th>
                  <th className="p-4">Trạng thái</th>
                  <th className="p-4 pr-6 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {listings.map((item) => {
                  const isSelling = item.status === "AVAILABLE" || item.status === "EXPIRING_SOON";
                  const isExpired = item.status === "EXPIRED" || new Date(item.expiryAt) <= new Date();
                  const isSoldOut = item.status === "SOLD_OUT" || item.quantity <= 0;
                  const cannotTogglePower =
                    Boolean(item.hiddenByAdmin || item.safetySuspended) ||
                    (!isSelling && (isExpired || isSoldOut));

                  return (
                    <tr key={item.id} className="hover:bg-stone-50/60 transition">
                      <td className="p-4 pl-6">
                        <div className="flex items-center gap-3">
                          <div className="size-12 rounded-xl overflow-hidden bg-stone-100 shrink-0 border border-stone-200">
                            <img src={item.imageUrls[0]} alt={item.title} className="w-full h-full object-cover" />
                          </div>
                          <div>
                            <strong className="text-stone-900 block font-bold text-xs sm:text-sm">
                              {item.title}
                            </strong>
                            <span className="text-[11px] text-stone-400 capitalize">
                              {item.category.toLowerCase()} · #{item.id.slice(-6)}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="p-4">
                        <div className="space-y-0.5">
                          <span className="font-extrabold text-[#00615f] block">
                            {item.discountPrice.toLocaleString("vi-VN")}đ
                          </span>
                          <span className="text-[11px] text-stone-400 line-through">
                            {item.originalPrice.toLocaleString("vi-VN")}đ
                          </span>
                        </div>
                      </td>

                      <td className="p-4">
                        <div className="space-y-0.5">
                          <span className="font-bold text-stone-800 block">
                            Khả dụng: {item.quantity} {item.unit}
                          </span>
                          {(item.reservedQuantity || 0) > 0 && (
                            <span className="text-[11px] font-bold text-amber-700 block">
                              Đang giữ: {item.reservedQuantity} {item.unit}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="p-4 space-y-1">
                        <div className="text-[11px] font-bold text-stone-600">
                          Nhận: {item.pickupStartTime} – {item.pickupEndTime}
                        </div>
                        <ExpiryCountdown expiryAt={item.expiryAt} compact />
                      </td>

                      <td className="p-4 space-y-1.5">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            item.status === "AVAILABLE"
                              ? "bg-emerald-100 text-emerald-800"
                              : item.status === "EXPIRING_SOON"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-stone-100 text-stone-600"
                          }`}
                        >
                          {item.status}
                        </span>
                        {item.hiddenByAdmin && (
                          <div className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1 max-w-[220px]">
                            Admin gỡ{item.adminTakedownPublicReason ? `: ${item.adminTakedownPublicReason}` : ""}
                          </div>
                        )}
                        {item.safetySuspended && (
                          <div className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 max-w-[220px]">
                            Đình chỉ ATTP — chờ BQT xác minh
                          </div>
                        )}
                      </td>

                      <td className="p-4 pr-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/partner/listings/new?from=${item.id}`}
                            className="px-2 py-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[#00615f] transition flex items-center gap-1 font-bold text-[11px]"
                            title="Đăng lại (Tạo từ lô này)"
                          >
                            <CopyPlus className="size-3.5" />
                            <span>Đăng lại</span>
                          </Link>
                          <Link
                            href={`/partner/listings/${item.id}/edit`}
                            className="p-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 transition"
                            title="Chỉnh sửa lô"
                          >
                            <Edit3 className="size-3.5" />
                          </Link>
                          <button
                            type="button"
                            disabled={cannotTogglePower || togglingId === item.id || isFetching}
                            onClick={() => handleToggleClick(item)}
                            className={`p-1.5 rounded-lg border transition disabled:opacity-40 disabled:cursor-not-allowed ${
                              isSelling
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                : "bg-stone-100 text-stone-500 border-stone-200 hover:bg-stone-200"
                            }`}
                            title={
                              item.hiddenByAdmin || item.safetySuspended
                                ? "Bị Admin/ATTP khóa — không thể tự bật bán lại"
                                : !isSelling && (isExpired || isSoldOut)
                                ? "Lô đã hết hạn hoặc hết hàng — dùng Sửa hoặc Đăng lại"
                                : isSelling
                                ? "Tạm ngừng bán lô này"
                                : "Mở bán lại lô này"
                            }
                          >
                            {togglingId === item.id ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Power className="size-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {meta.totalPages > 1 && (
          <div className="px-6 py-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-600">
            <span>
              Trang <strong>{meta.page}</strong> / {meta.totalPages} ({meta.total} lô)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-xl border border-stone-200 disabled:opacity-40 hover:bg-stone-50"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                className="p-1.5 rounded-xl border border-stone-200 disabled:opacity-40 hover:bg-stone-50"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Modal when pausing a listing that has active reserved orders */}
      {confirmPauseTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl border border-stone-200">
            <div className="flex items-start gap-3">
              <AlertTriangle className="size-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-sm font-black text-stone-900">
                  Lô đang có {confirmPauseTarget.reservedQuantity} phần được khách giữ chỗ
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Tạm ngừng lô <strong>{confirmPauseTarget.title}</strong> sẽ ẩn lô khỏi khách mới, nhưng các đơn đã giữ chỗ vẫn giữ nguyên cam kết bàn giao. Bạn vẫn muốn tạm ngừng?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmPauseTarget(null)}
                className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-bold text-stone-700"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = confirmPauseTarget;
                  setConfirmPauseTarget(null);
                  void executeToggle(target.id, "UNAVAILABLE");
                }}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-xs font-bold text-white"
              >
                Xác nhận tạm ngừng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
