"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  Sparkles,
  TrendingUp,
  MapPin,
  ArrowUpRight,
  Loader2,
  Tag,
} from "lucide-react";
import {
  useGetDiscoverySuggestionsQuery,
  SearchSuggestionKeyword,
  SearchSuggestionListing,
} from "@/redux/api/discoveryApi";
import { useDeliveryLocation } from "@/context/DeliveryLocationContext";
import { FoodCategory } from "@/types/contract";

interface SmartSearchBarProps {
  value: string;
  onChange: (val: string) => void;
  onSubmitQuery?: (query: string) => void;
  onSelectCategory?: (category: FoodCategory) => void;
  placeholder?: string;
  variant?: "header" | "page";
  className?: string;
}

export function SmartSearchBar({
  value,
  onChange,
  onSubmitQuery,
  onSelectCategory,
  placeholder = "Tìm món ngon, bánh mì, thịt cá, đồ hộp...",
  variant = "page",
  className = "",
}: SmartSearchBarProps) {
  const router = useRouter();
  const { location: deliveryLoc } = useDeliveryLocation();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [debouncedQ, setDebouncedQ] = useState(value.trim());
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(value.trim());
    }, 180);
    return () => clearTimeout(timer);
  }, [value]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const { data: suggestions, isFetching } = useGetDiscoverySuggestionsQuery(
    {
      q: debouncedQ,
      lat: deliveryLoc?.lat,
      lng: deliveryLoc?.lng,
      limit: 6,
    },
    { skip: !isOpen }
  );

  const keywords = suggestions?.keywords || [];
  const listings = suggestions?.listings || [];
  const categories = suggestions?.categories || [];
  const didYouMean = suggestions?.didYouMean || null;

  // Flat navigable list for keyboard Up/Down + Enter
  const flatItems = useMemo(() => {
    const items: Array<
      | { kind: "keyword"; data: SearchSuggestionKeyword }
      | { kind: "listing"; data: SearchSuggestionListing }
    > = [];
    for (const kw of keywords) {
      items.push({ kind: "keyword", data: kw });
    }
    for (const l of listings) {
      items.push({ kind: "listing", data: l });
    }
    return items;
  }, [keywords, listings]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [debouncedQ, isOpen]);

  const triggerSearch = (q: string) => {
    const trimmed = q.trim();
    onChange(trimmed);
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.blur();
    if (onSubmitQuery) {
      onSubmitQuery(trimmed);
    } else if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/search");
    }
  };

  const handlePickListing = (item: SearchSuggestionListing) => {
    setIsOpen(false);
    setActiveIndex(-1);
    router.push(`/listings/${item.id}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!isOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setIsOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (flatItems.length > 0) {
        setActiveIndex((prev) => (prev + 1) % flatItems.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (flatItems.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? flatItems.length - 1 : prev - 1));
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < flatItems.length) {
        const picked = flatItems[activeIndex];
        if (picked.kind === "keyword") {
          triggerSearch(picked.data.text);
        } else {
          handlePickListing(picked.data);
        }
      } else {
        triggerSearch(value);
      }
    }
  };

  const isHeader = variant === "header";

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          triggerSearch(value);
        }}
        className="w-full"
      >
        {isHeader ? (
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#f9f3f0]/80 hover:bg-white focus-within:bg-white focus-within:ring-2 focus-within:ring-[#00615f]/25 border border-stone-200/60 transition-all duration-200">
            <Search className="size-3.5 text-[#00615f] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={value}
              onFocus={() => setIsOpen(true)}
              onChange={(e) => {
                onChange(e.target.value);
                if (!isOpen) setIsOpen(true);
              }}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              autoComplete="off"
              className="w-full bg-transparent text-xs font-medium text-[#252d2d] placeholder:text-stone-500 focus:outline-none"
            />
            {isFetching && isOpen ? (
              <Loader2 className="size-3 text-[#00615f] animate-spin shrink-0" />
            ) : value ? (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  inputRef.current?.focus();
                }}
                className="text-stone-400 hover:text-stone-600 p-0.5 cursor-pointer"
                aria-label="Xóa từ khóa tìm kiếm"
              >
                <X className="size-3" />
              </button>
            ) : null}
          </div>
        ) : (
          <div className="relative flex items-center">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[#00615f] pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={value}
              onFocus={() => setIsOpen(true)}
              onChange={(e) => {
                onChange(e.target.value);
                if (!isOpen) setIsOpen(true);
              }}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              autoComplete="off"
              className="w-full pl-10 pr-20 py-2.5 rounded-2xl bg-[#f9f3f0] border border-stone-200 text-xs sm:text-sm font-medium text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00615f]/25 focus:border-[#00615f]/40 transition"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {isFetching && isOpen && (
                <Loader2 className="size-3.5 text-[#00615f] animate-spin mr-0.5" />
              )}
              {value && (
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    if (onSubmitQuery) onSubmitQuery("");
                    inputRef.current?.focus();
                  }}
                  className="text-stone-400 hover:text-stone-700 p-1 rounded-full hover:bg-stone-200/60 cursor-pointer"
                  aria-label="Xóa từ khóa"
                >
                  <X className="size-3.5" />
                </button>
              )}
              <button
                type="submit"
                className="px-2.5 py-1 rounded-xl bg-[#00615f] hover:bg-[#004d4b] text-white text-[11px] font-bold transition cursor-pointer"
              >
                Tìm
              </button>
            </div>
          </div>
        )}
      </form>

      {/* Autocomplete Suggestions Dropdown */}
      {isOpen && (
        <div
          className={`absolute left-0 mt-2 bg-white rounded-2xl border border-stone-200 shadow-2xl z-50 overflow-hidden ${
            isHeader ? "w-[360px] sm:w-[440px] -left-6 sm:left-0" : "w-full"
          }`}
        >
          {/* Did You Mean Banner */}
          {debouncedQ && didYouMean && (
            <div className="px-3.5 py-2 bg-emerald-50/70 border-b border-emerald-100 flex items-center justify-between gap-2 text-xs">
              <span className="text-stone-600 flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-[#00615f] shrink-0" />
                <span>Gợi ý gần nhất:</span>
              </span>
              <button
                type="button"
                onClick={() => triggerSearch(didYouMean)}
                className="font-extrabold text-[#00615f] hover:underline cursor-pointer truncate"
              >
                &ldquo;{didYouMean}&rdquo;
              </button>
            </div>
          )}

          <div className="max-h-[420px] overflow-y-auto divide-y divide-stone-100">
            {/* 1. Keyword Suggestions */}
            {keywords.length > 0 && (
              <div className="p-2.5">
                <div className="px-2 pb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-stone-400 flex items-center gap-1">
                    {debouncedQ ? (
                      <>
                        <Search className="size-3" />
                        <span>Từ khóa gợi ý</span>
                      </>
                    ) : (
                      <>
                        <TrendingUp className="size-3 text-[#00615f]" />
                        <span>Tìm kiếm phổ biến</span>
                      </>
                    )}
                  </span>
                </div>

                {!debouncedQ ? (
                  <div className="flex flex-wrap gap-1.5 px-1.5 pb-1">
                    {keywords.map((kw, idx) => {
                      const isActive = activeIndex === idx;
                      return (
                        <button
                          key={kw.text}
                          type="button"
                          onClick={() => triggerSearch(kw.text)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                            isActive
                              ? "bg-[#00615f] text-white border-[#00615f]"
                              : "bg-[#f9f3f0] text-stone-700 border-stone-200 hover:border-[#00615f]/40 hover:text-[#00615f]"
                          }`}
                        >
                          <span>{kw.text}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                              isActive ? "bg-white/20 text-white" : "bg-white text-stone-500"
                            }`}
                          >
                            {kw.matchCount}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    {keywords.map((kw, idx) => {
                      const isActive = activeIndex === idx;
                      return (
                        <button
                          key={kw.text}
                          type="button"
                          onClick={() => triggerSearch(kw.text)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs transition cursor-pointer ${
                            isActive
                              ? "bg-emerald-50 text-[#00615f]"
                              : "hover:bg-stone-50 text-stone-800"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Search className="size-3.5 text-stone-400 shrink-0" />
                            <span className="font-bold truncate">{kw.text}</span>
                            {kw.type === "NEAR_MATCH" && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                                Sát nghĩa
                              </span>
                            )}
                          </div>
                          <ArrowUpRight className="size-3.5 text-stone-400 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 2. Matching Categories (quick filter when on /search) */}
            {onSelectCategory && categories.length > 0 && debouncedQ && (
              <div className="px-3 py-2 flex items-center gap-1.5 flex-wrap bg-stone-50/50">
                <span className="text-[10px] font-bold text-stone-400 uppercase flex items-center gap-1 mr-1">
                  <Tag className="size-3" />
                  Danh mục:
                </span>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onSelectCategory(c.id);
                      setIsOpen(false);
                    }}
                    className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white border border-stone-200 text-stone-700 hover:border-[#00615f] hover:text-[#00615f] transition cursor-pointer"
                  >
                    {c.label} ({c.matchCount})
                  </button>
                ))}
              </div>
            )}

            {/* 3. Matching Listings (Direct Pick!) */}
            {listings.length > 0 ? (
              <div className="p-2.5">
                <div className="px-2 pb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-stone-400">
                    {debouncedQ
                      ? `Món phù hợp (${suggestions?.totalMatches ?? listings.length})`
                      : "Gợi ý nổi bật hôm nay"}
                  </span>
                  {debouncedQ && (
                    <button
                      type="button"
                      onClick={() => triggerSearch(debouncedQ)}
                      className="text-[11px] font-bold text-[#00615f] hover:underline cursor-pointer"
                    >
                      Xem tất cả →
                    </button>
                  )}
                </div>

                <div className="space-y-1">
                  {listings.map((item, i) => {
                    const flatIdx = keywords.length + i;
                    const isActive = activeIndex === flatIdx;
                    const discountPct =
                      item.originalPrice > 0
                        ? Math.round(
                            ((item.originalPrice - item.discountPrice) / item.originalPrice) * 100
                          )
                        : 0;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handlePickListing(item)}
                        className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition cursor-pointer ${
                          isActive ? "bg-emerald-50 ring-1 ring-[#00615f]/30" : "hover:bg-stone-50"
                        }`}
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="size-12 rounded-xl object-cover shrink-0 bg-stone-100 border border-stone-200/60"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-extrabold text-stone-900 truncate">
                              {item.title}
                            </p>
                          </div>
                          <p className="text-[11px] text-stone-500 truncate mt-0.5 flex items-center gap-1.5">
                            <span className="truncate">{item.partnerName}</span>
                            {item.distanceKm !== undefined && (
                              <span className="inline-flex items-center gap-0.5 text-[#00615f] font-bold shrink-0">
                                <MapPin className="size-2.5" />
                                {item.distanceKm}km
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-black text-[#00615f]">
                            {item.discountPrice.toLocaleString("vi-VN")}đ
                          </p>
                          {discountPct > 0 && (
                            <span className="inline-block text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.2 rounded-full">
                              -{discountPct}%
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : debouncedQ && !isFetching ? (
              <div className="p-5 text-center space-y-2">
                <p className="text-xs font-bold text-stone-700">
                  Chưa tìm thấy món khớp với &ldquo;{debouncedQ}&rdquo;
                </p>
                <p className="text-[11px] text-stone-500">
                  Thử gõ từ khóa ngắn hơn như: Bánh mì, Cá hồi, Thịt bò, Xúc xích, Rau củ, Pizza...
                </p>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
