"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  UtensilsCrossed,
  Calendar as CalendarIcon,
  ChefHat,
  ChevronRight,
  ArrowRight,
  SlidersHorizontal,
  Eye,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DeliveryHeaderPill } from "@/components/location/DeliveryHeaderPill";
import { SimpleUserSelect } from "@/components/user-component/common/UserSelect";
import {
  useGetMonthMealPlansQuery,
  useUpsertChatMemoryMutation,
  useDeleteChatMemoryMutation,
} from "@/redux/api/mealPlannerApi";
import { useChat } from "../ChatContext";
import { formatVND, getDishImage } from "../lib/chatUtils";
import { ChatSessionList } from "./ChatSessionList";
import { ChatConversation } from "./ChatConversation";
import { ChatComposer } from "./ChatComposer";

export function ChatWorkspace() {
  const {
    isTyping,
    createNewSession,
    resetCurrentChat,
    sendMessage,
    isMemoryModalOpen,
    setIsMemoryModalOpen,
    userFacts,
    refetchMemory,
    sessionId,
  } = useChat();

  const [upsertMemory, { isLoading: isSavingMemory }] = useUpsertChatMemoryMutation();
  const [deleteMemory] = useDeleteChatMemoryMutation();
  const [memKey, setMemKey] = useState("vegetarian_schedule");
  const [memValue, setMemValue] = useState("");

  const handleSaveMemoryFact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memValue.trim()) return;
    try {
      await upsertMemory({
        key: memKey,
        value: memValue.trim(),
        sessionId: sessionId || undefined,
      }).unwrap();
      setMemValue("");
      refetchMemory();
      toast.success("Đã cập nhật bộ nhớ cá nhân!");
    } catch {
      toast.error("Không thể cập nhật bộ nhớ lúc này");
    }
  };

  const handleDeleteMemoryFact = async (key: string) => {
    try {
      await deleteMemory({ key, sessionId: sessionId || undefined }).unwrap();
      refetchMemory();
      toast.success("Đã xóa thông tin khỏi bộ nhớ AI");
    } catch {
      toast.error("Không thể xóa thông tin này");
    }
  };

  // AI Meal Planner Calendar Query for Interactive Widget
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const { data: monthMealPlansRes } = useGetMonthMealPlansQuery({
    year: currentYear,
    month: currentMonth + 1,
  });

  const monthPlans = useMemo(() => monthMealPlansRes?.data || {}, [monthMealPlansRes?.data]);

  const pad2 = (n: number) => String(n).padStart(2, "0");
  const formatDateKey = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

  const tomorrowDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d;
  }, []);

  const tomorrowKey = formatDateKey(tomorrowDate);
  const [todayKey] = useState(() => formatDateKey(new Date()));

  const featuredDateInfo = useMemo(() => {
    if (monthPlans[tomorrowKey] && Object.keys(monthPlans[tomorrowKey]).length > 0) {
      return {
        dateKey: tomorrowKey,
        label: "Ngày mai",
        displayDate: `${pad2(tomorrowDate.getDate())}/${pad2(tomorrowDate.getMonth() + 1)}`,
        plan: monthPlans[tomorrowKey],
      };
    }
    if (monthPlans[todayKey] && Object.keys(monthPlans[todayKey]).length > 0) {
      const today = new Date();
      return {
        dateKey: todayKey,
        label: "Hôm nay",
        displayDate: `${pad2(today.getDate())}/${pad2(today.getMonth() + 1)}`,
        plan: monthPlans[todayKey],
      };
    }
    const sortedDates = Object.keys(monthPlans).sort();
    const nextDate = sortedDates.find((d) => d >= todayKey && Object.keys(monthPlans[d]).length > 0);
    if (nextDate) {
      const [y, m, d] = nextDate.split("-");
      return {
        dateKey: nextDate,
        label: `Ngày ${d}/${m}`,
        displayDate: `${d}/${m}`,
        plan: monthPlans[nextDate],
      };
    }
    if (sortedDates.length > 0) {
      const lastDate = sortedDates[sortedDates.length - 1];
      const [y, m, d] = lastDate.split("-");
      return {
        dateKey: lastDate,
        label: `Ngày ${d}/${m}`,
        displayDate: `${d}/${m}`,
        plan: monthPlans[lastDate],
      };
    }
    return {
      dateKey: tomorrowKey,
      label: "Ngày mai",
      displayDate: `${pad2(tomorrowDate.getDate())}/${pad2(tomorrowDate.getMonth() + 1)}`,
      plan: null,
    };
  }, [monthPlans, tomorrowKey, todayKey, tomorrowDate]);

  const featuredSlots = useMemo(() => {
    if (!featuredDateInfo.plan) return [];
    const list: Array<{
      slotKey: "breakfast" | "lunch" | "dinner" | "snack";
      label: string;
      data: any;
    }> = [];

    if (featuredDateInfo.plan.breakfast) {
      list.push({ slotKey: "breakfast", label: "Sáng", data: featuredDateInfo.plan.breakfast });
    }
    if (featuredDateInfo.plan.lunch) {
      list.push({ slotKey: "lunch", label: "Trưa", data: featuredDateInfo.plan.lunch });
    }
    if (featuredDateInfo.plan.dinner) {
      list.push({ slotKey: "dinner", label: "Tối", data: featuredDateInfo.plan.dinner });
    }
    if (featuredDateInfo.plan.snack) {
      list.push({ slotKey: "snack", label: "Phụ", data: featuredDateInfo.plan.snack });
    }
    return list;
  }, [featuredDateInfo]);

  const dayTotalCost = useMemo(() => {
    return featuredSlots.reduce((sum, item) => sum + (item.data?.cost || 0), 0);
  }, [featuredSlots]);

  const dayTotalCalories = useMemo(() => {
    return featuredSlots.reduce((sum, item) => sum + (item.data?.calories || 0), 0);
  }, [featuredSlots]);

  return (
    <div className="space-y-4">
      {/* ══════ MAIN GRID: 4 COLS INTERACTIVE SIDEBAR + 8 COLS CHAT ══════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Chat Sessions History + AI Meal Plan Interactive Widget + Memory */}
        <div className="lg:col-span-4 space-y-4">
          {/* SECTION 1: LỊCH SỬ TRÒ CHUYỆN (SESSIONS MANAGER) */}
          <ChatSessionList />

          {/* SECTION 2: WIDGET KẾ HOẠCH BỮA ĂN GẦN NHẤT */}
          <div className="rounded-2xl bg-white border border-stone-200 shadow-2xs p-4 space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-stone-100">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-800">
                <CalendarIcon className="size-3.5 text-[#00615f]" />
                <span>Thực đơn theo lịch</span>
              </div>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#f9f3f0] text-stone-700 border border-stone-200/80">
                {featuredDateInfo.label} · {featuredDateInfo.displayDate}
              </span>
            </div>

            {featuredSlots.length > 0 ? (
              <div className="space-y-2.5">
                {/* Daily Total Summary Strip */}
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#f9f3f0]/70 border border-stone-200/70 text-xs">
                  <span className="font-medium text-stone-600">Dự kiến trong ngày</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#00615f]">{formatVND(dayTotalCost)}</span>
                    <span className="text-[11px] text-stone-500">({dayTotalCalories} kcal)</span>
                  </div>
                </div>

                {/* Slots with authentic food images */}
                <div className="space-y-1.5">
                  {featuredSlots.map((item) => {
                    const dish = item.data;
                    const imgSrc = getDishImage(dish.meal, dish.image);
                    return (
                      <Link
                        key={item.slotKey}
                        href={`/meal-planner/calendar?date=${featuredDateInfo.dateKey}`}
                        className="group flex items-center gap-2.5 p-2 rounded-xl bg-stone-50/70 hover:bg-[#f9f3f0] border border-stone-200/70 hover:border-[#00615f]/35 transition-colors cursor-pointer"
                        title="Mở xem trên Lịch ăn tháng"
                      >
                        <div className="relative shrink-0 size-11 rounded-lg overflow-hidden bg-stone-200 border border-stone-200/80">
                          <img
                            src={imgSrc}
                            alt={dish.meal}
                            className="size-full object-cover group-hover:scale-105 transition-transform duration-300"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800";
                            }}
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-stone-500">
                            {item.label}
                          </span>
                          <p className="text-xs font-bold text-stone-900 group-hover:text-[#00615f] truncate transition-colors">
                            {dish.meal}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[11px] font-bold text-[#00615f]">
                              {formatVND(dish.cost)}
                            </span>
                            <span className="text-[10px] text-stone-400">·</span>
                            <span className="text-[10px] text-stone-500">
                              {dish.calories} kcal
                            </span>
                          </div>
                        </div>

                        <ChevronRight className="size-4 text-stone-400 group-hover:text-[#00615f] transition-colors shrink-0" />
                      </Link>
                    );
                  })}
                </div>

                {/* Direct Action Link */}
                <Link
                  href={`/meal-planner/calendar?date=${featuredDateInfo.dateKey}`}
                  className="w-full py-2 px-3 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-[#00615f] text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CalendarIcon className="size-3.5 text-[#00615f]" />
                  <span>Xem chi tiết Lịch ăn tháng</span>
                  <ArrowRight className="size-3 text-[#00615f]" />
                </Link>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-stone-200 p-4 text-center space-y-2.5 bg-stone-50/50">
                <div className="size-9 rounded-full bg-white border border-stone-200 text-[#00615f] flex items-center justify-center mx-auto">
                  <ChefHat className="size-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-stone-800">Chưa có thực đơn ngày mai</p>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    Lên nhanh thực đơn tiết kiệm và đồng bộ vào lịch tháng:
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => sendMessage("Tạo thực đơn ăn chay ngày mai cho mình nhé")}
                  disabled={isTyping}
                  className="w-full rounded-xl bg-[#00615f] hover:bg-[#004e4c] text-white text-xs font-semibold gap-1.5 cursor-pointer"
                >
                  <ChefHat className="size-3.5" />
                  <span>Lên thực đơn ngày mai</span>
                </Button>
              </div>
            )}
          </div>

          {/* SECTION 3: SỞ THÍCH & HỒ SƠ CÁ NHÂN */}
          <div className="rounded-2xl bg-white border border-stone-200 shadow-2xs p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-800">
                <SlidersHorizontal className="size-3.5 text-[#00615f]" />
                <span>Tùy chọn ăn uống</span>
              </div>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#f9f3f0] text-stone-700 border border-stone-200/80">
                {userFacts.length} mục đã lưu
              </span>
            </div>

            <p className="text-[11px] text-stone-500 leading-relaxed">
              Khẩu vị, chế độ ăn kiêng, dị ứng và ngân sách được ghi nhớ để gợi ý món sát nhu cầu hơn.
            </p>

            <button
              type="button"
              onClick={() => setIsMemoryModalOpen(true)}
              className="w-full py-2 px-3 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Eye className="size-3.5 text-stone-500" />
              <span>Quản lý tùy chọn đã lưu</span>
            </button>
          </div>
        </div>

        {/* Right Column: Interactive Chat Stream Feed */}
        <div className="lg:col-span-8 flex flex-col h-[700px] rounded-2xl bg-white border border-stone-200 shadow-2xs overflow-hidden relative">
          {/* Chat Header */}
          <div className="px-5 py-3.5 border-b border-stone-200/80 flex flex-wrap items-center justify-between gap-2 bg-white">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-[#00615f] text-white flex items-center justify-center">
                <UtensilsCrossed className="size-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-stone-900">
                  Trợ lý Dinh dưỡng &amp; Chi tiêu FoodSaver
                </h2>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Đề xuất món đang mở bán · Công thức tiết kiệm · Kế hoạch bữa ăn
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <DeliveryHeaderPill />
              <button
                type="button"
                onClick={createNewSession}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-medium transition cursor-pointer"
                title="Mở cuộc trò chuyện mới"
              >
                <Plus className="size-3.5" />
                <span className="hidden sm:inline">Chat mới</span>
              </button>
              <button
                type="button"
                onClick={resetCurrentChat}
                className="p-2 rounded-lg hover:bg-stone-100 text-stone-500 hover:text-stone-800 transition cursor-pointer"
                title="Làm mới cuộc hội thoại"
              >
                <RotateCcw className="size-4" />
              </button>
            </div>
          </div>

          {/* Messages Feed */}
          <ChatConversation />

          {/* Chat Composer */}
          <ChatComposer />
        </div>
      </div>

      {/* ══════ MODAL: USER PREFERENCES TRANSPARENCY ══════ */}
      {isMemoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-2xs">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-stone-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-lg bg-[#f9f3f0] text-[#00615f] flex items-center justify-center">
                  <SlidersHorizontal className="size-4" />
                </div>
                <h3 className="text-sm font-bold text-stone-900">Tùy chọn &amp; Thói quen đã lưu</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsMemoryModalOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <p className="text-xs text-stone-500">
              Các thông tin về khẩu vị, dị ứng, lịch ăn chay và ngân sách bạn đã chia sẻ sẽ được ưu tiên khi gợi ý món.
            </p>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {userFacts.length === 0 ? (
                <div className="p-6 text-center text-xs text-stone-400 bg-stone-50 rounded-xl border border-dashed border-stone-200">
                  Chưa có thông tin cá nhân nào được lưu.
                </div>
              ) : (
                userFacts.map((fact: any) => (
                  <div
                    key={fact.key}
                    className="p-3 rounded-xl bg-stone-50 border border-stone-200/80 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="font-bold text-stone-800">{fact.label || fact.key}</p>
                        {fact.category && (
                          <span className="text-[10px] font-semibold text-stone-500 bg-white border border-stone-200 px-1.5 py-0.5 rounded">
                            {fact.category}
                          </span>
                        )}
                      </div>
                      <p className="text-stone-600 mt-0.5 break-words">
                        &quot;{Array.isArray(fact.value) ? fact.value.join(", ") : fact.value}&quot;
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteMemoryFact(fact.key)}
                      title="Xóa thông tin này"
                      className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSaveMemoryFact} className="pt-2 border-t border-stone-100 space-y-2">
              <p className="text-[11px] font-bold text-stone-700">Thêm hoặc cập nhật nhanh:</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <SimpleUserSelect
                  value={memKey}
                  onChange={setMemKey}
                  variant="compact"
                  className="sm:w-48"
                  options={[
                    { value: "vegetarian_schedule", label: "Lịch ăn chay định kỳ" },
                    { value: "dietary_goal", label: "Mục tiêu ăn uống" },
                    { value: "monthly_income", label: "Thu nhập cá nhân" },
                    { value: "daily_budget_target", label: "Ngân sách mỗi ngày" },
                    { value: "monthly_food_budget", label: "Ngân sách ăn uống tháng" },
                    { value: "financial_goal", label: "Mục tiêu tài chính" },
                    { value: "allergies", label: "Dị ứng / kiêng kỵ" },
                    { value: "disliked_foods", label: "Món không thích" },
                    { value: "taste_preference", label: "Khẩu vị" },
                    { value: "health_goal", label: "Sức khỏe / thể trạng" },
                    { value: "household_size", label: "Số người ăn" },
                    { value: "cooking_habit", label: "Thói quen nấu nướng" },
                    { value: "preferred_area", label: "Khu vực ưu tiên" },
                  ]}
                />
                <input
                  type="text"
                  value={memValue}
                  onChange={(e) => setMemValue(e.target.value)}
                  placeholder="VD: Ăn chay ngày rằm hằng tháng"
                  className="flex-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-800 focus:outline-none focus:border-[#00615f]"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSavingMemory || !memValue.trim()}
                  className="rounded-xl bg-[#00615f] hover:bg-[#004e4c] text-white px-3 cursor-pointer"
                >
                  Lưu
                </Button>
              </div>
            </form>

            <div className="pt-2 border-t border-stone-100 flex items-center justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsMemoryModalOpen(false)}
                className="rounded-xl px-4 cursor-pointer"
              >
                Đóng
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
