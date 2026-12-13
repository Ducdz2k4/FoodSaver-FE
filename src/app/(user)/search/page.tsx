"use client";

import React, { useState, useEffect, useMemo, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Search,
  Loader2,
  X,
  Sparkles,
  Leaf,
  Users,
  Wallet,
  Info,
  Store,
  LayoutGrid,
  MapPin,
  Clock,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Phone,
} from "lucide-react";
import { FoodCategory, ListingDTO } from "@/types/contract";
import { DeliveryHeaderPill } from "@/components/location/DeliveryHeaderPill";
import { useDeliveryLocation } from "@/context/DeliveryLocationContext";
import { IMAGES } from "@/constants/images";
import { useGetDiscoveryFeedQuery, DiscoverySortBy } from "@/redux/api/discoveryApi";
import { useAuth } from "@/context/AuthContext";
import { ListingCard } from "@/components/common/ListingCard";
import { SmartSearchBar } from "@/components/common/SmartSearchBar";
import { SimpleUserSelect } from "@/components/user-component/common/UserSelect";
import { getDiscoverySessionKey } from "@/lib/discoveryTracking";
import { toast } from "sonner";

const FOOD_COLLECTIONS: {
  id: FoodCategory | "ALL";
  label: string;
  image: string;
  tag: string;
}[] = [
  { id: "ALL", label: "Tất cả món", image: IMAGES.collectionAll, tag: "Đầy đủ lựa chọn" },
  { id: "DRINKS", label: "Đồ uống & Trà", image: IMAGES.collectionDrinks, tag: "Nước ép tươi" },
  { id: "BAKERY", label: "Bánh mì & Bakery", image: IMAGES.collectionBakery, tag: "Nướng trong ngày" },
  { id: "COOKED_MEAL", label: "Cơm & Món nóng", image: IMAGES.collectionCookedMeal, tag: "Cơm văn phòng" },
  { id: "FRUITS", label: "Trái cây & Rau củ", image: IMAGES.collectionFruits, tag: "Tươi mọng" },
  { id: "GROCERIES", label: "Thực phẩm tiện lợi", image: IMAGES.collectionGroceries, tag: "Cửa hàng tiện lợi" },
];

const PROMO_BANNERS = [
  {
    id: "banner-1",
    title: "Đại Tiệc Cứu Trợ",
    subtitle: "Giảm đến 70% các món ăn thơm ngon trước giờ đóng cửa",
    tag: "FLASH SALE",
    image: IMAGES.bannerSale70,
    actionLabel: "Xem giá thấp nhất",
    filterTab: "PRICE_ASC" as QuickTab,
  },
  {
    id: "banner-2",
    title: "Dành Riêng Cho Bạn",
    subtitle: "Ưu tiên quán quen, đúng khẩu vị và kịp giờ đến lấy",
    tag: "GỢI Ý THÔNG MINH",
    image: IMAGES.bannerFreeshipEco,
    actionLabel: "Khám phá ngay",
    filterTab: "FOR_YOU" as QuickTab,
  },
  {
    id: "banner-3",
    title: "Radar Quán Ngon",
    subtitle: "Định vị tức thì các cửa hàng đối tác F&B gần bạn nhất",
    tag: "RADAR 3KM",
    image: IMAGES.bannerRadarMap,
    actionLabel: "Mở bản đồ",
    href: "/map",
  },
];

type QuickTab = "FOR_YOU" | "NEAREST" | "PRICE_ASC" | "EXPIRY" | "BEST_SELLER";
type ViewMode = "LISTING" | "STORE";

interface StoreGroup {
  key: string;
  partnerId: string;
  branchId: string | null;
  storeName: string;
  address: string;
  phone?: string;
  foodSafetyCertUrl?: string;
  distanceKm?: number;
  etaMinutes?: number | null;
  coverImage: string;
  minPrice: number;
  maxDiscountPercent: number;
  totalPortions: number;
  items: ListingDTO[];
}

function DiscoverContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const resultsRef = useRef<HTMLDivElement>(null);
  const initialQuery = searchParams.get("q") || "";
  const { user } = useAuth();
  const { location: deliveryLoc } = useDeliveryLocation();

  const sessionKey = useMemo(() => getDiscoverySessionKey(user?.id), [user?.id]);

  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [debouncedSearch, setDebouncedSearch] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<FoodCategory | "ALL">("ALL");
  const [activeTab, setActiveTab] = useState<QuickTab>("FOR_YOU");
  const [radiusKm, setRadiusKm] = useState<number>(5);
  const [manualRadius, setManualRadius] = useState<boolean>(false);
  const [quantity, setQuantity] = useState<number>(1);
  const [maxTotalPrice, setMaxTotalPrice] = useState<number | undefined>(undefined);
  const [strictVegetarian, setStrictVegetarian] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<ViewMode>("LISTING");
  const [selectedStoreKey, setSelectedStoreKey] = useState<string | null>(null);
  const [page, setPage] = useState<number>(1);
  const PAGE_SIZE = 16;

  const scrollToResults = () => {
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    if (initialQuery) {
      if (initialQuery === "urgent") {
        setActiveTab("EXPIRY");
        setSearchTerm("");
        setDebouncedSearch("");
        toast.info("Đã lọc các món sắp hết hạn cần giải cứu kịp giờ!");
      } else {
        setSearchTerm(initialQuery);
        setDebouncedSearch(initialQuery.trim());
      }
    }
  }, [initialQuery]);

  const effectiveRadiusKm = debouncedSearch && !manualRadius ? 20 : radiusKm;

  // Reset back to page 1 whenever filters or search change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedCategory, activeTab, effectiveRadiusKm, quantity, maxTotalPrice, strictVegetarian]);

  const { data: feedData, isLoading, isFetching } = useGetDiscoveryFeedQuery({
    search: debouncedSearch || undefined,
    category: selectedCategory !== "ALL" ? selectedCategory : undefined,
    lat: deliveryLoc.lat,
    lng: deliveryLoc.lng,
    radiusKm: effectiveRadiusKm,
    quantity,
    maxTotalPrice,
    strictVegetarian: strictVegetarian ? true : undefined,
    sortBy: activeTab as DiscoverySortBy,
    surface: "SEARCH",
    sessionKey,
    page,
    limit: PAGE_SIZE,
  });

  const totalItems = feedData?.meta?.total ?? (feedData?.items?.length || 0);
  const totalPages = Math.max(1, feedData?.meta?.totalPages ?? Math.ceil(totalItems / PAGE_SIZE));

  const pageNumbers = useMemo(() => {
    const pages: (number | "...")[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push("...");
      const start = Math.max(2, page - 1);
      const end = Math.min(totalPages - 1, page + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (page < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }
    return pages;
  }, [page, totalPages]);

  const listings = feedData?.items || [];
  const relaxations = feedData?.relaxationSuggestions || [];

  const storeGroups = useMemo<StoreGroup[]>(() => {
    const map = new Map<string, StoreGroup>();
    for (const item of listings) {
      const key = item.branchId || item.partnerId;
      const discountPct =
        item.originalPrice > 0
          ? Math.max(0, Math.round(((item.originalPrice - item.discountPrice) / item.originalPrice) * 100))
          : 0;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          key,
          partnerId: item.partnerId,
          branchId: item.branchId || null,
          storeName: item.partnerName,
          address: item.partnerAddress || item.pickupAddress,
          phone: item.partnerPhone,
          foodSafetyCertUrl: item.foodSafetyCertUrl,
          distanceKm: item.distanceKm,
          etaMinutes: item.etaMinutes,
          coverImage: item.imageUrls?.[0] || IMAGES.collectionAll,
          minPrice: item.discountPrice,
          maxDiscountPercent: discountPct,
          totalPortions: item.quantity,
          items: [item],
        });
      } else {
        existing.items.push(item);
        existing.minPrice = Math.min(existing.minPrice, item.discountPrice);
        existing.maxDiscountPercent = Math.max(existing.maxDiscountPercent, discountPct);
        existing.totalPortions += item.quantity;
        if (
          item.distanceKm !== undefined &&
          (existing.distanceKm === undefined || item.distanceKm < existing.distanceKm)
        ) {
          existing.distanceKm = item.distanceKm;
        }
      }
    }
    return Array.from(map.values());
  }, [listings]);

  const activeStoreGroup = useMemo(
    () => storeGroups.find((g) => g.key === selectedStoreKey) || null,
    [storeGroups, selectedStoreKey]
  );

  const handleApplyRelaxation = (s: any) => {
    if (s.type === "RELAX_BUDGET" && s.suggestedValue) {
      setMaxTotalPrice(Number(s.suggestedValue));
      toast.info(`Đã điều chỉnh ngân sách tối đa lên ${Number(s.suggestedValue).toLocaleString("vi-VN")}đ`);
    } else if (s.type === "RELAX_RADIUS" && s.suggestedValue) {
      setRadiusKm(Number(s.suggestedValue));
      toast.info(`Đã mở rộng bán kính lên ${s.suggestedValue} km`);
    } else if (s.type === "RELAX_MULTIPLE") {
      setRadiusKm(20);
      setMaxTotalPrice(undefined);
      toast.info("Đã mở rộng bán kính 20km và bỏ giới hạn ngân sách");
    } else if (s.type === "UNVERIFIED_VEGETARIAN_EXISTS") {
      setStrictVegetarian(false);
      toast.info("Đã tắt lọc chay nghiêm ngặt để hiển thị thêm món");
    }
  };

  return (
    <div className="min-h-screen bg-[#f9f3f0] pt-24 pb-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        {/* Top Search & Location Bar */}
        <div className="bg-white p-4 sm:p-5 rounded-3xl border border-stone-200/90 shadow-sm space-y-3.5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <DeliveryHeaderPill />

            <SmartSearchBar
              variant="page"
              value={searchTerm}
              onChange={setSearchTerm}
              onSubmitQuery={(q) => {
                const clean = q.trim();
                setSearchTerm(clean);
                setDebouncedSearch(clean);
                setPage(1);
                router.replace(clean ? `/search?q=${encodeURIComponent(clean)}` : "/search", { scroll: false });
                scrollToResults();
              }}
              onSelectCategory={(cat) => {
                setSelectedCategory(cat);
                setPage(1);
                scrollToResults();
              }}
              placeholder="Tìm món ngon, bánh mì, thịt cá, xúc xích, đồ hộp..."
              className="flex-1 max-w-xl"
            />
          </div>

          {/* Constraints Bar: Quantity, Total Budget, Vegetarian */}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-stone-100 text-xs">
            <div className="flex items-center gap-1.5 bg-[#f9f3f0] px-3 py-1.5 rounded-xl border border-stone-200">
              <Users className="size-3.5 text-[#00615f]" />
              <span className="font-bold text-stone-700">Số phần:</span>
              <SimpleUserSelect
                variant="inline"
                value={String(quantity)}
                onChange={(val) => setQuantity(Number(val))}
                aria-label="Số phần"
                options={[1, 2, 3, 4, 5].map((q) => ({
                  value: String(q),
                  label: `${q} phần`,
                }))}
              />
            </div>

            <div className="flex items-center gap-1.5 bg-[#f9f3f0] px-3 py-1.5 rounded-xl border border-stone-200">
              <Wallet className="size-3.5 text-[#00615f]" />
              <span className="font-bold text-stone-700">Tổng tối đa:</span>
              <SimpleUserSelect
                variant="inline"
                value={maxTotalPrice ? String(maxTotalPrice) : ""}
                onChange={(val) => setMaxTotalPrice(val ? Number(val) : undefined)}
                aria-label="Tổng tối đa"
                options={[
                  { value: "", label: "Không giới hạn" },
                  { value: "40000", label: "40.000đ" },
                  { value: "60000", label: "60.000đ" },
                  { value: "80000", label: "80.000đ" },
                  { value: "120000", label: "120.000đ" },
                  { value: "200000", label: "200.000đ" },
                ]}
              />
            </div>

            <button
              type="button"
              onClick={() => setStrictVegetarian((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold border transition cursor-pointer ${
                strictVegetarian
                  ? "bg-emerald-100 text-emerald-900 border-emerald-400"
                  : "bg-[#f9f3f0] text-stone-600 border-stone-200 hover:bg-stone-100"
              }`}
            >
              <Leaf className="size-3.5" />
              <span>Chỉ món chay đã xác minh</span>
            </button>

            {feedData?.locationMeta?.isEstimatedLocation && (
              <span className="inline-flex items-center gap-1 text-[11px] text-amber-800 bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-200">
                <Info className="size-3" />
                <span>{feedData.locationMeta.locationLabel}</span>
              </span>
            )}
          </div>
        </div>

        {/* Promotional Banners & Category Collections (hidden while actively searching so results appear immediately) */}
        {!debouncedSearch && (
        <>
        {/* Promotional Banners */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-amber-500" />
              <h2 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
                Ưu đãi giờ vàng hôm nay
              </h2>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Tiết kiệm đến 70%
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {PROMO_BANNERS.map((banner) => (
              <div
                key={banner.id}
                className="group relative rounded-3xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 border border-stone-200/90 aspect-[16/9] md:aspect-[16/10] bg-stone-900 flex flex-col justify-end p-5 text-white cursor-pointer select-none"
                onClick={() => {
                  if (banner.href) {
                    window.location.href = banner.href;
                  } else if (banner.filterTab) {
                    setActiveTab(banner.filterTab);
                    toast.info(`Đã chuyển sang: ${banner.title}`);
                  }
                }}
              >
                <img
                  src={banner.image}
                  alt={banner.title}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
                <div className="relative z-10 space-y-1.5">
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white shadow-sm uppercase tracking-wider">
                    {banner.tag}
                  </span>
                  <h3 className="font-black text-lg sm:text-xl text-white tracking-tight drop-shadow leading-tight">
                    {banner.title}
                  </h3>
                  <p className="text-xs text-white/85 line-clamp-1 drop-shadow-sm font-medium">
                    {banner.subtitle}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Category Collections */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
              Bộ sưu tập món ăn
            </h2>
            <span className="text-xs text-stone-500">Chọn danh mục bạn thích</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4">
            {FOOD_COLLECTIONS.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`group relative flex flex-col items-center text-left bg-white rounded-3xl p-2.5 sm:p-3 border transition-all duration-200 cursor-pointer overflow-hidden ${
                    isSelected
                      ? "border-[#00615f] ring-2 ring-[#00615f]/30 shadow-md bg-emerald-50/20"
                      : "border-stone-200 hover:border-stone-300 hover:shadow-sm"
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-stone-100 mb-2.5">
                    <img
                      src={cat.image}
                      alt={cat.label}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {isSelected && (
                      <div className="absolute top-1.5 right-1.5 size-4 rounded-full bg-[#00615f] text-white flex items-center justify-center text-[9px] font-black">
                        ✓
                      </div>
                    )}
                  </div>
                  <strong className="text-xs font-bold text-stone-900 block truncate w-full text-center group-hover:text-[#00615f] transition-colors">
                    {cat.label}
                  </strong>
                  <span className="text-[10px] text-stone-400 block text-center truncate w-full">
                    {cat.tag}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        </>
        )}

        {/* Sort Tabs & Radius Pills */}
        <div className="bg-white p-3.5 sm:p-4 rounded-3xl border border-stone-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: "FOR_YOU", label: "Dành cho bạn" },
              { id: "NEAREST", label: "Gần nhất" },
              { id: "PRICE_ASC", label: "Giá thấp" },
              { id: "EXPIRY", label: "Sắp hết hạn" },
              { id: "BEST_SELLER", label: "Bán chạy (7 ngày)" },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as QuickTab)}
                  className={`px-4 py-2 rounded-2xl text-xs font-extrabold transition whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "bg-[#00615f] text-white shadow-sm"
                      : "text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
            <span className="text-xs font-bold text-stone-500 hidden sm:inline">Bán kính:</span>
            {[1, 3, 5, 10, 20].map((km) => (
              <button
                key={km}
                type="button"
                onClick={() => {
                  setRadiusKm(km);
                  setManualRadius(true);
                }}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                  effectiveRadiusKm === km
                    ? "bg-emerald-100 text-emerald-800 border border-emerald-300 font-black"
                    : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                }`}
              >
                {km}km
              </button>
            ))}
          </div>
        </div>

        {/* Results Grid / Store Mode */}
        <div ref={resultsRef} className="space-y-4 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
                {debouncedSearch
                  ? `Kết quả cho "${debouncedSearch}"`
                  : viewMode === "STORE"
                  ? "Quán đối tác quanh đây"
                  : activeTab === "FOR_YOU"
                  ? "Đề xuất dành cho bạn"
                  : "Món ăn phù hợp quanh đây"}
              </h2>
              {debouncedSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm("");
                    setDebouncedSearch("");
                    setPage(1);
                    router.replace("/search", { scroll: false });
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 px-2.5 py-0.5 rounded-full border border-rose-200 transition cursor-pointer"
                >
                  <X className="size-3" />
                  <span>Xóa tìm kiếm</span>
                </button>
              )}
              <span className="text-xs font-bold text-stone-500 bg-white px-2.5 py-0.5 rounded-full border border-stone-200">
                {viewMode === "STORE"
                  ? `${storeGroups.length} quán • ${listings.length} món`
                  : `${feedData?.meta?.total ?? listings.length} lựa chọn khả dụng`}
              </span>
            </div>

            <div className="flex items-center gap-3 self-start sm:self-auto">
              {(isLoading || isFetching) && (
                <div className="flex items-center gap-1.5 text-xs text-[#00615f] font-bold">
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Đang đồng bộ...</span>
                </div>
              )}

              {/* Segmented Toggle: Theo món | Theo quán */}
              <div className="inline-flex items-center p-1 rounded-2xl bg-white border border-stone-200 shadow-xs">
                <button
                  type="button"
                  onClick={() => setViewMode("LISTING")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    viewMode === "LISTING"
                      ? "bg-[#00615f] text-white shadow-xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  <LayoutGrid className="size-3.5" />
                  <span>Theo món</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("STORE")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    viewMode === "STORE"
                      ? "bg-[#00615f] text-white shadow-xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  <Store className="size-3.5" />
                  <span>Theo quán</span>
                </button>
              </div>
            </div>
          </div>

          {listings.length > 0 ? (
            viewMode === "LISTING" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
                {listings.map((item) => (
                  <ListingCard
                    key={item.id}
                    listing={item}
                    tracking={{
                      requestId: feedData?.requestId,
                      sessionKey,
                      surface: "SEARCH",
                      variant: feedData?.variant,
                    }}
                  />
                ))}
              </div>
            ) : (
              /* Grab-style Store View */
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {storeGroups.map((store) => (
                  <div
                    key={store.key}
                    className="bg-white rounded-3xl border border-stone-200/90 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col"
                  >
                    {/* Store Header (Grab-style horizontal layout) */}
                    <div className="p-4 sm:p-5 flex gap-4 border-b border-stone-100">
                      <div className="relative size-24 sm:size-28 rounded-2xl overflow-hidden bg-stone-100 shrink-0 border border-stone-200">
                        <img
                          src={store.coverImage}
                          alt={store.storeName}
                          className="w-full h-full object-cover"
                        />
                        {store.maxDiscountPercent > 0 && (
                          <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[10px] font-black shadow">
                            -{store.maxDiscountPercent}%
                          </span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-black text-base text-stone-900 line-clamp-1">
                              {store.storeName}
                            </h3>
                            {store.foodSafetyCertUrl && (
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold shrink-0"
                                title="Đã xác thực chứng nhận ATTP"
                              >
                                <ShieldCheck className="size-3" />
                                ATTP
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-stone-500 flex items-start gap-1 line-clamp-1">
                            <MapPin className="size-3.5 text-[#00615f] shrink-0 mt-0.5" />
                            <span className="truncate">{store.address}</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs">
                          {store.distanceKm !== undefined && (
                            <span className="font-bold text-stone-700">
                              {store.distanceKm} km
                            </span>
                          )}
                          {store.etaMinutes != null && (
                            <span className="inline-flex items-center gap-1 text-stone-500">
                              <Clock className="size-3" />
                              ~{store.etaMinutes} phút
                            </span>
                          )}
                          <span className="text-emerald-700 font-extrabold">
                            Từ {store.minPrice.toLocaleString("vi-VN")}đ
                          </span>
                          <span className="text-[11px] text-stone-500 font-semibold">
                            • Còn {store.totalPortions} suất
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Preview 2-3 dishes of this store */}
                    <div className="p-3.5 sm:p-4 bg-stone-50/60 space-y-2 flex-1">
                      <div className="text-[11px] font-bold text-stone-500 uppercase tracking-wider px-1">
                        Món đang giải cứu ({store.items.length})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {store.items.slice(0, 2).map((dish) => (
                          <Link
                            key={dish.id}
                            href={`/listing/${dish.id}${
                              feedData?.requestId
                                ? `?reqId=${encodeURIComponent(feedData.requestId)}&surface=SEARCH&seenPrice=${dish.discountPrice}`
                                : `?seenPrice=${dish.discountPrice}`
                            }`}
                            className="flex items-center gap-2.5 p-2 rounded-2xl bg-white border border-stone-200/80 hover:border-[#00615f]/40 hover:shadow-xs transition group"
                          >
                            <div className="size-12 rounded-xl overflow-hidden bg-stone-100 shrink-0">
                              <img
                                src={dish.imageUrls?.[0] || IMAGES.collectionAll}
                                alt={dish.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-stone-900 truncate group-hover:text-[#00615f]">
                                {dish.title}
                              </div>
                              <div className="flex items-baseline gap-1.5 mt-0.5">
                                <span className="text-xs font-black text-[#00615f]">
                                  {dish.discountPrice.toLocaleString("vi-VN")}đ
                                </span>
                                <span className="text-[10px] text-stone-400 line-through">
                                  {dish.originalPrice.toLocaleString("vi-VN")}đ
                                </span>
                              </div>
                              <div className="text-[10px] text-stone-500">
                                Còn {dish.quantity} {dish.unit}
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>

                    {/* Footer button -> Open Store Menu Modal */}
                    <div className="px-4 py-3 bg-white border-t border-stone-100 flex items-center justify-between">
                      <span className="text-[11px] text-stone-500">
                        {store.items.length > 2
                          ? `+${store.items.length - 2} món khác đang mở bán`
                          : "Nhấn để xem chi tiết thực đơn quán"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedStoreKey(store.key)}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#00615f] hover:bg-[#089184] text-white text-xs font-bold transition cursor-pointer"
                      >
                        <span>Xem tất cả ({store.items.length} món)</span>
                        <ChevronRight className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="bg-white rounded-3xl p-10 text-center border border-stone-200/90 shadow-sm space-y-4 max-w-xl mx-auto">
              <div className="size-12 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto">
                <Search className="size-6" />
              </div>
              <h3 className="text-base font-extrabold text-stone-900">
                Không có món phù hợp với toàn bộ điều kiện hiện tại
              </h3>

              {relaxations.length > 0 ? (
                <div className="space-y-2 text-left bg-[#f9f3f0] p-4 rounded-2xl border border-stone-200">
                  <p className="text-xs font-bold text-stone-700">Gợi ý điều chỉnh để có kết quả:</p>
                  {relaxations.map((s, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-2 text-xs text-stone-600">
                      <span>• {s.message}</span>
                      {s.field && (
                        <button
                          type="button"
                          onClick={() => handleApplyRelaxation(s)}
                          className="px-3 py-1 rounded-xl bg-[#00615f] text-white font-bold shrink-0 cursor-pointer hover:bg-[#089184]"
                        >
                          Áp dụng
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-stone-500">
                  Hãy thử mở rộng bán kính lên 10km - 20km hoặc điều chỉnh số phần, ngân sách nhé!
                </p>
              )}

              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setDebouncedSearch("");
                  setSelectedCategory("ALL");
                  setRadiusKm(20);
                  setManualRadius(false);
                  setQuantity(1);
                  setMaxTotalPrice(undefined);
                  setStrictVegetarian(false);
                  setPage(1);
                  router.replace("/search", { scroll: false });
                }}
                className="px-5 py-2.5 rounded-full bg-[#00615f] text-white text-xs font-bold hover:bg-[#089184] transition cursor-pointer"
              >
                Đặt lại bộ lọc mặc định
              </button>
            </div>
          )}

          {/* Pagination Bar */}
          {listings.length > 0 && totalPages > 1 && (
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white px-5 py-3.5 rounded-3xl border border-stone-200/90 shadow-sm">
              <p className="text-xs font-semibold text-stone-500">
                Trang <span className="font-black text-stone-800">{page}</span> / {totalPages} • Hiển thị{" "}
                <span className="font-bold text-stone-700">
                  {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalItems)}
                </span>{" "}
                trong tổng số <span className="font-black text-[#00615f]">{totalItems}</span> món
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1 || isFetching}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    scrollToResults();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border border-stone-200 bg-[#f9f3f0] text-stone-700 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <ChevronLeft className="size-3.5" />
                  <span>Trước</span>
                </button>

                {pageNumbers.map((num, idx) =>
                  num === "..." ? (
                    <span key={`dots-${idx}`} className="px-2 text-xs font-bold text-stone-400">
                      ...
                    </span>
                  ) : (
                    <button
                      key={num}
                      type="button"
                      disabled={isFetching}
                      onClick={() => {
                        setPage(num);
                        scrollToResults();
                      }}
                      className={`min-w-8 h-8 px-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                        page === num
                          ? "bg-[#00615f] text-white shadow-sm"
                          : "bg-stone-50 text-stone-700 border border-stone-200 hover:bg-emerald-50 hover:text-[#00615f]"
                      }`}
                    >
                      {num}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={page >= totalPages || isFetching}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
                    scrollToResults();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border border-stone-200 bg-[#f9f3f0] text-stone-700 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <span>Sau</span>
                  <ChevronRight className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Store Menu Modal (Grab-style Store Detail Drawer/Dialog) */}
      {activeStoreGroup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setSelectedStoreKey(null)}
        >
          <div
            className="bg-[#f9f3f0] rounded-3xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-stone-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white p-5 sm:p-6 border-b border-stone-200 flex items-start justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg sm:text-xl font-black text-[#00615f]">
                    {activeStoreGroup.storeName}
                  </h3>
                  {activeStoreGroup.foodSafetyCertUrl && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                      <ShieldCheck className="size-3.5" />
                      Chứng nhận ATTP
                    </span>
                  )}
                </div>
                <p className="text-xs text-stone-600 flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-[#00615f] shrink-0" />
                  <span>{activeStoreGroup.address}</span>
                </p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 pt-0.5">
                  {activeStoreGroup.phone && (
                    <span className="inline-flex items-center gap-1 font-semibold text-stone-700">
                      <Phone className="size-3 text-[#00615f]" />
                      {activeStoreGroup.phone}
                    </span>
                  )}
                  {activeStoreGroup.distanceKm !== undefined && (
                    <span>Cách bạn {activeStoreGroup.distanceKm} km</span>
                  )}
                  <span className="font-bold text-emerald-700">
                    {activeStoreGroup.items.length} món • Còn {activeStoreGroup.totalPortions} suất
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedStoreKey(null)}
                className="p-2 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 transition cursor-pointer shrink-0"
                aria-label="Đóng thực đơn quán"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeStoreGroup.items.map((item) => (
                  <ListingCard
                    key={item.id}
                    listing={item}
                    tracking={{
                      requestId: feedData?.requestId,
                      sessionKey,
                      surface: "SEARCH",
                      variant: feedData?.variant,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f9f3f0] flex items-center justify-center p-4">
          <div className="flex items-center gap-2 text-[#00615f] font-bold text-sm">
            <Loader2 className="size-6 animate-spin" />
            <span>Đang tải cổng khám phá FoodSaver...</span>
          </div>
        </div>
      }
    >
      <DiscoverContent />
    </Suspense>
  );
}
