"use client";

import { BankIdentity, BankLogo } from "@/components/common/BankIdentity";

import React, { useState } from "react";
import Link from "next/link";
import {
  UtensilsCrossed,
  DollarSign,
  Leaf,
  ShoppingBag,
  PlusCircle,
  ArrowRight,
  Clock,
  Loader2,
  Wallet,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Building,
  CreditCard,
  ShieldAlert,
  X,
  Store,
} from "lucide-react";
import { ExpiryCountdown } from "@/components/common/ExpiryCountdown";
import { SimpleUserSelect } from "@/components/user-component/common/UserSelect";
import { useGetPartnerListingsQuery } from "@/redux/api/listingApi";
import {
  useGetPartnerOrdersQuery,
  useGetPartnerDashboardStatsQuery,
  useGetPartnerFinanceSummaryQuery,
  useGetPartnerPayoutsQuery,
  useRequestPayoutMutation,
} from "@/redux/api/orderApi";
import {
  useGetMyPartnerProfileQuery,
  useUpdateMyPartnerProfileMutation,
} from "@/redux/api/partnerApi";
import { toast } from "sonner";
import { formatVietnamDateTime } from "@/lib/dateUtils";

export default function PartnerDashboardPage() {
  const [period, setPeriod] = useState<"today" | "7d" | "30d" | "all">("today");
  const { data: realListings, isLoading: isListingsLoading } = useGetPartnerListingsQuery();
  const { data: realOrders, isLoading: isOrdersLoading } = useGetPartnerOrdersQuery();
  const { data: dashboardStats } = useGetPartnerDashboardStatsQuery({ period });
  const { data: financeSummary, isLoading: isFinanceLoading, refetch: refetchFinance } = useGetPartnerFinanceSummaryQuery(undefined, { pollingInterval: 60000, refetchOnMountOrArgChange: true });
  const [payoutSearch, setPayoutSearch] = useState("");
  const [payoutStatusFilter, setPayoutStatusFilter] = useState("ALL");
  const [payoutPage, setPayoutPage] = useState(1);
  const { data: payoutsPaged } = useGetPartnerPayoutsQuery({
    search: payoutSearch || undefined,
    status: payoutStatusFilter !== "ALL" ? payoutStatusFilter : undefined,
    page: payoutPage,
    limit: 6,
  });
  const [requestPayoutMutation, { isLoading: isRequestingPayout }] = useRequestPayoutMutation();

  // Store status (isOpen)
  const { data: partnerProfile, refetch: refetchProfile } = useGetMyPartnerProfileQuery();
  const [updateProfileMutation, { isLoading: isUpdatingStoreStatus }] = useUpdateMyPartnerProfileMutation();

  const isStoreOpen = partnerProfile?.isOpen ?? partnerProfile?.metadata?.isOpen ?? true;

  const [confirmCloseModalOpen, setConfirmCloseModalOpen] = useState(false);
  const [payoutModalOpen, setPayoutModalOpen] = useState(false);
  const [payoutIdempotencyKey, setPayoutIdempotencyKey] = useState<string>("");
  const [payoutAmount, setPayoutAmount] = useState<number>(100000);
  const [bankName, setBankName] = useState("Vietcombank");
  const [bankAccountNo, setBankAccountNo] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");

  const listings = realListings || [];
  const orders = realOrders || [];

  const currentSnapshot = dashboardStats?.current || {
    pendingOrdersCount: orders.filter((o) => o.status === "PENDING" || o.status === "PAID").length,
    preparingOrdersCount: orders.filter((o) => o.status === "ACCEPTED" || o.status === "PREPARING").length,
    readyOrdersCount: orders.filter((o) => o.status === "READY").length,
    deliveringOrdersCount: orders.filter((o) => o.status === "HANDED_OVER").length,
    closingSoonListingsCount: 0,
  };
  const periodStats = dashboardStats?.periodStats || {
    completedOrdersCount: 0,
    totalSavedPortions: 0,
    gmv: 0,
    platformFee: 0,
    netRevenue: 0,
    co2AvoidedKg: 0,
  };

  const completedOrdersDescription =
    periodStats.completedOrdersCount > 0
      ? `Từ ${periodStats.completedOrdersCount} đơn hoàn tất trong kỳ`
      : "Chưa có đơn hoàn tất trong kỳ";

  const stats = [
    {
      title: "Tiền hàng (GMV) trong kỳ",
      value: `${periodStats.gmv.toLocaleString("vi-VN")}đ`,
      change: `Phí sàn: ${periodStats.platformFee.toLocaleString("vi-VN")}đ`,
      href: "/partner/orders?status=COMPLETED",
      icon: DollarSign,
      color: "bg-blue-50 text-blue-700 border-blue-200",
    },
    {
      title: "Quán thực nhận (trước điều chỉnh)",
      value: `${periodStats.netRevenue.toLocaleString("vi-VN")}đ`,
      change: completedOrdersDescription,
      href: "/partner/orders?status=COMPLETED",
      icon: Wallet,
      color: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      title: "Suất ăn đã cứu trong kỳ",
      value: `${periodStats.totalSavedPortions} suất`,
      change: `Giảm ~${periodStats.co2AvoidedKg.toLocaleString("vi-VN")} kg CO2`,
      href: "/partner/orders?status=COMPLETED",
      icon: UtensilsCrossed,
      color: "bg-[#79e4a7]/20 text-[#00615f] border-[#79e4a7]/40",
    },
    {
      title: "Đơn đang chờ quán nhận (Hiện tại)",
      value: `${currentSnapshot.pendingOrdersCount} đơn`,
      change: `Đang chuẩn bị: ${currentSnapshot.preparingOrdersCount} · Sẵn sàng: ${currentSnapshot.readyOrdersCount}`,
      href: "/partner/orders?status=PENDING",
      icon: ShoppingBag,
      color: "bg-amber-50 text-amber-700 border-amber-200",
    },
  ];

  const availableBalance = financeSummary?.availableBalance || 0;
  const pendingBalance = financeSummary?.pendingBalance || 0;
  const pendingPayoutBalance = (financeSummary as any)?.pendingPayoutBalance || 0;
  const cashDebtBalance = financeSummary?.cashDebtBalance || 0;
  const debtLimit = financeSummary?.debtLimit || 500000;
  const minPayoutAmount = financeSummary?.minPayoutAmount ?? 50000;
  const isStoreSuspended = Boolean(financeSummary?.isStoreSuspended || partnerProfile?.isSuspended);
  const suspensionScope = partnerProfile?.suspendedScope;
  const suspensionScopeLabel = suspensionScope === "CASH_ORDERS" ? "Tạm ngừng nhận COD" :
    suspensionScope === "NEW_LISTINGS" ? "Tạm ngừng đăng lô mới" : "Tạm ngừng nhận đơn mới";
  const storeSuspendedReason =
    financeSummary?.suspendedReason ||
    partnerProfile?.suspendedReason ||
    "Cửa hàng đang bị tạm đình chỉ hoạt động do kiểm tra hậu kiểm / ATTP.";
  const debtPercent = Math.min(100, Math.round((cashDebtBalance / debtLimit) * 100));

  const executeStoreStatusToggle = async (nextStatus: boolean) => {
    try {
      await updateProfileMutation({ isOpen: nextStatus }).unwrap();
      if (nextStatus) {
        toast.success("Đã mở cửa nhận đơn! Các lô còn hàng, còn hạn hợp lệ đã sẵn sàng.");
      } else {
        toast.warning("Đã tạm đóng cửa quán! Đã dừng nhận đơn mới; các đơn đang có vẫn tiếp tục xử lý.");
      }
      refetchProfile();
    } catch (err: any) {
      toast.error(err?.data?.message || "Không thể thay đổi trạng thái mở cửa quán. Trạng thái cũ được giữ nguyên.");
    }
  };

  const handleToggleStoreStatus = () => {
    const nextStatus = !isStoreOpen;
    if (!nextStatus) {
      setConfirmCloseModalOpen(true);
      return;
    }
    void executeStoreStatusToggle(true);
  };

  const handleOpenPayout = () => {
    if (availableBalance < minPayoutAmount) {
      toast.error(`Số dư khả dụng tối thiểu để rút tiền là ${minPayoutAmount.toLocaleString("vi-VN")}đ!`);
      return;
    }
    setPayoutIdempotencyKey(`po_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
    setPayoutAmount(Math.min(availableBalance, Math.max(minPayoutAmount, 100000)));
    setPayoutModalOpen(true);
  };

  const handleSubmitPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isInteger(payoutAmount) || payoutAmount <= 0) {
      toast.error("Số tiền rút phải là số nguyên VND hợp lệ!");
      return;
    }
    if (payoutAmount < minPayoutAmount) {
      toast.error(`Số tiền rút tối thiểu là ${minPayoutAmount.toLocaleString("vi-VN")}đ!`);
      return;
    }
    if (payoutAmount > availableBalance) {
      toast.error("Số tiền rút không được vượt quá số dư khả dụng!");
      return;
    }
    if (!bankAccountNo.trim() || !bankAccountName.trim()) {
      toast.error("Vui lòng điền đầy đủ thông tin tài khoản ngân hàng!");
      return;
    }

    try {
      await requestPayoutMutation({
        amount: payoutAmount,
        bankName,
        bankAccountNo: bankAccountNo.trim(),
        bankAccountName: bankAccountName.trim().toUpperCase(),
        idempotencyKey: payoutIdempotencyKey || undefined,
      }).unwrap();

      toast.success("Đã gửi yêu cầu rút tiền thành công! Ban Quản Trị đang xử lý đối soát.");
      setPayoutModalOpen(false);
      refetchFinance();
    } catch (err: any) {
      toast.error(err?.data?.message || "Yêu cầu rút tiền thất bại. Vui lòng kiểm tra lại ngưỡng rút và số dư.");
      refetchFinance();
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black text-[#00615f] tracking-tight">
              Tổng quan đối tác
            </h1>

            {/* Store Status Pill / Switch */}
            <button
              type="button"
              onClick={handleToggleStoreStatus}
              disabled={isUpdatingStoreStatus}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl border text-xs font-bold transition shadow-xs cursor-pointer ${
                isStoreOpen
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                  : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
              }`}
              title={isStoreOpen ? "Bấm để tạm đóng cửa quán" : "Bấm để mở cửa quán nhận đơn"}
            >
              <span
                className={`size-2.5 rounded-full ${
                  isStoreOpen ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                }`}
              />
              <span>{isStoreOpen ? "Đang mở cửa" : "Tạm nghỉ bán"}</span>
              <span className="text-[10px] underline ml-1 font-semibold text-stone-500">
                {isStoreOpen ? "Đóng" : "Mở"}
              </span>
            </button>
          </div>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Theo dõi hiệu quả giải cứu thực phẩm, đơn hàng và doanh thu cửa hàng minh bạch.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleOpenPayout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border border-stone-200 text-[#00615f] hover:bg-stone-50 text-xs font-bold shadow-sm transition active:scale-95"
          >
            <Wallet className="size-4" />
            <span>Rút tiền (Payout)</span>
          </button>

          <Link
            href="/partner/listings/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#00615f] hover:bg-[#089184] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all shrink-0 active:scale-95"
          >
            <PlusCircle className="size-4" />
            <span>Đăng món giải cứu mới</span>
          </Link>
        </div>
      </div>

      {/* Post-verification Suspension Banner */}
      {isStoreSuspended && (
        <div className="bg-rose-50 border border-rose-300 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-rose-900 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="size-9 rounded-xl bg-rose-100 flex items-center justify-center shrink-0 text-rose-700 mt-0.5">
              <ShieldAlert className="size-5" />
            </div>
            <div>
              <strong className="text-xs font-extrabold block">
                {suspensionScopeLabel} theo quyết định hậu kiểm
              </strong>
              <span className="text-[11px] text-rose-800 block mt-0.5">
                Lý do: {storeSuspendedReason}
              </span>
              <span className="text-[11px] text-rose-700/80 block mt-0.5">
                {suspensionScope === "CASH_ORDERS" ? "Khách vẫn có thể thanh toán qua QR. " :
                  suspensionScope === "NEW_LISTINGS" ? "Lô hiện có vẫn bán theo điều kiện hiện hành. " :
                  "Món ăn của quán đã bị ẩn khỏi chợ cứu trợ. "}
                Bạn vẫn có thể xử lý đơn hiện có và đối soát ví.
              </span>
            </div>
          </div>
          <Link
            href="/partner/apply/pending"
            className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-bold shrink-0 shadow-sm transition"
          >
            Xem chi tiết đình chỉ
          </Link>
        </div>
      )}

      {/* Notice Banner when store is temporarily closed */}
      {!isStoreOpen && !isStoreSuspended && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-amber-900 shadow-sm animate-in fade-in-50">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-amber-100 flex items-center justify-center shrink-0 text-amber-700">
              <Store className="size-5" />
            </div>
            <div>
              <strong className="text-xs font-bold block">
                Cửa hàng đang ở trạng thái TẠM NGHỈ BÁN
              </strong>
              <span className="text-[11px] text-amber-800/80">
                Khách hàng sẽ nhìn thấy thông báo quán đang tạm dừng nhận đơn mới. Các đơn hàng cũ vẫn được xử lý bình thường.
              </span>
            </div>
          </div>
          <button
            onClick={handleToggleStoreStatus}
            disabled={isUpdatingStoreStatus}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shrink-0 shadow-sm transition"
          >
            Mở cửa quán lại ngay
          </button>
        </div>
      )}

      {/* 3 Câu hỏi vận hành đầu màn hình + Bộ lọc kỳ & Giờ chốt Việt Nam */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-2xl border border-stone-200">
            {(
              [
                { id: "today", label: "Hôm nay" },
                { id: "7d", label: "7 ngày" },
                { id: "30d", label: "30 ngày" },
                { id: "all", label: "Toàn bộ" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                  period === opt.id
                    ? "bg-[#00615f] text-white"
                    : "text-stone-600 hover:bg-stone-100"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {dashboardStats?.asOf && (
            <span className="text-[11px] font-medium text-stone-500">
              Chốt số liệu (Giờ Việt Nam): <strong>{formatVietnamDateTime(dashboardStats.asOf)}</strong>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link
            href="/partner/orders?status=PENDING"
            className="p-4 rounded-2xl bg-amber-50 border border-amber-200 hover:border-amber-300 transition flex items-center justify-between"
          >
            <div>
              <span className="text-[11px] font-bold text-amber-800 block">1. Đơn cần nhận ngay</span>
              <strong className="text-lg font-black text-amber-950">{currentSnapshot.pendingOrdersCount} đơn</strong>
            </div>
            <ArrowRight className="size-4 text-amber-700" />
          </Link>
          <Link
            href="/partner/listings?status=EXPIRING_SOON"
            className="p-4 rounded-2xl bg-rose-50 border border-rose-200 hover:border-rose-300 transition flex items-center justify-between"
          >
            <div>
              <span className="text-[11px] font-bold text-rose-800 block">2. Lô sắp đóng khung nhận (≤2h)</span>
              <strong className="text-lg font-black text-rose-950">{currentSnapshot.closingSoonListingsCount} lô</strong>
            </div>
            <ArrowRight className="size-4 text-rose-700" />
          </Link>
          <button
            type="button"
            onClick={handleOpenPayout}
            className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 hover:border-emerald-300 transition flex items-center justify-between text-left"
          >
            <div>
              <span className="text-[11px] font-bold text-emerald-800 block">3. Có thể rút thực tế ngay</span>
              <strong className="text-lg font-black text-emerald-950">{availableBalance.toLocaleString("vi-VN")}đ</strong>
            </div>
            <ArrowUpRight className="size-4 text-emerald-700" />
          </button>
        </div>
      </div>

      {/* 4 Stat Cards (Clickable) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <Link
              key={i}
              href={stat.href}
              className="bg-white p-5 rounded-3xl border border-stone-200/80 shadow-sm hover:border-[#00615f]/40 transition space-y-3 block"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-500">{stat.title}</span>
                <div className={`p-2 rounded-xl border ${stat.color}`}>
                  <Icon className="size-4" />
                </div>
              </div>
              <div>
                <span className="text-2xl font-black text-stone-900 tracking-tight">
                  {stat.value}
                </span>
                <p className="text-[11px] text-stone-500 font-medium mt-0.5">
                  {stat.change}
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Financial Overview (Double-Entry Ledger & Cash Debt) */}
      <div className="bg-gradient-to-br from-[#004e4c] to-[#00615f] rounded-3xl p-6 sm:p-8 text-white shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="size-12 rounded-2xl bg-white/10 flex items-center justify-center">
              <Wallet className="size-6 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight">
                Tài Chính & Đối Soát Doanh Thu
              </h2>
              <p className="text-xs text-emerald-100">
                Minh bạch dòng tiền: Tạm giữ tiền thanh toán từ đơn Online & Khấu trừ phí dịch vụ từ đơn Tiền mặt.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenPayout}
            className="px-5 py-2.5 rounded-2xl bg-white text-[#00615f] hover:bg-emerald-50 text-xs font-black shadow-md transition active:scale-95 flex items-center gap-2 self-start sm:self-auto"
          >
            <ArrowUpRight className="size-4" />
            <span>Yêu cầu rút tiền về ngân hàng</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Card 1: Số dư khả dụng */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 space-y-1">
            <span className="text-xs text-emerald-200 font-bold block">
              Số dư khả dụng (Rút ngay)
            </span>
            <div className="text-2xl font-black font-mono tracking-tight text-white">
              {isFinanceLoading ? "..." : `${availableBalance.toLocaleString("vi-VN")}đ`}
            </div>
            <p className="text-[11px] text-emerald-200/80">
              Tiền đơn online đã quyết toán sau phí dịch vụ.
            </p>
          </div>

          {/* Card 2: Tiền chờ quyết toán */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 space-y-1">
            <span className="text-xs text-emerald-200 font-bold block">
              Tiền chờ quyết toán (24h)
            </span>
            <div className="text-2xl font-black font-mono tracking-tight text-amber-300">
              {isFinanceLoading ? "..." : `${pendingBalance.toLocaleString("vi-VN")}đ`}
            </div>
            <p className="text-[11px] text-emerald-200/80">
              Tạm giữ đến khi đơn hoàn tất & qua cửa sổ đối soát.
            </p>
          </div>

          {/* Card 3: Tiền đang chờ rút */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 space-y-1">
            <span className="text-xs text-emerald-200 font-bold block">
              Tiền đang chờ rút (Payout)
            </span>
            <div className="text-2xl font-black font-mono tracking-tight text-sky-200">
              {isFinanceLoading ? "..." : `${pendingPayoutBalance.toLocaleString("vi-VN")}đ`}
            </div>
            <p className="text-[11px] text-emerald-200/80">
              Đã khóa khỏi khả dụng, chờ Admin/ngân hàng giải ngân.
            </p>
          </div>

          {/* Card 4: Nợ phí dịch vụ tiền mặt */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-emerald-200 font-bold">
                Công nợ COD (Receivable)
              </span>
              {debtPercent >= 80 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 bg-amber-900/50 px-2 py-0.5 rounded-md">
                  <AlertTriangle className="size-3" /> Cảnh báo
                </span>
              )}
            </div>

            <div className="text-2xl font-black font-mono tracking-tight text-white">
              {isFinanceLoading ? "..." : `${cashDebtBalance.toLocaleString("vi-VN")}đ`}
            </div>

            {/* Progress bar */}
            <div className="space-y-1">
              <div className="w-full bg-white/20 rounded-full h-2 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    debtPercent >= 80 ? "bg-amber-400" : "bg-emerald-300"
                  }`}
                  style={{ width: `${debtPercent}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-emerald-200/80">
                <span>Đã nợ: {debtPercent}%</span>
                <span>Hạn mức: {debtLimit.toLocaleString("vi-VN")}đ</span>
              </div>
            </div>
          </div>
        </div>

        {/* Note */}
        <p className="text-[11px] text-emerald-200/70 italic">
          * Ghi chú quy chuẩn tài chính: Với đơn tiền mặt (COD), quán thu 100% tiền từ khách và được hệ thống ghi nhận nợ 10% phí dịch vụ. Quán có thể thanh toán bù trừ tự động bằng số dư khả dụng.
        </p>

        {/* Recent Payouts synced with Admin Reconciliation */}
        {Boolean(financeSummary?.recentCodOffsets?.length) && (
          <div className="mt-4 space-y-2 border-t border-white/20 pt-4">
            <h3 className="text-sm font-bold">Cấn phí COD gần đây</h3>
            <ul className="max-h-56 space-y-2 overflow-y-auto">
              {financeSummary?.recentCodOffsets?.map((row) => <li key={row.id} className="rounded-xl border border-white/15 p-2.5 text-xs">
                <div className="flex flex-wrap justify-between gap-1"><strong>{row.transactionNo}</strong><strong>−{row.amount.toLocaleString("vi-VN")}đ</strong></div>
                <p className="mt-1 text-white/75">Nợ còn {row.debtAfter.toLocaleString("vi-VN")}đ · Ví còn {row.availableAfter.toLocaleString("vi-VN")}đ</p>
                <p className="mt-1 text-white/75">{new Date(row.createdAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</p>
              </li>)}
            </ul>
          </div>
        )}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-emerald-100">
            <span>Tra cứu lịch sử yêu cầu rút tiền ({payoutsPaged?.meta?.total ?? financeSummary?.recentPayouts?.length ?? 0})</span>
            <span className="text-[11px] font-normal text-emerald-200/80">
              Mức rút tối thiểu: {minPayoutAmount.toLocaleString("vi-VN")}đ
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={payoutSearch}
              onChange={(e) => {
                setPayoutSearch(e.target.value);
                setPayoutPage(1);
              }}
              placeholder="Tìm mã yêu cầu (PO...), mã UNC ngân hàng..."
              className="flex-1 px-3 py-1.5 rounded-xl bg-black/20 border border-white/15 text-xs text-white placeholder:text-emerald-200/50"
            />
            <select
              value={payoutStatusFilter}
              onChange={(e) => {
                setPayoutStatusFilter(e.target.value);
                setPayoutPage(1);
              }}
              className="px-3 py-1.5 rounded-xl bg-black/20 border border-white/15 text-xs text-white"
            >
              <option value="ALL" className="text-stone-900">Mọi trạng thái</option>
              <option value="REQUESTED" className="text-stone-900">Chờ duyệt</option>
              <option value="PROCESSING" className="text-stone-900">Đang xử lý</option>
              <option value="RECONCILING" className="text-stone-900">Đang đối soát</option>
              <option value="COMPLETED" className="text-stone-900">Đã chi</option>
              <option value="REJECTED" className="text-stone-900">Bị từ chối</option>
            </select>
          </div>
          {(payoutsPaged?.payouts || financeSummary?.recentPayouts || []).length === 0 ? (
            <p className="text-xs text-emerald-200/75 py-2">Không có yêu cầu rút tiền nào khớp điều kiện.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {(payoutsPaged?.payouts || financeSummary?.recentPayouts || []).map((p: any) => {
                const statusBadge =
                  p.status === "COMPLETED"
                    ? "bg-emerald-400/20 text-emerald-100 border-emerald-300/40"
                    : p.status === "REJECTED"
                    ? "bg-rose-400/20 text-rose-100 border-rose-300/40"
                    : p.status === "RECONCILING"
                    ? "bg-amber-400/25 text-amber-100 border-amber-300/50"
                    : "bg-sky-400/20 text-sky-100 border-sky-300/40";
                const statusLabel =
                  p.status === "COMPLETED"
                    ? "Đã chi"
                    : p.status === "REJECTED"
                    ? "Bị từ chối"
                    : p.status === "RECONCILING"
                    ? "Đang đối soát"
                    : p.status === "PROCESSING"
                    ? "Đang xử lý"
                    : "Chờ xử lý";
                return (
                  <div
                    key={p.id}
                    className="rounded-xl bg-black/15 border border-white/10 p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-white">
                        {p.payoutNumber} • {Number(p.amount).toLocaleString("vi-VN")}đ
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge}`}>
                        {statusLabel}
                      </span>
                    </div>
                    {p.bankName && <BankIdentity bank={p.bankName} />}
                    {p.bankReferenceCode && (
                      <div className="text-[11px] text-emerald-200 font-mono">
                        Tham chiếu ngân hàng: {p.bankReferenceCode}
                      </div>
                    )}
                    {p.rejectionReason && (
                      <div className="text-[11px] text-rose-200">
                        Lý do từ chối (đã hoàn về khả dụng): {p.rejectionReason}
                      </div>
                    )}
                    {p.reconcileNote && (
                      <div className="text-[11px] text-amber-200">
                        Đang đối soát: {p.reconcileNote}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {(payoutsPaged?.meta?.totalPages || 1) > 1 && (
            <div className="flex items-center justify-between text-[11px] text-emerald-100 pt-1">
              <span>Trang {payoutsPaged?.meta.page} / {payoutsPaged?.meta.totalPages}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={payoutPage <= 1}
                  onClick={() => setPayoutPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded-lg bg-white/10 disabled:opacity-40"
                >
                  Trước
                </button>
                <button
                  type="button"
                  disabled={payoutPage >= (payoutsPaged?.meta.totalPages || 1)}
                  onClick={() => setPayoutPage((p) => p + 1)}
                  className="px-2.5 py-1 rounded-lg bg-white/10 disabled:opacity-40"
                >
                  Sau
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2 Blocks: Món cận date cần lưu ý & Đơn hàng mới */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Món đang bán & sắp hết hạn (7 cols) */}
        <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-stone-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-stone-900">
              Món ăn đang mở bán hôm nay
            </h2>
            <Link
              href="/partner/listings"
              className="text-xs font-bold text-[#00615f] hover:underline flex items-center gap-1"
            >
              <span>Xem tất cả</span>
              <ArrowRight className="size-3" />
            </Link>
          </div>

          <div className="space-y-3">
            {listings.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-stone-50 border border-stone-200/60 gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="size-12 rounded-xl overflow-hidden bg-stone-200 shrink-0">
                    <img src={item.imageUrls[0]} alt={item.title} className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xs text-stone-900 line-clamp-1">
                      {item.title}
                    </h3>
                    <span className="text-[11px] text-stone-500">
                      Còn {item.quantity} {item.unit} • {item.discountPrice.toLocaleString("vi-VN")}đ
                    </span>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <ExpiryCountdown expiryAt={item.expiryAt} compact />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Đơn hàng mới (5 cols) */}
        <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-stone-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-stone-900">
              Đơn hàng cần chuẩn bị
            </h2>
            <Link
              href="/partner/orders"
              className="text-xs font-bold text-[#00615f] hover:underline flex items-center gap-1"
            >
              <span>Xem đơn</span>
              <ArrowRight className="size-3" />
            </Link>
          </div>

          <div className="space-y-3">
            {orders.slice(0, 3).map((order) => (
              <div
                key={order.id}
                className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-emerald-800">
                    #{order.orderNumber}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-full border border-emerald-200">
                    {order.status}
                  </span>
                </div>
                <p className="font-bold text-xs text-stone-800 line-clamp-1">
                  {order.listingTitle} ({order.quantity} suất)
                </p>
                <div className="flex items-center justify-between text-[11px] text-stone-500 pt-1 border-t border-emerald-100/60">
                  <span>Khách: {order.customerName}</span>
                  <span className="font-black text-[#00615f]">
                    {order.totalPrice.toLocaleString("vi-VN")}đ
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal Yêu Cầu Rút Tiền (Payout Request) */}
      {payoutModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setPayoutModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-stone-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <div className="flex items-center gap-2 text-[#00615f] font-extrabold text-base">
                <Building className="size-5" />
                <span>Rút tiền về tài khoản ngân hàng</span>
              </div>
              <button
                type="button"
                onClick={() => setPayoutModalOpen(false)}
                className="p-1 rounded-xl text-stone-400 hover:bg-stone-100 transition"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="bg-emerald-50 p-3.5 rounded-2xl border border-emerald-200 space-y-1 text-xs text-emerald-900">
              <div className="flex justify-between font-bold">
                <span>Số dư khả dụng hiện có:</span>
                <span className="text-[#00615f] font-mono text-sm">{availableBalance.toLocaleString("vi-VN")}đ</span>
              </div>
              <p className="text-[11px] text-emerald-700">
                Mức rút tối thiểu: {minPayoutAmount.toLocaleString("vi-VN")}đ. Hệ thống đối soát theo quy trình kiểm duyệt của Ban Quản Trị.
              </p>
            </div>

            <form onSubmit={handleSubmitPayout} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">
                  Số tiền muốn rút (VNĐ):
                </label>
                <input
                  type="number"
                  required
                  min={minPayoutAmount}
                  max={availableBalance}
                  step={10000}
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs font-black text-[#00615f] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="payout-bank" className="text-xs font-bold text-stone-700 block mb-1">
                  Ngân hàng thụ hưởng
                </label>
                <div className="flex items-center gap-2">
                  <BankLogo bank={bankName} />
                  <SimpleUserSelect
                    id="payout-bank"
                    value={bankName}
                    onChange={setBankName}
                    className="min-w-0 flex-1"
                    options={[
                      { value: "Vietcombank", label: "Vietcombank - TMCP Ngoại Thương" },
                      { value: "MBBank", label: "MBBank - Quân Đội" },
                      { value: "Techcombank", label: "Techcombank - Kỹ Thương" },
                      { value: "ACB", label: "ACB - Á Châu" },
                      { value: "VPBank", label: "VPBank - Việt Nam Thịnh Vượng" },
                      { value: "Vietinbank", label: "VietinBank - Công Thương" },
                    ]}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">
                  Số tài khoản ngân hàng:
                </label>
                <input
                  type="text"
                  required
                  value={bankAccountNo}
                  onChange={(e) => setBankAccountNo(e.target.value)}
                  placeholder="Nhập số tài khoản ngân hàng"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs font-medium text-stone-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">
                  Tên chủ tài khoản (Không dấu):
                </label>
                <input
                  type="text"
                  required
                  value={bankAccountName}
                  onChange={(e) => setBankAccountName(e.target.value.toUpperCase())}
                  placeholder="VD: NGUYEN VAN A"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs font-mono font-bold uppercase text-stone-800 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayoutModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isRequestingPayout || availableBalance < minPayoutAmount}
                  className="px-5 py-2.5 text-xs font-bold bg-[#00615f] hover:bg-[#089184] text-white rounded-xl shadow-md transition disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isRequestingPayout ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="size-3.5" />
                  )}
                  <span>Xác nhận rút {payoutAmount.toLocaleString("vi-VN")}đ</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal xác nhận tạm đóng cửa quán */}
      {confirmCloseModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl border border-stone-200">
            <div className="flex items-start gap-3">
              <AlertTriangle className="size-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <h3 className="text-sm font-black text-stone-900">
                  Xác nhận tạm nghỉ nhận đơn mới?
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Hiện có <strong>{currentSnapshot.pendingOrdersCount}</strong> đơn đang chờ nhận,{" "}
                  <strong>{currentSnapshot.preparingOrdersCount}</strong> đơn đang chuẩn bị và{" "}
                  <strong>{currentSnapshot.readyOrdersCount}</strong> đơn sẵn sàng bàn giao.
                </p>
                <p className="text-xs text-stone-500">
                  Khi xác nhận, mọi điểm vào (kể cả link cũ) sẽ ngừng nhận đơn mới; các đơn đang có vẫn được xử lý theo cam kết.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmCloseModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-bold text-stone-700"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isUpdatingStoreStatus}
                onClick={() => {
                  setConfirmCloseModalOpen(false);
                  void executeStoreStatusToggle(false);
                }}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-xs font-bold text-white"
              >
                Xác nhận tạm nghỉ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
