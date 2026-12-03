"use client";

import React, { use, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Sparkles, ShieldCheck, Loader2 } from "lucide-react";
import { ImageUploadInput } from "@/components/common/ImageUploadInput";
import { SimpleUserSelect } from "@/components/user-component/common/UserSelect";
import { FoodCategory, ListingStatus } from "@/types/contract";
import { notFound } from "next/navigation";
import { useGetListingByIdQuery, useUpdateListingMutation } from "@/redux/api/listingApi";
import { useGetMyPartnerProfileQuery } from "@/redux/api/partnerApi";
import { useUploadImageMutation } from "@/redux/api/uploadApi";
import { toast } from "sonner";
import {
  toVietnamDateTimeInputValue,
  fromVietnamDateTimeInputValue,
  isOvernightShift,
} from "@/lib/dateUtils";

export default function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const resolvedParams = use(params);

  const { data: realListing, isLoading: isFetchingListing } = useGetListingByIdQuery({
    id: resolvedParams.id,
  });

  const existing = realListing;
  const [updateListingMutation, { isLoading: isSubmitting }] = useUpdateListingMutation();
  const [uploadImageMutation] = useUploadImageMutation();
  const { data: partnerProfile } = useGetMyPartnerProfileQuery();
  const branches = partnerProfile?.branches || [];
  const [branchId, setBranchId] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<FoodCategory>("BAKERY");
  const [originalPrice, setOriginalPrice] = useState(0);
  const [discountPrice, setDiscountPrice] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState("phần");
  const [status, setStatus] = useState<ListingStatus>("AVAILABLE");
  const [expiryAt, setExpiryAt] = useState("");
  const [pickupStartTime, setPickupStartTime] = useState("18:00");
  const [pickupEndTime, setPickupEndTime] = useState("21:30");
  const [safetyNotes, setSafetyNotes] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [stockAction, setStockAction] = useState<"NONE" | "RESTOCK" | "RECLAIM">("NONE");
  const [stockDeltaAmount, setStockDeltaAmount] = useState<number>(0);
  const [stockReason, setStockReason] = useState("");
  const [initialSnapshot, setInitialSnapshot] = useState<{
    branchId: string;
    title: string;
    description: string;
    category: FoodCategory;
    originalPrice: number;
    discountPrice: number;
    quantity: number;
    unit: string;
    status: ListingStatus;
    expiryAtLocal: string;
    pickupStartTime: string;
    pickupEndTime: string;
    safetyNotes: string;
    primaryImageUrl: string;
    imageUrls: string[];
  } | null>(null);

  useEffect(() => {
    if (existing) {
      const localExpiry = toVietnamDateTimeInputValue(existing.expiryAt);
      const primaryImg = existing.imageUrls[0] || "";
      const resolvedBranchId =
        existing.branchId ||
        branches.find((b) => b.isHeadquarters)?.id ||
        branches[0]?.id ||
        "";

      setTitle(existing.title);
      setDescription(existing.description || "");
      setCategory(existing.category);
      setOriginalPrice(existing.originalPrice);
      setDiscountPrice(existing.discountPrice);
      setQuantity(existing.quantity);
      setUnit(existing.unit);
      setStatus(existing.status);
      setExpiryAt(localExpiry);
      setPickupStartTime(existing.pickupStartTime);
      setPickupEndTime(existing.pickupEndTime);
      setSafetyNotes(existing.safetyNotes || "");
      setImageUrl(primaryImg);
      setBranchId(resolvedBranchId);
      setStockAction("NONE");
      setStockDeltaAmount(0);
      setStockReason("");
      setInitialSnapshot({
        branchId: resolvedBranchId,
        title: existing.title,
        description: existing.description || "",
        category: existing.category,
        originalPrice: existing.originalPrice,
        discountPrice: existing.discountPrice,
        quantity: existing.quantity,
        unit: existing.unit,
        status: existing.status,
        expiryAtLocal: localExpiry,
        pickupStartTime: existing.pickupStartTime,
        pickupEndTime: existing.pickupEndTime,
        safetyNotes: existing.safetyNotes || "",
        primaryImageUrl: primaryImg,
        imageUrls: existing.imageUrls || [],
      });
    }
  }, [existing, branches]);

  if (isFetchingListing && !existing) {
    return (
      <div className="flex items-center justify-center p-16">
        <Loader2 className="size-6 animate-spin text-[#00615f]" />
      </div>
    );
  }

  if (!existing) {
    return notFound();
  }

  const discountPercent =
    originalPrice > 0 ? Math.round(((originalPrice - discountPrice) / originalPrice) * 100) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (discountPrice > originalPrice) {
      toast.error("Giá giải cứu không được cao hơn giá gốc.");
      return;
    }

    try {
      const patchBody: Record<string, any> = {};

      if (!initialSnapshot || branchId !== initialSnapshot.branchId) {
        if (branchId) patchBody.branchId = branchId;
      }
      if (!initialSnapshot || title !== initialSnapshot.title) patchBody.title = title;
      if (!initialSnapshot || description !== initialSnapshot.description) patchBody.description = description;
      if (!initialSnapshot || category !== initialSnapshot.category) patchBody.category = category;
      if (!initialSnapshot || originalPrice !== initialSnapshot.originalPrice) patchBody.originalPrice = originalPrice;
      if (!initialSnapshot || discountPrice !== initialSnapshot.discountPrice) patchBody.discountPrice = discountPrice;
      if (!initialSnapshot || unit !== initialSnapshot.unit) patchBody.unit = unit;
      if (!initialSnapshot || status !== initialSnapshot.status) patchBody.status = status;
      if (!initialSnapshot || safetyNotes !== initialSnapshot.safetyNotes) patchBody.safetyNotes = safetyNotes;
      if (!initialSnapshot || pickupStartTime !== initialSnapshot.pickupStartTime) {
        patchBody.pickupStartTime = pickupStartTime;
      }
      if (!initialSnapshot || pickupEndTime !== initialSnapshot.pickupEndTime) {
        patchBody.pickupEndTime = pickupEndTime;
      }
      if (!initialSnapshot || expiryAt !== initialSnapshot.expiryAtLocal) {
        patchBody.expiryAt = fromVietnamDateTimeInputValue(expiryAt);
      }

      if (stockAction !== "NONE" && stockDeltaAmount > 0) {
        const delta = stockAction === "RESTOCK" ? stockDeltaAmount : -stockDeltaAmount;
        if (existing.quantity + delta < 0) {
          toast.error(`Không thể thu hồi vượt quá tồn khả dụng hiện tại (${existing.quantity} ${unit}).`);
          return;
        }
        patchBody.quantityDelta = delta;
        if (stockReason.trim()) {
          patchBody.stockAdjustmentReason = stockReason.trim();
        }
      }

      if (imageFile) {
        const fd = new FormData();
        fd.append("image", imageFile);
        fd.append("folder", "foodsaver/listings");
        const uploaded = await uploadImageMutation(fd).unwrap();
        const restImages = (initialSnapshot?.imageUrls || existing.imageUrls || []).slice(1);
        patchBody.imageUrls = [uploaded.url, ...restImages];
      } else if (initialSnapshot && imageUrl !== initialSnapshot.primaryImageUrl) {
        const restImages = (initialSnapshot.imageUrls || []).slice(1);
        patchBody.imageUrls = imageUrl ? [imageUrl, ...restImages] : restImages;
      }

      if (Object.keys(patchBody).length === 0) {
        toast.info("Chưa có thay đổi nào để lưu.");
        return;
      }

      if ((existing as any).version !== undefined) {
        patchBody.expectedVersion = (existing as any).version;
      }

      await updateListingMutation({
        id: existing.id,
        body: patchBody,
      }).unwrap();

      toast.success("Cập nhật thông tin món ăn thành công!");
      router.push("/partner/listings");
    } catch (err: any) {
      toast.error(err?.data?.message || "Cập nhật thất bại. Vui lòng thử lại.");
    }
  };

  return (
    <div className="space-y-6">
      <Link
        href="/partner/listings"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00615f] hover:underline"
      >
        <ArrowLeft className="size-4" /> Quay lại danh sách
      </Link>

      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-[#00615f] tracking-tight">
          Chỉnh sửa món ăn giải cứu
        </h1>
        <p className="text-xs sm:text-sm text-stone-500">
          Điều chỉnh số lượng còn lại, gia hạn thời gian hoặc hạ giá sâu hơn trong giờ vàng.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form (7 cols) */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white p-6 sm:p-7 rounded-3xl border border-stone-200/90 shadow-sm space-y-4"
        >
          <div className="space-y-4">
            {branches.length > 0 && (
              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">
                  Chi nhánh phục vụ món ăn:
                </label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm font-bold text-stone-800"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.branchName} — {b.address} ({b.phone})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-stone-700 block mb-1">
                Tên món ăn <span className="text-rose-500">*</span>:
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#00615f]/20"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-stone-700 block mb-1">
                Mô tả chi tiết món ăn:
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#00615f]/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">Danh mục:</label>
                <SimpleUserSelect
                  value={category}
                  onChange={(val) => setCategory(val as FoodCategory)}
                  options={[
                    { value: "BAKERY", label: "Bánh mì & Bánh ngọt" },
                    { value: "COOKED_MEAL", label: "Món nấu chín & Cơm" },
                    { value: "DRINKS", label: "Đồ uống & Trà" },
                    { value: "FRUITS", label: "Trái cây & Rau củ" },
                    { value: "GROCERIES", label: "Tạp hóa" },
                  ]}
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">Trạng thái bán:</label>
                <SimpleUserSelect
                  value={status}
                  onChange={(val) => setStatus(val as ListingStatus)}
                  options={[
                    { value: "AVAILABLE", label: "Đang mở bán (Available)" },
                    { value: "EXPIRING_SOON", label: "Sắp hết hạn (Expiring Soon)" },
                    { value: "SOLD_OUT", label: "Hết hàng (Sold Out)" },
                    { value: "UNAVAILABLE", label: "Tạm dừng bán (Unavailable)" },
                  ]}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">Giá bán gốc (đ):</label>
                <input
                  type="number"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(Number(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">Giá giải cứu (đ):</label>
                <input
                  type="number"
                  value={discountPrice}
                  onChange={(e) => setDiscountPrice(Number(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm font-bold text-[#00615f]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">
                  Tồn khả dụng hiện tại:
                </label>
                <div className="w-full px-4 py-2.5 rounded-2xl bg-stone-100 border border-stone-200 text-xs sm:text-sm font-bold text-stone-800">
                  {quantity} {unit}
                </div>
              </div>
            </div>

            {/* Điều chỉnh tồn kho tách biệt (nhập thêm / thu hồi phần chưa giữ) */}
            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-stone-700">
                  Điều chỉnh tồn kho (không ảnh hưởng phần khách đang giữ):
                </span>
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: "NONE", label: "Giữ nguyên" },
                      { id: "RESTOCK", label: "+ Nhập thêm" },
                      { id: "RECLAIM", label: "- Thu hồi" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setStockAction(opt.id);
                        if (opt.id === "NONE") setStockDeltaAmount(0);
                      }}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition ${
                        stockAction === opt.id
                          ? "bg-[#00615f] text-white border-[#00615f]"
                          : "bg-white text-stone-600 border-stone-200 hover:bg-stone-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              {stockAction !== "NONE" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="number"
                    min={1}
                    max={stockAction === "RECLAIM" ? existing.quantity : undefined}
                    value={stockDeltaAmount || ""}
                    onChange={(e) => setStockDeltaAmount(Math.max(0, Number(e.target.value)))}
                    placeholder="Số phần điều chỉnh"
                    className="px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={stockReason}
                    onChange={(e) => setStockReason(e.target.value)}
                    placeholder="Lý do điều chỉnh (vd: Nướng thêm mẻ mới)"
                    className="sm:col-span-2 px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">Hạn giải cứu (Giờ Việt Nam):</label>
                <input
                  type="datetime-local"
                  value={expiryAt}
                  onChange={(e) => setExpiryAt(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs font-mono"
                />
              </div>

              <div className="space-y-1">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-bold text-stone-700 block mb-1">Giờ bắt đầu:</label>
                    <input
                      type="time"
                      value={pickupStartTime}
                      onChange={(e) => setPickupStartTime(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-stone-700 block mb-1">Giờ kết thúc:</label>
                    <input
                      type="time"
                      value={pickupEndTime}
                      onChange={(e) => setPickupEndTime(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs"
                    />
                  </div>
                </div>
                {isOvernightShift(pickupStartTime, pickupEndTime) && (
                  <p className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
                    Ca qua nửa đêm: kết thúc vào {pickupEndTime} ngày hôm sau.
                  </p>
                )}
              </div>
            </div>

            <ImageUploadInput
              label="Hình ảnh món ăn giải cứu:"
              value={imageUrl}
              onChange={(url) => setImageUrl(url)}
              onFileSelect={(file) => setImageFile(file)}
              deferUpload
              folder="foodsaver/listings"
            />

            <div>
              <label className="text-xs font-bold text-stone-700 block mb-1">Ghi chú bảo quản & ATTP:</label>
              <input
                type="text"
                value={safetyNotes}
                onChange={(e) => setSafetyNotes(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-3">
            <Link
              href="/partner/listings"
              className="py-3 px-5 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition"
            >
              Hủy bỏ
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-3 px-5 rounded-2xl bg-[#00615f] hover:bg-[#089184] text-white font-black text-xs flex items-center justify-center gap-2 shadow-md transition disabled:opacity-60"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="size-4 animate-spin" />
                  <span>Đang cập nhật...</span>
                </span>
              ) : (
                <>
                  <CheckCircle2 className="size-4" />
                  <span>Lưu thay đổi món ăn</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Live Preview (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-stone-500 uppercase tracking-wider">
            <Sparkles className="size-3.5 text-emerald-600" />
            <span>Thẻ xem trước cập nhật</span>
          </div>

          <div className="bg-white rounded-3xl border border-stone-200/90 overflow-hidden shadow-md">
            <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
              <img src={imageUrl} alt={title} className="w-full h-full object-cover" />
              <div className="absolute top-3 left-3">
                <span className="px-3 py-1 rounded-full text-xs font-black bg-rose-500 text-white shadow-md">
                  -{discountPercent}%
                </span>
              </div>
              <div className="absolute top-3 right-3">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/95 text-emerald-800 shadow-sm border border-emerald-200">
                  <ShieldCheck className="size-3 text-emerald-600" />
                  <span>Đã kiểm định ATTP</span>
                </span>
              </div>
            </div>

            <div className="p-5 space-y-3">
              <div>
                <span className="text-xs font-bold text-[#00615f] block">
                  {existing.partnerName || "Quán của bạn"}
                </span>
                <h3 className="font-bold text-stone-900 text-base line-clamp-1">{title}</h3>
                <p className="text-xs text-stone-500 mt-1 line-clamp-2">{description}</p>
              </div>

              <div className="pt-3 border-t border-stone-100 flex items-baseline justify-between">
                <div>
                  <span className="text-lg font-black text-[#00615f]">
                    {discountPrice.toLocaleString("vi-VN")}đ
                  </span>
                  <span className="text-xs text-stone-400 line-through ml-1.5">
                    {originalPrice.toLocaleString("vi-VN")}đ
                  </span>
                </div>
                <span className="text-xs font-bold text-stone-500">
                  Còn {quantity} {unit}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
