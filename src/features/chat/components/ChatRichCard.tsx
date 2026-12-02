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
  MapPin,
  Clock,
  Leaf,
  Sunrise,
  Sun,
  Moon,
  Coffee,
  Star,
  ShoppingBag,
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

const FALLBACK_FOOD_IMG =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800";

function MealSlotBadge({ slot }: { slot: string }) {
  const map: Record<string, { label: string; Icon: React.ComponentType<{ className?: string }> }> = {
    breakfast: { label: "Sáng", Icon: Sunrise },
    lunch: { label: "Trưa", Icon: Sun },
    dinner: { label: "Tối", Icon: Moon },
    snack: { label: "Phụ", Icon: Coffee },
  };
  const cfg = map[slot] || { label: slot, Icon: Coffee };
  const Icon = cfg.Icon;
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-600">
      <Icon className="size-3.5 text-[#00615f]" />
      <span>{cfg.label}</span>
    </span>
  );
}

interface DealTileProps {
  id: string;
  title: string;
  imageUrl: string;
  partnerName?: string;
  address?: string;
  discountPrice: number;
  originalPrice?: number;
  discountPercent?: number;
  quantity?: number;
  pickupStartTime?: string;
  pickupEndTime?: string;
  distanceKm?: number | null;
  partnerRating?: number;
  isVegetarianVerified?: boolean;
  isHighEngagement?: boolean;
  checkoutUrl?: string;
  compact?: boolean;
  ctaLabel?: string;
  extraPriceNote?: string;
}

function FoodDealTile({
  id,
  title,
  imageUrl,
  partnerName,
  address,
  discountPrice,
  originalPrice = 0,
  discountPercent = 0,
  quantity,
  pickupStartTime,
  pickupEndTime,
  distanceKm,
  partnerRating,
  isVegetarianVerified,
  checkoutUrl,
  compact = false,
  ctaLabel = "Đặt giữ",
  extraPriceNote,
}: DealTileProps) {
  const detailHref = `/listing/${id}`;
  const orderHref = checkoutUrl || `/checkout/${id}`;
  const storeHref = partnerName
    ? `/search?view=stores&q=${encodeURIComponent(partnerName)}`
    : "/search";

  return (
    <div className="group flex flex-col rounded-xl border border-stone-200 bg-white overflow-hidden hover:border-[#00615f]/45 hover:shadow-md transition-all">
      <Link
        href={detailHref}
        className={`relative block w-full ${compact ? "aspect-[16/9]" : "aspect-[16/10]"} bg-stone-100 overflow-hidden`}
      >
        <img
          src={imageUrl}
          alt={title}
          className="size-full object-cover group-hover:scale-105 transition-transform duration-300"
          onError={(e) => {
            (e.target as HTMLImageElement).src = FALLBACK_FOOD_IMG;
          }}
        />
        <div className="absolute top-2 left-2 flex items-center gap-1.5">
          {discountPercent > 0 && (
            <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[11px] font-bold shadow-xs">
              -{discountPercent}%
            </span>
          )}
          {isVegetarianVerified && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/95 text-[#00615f] text-[10px] font-semibold shadow-xs">
              <Leaf className="size-2.5" />
              <span>Chay</span>
            </span>
          )}
        </div>

        {pickupStartTime && (
          <div className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-900/75 text-white text-[10px] font-medium backdrop-blur-2xs">
            <Clock className="size-2.5" />
            <span>
              {pickupStartTime}
              {pickupEndTime ? ` - ${pickupEndTime}` : ""}
            </span>
          </div>
        )}

        {quantity !== undefined && quantity > 0 && (
          <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-white/95 text-stone-800 text-[10px] font-semibold shadow-xs">
            Còn {quantity} suất
          </div>
        )}
      </Link>

      <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500">
            <Link
              href={storeHref}
              className="font-semibold text-[#00615f] hover:underline truncate"
            >
              {partnerName || "Đối tác FoodSaver"}
            </Link>
            <div className="flex items-center gap-1.5 shrink-0">
              {partnerRating != null && partnerRating > 0 && (
                <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                  <Star className="size-3 fill-amber-500 text-amber-500" />
                  {partnerRating}
                </span>
              )}
              {distanceKm != null && (
                <span className="inline-flex items-center gap-0.5 text-stone-600">
                  <MapPin className="size-3 text-stone-400" />
                  {distanceKm} km
                </span>
              )}
            </div>
          </div>

          <Link href={detailHref}>
            <h4 className="text-xs sm:text-sm font-bold text-stone-900 group-hover:text-[#00615f] line-clamp-2 leading-snug transition-colors">
              {title}
            </h4>
          </Link>

          {address && (
            <p className="text-[11px] text-stone-500 line-clamp-1">{address}</p>
          )}
        </div>

        <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-sm font-extrabold text-[#00615f]">
                {formatVND(discountPrice)}
              </span>
              {originalPrice > discountPrice && (
                <span className="text-[11px] text-stone-400 line-through">
                  {formatVND(originalPrice)}
                </span>
              )}
            </div>
            {extraPriceNote && (
              <p className="text-[10px] text-stone-500">{extraPriceNote}</p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href={detailHref}
              className="px-2.5 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 text-stone-700 text-[11px] font-semibold transition"
            >
              Chi tiết
            </Link>
            <Link
              href={orderHref}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#00615f] hover:bg-[#004e4c] text-white text-[11px] font-semibold transition"
            >
              <ShoppingBag className="size-3" />
              <span>{ctaLabel}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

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
    <div className={`rounded-2xl border border-amber-300/90 bg-white ${compact ? "p-3 space-y-2.5" : "p-4 space-y-3"} shadow-2xs`}>
      <div className="flex items-center justify-between pb-2 border-b border-stone-100">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
          <AlertTriangle className="size-4 text-amber-600" />
          <span>Trùng lịch ăn ({conflicts.length > 0 ? `${conflicts.length} bữa` : data?.formattedDate || data?.date})</span>
        </span>
        <span className="text-[11px] text-stone-500">
          Chọn giữ cũ hoặc thay mới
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
                className="p-2.5 rounded-xl bg-stone-50 border border-stone-200/80 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-stone-800">{c.date}</span>
                    <MealSlotBadge slot={c.slot} />
                  </div>
                  <div className="inline-flex rounded-lg border border-stone-200 overflow-hidden text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleResolution(cellKey, "KEEP")}
                      className={`px-2.5 py-1 cursor-pointer transition ${
                        choice === "KEEP"
                          ? "bg-stone-800 text-white"
                          : "bg-white text-stone-600 hover:bg-stone-100"
                      }`}
                    >
                      Giữ cũ
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleResolution(cellKey, "REPLACE")}
                      className={`px-2.5 py-1 cursor-pointer transition ${
                        choice === "REPLACE"
                          ? "bg-[#00615f] text-white"
                          : "bg-white text-stone-600 hover:bg-stone-100"
                      }`}
                    >
                      Thay mới
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                  <div className={`p-2 rounded-lg border ${choice === "KEEP" ? "border-stone-400 bg-white" : "border-stone-200 bg-white/50 opacity-75"}`}>
                    <span className="text-[10px] font-medium text-stone-500 block">Đang có trong lịch</span>
                    <span className="font-semibold text-stone-900">{c.existingMeal}</span>
                    {c.existingCost !== undefined && (
                      <span className="text-stone-500 ml-1">({formatVND(c.existingCost)})</span>
                    )}
                  </div>
                  <div className={`p-2 rounded-lg border ${choice === "REPLACE" ? "border-[#00615f] bg-[#00615f]/5" : "border-stone-200 bg-white/50 opacity-75"}`}>
                    <span className="text-[10px] font-medium text-[#00615f] block">Đề xuất mới</span>
                    <span className="font-semibold text-stone-900">{c.proposedMeal}</span>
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
              <div key={slot} className="p-2.5 rounded-xl bg-stone-50 border border-stone-200">
                <MealSlotBadge slot={slot} />
                <p className="text-xs font-bold text-stone-900 mt-1 truncate">{data.existing[slot].meal}</p>
                <p className="text-[11px] text-[#00615f] font-semibold">{formatVND(data.existing[slot].cost)}</p>
              </div>
            ) : null
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        {conflicts.length > 0 && (
          <Button
            size="sm"
            variant="default"
            onClick={() => applyWithResolutions("CUSTOM")}
            className="rounded-xl bg-[#00615f] hover:bg-[#004e4c] text-white text-xs font-semibold gap-1 cursor-pointer"
          >
            <CheckCircle2 className="size-3.5" />
            <span>Xác nhận áp dụng</span>
          </Button>
        )}
        <Button
          size="sm"
          variant={conflicts.length > 0 ? "outline" : "default"}
          onClick={() => applyWithResolutions("REPLACE_ALL")}
          className="rounded-xl text-xs font-semibold cursor-pointer"
        >
          Thay thế toàn bộ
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

function SchedulePreviewCard({
  data,
  compact,
  tomorrowKey,
  onSendPrompt,
}: {
  data: any;
  compact: boolean;
  tomorrowKey: string;
  onSendPrompt: (prompt: string, action?: Record<string, any>) => void;
}) {
  const daysList: any[] = Array.isArray(data?.schedule) ? data.schedule : [];
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const activeDay = daysList[selectedDayIdx] || daysList[0];
  const daySlots = activeDay?.slots || {};
  const slotItems = (["breakfast", "lunch", "dinner", "snack"] as const)
    .map((s) => (daySlots[s] ? { key: s, ...daySlots[s] } : null))
    .filter(Boolean);

  const dynamicTitle =
    data.title ||
    (data.days ? `Thực đơn ${data.days} ngày đề xuất` : "Thực đơn đề xuất");
  const dynamicBadge =
    data.budgetBadge ||
    (data.actualTotalCost
      ? `~${formatVND(data.actualTotalCost)} / ${data.periodLabel || (data.days > 1 ? `${data.days} ngày` : "ngày")}`
      : data.dailyCost || data.dailyBudget
        ? `~${formatVND(data.dailyCost || data.dailyBudget)}/${data.periodLabel || "ngày"}`
        : null);

  return (
    <div className={`rounded-2xl border border-stone-200 bg-white ${compact ? "p-3 space-y-2.5" : "p-4 space-y-3"} shadow-2xs`}>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-100">
        <span className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
          <CalendarIcon className="size-4 text-[#00615f]" />
          <span>{dynamicTitle}</span>
        </span>
        {dynamicBadge && (
          <span className="text-xs font-bold text-[#00615f] bg-[#f9f3f0] px-2.5 py-0.5 rounded-lg border border-stone-200">
            {dynamicBadge}
          </span>
        )}
      </div>

      {data.budgetSummary && (
        <p className="text-[11px] text-stone-600">{data.budgetSummary}</p>
      )}

      {daysList.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
          {daysList.map((d, idx) => {
            const isSelected = idx === selectedDayIdx;
            return (
              <button
                key={d.date || idx}
                type="button"
                onClick={() => setSelectedDayIdx(idx)}
                className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                  isSelected
                    ? "bg-[#00615f] border-[#00615f] text-white"
                    : "bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100"
                }`}
              >
                Ngày {d.day || idx + 1}
                {d.dayTotalCost > 0 ? ` · ${formatVND(d.dayTotalCost)}` : ""}
              </button>
            );
          })}
        </div>
      )}

      {slotItems.length > 0 && (
        <div className="space-y-2">
          {slotItems.map((slot: any) => {
            const dishName = slot.name || slot.meal;
            const dishThumb = getDishImage(dishName, slot.image);
            const ingredientsText =
              Array.isArray(slot.ingredients) && slot.ingredients.length > 0
                ? slot.ingredients.slice(0, 3).join(", ")
                : null;
            return (
              <div
                key={slot.key}
                className="p-2.5 rounded-xl bg-[#f9f3f0]/60 border border-stone-200/80 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={dishThumb}
                    alt={dishName}
                    className="size-11 rounded-lg object-cover border border-stone-200 shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = FALLBACK_FOOD_IMG;
                    }}
                  />
                  <div className="min-w-0 space-y-0.5">
                    <MealSlotBadge slot={slot.key} />
                    <p className="font-bold text-stone-900 truncate">{dishName}</p>
                    {ingredientsText && (
                      <p className="text-[10px] text-stone-500 truncate">{ingredientsText}</p>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  {slot.cost > 0 && (
                    <p className="text-xs font-bold text-[#00615f]">
                      {formatVND(slot.cost)}
                    </p>
                  )}
                  {slot.calories > 0 && (
                    <p className="text-[10px] text-stone-500">{slot.calories} kcal</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        <Button
          size="sm"
          onClick={() =>
            onSendPrompt("Áp dụng", {
              type: "apply_meal_plan",
              proposalId: data.proposalId,
              version: data.version || 1,
            })
          }
          className="rounded-xl bg-[#00615f] hover:bg-[#004e4c] text-white text-xs font-semibold gap-1.5 cursor-pointer"
        >
          <CheckCircle2 className="size-3.5" />
          <span>Lưu vào lịch ăn</span>
        </Button>

        <Button
          size="sm"
          variant="outline"
          onClick={() => onSendPrompt("Không, đổi món khác")}
          className="rounded-xl text-xs font-semibold cursor-pointer"
        >
          <X className="size-3.5 text-stone-500" />
          <span>Đổi món khác</span>
        </Button>

        <Button
          size="sm"
          variant="outline"
          onClick={() => onSendPrompt("Xem danh sách nguyên liệu đi chợ")}
          className="rounded-xl text-xs font-semibold cursor-pointer"
        >
          <ShoppingCart className="size-3.5 text-[#00615f]" />
          <span>Danh sách đi chợ</span>
        </Button>

        <Button
          asChild
          size="sm"
          variant="ghost"
          className="rounded-xl text-xs text-stone-600 hover:text-stone-900 cursor-pointer"
        >
          <Link href={data.calendarUrl || `/meal-planner/calendar?date=${data.startDate || data.date || tomorrowKey}`}>
            <CalendarIcon className="size-3.5" />
            <span>Xem lịch tháng</span>
          </Link>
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

  // 1. Auth Required
  if (card.type === "auth_required") {
    return (
      <div className={`rounded-2xl border border-stone-200 bg-white ${compact ? "p-3 space-y-2.5" : "p-4 space-y-3"} shadow-2xs`}>
        <div className="flex items-center gap-2.5 pb-2 border-b border-stone-100">
          <div className="size-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
            <AlertTriangle className="size-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-stone-900">
              Đăng nhập để lưu Lịch ăn
            </h4>
            <p className="text-[11px] text-stone-500">
              Tính năng lưu thực đơn và đồng bộ danh sách đi chợ dành cho thành viên
            </p>
          </div>
        </div>

        <p className="text-xs text-stone-700 leading-relaxed">
          {card.data?.message ||
            "Vui lòng đăng nhập tài khoản FoodSaver để lưu thực đơn vào Lịch ăn cá nhân và theo dõi chi tiêu hàng tháng."}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            asChild
            size="sm"
            className="bg-[#00615f] hover:bg-[#004e4c] text-white text-xs font-semibold rounded-xl cursor-pointer gap-1.5"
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
            className="text-xs font-semibold text-stone-700 rounded-xl cursor-pointer"
          >
            <Link href="/register">Tạo tài khoản</Link>
          </Button>
        </div>
      </div>
    );
  }

  // 2. Calendar Conflict Detected
  if (card.type === "calendar_conflict" && card.data) {
    return <CalendarConflictCard data={card.data} compact={compact} onSendPrompt={onSendPrompt} />;
  }

  // 3. Calendar Applied Success
  if (card.type === "calendar_applied" && card.data) {
    return (
      <div className={`rounded-2xl border border-stone-200 bg-white ${compact ? "p-3 space-y-2.5" : "p-4 space-y-3"} shadow-2xs`}>
        <div className="flex items-center justify-between pb-2 border-b border-stone-100">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00615f]">
            <CheckCircle2 className="size-4 text-[#00615f]" />
            <span>Đã lưu vào Lịch ăn</span>
          </span>
          <span className="text-[11px] font-medium text-stone-500">
            {card.data.formattedDate || card.data.date}
          </span>
        </div>

        <div className="space-y-2">
          {card.data.slots?.map((slot: any, sIdx: number) => {
            const slotImg = getDishImage(slot.meal || slot.name, slot.image);
            return (
              <div
                key={sIdx}
                className="p-2.5 rounded-xl bg-[#f9f3f0]/60 border border-stone-200/70 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={slotImg}
                    alt={slot.meal || slot.name}
                    className="size-10 rounded-lg object-cover border border-stone-200/80 shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = FALLBACK_FOOD_IMG;
                    }}
                  />
                  <div className="min-w-0">
                    <MealSlotBadge slot={slot.slot} />
                    <p className="font-semibold text-stone-900 truncate">{slot.meal || slot.name}</p>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <p className="text-xs font-bold text-[#00615f]">{formatVND(slot.cost)}</p>
                  <p className="text-[10px] text-stone-500">{slot.calories} kcal</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button
            asChild
            size="sm"
            className="flex-1 rounded-xl bg-[#00615f] hover:bg-[#004e4c] text-white text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <Link href={`/meal-planner/calendar?date=${card.data.date || tomorrowKey}`}>
              <CalendarIcon className="size-3.5" />
              <span>Xem Lịch ăn tháng</span>
            </Link>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onSendPrompt("Tạo danh sách đi chợ cho ngày mai")}
            className="rounded-xl text-xs font-semibold cursor-pointer"
          >
            Danh sách đi chợ
          </Button>
        </div>
      </div>
    );
  }

  // 4. Feasibility Negotiation
  if (card.type === "feasibility_negotiation" && card.data) {
    return (
      <div className={`rounded-2xl border border-stone-200 bg-white ${compact ? "p-3 space-y-2.5" : "p-4 space-y-3"} shadow-2xs`}>
        <div className="flex items-center justify-between pb-2 border-b border-stone-100">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
            <AlertTriangle className="size-4 text-amber-600" />
            <span>Điều chỉnh ngân sách khả thi</span>
          </span>
          <span className="text-[11px] font-medium text-stone-500">
            Khả thi: {card.data.score}/1.0
          </span>
        </div>

        <div className={`grid ${compact ? "grid-cols-1" : "grid-cols-2"} gap-2.5 text-xs`}>
          <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
            <p className="text-[11px] text-stone-500">Phương án 1 (Rút gọn số ngày)</p>
            <p className="text-xs font-bold text-stone-900">
              Ăn đủ chất trong {card.data.realisticDays} ngày
            </p>
            <Button
              size="xs"
              onClick={() =>
                onSendPrompt(
                  `Lên thực đơn ăn đủ chất trong ${card.data.realisticDays} ngày với ${formatVND(
                    card.data.requestedBudget
                  )}`
                )
              }
              className="w-full rounded-lg bg-[#00615f] hover:bg-[#004e4c] text-white text-[11px] font-semibold h-7 cursor-pointer"
            >
              Chọn phương án này
            </Button>
          </div>

          <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
            <p className="text-[11px] text-stone-500">Phương án 2 (Đủ 30 ngày)</p>
            <p className="text-xs font-bold text-[#00615f]">
              Ngân sách tối thiểu {formatVND(card.data.recommendedMinTotal)}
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
              className="w-full rounded-lg text-[11px] font-semibold h-7 cursor-pointer"
            >
              Chọn phương án này
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // 5. Marketplace Products / Deals List (Real FoodSaver Cards)
  if (card.type === "deals_list" && Array.isArray(card.data) && card.data.length > 0) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-3.5 space-y-3 shadow-2xs">
        <div className="flex items-center justify-between pb-2 border-b border-stone-100">
          <span className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
            <Store className="size-3.5 text-[#00615f]" />
            <span>Món ăn đang mở bán trên FoodSaver</span>
          </span>
          <Link
            href="/search"
            className="text-[11px] font-semibold text-[#00615f] hover:underline"
          >
            Xem tất cả ({card.data.length})
          </Link>
        </div>

        <div className={`grid ${compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"} gap-3`}>
          {card.data.map((deal: any) => {
            const thumb =
              Array.isArray(deal.images) && deal.images[0]
                ? deal.images[0]
                : getDishImage(deal.title);
            return (
              <FoodDealTile
                key={deal.id}
                id={deal.id}
                title={deal.title}
                imageUrl={thumb}
                partnerName={deal.partnerName}
                address={deal.address || deal.pickupAddress}
                discountPrice={deal.discountPrice}
                originalPrice={deal.originalPrice}
                discountPercent={deal.discountPercent}
                quantity={deal.quantity}
                pickupStartTime={deal.pickupStartTime}
                pickupEndTime={deal.pickupEndTime}
                distanceKm={deal.distanceKm}
                partnerRating={deal.partnerRating}
                isVegetarianVerified={deal.isVegetarianVerified}
                checkoutUrl={deal.checkoutUrl}
                compact={compact}
              />
            );
          })}
        </div>
      </div>
    );
  }

  // 5b. Featured Stores on Marketplace
  if (card.type === "featured_stores" && Array.isArray(card.data?.stores)) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-3.5 space-y-3 shadow-2xs">
        <div className="flex items-center justify-between pb-2 border-b border-stone-100">
          <span className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
            <Store className="size-3.5 text-[#00615f]" />
            <span>
              Đối tác nổi bật{card.data.searchedArea ? ` gần ${card.data.searchedArea}` : ""}
            </span>
          </span>
          <span className="text-[11px] font-medium text-stone-500">
            {card.data.stores.length} cửa hàng
          </span>
        </div>

        <div className="space-y-3">
          {card.data.stores.map((store: any) => {
            const leadImg =
              store.featuredListings?.[0]?.images?.[0] ||
              getDishImage(store.featuredListings?.[0]?.title || store.businessName);
            return (
              <div
                key={store.partnerId}
                className="p-3 rounded-xl bg-[#f9f3f0]/60 border border-stone-200/80 space-y-2.5 text-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={leadImg}
                      alt={store.businessName}
                      className="size-12 rounded-xl object-cover border border-stone-200 shrink-0"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = FALLBACK_FOOD_IMG;
                      }}
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-stone-900 truncate">{store.businessName}</p>
                      <p className="text-[11px] text-stone-500 truncate mt-0.5">
                        {store.ratingAvg > 0 ? `${store.ratingAvg} sao (${store.totalReviews}) · ` : ""}
                        {store.distanceKm != null ? `${store.distanceKm} km · ` : ""}
                        {store.address}
                      </p>
                    </div>
                  </div>
                  <Button
                    asChild
                    size="xs"
                    variant="outline"
                    className="rounded-lg text-[11px] font-semibold h-7 px-2.5 shrink-0 bg-white cursor-pointer"
                  >
                    <Link href={store.searchUrl || `/search?view=stores&q=${encodeURIComponent(store.businessName)}`}>
                      Xem quán
                    </Link>
                  </Button>
                </div>

                {Array.isArray(store.featuredListings) && store.featuredListings.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {store.featuredListings.map((item: any) => {
                      const itemThumb =
                        Array.isArray(item.images) && item.images[0]
                          ? item.images[0]
                          : getDishImage(item.title);
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-stone-200/80"
                        >
                          <Link
                            href={`/listing/${item.id}`}
                            className="flex items-center gap-2 min-w-0 flex-1 group"
                          >
                            <img
                              src={itemThumb}
                              alt={item.title}
                              className="size-9 rounded-md object-cover border border-stone-100 shrink-0"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = FALLBACK_FOOD_IMG;
                              }}
                            />
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold text-stone-800 group-hover:text-[#00615f] truncate">
                                {item.title}
                              </p>
                              <p className="text-[11px] font-bold text-[#00615f]">
                                {formatVND(item.discountPrice)}
                              </p>
                            </div>
                          </Link>
                          <Link
                            href={item.checkoutUrl || `/checkout/${item.id}`}
                            className="text-[11px] font-semibold text-white bg-[#00615f] hover:bg-[#004e4c] px-2.5 py-1 rounded-md shrink-0 transition"
                          >
                            Đặt
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 6. Schedule Preview
  if (card.type === "schedule_preview" && card.data) {
    return (
      <SchedulePreviewCard
        data={card.data}
        compact={compact}
        tomorrowKey={tomorrowKey}
        onSendPrompt={onSendPrompt}
      />
    );
  }

  return (
    <>
      {card.type === "rescue_purchase_cards" && card.data && (
        <div className={`rounded-2xl border border-stone-200 bg-white ${compact ? "p-3 space-y-2.5" : "p-3.5 space-y-3"} shadow-2xs`}>
          <div className="flex items-center justify-between pb-2 border-b border-stone-100">
            <span className="text-xs font-bold text-stone-900">
              Suất ăn phù hợp ({card.data.cards?.length || 0} lựa chọn)
            </span>
            {card.data.constraints?.quantity && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-stone-100 text-stone-700">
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

          <div className={`grid ${compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"} gap-3`}>
            {(card.data.cards || []).map((c: any) => {
              const thumb =
                Array.isArray(c.images) && c.images[0]
                  ? c.images[0]
                  : getDishImage(c.title);
              return (
                <FoodDealTile
                  key={c.id}
                  id={c.id}
                  title={c.title}
                  imageUrl={thumb}
                  partnerName={c.partnerName}
                  address={c.pickupAddress}
                  discountPrice={c.totalPayable || c.unitPrice}
                  originalPrice={c.originalPrice || 0}
                  pickupStartTime={c.pickupStartTime}
                  pickupEndTime={c.pickupEndTime}
                  distanceKm={c.distanceKm}
                  isVegetarianVerified={c.isVegetarianVerified}
                  checkoutUrl={c.checkoutUrl}
                  compact={compact}
                  extraPriceNote={
                    c.quantityRequested > 1
                      ? `${formatVND(c.unitPrice)} × ${c.quantityRequested}`
                      : undefined
                  }
                />
              );
            })}
          </div>
        </div>
      )}

      {card.type === "rescue_checkout_confirm" && card.data && (
        <div className={`rounded-2xl border border-[#00615f]/40 bg-white ${compact ? "p-3 space-y-2" : "p-4 space-y-3"} shadow-2xs`}>
          <div className="flex items-center justify-between pb-2 border-b border-stone-100">
            <span className="text-xs font-bold text-stone-900">Xác nhận đặt giữ món</span>
            <span className="text-sm font-extrabold text-[#00615f]">{formatVND(card.data.totalPayable)}</span>
          </div>
          <div>
            <p className="text-sm font-bold text-stone-900">{card.data.title}</p>
            <p className="text-xs text-stone-600 mt-0.5">
              {card.data.partnerName} · {card.data.quantity} phần · Nhận {card.data.pickupWindow}
            </p>
          </div>
          {card.data.priceChanged && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
              Giá vừa cập nhật từ {formatVND(card.data.oldUnitPrice)} lên {formatVND(card.data.unitPrice)}/phần.
            </p>
          )}
          <Button asChild size="sm" className="w-full rounded-xl bg-[#00615f] hover:bg-[#004e4c] text-white text-xs font-semibold">
            <Link href={card.data.checkoutUrl}>Tiếp tục xác nhận đặt hàng</Link>
          </Button>
        </div>
      )}
    </>
  );
}
