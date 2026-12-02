"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, Loader2 } from "lucide-react";
import { ListingCard } from "@/components/common/ListingCard";
import { useGetDiscoveryFeedQuery } from "@/redux/api/discoveryApi";
import { useDeliveryLocation } from "@/context/DeliveryLocationContext";
import { useAuth } from "@/context/AuthContext";
import { getDiscoverySessionKey } from "@/lib/discoveryTracking";

export function TgtgWhyUs() {
  const { user } = useAuth();
  const { location } = useDeliveryLocation();
  const sessionKey = useMemo(() => getDiscoverySessionKey(user?.id), [user?.id]);

  const { data: feedData, isLoading } = useGetDiscoveryFeedQuery({
    surface: "HOME",
    sortBy: "FOR_YOU",
    lat: location.lat,
    lng: location.lng,
    radiusKm: 10,
    limit: 8,
    sessionKey,
  });

  const listings = feedData?.items || [];

  return (
    <section id="listings" className="py-16 sm:py-24 bg-[#f9f3f0] text-[#252d2d] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-14">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100/80 text-emerald-800 text-xs font-bold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>DÀNH CHO BẠN • KỊP GIỜ NHẬN & ĐÃ KIỂM ĐỊNH ATTP</span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#00615f]">
              Món ngon đang chờ giải cứu
            </h2>
            <p className="text-sm text-stone-600 max-w-xl">
              Gợi ý theo mức độ phù hợp, khoảng cách và thời gian kịp đến lấy từ các tiệm bánh, nhà hàng đối tác.
            </p>
          </div>

          {/* Quick CTA */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-white px-5 py-3.5 rounded-2xl border border-stone-200/80 shadow-sm">
            <p className="text-xs sm:text-sm font-bold text-stone-800">
              Tìm theo vị trí gần bạn nhất:
            </p>
            <Link
              href="/search"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#00615f] hover:bg-[#089184] text-white text-xs font-bold transition shrink-0 shadow-sm"
            >
              <span>Xem tất cả</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {/* Listings Grid */}
        {isLoading && !feedData ? (
          <div className="flex items-center justify-center p-12 text-stone-500 gap-2">
            <Loader2 className="size-6 animate-spin text-[#00615f]" />
            <span className="text-sm font-bold">Đang xếp hạng món ăn phù hợp gần bạn...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-7">
            {listings.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                tracking={{
                  requestId: feedData?.requestId,
                  sessionKey,
                  surface: "HOME",
                  variant: feedData?.variant,
                }}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
