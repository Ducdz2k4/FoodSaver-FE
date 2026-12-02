"use client";

import React from "react";
import Link from "next/link";
import { MapPin, ShoppingBag, Sparkles, Leaf } from "lucide-react";
import { ListingDTO } from "@/types/contract";
import { ExpiryCountdown } from "./ExpiryCountdown";
import { FoodSafetyBadge } from "./FoodSafetyBadge";
import { trackListingClick, useListingImpressionObserver } from "@/lib/discoveryTracking";

export interface ListingCardTrackingProps {
  requestId?: string;
  sessionKey?: string;
  surface?: string;
  variant?: string;
}

export const ListingCard: React.FC<{
  listing: ListingDTO;
  tracking?: ListingCardTrackingProps;
}> = ({ listing, tracking }) => {
  const discountPercent = Math.round(
    ((listing.originalPrice - listing.discountPrice) / listing.originalPrice) * 100
  );

  const cardRef = useListingImpressionObserver({
    requestId: tracking?.requestId,
    sessionKey: tracking?.sessionKey,
    surface: tracking?.surface,
    variant: tracking?.variant,
    listingId: listing.id,
    rank: listing.rank,
    isPromoted: listing.isPromoted,
    reasonCodes: listing.reasons?.map((r) => r.code),
  });

  const querySuffix = tracking?.requestId
    ? `?reqId=${encodeURIComponent(tracking.requestId)}&surface=${encodeURIComponent(
        tracking.surface || "HOME"
      )}&seenPrice=${listing.discountPrice}`
    : `?seenPrice=${listing.discountPrice}`;

  const handleTrackClick = () => {
    trackListingClick({
      requestId: tracking?.requestId,
      sessionKey: tracking?.sessionKey,
      surface: tracking?.surface,
      variant: tracking?.variant,
      listingId: listing.id,
      rank: listing.rank,
      isPromoted: listing.isPromoted,
      reasonCodes: listing.reasons?.map((r) => r.code),
    });
  };

  return (
    <div
      ref={cardRef}
      className="group relative flex flex-col bg-white rounded-3xl border border-stone-200/80 overflow-hidden shadow-sm hover:shadow-xl hover:border-emerald-500/50 transition-all duration-300"
    >
      {/* Khối Ảnh & Badges */}
      <Link
        href={`/listing/${listing.id}${querySuffix}`}
        onClick={handleTrackClick}
        className="block relative aspect-[16/10] overflow-hidden bg-stone-100"
      >
        <img
          src={listing.imageUrls[0]}
          alt={listing.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        {/* Badge Discount & Rescue Boost */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
          <span className="px-3 py-1 rounded-full text-xs font-black bg-rose-500 text-white shadow-md tracking-tight">
            -{discountPercent}%
          </span>
          {listing.isPromoted && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-stone-900 shadow-md">
              <Sparkles className="size-3" />
              <span>Ưu tiên giải cứu</span>
            </span>
          )}
        </div>

        {/* Badge ATTP */}
        <div className="absolute top-3 right-3">
          <FoodSafetyBadge
            certUrl={listing.foodSafetyCertUrl}
            partnerName={listing.partnerName}
          />
        </div>

        {/* Countdown Timer ở góc dưới ảnh */}
        <div className="absolute bottom-3 left-3">
          <ExpiryCountdown expiryAt={listing.expiryAt} />
        </div>
      </Link>

      {/* Nội dung Card */}
      <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-stone-500 mb-1.5 flex-wrap">
            <span className="font-bold text-[#00615f] hover:underline cursor-pointer">
              {listing.partnerName}
            </span>
            {listing.distanceKm !== undefined && (
              <>
                <span>•</span>
                <span className="flex items-center gap-0.5 text-stone-600 font-medium">
                  <MapPin className="w-3 h-3 text-stone-400" />
                  {listing.isEstimatedLocation ? `~${listing.distanceKm}` : listing.distanceKm} km
                </span>
              </>
            )}
            {listing.isVegetarianVerified && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                <Leaf className="size-2.5" /> Chay
              </span>
            )}
          </div>

          <Link href={`/listing/${listing.id}${querySuffix}`} onClick={handleTrackClick}>
            <h3 className="font-bold text-stone-900 text-sm sm:text-base line-clamp-2 group-hover:text-[#00615f] transition-colors leading-snug">
              {listing.title}
            </h3>
          </Link>

          <p className="text-xs text-stone-500 mt-2 line-clamp-1">
            Nhận đồ:{" "}
            <span className="font-semibold text-stone-700">
              {listing.pickupStartTime} - {listing.pickupEndTime}
            </span>
          </p>

          {/* Max 2 Evidence-based Reasons */}
          {listing.reasons && listing.reasons.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {listing.reasons.slice(0, 2).map((reason) => (
                <span
                  key={reason.code}
                  className="inline-block px-2 py-0.5 rounded-lg bg-[#f9f3f0] border border-stone-200 text-[10px] font-semibold text-stone-600"
                >
                  {reason.text}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Giá & Nút Đặt */}
        <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-base sm:text-lg font-black text-[#00615f]">
                {listing.discountPrice.toLocaleString("vi-VN")}đ
              </span>
              <span className="text-xs text-stone-400 line-through">
                {listing.originalPrice.toLocaleString("vi-VN")}đ
              </span>
            </div>
            <span className="text-[11px] text-stone-500 font-medium">
              Còn {listing.quantity} {listing.unit}
            </span>
          </div>

          <Link
            href={`/checkout/${listing.id}${querySuffix}`}
            onClick={handleTrackClick}
            className="px-4 py-2 rounded-2xl bg-[#00615f] hover:bg-[#089184] text-white text-xs font-bold flex items-center gap-1.5 shadow-md hover:shadow-lg transition-all active:scale-95"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Đặt giữ</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
