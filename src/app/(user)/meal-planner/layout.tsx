import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MealPlannerTabs } from "./MealPlannerTabs";

export default function MealPlannerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f9f3f0] to-[#fef9f6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-16 space-y-6">
        {/* Top Header */}
        <div className="space-y-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-[#00615f] transition"
          >
            <ArrowLeft className="size-3.5" />
            <span>Về trang chủ</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-stone-900 tracking-tight">
                Hôm nay ăn gì<span className="text-[#00615f]">?</span>
              </h1>
              <p className="text-xs sm:text-sm text-stone-600 mt-1.5 max-w-2xl leading-relaxed">
                Khám phá công thức nấu ăn tiết kiệm, sắp xếp lịch ăn theo tháng, chia sẻ kinh nghiệm đi chợ và nhận gợi ý món ngon phù hợp ngân sách.
              </p>
            </div>
          </div>

          {/* Persistent Shared Tab Navigation */}
          <div className="pt-2">
            <MealPlannerTabs />
          </div>
        </div>

        {/* Tab Page Content */}
        <div className="pt-2">{children}</div>
      </div>
    </div>
  );
}
