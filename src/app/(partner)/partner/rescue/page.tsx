"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Clock,
  TrendingDown,
  Eye,
  CheckCircle2,
  XCircle,
  Loader2,
  RefreshCw,
  AlertTriangle,
  Sliders,
  BarChart3,
} from "lucide-react";
import {
  useGetPartnerRescueOverviewQuery,
  useEvaluateRescueListingMutation,
  useDecideRescueProposalMutation,
  useEndRescueBoostMutation,
  useUpdateListingPricingPolicyMutation,
  useGetRescueReconciliationQuery,
  RescueProposalDTO,
} from "@/redux/api/rescueApi";
import { toast } from "sonner";

const REASON_LABELS: Record<string, string> = {
  SELLOUT_ON_TRACK: "Nhịp bán tốt, dự kiến bán hết",
  LOW_IMPRESSIONS: "Ít lượt tiếp cận",
  LOW_CONVERSION: "Nhiều lượt thấy nhưng ít đơn",
  LOW_DATA_CONFLICT: "Ít lượt thấy & ít đơn (Ưu tiên hiển thị)",
  TRADE_OFF_REVENUE: "Đánh đổi doanh thu khi giảm giá",
  INSUFFICIENT_DATA: "Chưa đủ mẫu ca tham chiếu",
};

function ReconciliationPanel({ proposalId }: { proposalId: string }) {
  const { data, isLoading } = useGetRescueReconciliationQuery(proposalId);
  if (isLoading) return <p className="text-xs text-stone-500">Đang tải đối chiếu cuối ca...</p>;
  if (!data) return null;

  return (
    <div className="mt-3 p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2 text-xs">
      <div className="flex items-center justify-between">
        <strong className="text-stone-800">Đối chiếu cuối ca ({data.actualOutcome?.status === "SETTLED" ? "Đã chốt" : "Đang chờ kết quả đơn mở"})</strong>
        <span className="text-[11px] text-stone-500">
          Giá lúc duyệt: {Number(data.priceAtProposal).toLocaleString("vi-VN")}đ → Áp dụng: {Number(data.appliedPrice).toLocaleString("vi-VN")}đ
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="p-2 bg-white rounded-xl border border-stone-200">
          <span className="text-[10px] text-stone-400 block">Tồn lúc duyệt</span>
          <strong className="text-stone-900">{data.inventoryMovement.availableAtDecision}</strong>
        </div>
        <div className="p-2 bg-white rounded-xl border border-stone-200">
          <span className="text-[10px] text-stone-400 block">Đã bàn giao</span>
          <strong className="text-emerald-700">{data.inventoryMovement.handedOverQty} phần</strong>
        </div>
        <div className="p-2 bg-white rounded-xl border border-stone-200">
          <span className="text-[10px] text-stone-400 block">Đang giữ / chờ</span>
          <strong className="text-amber-700">{data.inventoryMovement.pendingOrdersQty} phần</strong>
        </div>
        <div className="p-2 bg-white rounded-xl border border-stone-200">
          <span className="text-[10px] text-stone-400 block">Thực thu quán (Sổ cái)</span>
          <strong className="text-[#00615f]">{Number(data.actualOutcome.partnerNet).toLocaleString("vi-VN")}đ</strong>
        </div>
      </div>
      <p className="text-[11px] text-stone-500">
        Kịch bản giữ giá dự kiến lúc duyệt: {data.baselineKeepPriceForecast.projectedSoldQty} phần •{" "}
        {Number(data.baselineKeepPriceForecast.partnerNet).toLocaleString("vi-VN")}đ. {data.note}
      </p>
    </div>
  );
}

export default function PartnerRescuePage() {
  const { data: overview, isLoading, refetch } = useGetPartnerRescueOverviewQuery({ includeAll: true });
  const [evaluateListing, { isLoading: isEvaluating }] = useEvaluateRescueListingMutation();
  const [decideProposal, { isLoading: isDeciding }] = useDecideRescueProposalMutation();
  const [endBoost] = useEndRescueBoostMutation();
  const [updatePolicy] = useUpdateListingPricingPolicyMutation();

  const [whatIfMap, setWhatIfMap] = useState<Record<string, string>>({});
  const [policyEdit, setPolicyEdit] = useState<Record<string, { floor: string; step: string }>>({});
  const [openReconId, setOpenReconId] = useState<string | null>(null);

  const listings = overview?.eligibleListings || [];
  const proposals = overview?.proposals || [];

  const handleEvaluate = async (listingId: string) => {
    const rawWhatIf = whatIfMap[listingId];
    const whatIfSoldQty = rawWhatIf !== undefined && rawWhatIf !== "" ? Number(rawWhatIf) : undefined;
    try {
      await evaluateListing({ listingId, whatIfSoldQty }).unwrap();
      toast.success("Đã tính toán xong phương án cứu tồn cuối ca!");
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Không thể tính toán đề xuất lúc này");
    }
  };

  const handleDecide = async (
    proposal: RescueProposalDTO,
    action: "KEEP_PRICE" | "BOOST_VISIBILITY" | "DISCOUNT_ONE_STEP" | "DISMISS"
  ) => {
    try {
      const res = await decideProposal({
        id: proposal.id,
        action,
        expectedListingVersion: proposal.expectedListingVersion,
      }).unwrap();
      if (res.alreadyApplied) {
        toast.info(res.message || "Quyết định này đã được áp dụng trước đó.");
      } else {
        toast.success("Đã áp dụng quyết định cứu tồn thành công!");
      }
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Dữ liệu đã thay đổi hoặc đề xuất đã hết hạn. Vui lòng tính lại!");
      refetch();
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#00615f] tracking-tight">
            Trợ lý JEV cứu tồn cuối ca
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            So sánh phương án Giữ giá, Tăng hiển thị và Giảm một bậc kèm điểm hòa vốn trước khi đóng ca.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-white border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-100 cursor-pointer shrink-0"
        >
          <RefreshCw className="size-3.5" />
          <span>Làm mới dữ liệu</span>
        </button>
      </div>

      {/* Active Lots Panel */}
      <div className="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-sm space-y-4">
        <h2 className="text-base font-extrabold text-stone-900">
          Lô món đang mở bán ({listings.length})
        </h2>

        {isLoading ? (
          <div className="flex items-center gap-2 text-xs text-stone-500 py-4">
            <Loader2 className="size-4 animate-spin" />
            <span>Đang tải danh sách lô món...</span>
          </div>
        ) : listings.length === 0 ? (
          <p className="text-xs text-stone-500">Không có lô món nào đang mở bán còn tồn kho.</p>
        ) : (
          <div className="space-y-3">
            {listings.map((item) => {
              const editState = policyEdit[item.id] || {
                floor: String(item.floorPrice ?? Math.round(item.discountPrice * 0.5)),
                step: String(item.discountStep ?? 5000),
              };
              const activePending = proposals.find(
                (p) => p.listingId === item.id && p.status === "PENDING"
              );

              return (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl border border-stone-200 bg-[#f9f3f0]/50 space-y-3"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong className="text-sm font-extrabold text-stone-900">
                          {item.title}
                        </strong>
                        {item.boostedUntil && new Date(item.boostedUntil) > new Date() && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black">
                            Đang ưu tiên hiển thị
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-stone-600">
                        <span>
                          Tồn khả dụng: <strong className="text-[#00615f]">{item.quantity} {item.unit}</strong>
                          {item.reservedQty > 0 ? ` (Đang giữ chỗ: ${item.reservedQty})` : ""}
                        </span>
                        <span>•</span>
                        <span>
                          Giá hiện tại: <strong>{item.discountPrice.toLocaleString("vi-VN")}đ</strong>
                        </span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3 text-stone-400" />
                          Còn <strong>{item.minutesRemaining} phút</strong> nhận
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-xl border border-stone-200 text-xs">
                        <Sliders className="size-3 text-stone-400" />
                        <span className="text-[11px] text-stone-500">Giả định giữ giá bán:</span>
                        <input
                          type="number"
                          min={0}
                          max={item.quantity}
                          placeholder="Tự động"
                          value={whatIfMap[item.id] ?? ""}
                          onChange={(e) =>
                            setWhatIfMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          className="w-16 font-bold text-[#00615f] focus:outline-none text-xs"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={isEvaluating}
                        onClick={() => handleEvaluate(item.id)}
                        className="px-4 py-2 rounded-xl bg-[#00615f] hover:bg-[#089184] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="size-3.5" />
                        <span>{activePending ? "Tính lại phương án" : "Phân tích phương án"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Floor Price & Step Policy Config */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-200/70 text-[11px]">
                    <span className="text-stone-500 font-bold">Chính sách giảm giá lô:</span>
                    <label className="flex items-center gap-1 bg-white px-2 py-1 rounded-lg border border-stone-200">
                      <span className="text-stone-500">Giá sàn:</span>
                      <input
                        type="number"
                        value={editState.floor}
                        onChange={(e) =>
                          setPolicyEdit((prev) => ({
                            ...prev,
                            [item.id]: { ...editState, floor: e.target.value },
                          }))
                        }
                        className="w-20 font-bold text-stone-800 focus:outline-none"
                      />
                    </label>
                    <label className="flex items-center gap-1 bg-white px-2 py-1 rounded-lg border border-stone-200">
                      <span className="text-stone-500">Bước giảm:</span>
                      <input
                        type="number"
                        value={editState.step}
                        onChange={(e) =>
                          setPolicyEdit((prev) => ({
                            ...prev,
                            [item.id]: { ...editState, step: e.target.value },
                          }))
                        }
                        className="w-16 font-bold text-stone-800 focus:outline-none"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updatePolicy({
                            listingId: item.id,
                            floorPrice: Number(editState.floor),
                            discountStep: Number(editState.step),
                          }).unwrap();
                          toast.success("Đã cập nhật giá sàn & bước giảm!");
                          refetch();
                        } catch {
                          toast.error("Không thể cập nhật chính sách giá");
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-stone-800 text-white font-bold cursor-pointer hover:bg-stone-700"
                    >
                      Lưu chính sách
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Proposals List */}
      <div className="space-y-4">
        <h2 className="text-base font-extrabold text-stone-900">
          Đề xuất & Lịch sử quyết định ({proposals.length})
        </h2>

        {proposals.map((p) => {
          const isPending = p.status === "PENDING";
          const isBoostActive =
            p.decisionAction === "BOOST_VISIBILITY" &&
            p.listingSnapshot?.boostedUntil &&
            new Date(p.listingSnapshot.boostedUntil) > new Date();

          return (
            <div
              key={p.id}
              className={`bg-white rounded-3xl p-6 border shadow-sm space-y-4 ${
                isPending ? "border-[#00615f]/40" : "border-stone-200/90"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-black text-stone-900">{p.listingTitle}</h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                        isPending
                          ? "bg-amber-100 text-amber-900"
                          : p.status.startsWith("APPROVED")
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      {p.status}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 text-[10px] font-bold">
                      {REASON_LABELS[p.reasonCode] || p.reasonCode}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500 mt-1">
                    Tính lúc {new Date(p.computedAt).toLocaleTimeString("vi-VN")} • Hạn duyệt{" "}
                    {new Date(p.expiresAt).toLocaleTimeString("vi-VN")} • Nguồn tham chiếu:{" "}
                    <strong>{p.referenceSource}</strong> ({p.referenceShiftCount} ca)
                  </p>
                </div>

                <div className="text-xs text-stone-600">
                  Khả dụng: <strong>{p.availableQty}</strong> • Còn <strong>{p.minutesRemaining} phút</strong>
                </div>
              </div>

              {/* JEV / AI Explanation */}
              {p.aiExplanation && (
                <div className="p-3.5 rounded-2xl bg-[#f9f3f0] border border-stone-200 flex items-start gap-2.5 text-xs text-stone-700">
                  {p.aiStatus === "OK" ? (
                    <Sparkles className="size-4 text-[#00615f] shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="size-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold uppercase text-stone-500 block">
                      {p.aiStatus === "OK"
                        ? `Diễn giải AI (${p.aiModelUsed})`
                        : "Giải thích từ bộ tính quy tắc (AI tạm ngưng)"}
                    </span>
                    <p>{p.aiExplanation}</p>
                  </div>
                </div>
              )}

              {/* Scenarios Comparison Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Keep Price */}
                <div
                  className={`p-4 rounded-2xl border space-y-2 ${
                    p.recommendedAction === "KEEP_PRICE"
                      ? "border-[#00615f] bg-emerald-50/30"
                      : "border-stone-200 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-xs text-stone-900">1. Giữ giá</strong>
                    {p.recommendedAction === "KEEP_PRICE" && (
                      <span className="text-[10px] font-black text-[#00615f]">Đề xuất</span>
                    )}
                  </div>
                  <p className="text-lg font-black text-[#00615f]">
                    {p.scenarios.keep.unitPrice.toLocaleString("vi-VN")}đ
                  </p>
                  <div className="text-[11px] text-stone-600 space-y-0.5">
                    <p>Dự kiến bán: <strong>{p.scenarios.keep.projectedSoldQty}</strong> phần (Dư {p.scenarios.keep.projectedLeftoverQty})</p>
                    <p>Tiền hàng: {p.scenarios.keep.gmv.toLocaleString("vi-VN")}đ</p>
                    <p>Phí nền tảng: {p.scenarios.keep.platformFee.toLocaleString("vi-VN")}đ</p>
                    <p className="font-bold text-stone-900">
                      Quán thực nhận: {p.scenarios.keep.partnerNet.toLocaleString("vi-VN")}đ
                    </p>
                  </div>
                  {isPending && (
                    <button
                      type="button"
                      disabled={isDeciding}
                      onClick={() => handleDecide(p, "KEEP_PRICE")}
                      className="w-full mt-2 py-2 rounded-xl border border-stone-300 hover:bg-stone-100 text-xs font-bold cursor-pointer"
                    >
                      Chọn Giữ giá
                    </button>
                  )}
                </div>

                {/* 2. Boost Visibility */}
                <div
                  className={`p-4 rounded-2xl border space-y-2 ${
                    p.recommendedAction === "BOOST_VISIBILITY"
                      ? "border-[#00615f] bg-emerald-50/30"
                      : "border-stone-200 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-xs text-stone-900 flex items-center gap-1">
                      <Eye className="size-3.5 text-[#00615f]" /> 2. Tăng hiển thị
                    </strong>
                    {p.recommendedAction === "BOOST_VISIBILITY" && (
                      <span className="text-[10px] font-black text-[#00615f]">Đề xuất</span>
                    )}
                  </div>
                  <p className="text-lg font-black text-[#00615f]">
                    {p.scenarios.boost.unitPrice.toLocaleString("vi-VN")}đ
                  </p>
                  <p className="text-[11px] text-stone-600">{p.scenarios.boost.note}</p>
                  {isPending && (
                    <button
                      type="button"
                      disabled={isDeciding}
                      onClick={() => handleDecide(p, "BOOST_VISIBILITY")}
                      className="w-full mt-2 py-2 rounded-xl bg-[#00615f] hover:bg-[#089184] text-white text-xs font-bold cursor-pointer"
                    >
                      Duyệt Tăng hiển thị
                    </button>
                  )}
                  {isBoostActive && (
                    <button
                      type="button"
                      onClick={async () => {
                        await endBoost(p.id).unwrap();
                        toast.info("Đã kết thúc ưu tiên hiển thị");
                        refetch();
                      }}
                      className="w-full mt-2 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold cursor-pointer"
                    >
                      Kết thúc ưu tiên
                    </button>
                  )}
                </div>

                {/* 3. Discount One Step */}
                <div
                  className={`p-4 rounded-2xl border space-y-2 ${
                    p.recommendedAction === "DISCOUNT_ONE_STEP"
                      ? "border-[#00615f] bg-emerald-50/30"
                      : "border-stone-200 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-xs text-stone-900 flex items-center gap-1">
                      <TrendingDown className="size-3.5 text-rose-600" /> 3. Giảm một bậc
                    </strong>
                    {p.recommendedAction === "DISCOUNT_ONE_STEP" && (
                      <span className="text-[10px] font-black text-[#00615f]">Đề xuất</span>
                    )}
                  </div>
                  {p.scenarios.discount ? (
                    <>
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-black text-rose-600">
                          {p.scenarios.discount.unitPrice.toLocaleString("vi-VN")}đ
                        </span>
                        <span className="text-xs text-stone-400 line-through">
                          {p.currentPrice.toLocaleString("vi-VN")}đ
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-600 space-y-0.5">
                        <p>
                          Hòa vốn: <strong>{p.breakevenQty ? `${p.breakevenQty} phần` : "Không hòa vốn"}</strong>
                          {p.surpassQty ? ` • Vượt giữ giá: ${p.surpassQty} phần` : ""}
                        </p>
                        {p.scenarios.discount.cannotBreakEven && (
                          <p className="text-amber-700 font-semibold">
                            Đánh đổi tối đa: -{p.scenarios.discount.maxTradeOffLoss?.toLocaleString("vi-VN")}đ để cứu thêm hàng.
                          </p>
                        )}
                        {p.scenarios.discount.whatIfRows && (
                          <div className="mt-1.5 pt-1.5 border-t border-stone-100 space-y-0.5">
                            <span className="text-[10px] font-bold text-stone-500 block">
                              Bảng giả định số bán:
                            </span>
                            {p.scenarios.discount.whatIfRows.slice(0, 4).map((r) => (
                              <div key={r.soldQty} className="flex justify-between text-[10px]">
                                <span>Nếu bán {r.soldQty} phần:</span>
                                <span className="font-bold">
                                  {r.partnerNet.toLocaleString("vi-VN")}đ (
                                  {r.netDeltaVsKeep >= 0 ? "+" : ""}
                                  {r.netDeltaVsKeep.toLocaleString("vi-VN")}đ)
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      {isPending && (
                        <button
                          type="button"
                          disabled={isDeciding}
                          onClick={() => handleDecide(p, "DISCOUNT_ONE_STEP")}
                          className="w-full mt-2 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Duyệt giảm còn {p.scenarios.discount.unitPrice.toLocaleString("vi-VN")}đ
                        </button>
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-stone-500">
                      Giá hiện tại đã chạm giá sàn hoặc không thể giảm thêm.
                    </p>
                  )}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                {isPending ? (
                  <button
                    type="button"
                    disabled={isDeciding}
                    onClick={() => handleDecide(p, "DISMISS")}
                    className="inline-flex items-center gap-1 text-xs font-bold text-stone-500 hover:text-stone-800 cursor-pointer"
                  >
                    <XCircle className="size-3.5" />
                    <span>Bỏ qua đề xuất này</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="size-3.5" />
                    <span>
                      Đã xử lý ({p.decisionAction || p.status}) lúc{" "}
                      {p.decidedAt ? new Date(p.decidedAt).toLocaleTimeString("vi-VN") : "—"}
                    </span>
                  </span>
                )}

                {p.status.startsWith("APPROVED") && (
                  <button
                    type="button"
                    onClick={() => setOpenReconId(openReconId === p.id ? null : p.id)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#00615f] hover:underline cursor-pointer"
                  >
                    <BarChart3 className="size-3.5" />
                    <span>{openReconId === p.id ? "Ẩn đối chiếu cuối ca" : "Xem đối chiếu cuối ca"}</span>
                  </button>
                )}
              </div>

              {openReconId === p.id && <ReconciliationPanel proposalId={p.id} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
