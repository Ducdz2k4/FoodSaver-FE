"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Calendar as CalendarIcon,
  Store,
  ArrowRight,
  X,
  ShoppingCart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatVND, getDishImage } from "../lib/chatUtils";

interface ChatRichCardProps {
  card: {
    type: string;
    data?: any;
  };
  compact?: boolean;
  onSendPrompt: (prompt: string, action?: Record<string, any>) => void;
}

const SLOT_LABEL_MAP: Record<string, string> = {
  breakfast: "🌅 Bữa sáng",
  lunch: "☀️ Bữa trưa",
  dinner: "🌙 Bữa tối",
  snack: "🍎 Bữa phụ",
};

function CalendarConflictCard({
  data,
  compact,
  onSendPrompt,
}: {
  data: any;
  compact: boolean;
  onSendPrompt: (prompt: string, action?: Record<string, any>) => void;
}) {
  const conflicts: any[] = Array.isArray(data?.conflicts) ? data.conflicts : [];
  const [resolutions, setResolutions] = useState<Record<string, "KEEP" | "REPLACE">>(() => {
    const init: Record<string, "KEEP" | "REPLACE"> = {};
    for (const c of conflicts) {
      const key = c.cellKey || `${c.date}:${c.slot}`;
      init[key] = "REPLACE";
    }
    return init;
  });

  const toggleResolution = (cellKey: string, val: "KEEP" | "REPLACE") => {
    setResolutions((prev) => ({ ...prev, [cellKey]: val }));
  };

  const applyWithResolutions = (mode: "CUSTOM" | "REPLACE_ALL" | "KEEP_ALL") => {
    if (mode === "KEEP_ALL") {
      onSendPrompt("Giữ nguyên lịch cũ", {
        type: "KEEP_OLD",
        proposalId: data?.proposalId,
        version: data?.version,
      });
      return;
    }

    const finalResolutions: Record<string, "KEEP" | "REPLACE"> = {};
    for (const c of conflicts) {
      const key = c.cellKey || `${c.date}:${c.slot}`;
      finalResolutions[key] = mode === "REPLACE_ALL" ? "REPLACE" : resolutions[key] || "KEEP";
    }
    onSendPrompt(
      mode === "REPLACE_ALL" ? "Thay thế toàn bộ" : "Áp dụng theo lựa chọn đã chọn",
      {
        type: "APPLY_PROPOSAL",
        proposalId: data?.proposalId,
        version: data?.version,
        resolutions: finalResolutions,
      }
    );
  };

  return (
    <div className={`rounded-2xl border border-amber-300 bg-amber-50/70 ${compact ? "p-3 space-y-2.5" : "p-4 space-y-3"} shadow-2xs`}>
      <div className="flex items-center justify-between pb-2 border-b border-amber-200/80">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
          <AlertTriangle className="size-3.5 text-amber-700" />
          <span>TRÙNG LỊCH ĂN ({conflicts.length > 0 ? `${conflicts.length} bữa` : data?.formattedDate || data?.date})</span>
        </span>
        <span className="text-[10px] font-semibold text-amber-800">
          Chọn Giữ hoặc Thay thế
        </span>
      </div>

      {conflicts.length > 0 ? (
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {conflicts.map((c: any) => {
            const cellKey = c.cellKey || `${c.date}:${c.slot}`;
            const choice = resolutions[cellKey] || "REPLACE";
            return (
              <div
                key={cellKey}
                className="p-2.5 rounded-xl bg-white border border-amber-200/90 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-stone-800">
                    {c.date} • {SLOT_LABEL_MAP[c.slot] || c.slot}
                  </span>
                  <div className="inline-flex rounded-lg border border-stone-200 overflow-hidden text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => toggleResolution(cellKey, "KEEP")}
                      className={`px-2 py-1 cursor-pointer transition ${
                        choice === "KEEP"
                          ? "bg-stone-800 text-white"
                          : "bg-stone-50 text-stone-600 hover:bg-stone-100"
                      }`}
                    >
                      Giữ cũ
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleResolution(cellKey, "REPLACE")}
                      className={`px-2 py-1 cursor-pointer transition ${
                        choice === "REPLACE"
                          ? "bg-[#00615f] text-white"
                          : "bg-stone-50 text-stone-600 hover:bg-stone-100"
                      }`}
                    >
                      Thay mới
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                  <div className={`p-2 rounded-lg border ${choice === "KEEP" ? "border-stone-400 bg-stone-50" : "border-stone-200 bg-stone-50/50 opacity-75"}`}>
                    <span className="text-[10px] font-semibold text-stone-500 block">Đang có trong lịch:</span>
                    <span className="font-bold text-stone-900">{c.existingMeal}</span>
                    {c.existingCost !== undefined && (
                      <span className="text-stone-500 ml-1">({formatVND(c.existingCost)})</span>
                    )}
                  </div>
                  <div className={`p-2 rounded-lg border ${choice === "REPLACE" ? "border-emerald-400 bg-emerald-50/70" : "border-stone-200 bg-stone-50/50 opacity-75"}`}>
                    <span className="text-[10px] font-semibold text-[#00615f] block">Đề xuất mới:</span>
                    <span className="font-bold text-stone-900">{c.proposedMeal}</span>
                    {c.proposedCost !== undefined && (
                      <span className="text-[#00615f] ml-1">({formatVND(c.proposedCost)})</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className={`grid ${compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"} gap-2 text-xs`}>
          {["breakfast", "lunch", "dinner", "snack"].map((slot) =>
            data?.existing?.[slot] ? (
              <div key={slot} className="p-2.5 rounded-xl bg-white border border-amber-200/80">
                <p className="text-[10px] font-semibold text-stone-500">{SLOT_LABEL_MAP[slot]}</p>
                <p className="text-xs font-bold text-stone-900 mt-0.5 truncate">{data.existing[slot].meal}</p>
                <p className="text-[11px] text-[#00615f] font-semibold">{formatVND(data.existing[slot].cost)}</p>
              </div>
            ) : null
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 pt-1">
        {conflicts.length > 0 && (
          <Button
            size="sm"
            variant="default"
            onClick={() => applyWithResolutions("CUSTOM")}
            className="rounded-xl text-xs font-bold gap-1 shadow-2xs cursor-pointer"
          >
            <CheckCircle2 className="size-3.5" />
            <span>Xác nhận áp dụng</span>
          </Button>
        )}
        <Button
          size="sm"
          variant={conflicts.length > 0 ? "outline" : "default"}
          onClick={() => applyWithResolutions("REPLACE_ALL")}
          className="rounded-xl text-xs font-bold gap-1 cursor-pointer"
        >
          <span>Thay thế toàn bộ</span>
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => applyWithResolutions("KEEP_ALL")}
          className="rounded-xl text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
        >
          Giữ nguyên lịch cũ
        </Button>
      </div>
    </div>
  );
}

export function ChatRichCard({ card, compact = false, onSendPrompt }: ChatRichCardProps) {
  if (!card || !card.type) return null;

  const pad2 = (n: number) => String(n).padStart(2, "0");
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowKey = `${tomorrow.getFullYear()}-${pad2(tomorrow.getMonth() + 1)}-${pad2(tomorrow.getDate())}`;

  // 1. Rich Card: Auth Required (Guest attempted calendar mutation)
  if (card.type === "auth_required") {
    return (
      <div className={`rounded-2xl border border-amber-300 bg-amber-50/80 ${compact ? "p-3 space-y-2.5" : "p-4 sm:p-5 space-y-3"} shadow-2xs`}>
        <div className="flex items-center gap-2 pb-2 border-b border-amber-200/80">
          <div className="size-7 rounded-lg bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-800 shrink-0">
            <AlertTriangle className="size-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-amber-950 uppercase tracking-wide">
              Cần đăng nhập tài khoản
            </h4>
            <p className="text-[10px] text-amber-700">
              Chức năng lưu và đồng bộ lịch ăn chỉ áp dụng cho thành viên
            </p>
          </div>
        </div>

        <p className="text-xs text-stone-700 leading-relaxed">
          {card.data?.message ||
            "Vui lòng đăng nhập tài khoản FoodSaver để lưu thực đơn vào Lịch ăn cá nhân của bạn và theo dõi dinh dưỡng hàng tháng."}
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button
            asChild
            size="sm"
            className="bg-[#00615f] hover:bg-[#004e4c] text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer gap-1.5"
          >
            <Link href={`/login?redirect=${encodeURIComponent(card.data?.returnUrl || "/meal-planner/chat")}`}>
              <span>Đăng nhập ngay</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="text-xs font-semibold text-stone-700 hover:text-stone-900 rounded-xl border-amber-300/80 bg-white hover:bg-amber-100/50 cursor-pointer"
          >
            <Link href="/register">Tạo tài khoản mới</Link>
          </Button>
        </div>
      </div>
    );
  }

  // 2. Rich Card: Calendar Conflict Detected
  if (card.type === "calendar_conflict" && card.data) {
    return <CalendarConflictCard data={card.data} compact={compact} onSendPrompt={onSendPrompt} />;
  }

  // 3. Rich Card: Calendar Applied Success
  if (card.type === "calendar_applied" && card.data) {
    return (
      <div className={`rounded-2xl border border-emerald-300 bg-emerald-50/80 ${compact ? "p-3 space-y-2.5" : "p-4 space-y-3"} shadow-2xs`}>
        <div className="flex items-center justify-between pb-2 border-b border-emerald-200/80">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-[#00615f] border border-emerald-300">
            <CheckCircle2 className="size-3.5 text-emerald-600" />
            <span>ĐÃ LƯU VÀO LỊCH ĂN</span>
          </span>
          <span className="text-[10px] font-bold text-[#00615f]">
            Ngày: {card.data.formattedDate || card.data.date}
          </span>
        </div>

        <div className="space-y-1.5">
          {card.data.slots?.map((slot: any, sIdx: number) => {
            const slotImg = getDishImage(slot.meal || slot.name, slot.image);
            return (
              <div
                key={sIdx}
                className="p-2.5 rounded-xl bg-white border border-emerald-200/70 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={slotImg}
                    alt={slot.meal || slot.name}
                    className="size-8 rounded-lg object-cover border border-stone-100 shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800";
                    }}
                  />
                  <div className="truncate">
                    <span className="font-bold text-stone-700 mr-1.5">
                      {slot.slot === "breakfast"
                        ? "🌅 Sáng:"
                        : slot.slot === "lunch"
                        ? "☀️ Trưa:"
                        : slot.slot === "dinner"
                        ? "🌙 Tối:"
                        : "🍎 Phụ:"}
                    </span>
                    <span className="font-semibold text-stone-900">{slot.meal || slot.name}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 ml-2">
                  <span className="text-[11px] font-bold text-[#00615f]">{formatVND(slot.cost)}</span>
                  <span className="text-[10px] text-stone-500">({slot.calories} kcal)</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button
            asChild
            size="sm"
            variant="default"
            className="flex-1 rounded-xl text-xs font-bold gap-1.5 shadow-2xs cursor-pointer"
          >
            <Link href={`/meal-planner/calendar?date=${card.data.date || tomorrowKey}`}>
              <CalendarIcon className="size-3.5" />
              <span>Mở xem Lịch ăn tháng</span>
            </Link>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onSendPrompt("Tạo danh sách đi chợ cho ngày mai")}
            className="rounded-xl text-xs font-semibold cursor-pointer"
          >
            Lập danh sách đi chợ
          </Button>
        </div>
      </div>
    );
  }

  // 4. Rich Card: Feasibility Negotiation
  if (card.type === "feasibility_negotiation" && card.data) {
    return (
      <div className={`rounded-2xl border border-amber-200/90 bg-amber-50/60 ${compact ? "p-3 space-y-2.5" : "p-3.5 space-y-3"}`}>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
            <AlertTriangle className="size-3 text-amber-700" />
            <span>ĐỀ XUẤT ĐIỀU CHỈNH KHẢ THI</span>
          </span>
          <span className="text-[10px] font-bold text-amber-900">
            Điểm khả thi: {card.data.score}/1.0
          </span>
        </div>

        <div className={`grid ${compact ? "grid-cols-1" : "grid-cols-2"} gap-2 text-xs`}>
          <div className="p-2.5 rounded-xl bg-white border border-amber-200/60">
            <p className="text-[10px] text-stone-500">Phương án 1 (Rút ngắn ngày)</p>
            <p className="text-xs font-bold text-stone-900 mt-0.5">
              Ăn đủ chất trong {card.data.realisticDays} ngày
            </p>
            <Button
              size="xs"
              variant="default"
              onClick={() =>
                onSendPrompt(
                  `Lên thực đơn ăn đủ chất trong ${card.data.realisticDays} ngày với ${formatVND(
                    card.data.requestedBudget
                  )}`
                )
              }
              className="w-full mt-2 rounded-lg text-[10px] font-bold h-6 cursor-pointer"
            >
              Chọn phương án này
            </Button>
          </div>

          <div className="p-2.5 rounded-xl bg-white border border-amber-200/60">
            <p className="text-[10px] text-stone-500">Phương án 2 (Đủ 30 ngày)</p>
            <p className="text-xs font-bold text-[#00615f] mt-0.5">
              Điều chỉnh lên {formatVND(card.data.recommendedMinTotal)}
            </p>
            <Button
              size="xs"
              variant="outline"
              onClick={() =>
                onSendPrompt(
                  `Lập kế hoạch ăn uống 30 ngày với mức tối thiểu ${formatVND(
                    card.data.recommendedMinTotal
                  )}`
                )
              }
              className="w-full mt-2 rounded-lg text-[10px] font-bold h-6 cursor-pointer"
            >
              Chọn phương án này
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // 5. Rich Card: Marketplace Products / Deals List
  if (card.type === "deals_list" && Array.isArray(card.data)) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-3 space-y-2.5 shadow-2xs">
        <div className="flex items-center justify-between pb-1.5 border-b border-stone-100">
          <span className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
            <Store className="size-3.5 text-[#00615f]" />
            <span>Sản phẩm gợi ý trên sàn</span>
          </span>
          <span className="text-[10px] font-semibold text-[#00615f] bg-emerald-50 px-2 py-0.5 rounded-full">
            {card.data.length} lựa chọn
          </span>
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
          {card.data.map((deal: any) => {
            const thumb = Array.isArray(deal.images) && deal.images[0]
              ? deal.images[0]
              : getDishImage(deal.title);
            const storeUrl = `/search?view=stores&q=${encodeURIComponent(deal.partnerName || "")}`;
            return (
              <div
                key={deal.id}
                className="p-2.5 rounded-xl bg-stone-50/90 border border-stone-200/80 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <img
                    src={thumb}
                    alt={deal.title}
                    className="size-12 rounded-xl object-cover border border-stone-200/80 shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800";
                    }}
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="font-bold text-stone-900 truncate">{deal.title}</p>
                      {deal.discountPercent > 0 && (
                        <span className="text-[10px] font-bold bg-rose-100 text-rose-700 px-1.5 py-0.2 rounded">
                          -{deal.discountPercent}%
                        </span>
                      )}
                      {deal.isHighEngagement && (
                        <span className="text-[10px] font-semibold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded">
                          Nổi bật
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-[#00615f]">
                        {formatVND(deal.discountPrice)}
                      </span>
                      {deal.originalPrice > deal.discountPrice && (
                        <span className="line-through text-stone-400 text-[10px]">
                          {formatVND(deal.originalPrice)}
                        </span>
                      )}
                      <span className="text-[10px] text-stone-500 truncate">
                        · {deal.partnerName}
                        {deal.partnerRating > 0 ? ` (${deal.partnerRating}★)` : ""}
                        {deal.distanceKm != null ? ` · ${deal.distanceKm} km` : ""}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <Button
                    asChild
                    size="xs"
                    variant="default"
                    className="rounded-lg text-[10px] font-bold h-6 px-2.5 cursor-pointer"
                  >
                    <Link href={deal.checkoutUrl || `/checkout/${deal.id}`}>Đặt ngay</Link>
                  </Button>
                  <Button
                    asChild
                    size="xs"
                    variant="outline"
                    className="rounded-lg text-[10px] font-semibold h-6 px-2 cursor-pointer"
                  >
                    <Link href={storeUrl}>Xem quán</Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 5b. Rich Card: Featured Stores on Marketplace
  if (card.type === "featured_stores" && Array.isArray(card.data?.stores)) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-3 space-y-2.5 shadow-2xs">
        <div className="flex items-center justify-between pb-1.5 border-b border-stone-100">
          <span className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
            <Store className="size-3.5 text-[#00615f]" />
            <span>
              Cửa hàng nổi bật{card.data.searchedArea ? ` gần ${card.data.searchedArea}` : ""}
            </span>
          </span>
          <span className="text-[10px] font-semibold text-[#00615f] bg-emerald-50 px-2 py-0.5 rounded-full">
            {card.data.stores.length} quán
          </span>
        </div>

        <div className="space-y-2.5 max-h-80 overflow-y-auto pr-0.5">
          {card.data.stores.map((store: any) => (
            <div
              key={store.partnerId}
              className="p-2.5 rounded-xl bg-stone-50/90 border border-stone-200/80 space-y-2 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-extrabold text-stone-900 truncate">{store.businessName}</p>
                  <p className="text-[10px] text-stone-500 truncate">
                    {store.ratingAvg > 0 ? `${store.ratingAvg}★ (${store.totalReviews} đánh giá) · ` : ""}
                    {store.followers > 0 ? `${store.followers} theo dõi · ` : ""}
                    {store.distanceKm != null ? `${store.distanceKm} km · ` : ""}
                    {store.address}
                  </p>
                </div>
                <Button
                  asChild
                  size="xs"
                  variant="outline"
                  className="rounded-lg text-[10px] font-bold h-6 px-2 shrink-0 cursor-pointer"
                >
                  <Link href={store.searchUrl || `/search?view=stores&q=${encodeURIComponent(store.businessName)}`}>
                    Xem quán
                  </Link>
                </Button>
              </div>

              {Array.isArray(store.featuredListings) && store.featuredListings.length > 0 && (
                <div className="space-y-1 pl-2 border-l-2 border-emerald-200">
                  {store.featuredListings.map((item: any) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="truncate font-medium text-stone-800">{item.title}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-bold text-[#00615f]">{formatVND(item.discountPrice)}</span>
                        <Link
                          href={item.checkoutUrl || `/checkout/${item.id}`}
                          className="text-[10px] font-bold text-white bg-[#00615f] hover:bg-[#089184] px-2 py-0.5 rounded-md"
                        >
                          Đặt
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 6. Rich Card: Schedule Preview (Dynamic data-driven from Agent / Tool)
  if (card.type === "schedule_preview" && card.data) {
    const firstDaySlots = card.data.schedule?.[0]?.slots || {};
    const slotItems = (["breakfast", "lunch", "dinner", "snack"] as const)
      .map((s) => (firstDaySlots[s] ? { key: s, ...firstDaySlots[s] } : null))
      .filter(Boolean);

    const dynamicTitle =
      card.data.title ||
      (card.data.days ? `Thực đơn ${card.data.days} ngày đề xuất` : "Thực đơn đề xuất");
    const dynamicBadge =
      card.data.budgetBadge ||
      (card.data.actualTotalCost
        ? `~${formatVND(card.data.actualTotalCost)} / ${card.data.periodLabel || (card.data.days > 1 ? `${card.data.days} ngày` : "ngày")}`
        : card.data.dailyCost || card.data.dailyBudget
          ? `~${formatVND(card.data.dailyCost || card.data.dailyBudget)}/${card.data.periodLabel || "ngày"}`
          : null);

    return (
      <div className={`rounded-2xl border border-emerald-300 bg-emerald-50/70 ${compact ? "p-3 space-y-2.5" : "p-4 space-y-3"} shadow-2xs`}>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-emerald-200/80">
          <span className="text-xs font-bold text-[#00615f] flex items-center gap-1.5">
            <CalendarIcon className="size-4" />
            <span>{dynamicTitle}</span>
          </span>
          {dynamicBadge && (
            <span className="text-xs font-bold text-stone-800 bg-white px-2.5 py-0.5 rounded-lg border border-emerald-200">
              {dynamicBadge}
            </span>
          )}
        </div>

        {card.data.budgetSummary && (
          <p className="text-[11px] text-[#00615f] font-medium">
            {card.data.budgetSummary}
          </p>
        )}

        {slotItems.length > 0 && (
          <div className="space-y-1.5">
            {slotItems.map((slot: any) => (
              <div
                key={slot.key}
                className="px-2.5 py-1.5 rounded-xl bg-white/90 border border-emerald-200/70 flex items-center justify-between gap-2 text-xs"
              >
                <span className="truncate">
                  <span className="font-semibold text-stone-600 mr-1">
                    {SLOT_LABEL_MAP[slot.key] || slot.key}:
                  </span>
                  <span className="font-bold text-stone-900">{slot.name || slot.meal}</span>
                </span>
                {slot.cost > 0 && (
                  <span className="text-[11px] font-bold text-[#00615f] shrink-0">
                    {formatVND(slot.cost)}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-stone-700 font-medium">
          Bạn có muốn lưu thực đơn này vào Lịch ăn tháng không?
        </p>

        <div className="flex flex-wrap gap-1.5 pt-1">
          <Button
            size="sm"
            variant="default"
            onClick={() =>
              onSendPrompt("Áp dụng", {
                type: "apply_meal_plan",
                proposalId: card.data.proposalId,
                version: card.data.version || 1,
              })
            }
            className="rounded-xl text-xs font-bold gap-1 shadow-2xs cursor-pointer"
          >
            <CheckCircle2 className="size-3.5" />
            <span>Áp dụng vào lịch</span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => onSendPrompt("Không, đổi món khác")}
            className="rounded-xl text-xs font-semibold cursor-pointer bg-white hover:bg-stone-50"
          >
            <X className="size-3.5 text-stone-500" />
            <span>Không, đổi món khác</span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => onSendPrompt("Xem danh sách nguyên liệu đi chợ")}
            className="rounded-xl text-xs font-semibold cursor-pointer bg-white hover:bg-stone-50"
          >
            <ShoppingCart className="size-3.5 text-[#00615f]" />
            <span>Xem đồ đi chợ</span>
          </Button>

          <Button
            asChild
            size="sm"
            variant="ghost"
            className="rounded-xl text-xs text-stone-600 hover:text-stone-900 cursor-pointer"
          >
            <Link href={card.data.calendarUrl || `/meal-planner/calendar?date=${card.data.startDate || card.data.date || tomorrowKey}`}>
              <CalendarIcon className="size-3.5" />
              <span>Xem lịch tháng</span>
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      {card.type === "rescue_purchase_cards" && card.data && (
        <div className={`rounded-2xl border border-emerald-300 bg-white ${compact ? "p-3 space-y-2.5" : "p-4 space-y-3"} shadow-2xs`}>
          <div className="flex items-center justify-between pb-2 border-b border-stone-100">
            <span className="text-xs font-bold text-[#00615f]">
              Gợi ý mua ngay ({card.data.cards?.length || 0} lựa chọn)
            </span>
            {card.data.constraints?.quantity && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                {card.data.constraints.quantity} phần
              </span>
            )}
          </div>

          {(!card.data.cards || card.data.cards.length === 0) && card.data.relaxationSuggestions?.length > 0 && (
            <div className="space-y-1.5">
              {card.data.relaxationSuggestions.map((s: any, idx: number) => (
                <div key={idx} className="text-xs text-stone-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                  {s.message}
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2">
            {(card.data.cards || []).map((c: any) => (
              <div key={c.id} className="p-3 rounded-xl border border-stone-200 bg-[#f9f3f0]/60 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-stone-900">{c.title}</p>
                    <p className="text-[11px] text-[#00615f] font-bold">{c.partnerName}</p>
                    <p className="text-[10px] text-stone-500">{c.pickupAddress}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-black text-[#00615f]">{formatVND(c.totalPayable)}</p>
                    <p className="text-[10px] text-stone-500">
                      {formatVND(c.unitPrice)} × {c.quantityRequested}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-stone-600">
                  <span>
                    Nhận: {c.pickupStartTime} - {c.pickupEndTime}
                    {c.distanceKm != null ? ` • ${c.distanceKm} km` : ""}
                    {c.isVegetarianVerified ? " • Chay xác minh" : ""}
                  </span>
                  <Button asChild size="sm" className="h-7 px-3 rounded-xl bg-[#00615f] text-white text-[11px] font-bold">
                    <Link href={c.checkoutUrl || `/checkout/${c.id}`}>Đặt giữ</Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {card.type === "rescue_checkout_confirm" && card.data && (
        <div className={`rounded-2xl border border-emerald-400 bg-emerald-50/70 ${compact ? "p-3 space-y-2" : "p-4 space-y-3"} shadow-2xs`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-[#00615f]">Xác nhận đặt giữ món</span>
            <span className="text-xs font-black text-[#00615f]">{formatVND(card.data.totalPayable)}</span>
          </div>
          <p className="text-xs font-bold text-stone-900">{card.data.title}</p>
          <p className="text-[11px] text-stone-600">
            {card.data.partnerName} • {card.data.quantity} phần • Khung nhận {card.data.pickupWindow}
          </p>
          {card.data.priceChanged && (
            <p className="text-[11px] text-amber-800 font-semibold">
              Lưu ý: Giá vừa cập nhật từ {formatVND(card.data.oldUnitPrice)} lên {formatVND(card.data.unitPrice)}/phần.
            </p>
          )}
          <Button asChild size="sm" className="w-full rounded-xl bg-[#00615f] text-white text-xs font-bold">
            <Link href={card.data.checkoutUrl}>Tiếp tục tới bước xác nhận đặt hàng</Link>
          </Button>
        </div>
      )}
    </>
  );
}
