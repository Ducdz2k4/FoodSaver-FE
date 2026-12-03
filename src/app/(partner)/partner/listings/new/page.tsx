"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Sparkles, ShieldCheck, Loader2 } from "lucide-react";
import { ImageUploadInput } from "@/components/common/ImageUploadInput";
import { SimpleUserSelect } from "@/components/user-component/common/UserSelect";
import { FoodCategory } from "@/types/contract";
import { useCreateListingMutation, useGetListingByIdQuery } from "@/redux/api/listingApi";
import { useGetMyPartnerProfileQuery } from "@/redux/api/partnerApi";
import { useUploadImageMutation } from "@/redux/api/uploadApi";
import { toast } from "sonner";
import {
  toVietnamDateTimeInputValue,
  fromVietnamDateTimeInputValue,
  isOvernightShift,
} from "@/lib/dateUtils";

export default function NewListingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromId = searchParams.get("from");

  const [createListingMutation, { isLoading: isSubmitting }] = useCreateListingMutation();
  const [uploadImageMutation, { isLoading: isUploading }] = useUploadImageMutation();
  const { data: partnerProfile } = useGetMyPartnerProfileQuery();
  const branches = partnerProfile?.branches || [];
  const [branchId, setBranchId] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const { data: sourceListing, isLoading: isLoadingSource } = useGetListingByIdQuery(
    { id: fromId || "" },
    { skip: !fromId }
  );

  const [title, setTitle] = useState("Túi Bánh Sừng Trâu & Donut Nướng Trong Ngày");
  const [description, setDescription] = useState("Gồm 2 croissant bơ Pháp và 2 donut chocolate nướng thơm lừng, còn hạn đến nửa đêm.");
  const [category, setCategory] = useState<FoodCategory>("BAKERY");
  const [originalPrice, setOriginalPrice] = useState(100000);
  const [discountPrice, setDiscountPrice] = useState(35000);
  const [quantity, setQuantity] = useState(6);
  const [unit, setUnit] = useState("túi (4 bánh)");
  const [expiryAt, setExpiryAt] = useState(() =>
    toVietnamDateTimeInputValue(new Date(Date.now() + 4 * 3600 * 1000))
  );
  const [pickupStartTime, setPickupStartTime] = useState("18:00");
  const [pickupEndTime, setPickupEndTime] = useState("21:30");
  const [pickupDefaultsApplied, setPickupDefaultsApplied] = useState(false);
  const [safetyNotes, setSafetyNotes] = useState("Bảo quản nhiệt độ phòng, nên hâm nóng lại trước khi dùng.");
  const [isVegetarianVerified, setIsVegetarianVerified] = useState(false);
  const [allergenStatus, setAllergenStatus] = useState<"UNKNOWN" | "CONTAINS" | "VERIFIED_FREE">("UNKNOWN");
  const [allergenContainsText, setAllergenContainsText] = useState("");
  const [floorPrice, setFloorPrice] = useState<number>(20000);
  const [discountStep, setDiscountStep] = useState<number>(5000);
  const [imageUrl, setImageUrl] = useState("https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600");

  useEffect(() => {
    if (!branchId && branches.length > 0) {
      const hq = branches.find((b) => b.isHeadquarters) || branches[0];
      if (hq) setBranchId(hq.id);
    }
  }, [branches, branchId]);

  useEffect(() => {
    if (partnerProfile && !pickupDefaultsApplied && !fromId) {
      const meta = (partnerProfile as any).metadata || {};
      const start = (partnerProfile as any).defaultPickupStart || meta.defaultPickupStart;
      const end = (partnerProfile as any).defaultPickupEnd || meta.defaultPickupEnd;
      if (start) setPickupStartTime(start);
      if (end) setPickupEndTime(end);
      setPickupDefaultsApplied(true);
    }
  }, [partnerProfile, pickupDefaultsApplied, fromId]);

  useEffect(() => {
    if (sourceListing) {
      setTitle(sourceListing.title);
      setDescription(sourceListing.description || "");
      setCategory(sourceListing.category);
      setOriginalPrice(sourceListing.originalPrice);
      setDiscountPrice(sourceListing.discountPrice);
      setQuantity(1); // Quán phải tự nhập số phần thực tế của lô mới
      setUnit(sourceListing.unit || "phần");
      if (sourceListing.imageUrls?.[0]) {
        setImageUrl(sourceListing.imageUrls[0]);
      }
      if (sourceListing.safetyNotes) {
        setSafetyNotes(sourceListing.safetyNotes);
      }
      if (sourceListing.pickupStartTime) setPickupStartTime(sourceListing.pickupStartTime);
      if (sourceListing.pickupEndTime) setPickupEndTime(sourceListing.pickupEndTime);
      if (sourceListing.floorPrice !== undefined && sourceListing.floorPrice !== null) setFloorPrice(sourceListing.floorPrice);
      if (sourceListing.discountStep !== undefined && sourceListing.discountStep !== null) setDiscountStep(sourceListing.discountStep);
      setIsVegetarianVerified(Boolean(sourceListing.isVegetarianVerified));
      // Khởi tạo hạn dùng mới cho ngày hôm nay (4 tiếng nữa) theo giờ Việt Nam
      setExpiryAt(toVietnamDateTimeInputValue(new Date(Date.now() + 4 * 3600 * 1000)));
      toast.info(
        `Đã nạp mẫu từ "${sourceListing.title}". Vui lòng nhập số phần thực tế và xác nhận hạn dùng mới.`
      );
    }
  }, [sourceListing]);

  const discountPercent = originalPrice > 0 ? Math.round(((originalPrice - discountPrice) / originalPrice) * 100) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isUploading) return;

    if (!Number.isInteger(quantity) || quantity < 1) {
      toast.error("Số lượng tồn phải là số nguyên dương (tối thiểu 1 phần).");
      return;
    }
    if (discountPrice > originalPrice) {
      toast.error("Giá bán giải cứu không được cao hơn giá gốc.");
      return;
    }
    if (floorPrice > discountPrice) {
      toast.error("Giá sàn trợ lý JEV không được vượt quá giá đang bán.");
      return;
    }
    if (discountStep <= 0) {
      toast.error("Bước giảm giá phải lớn hơn 0.");
      return;
    }

    const parsedAllergenContains = allergenContainsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      let finalImageUrl = imageUrl;
      if (imageFile) {
        const fd = new FormData();
        fd.append("image", imageFile);
        fd.append("folder", "foodsaver/listings");
        const uploaded = await uploadImageMutation(fd).unwrap();
        finalImageUrl = uploaded.url;
      }

      await createListingMutation({
        ...(branchId ? { branchId } : {}),
        title,
        description,
        category,
        originalPrice,
        discountPrice,
        quantity,
        unit,
        expiryAt: fromVietnamDateTimeInputValue(expiryAt),
        pickupStartTime,
        pickupEndTime,
        imageUrls: [finalImageUrl],
        safetyNotes,
        isVegetarianVerified,
        allergenInfo: {
          verified: allergenStatus === "VERIFIED_FREE",
          contains: allergenStatus === "CONTAINS" ? parsedAllergenContains : [],
          crossContaminationRisk: allergenStatus === "UNKNOWN",
        },
        floorPrice,
        discountStep,
      }).unwrap();

      toast.success("Đăng món giải cứu thành công! Hệ thống đã ghi nhận lô mới.");
      router.push("/partner/listings");
    } catch (err: any) {
      toast.error(err?.data?.message || "Đăng món thất bại. Vui lòng kiểm tra lại quyền đối tác.");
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
          Đăng món ăn giải cứu mới
        </h1>
        <p className="text-xs sm:text-sm text-stone-500">
          Chia sẻ thực phẩm cận date chuẩn an toàn với mức giá hấp dẫn để giảm thiểu lãng phí.
        </p>
      </div>

      {fromId && sourceListing && (
        <div className="space-y-2">
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#00615f] flex items-center justify-between gap-3 text-xs shadow-xs">
            <div className="flex items-center gap-2.5">
              <Sparkles className="size-4 shrink-0 text-emerald-600" />
              <span>
                Đang tạo lô mới từ mẫu: <strong>{sourceListing.title}</strong>. Lô mới có mã độc lập, không mang đơn/tồn/hạn cũ sang.
              </span>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-200/80 text-[#00615f] uppercase tracking-wider shrink-0">
              Đăng lại
            </span>
          </div>
          {(sourceListing.safetySuspended || sourceListing.hiddenByAdmin) && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
              Cảnh báo kiểm duyệt từ lô nguồn: {sourceListing.adminTakedownPublicReason || "Lô nguồn từng bị đình chỉ ATTP/kiểm duyệt. Vui lòng khắc phục trước khi mở bán lô mới."}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form (7 cols) */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 bg-white p-6 sm:p-7 rounded-3xl border border-stone-200/90 shadow-sm space-y-4">
          <div className="space-y-4">
            {branches.length > 0 && (
              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">
                  Chi nhánh phục vụ món ăn:
                </label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm font-bold text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#00615f]/20"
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
                Tên món ăn giải cứu <span className="text-rose-500">*</span>:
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

            <div className="grid grid-cols-2 gap-3">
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
                <label className="text-xs font-bold text-stone-700 block mb-1">Đơn vị tính:</label>
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm"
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
                <label className="text-xs font-bold text-stone-700 block mb-1">Số lượng tồn:</label>
                <input
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">Thời hạn hết hạn (Expiry):</label>
                <input
                  type="datetime-local"
                  value={expiryAt}
                  onChange={(e) => setExpiryAt(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-stone-700 block mb-1">Lấy từ:</label>
                  <input
                    type="time"
                    value={pickupStartTime}
                    onChange={(e) => setPickupStartTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 block mb-1">Đến:</label>
                  <input
                    type="time"
                    value={pickupEndTime}
                    onChange={(e) => setPickupEndTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs"
                  />
                </div>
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
              <label className="text-xs font-bold text-stone-700 block mb-1">Ghi chú an toàn & bảo quản:</label>
              <input
                type="text"
                value={safetyNotes}
                onChange={(e) => setSafetyNotes(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">Giá sàn trợ lý JEV (đ):</label>
                <input
                  type="number"
                  min={0}
                  value={floorPrice}
                  onChange={(e) => setFloorPrice(Number(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">Bước giảm mặc định (đ):</label>
                <input
                  type="number"
                  min={1000}
                  value={discountStep}
                  onChange={(e) => setDiscountStep(Number(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 space-y-2.5">
              <label className="text-xs font-bold text-stone-700 block">
                Trạng thái thành phần & dị nguyên (Quán chịu trách nhiệm xác nhận):
              </label>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "UNKNOWN", label: "Chưa rõ / có nguy cơ lẫn" },
                    { id: "CONTAINS", label: "Có chứa thành phần dị nguyên" },
                    { id: "VERIFIED_FREE", label: "Đã xác nhận an toàn" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAllergenStatus(opt.id)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                      allergenStatus === opt.id
                        ? "bg-[#00615f] text-white border-[#00615f]"
                        : "bg-white text-stone-600 border-stone-200 hover:bg-stone-100"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {allergenStatus === "CONTAINS" && (
                <input
                  type="text"
                  value={allergenContainsText}
                  onChange={(e) => setAllergenContainsText(e.target.value)}
                  placeholder="Nhập thành phần dị nguyên, cách nhau bởi dấu phẩy (vd: Đậu phộng, Sữa, Gluten)"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs"
                />
              )}
            </div>

            <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-stone-50 border border-stone-200 text-xs font-bold text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isVegetarianVerified}
                onChange={(e) => setIsVegetarianVerified(e.target.checked)}
                className="size-4 accent-[#00615f]"
              />
              <span>Xác nhận món chay thuần (hiển thị cho khách lọc chay nghiêm ngặt)</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || isUploading}
            className="w-full mt-4 py-3.5 rounded-2xl bg-[#00615f] hover:bg-[#089184] text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg transition disabled:opacity-60"
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" />
                <span>Đang phân tích AI & Lưu món...</span>
              </span>
            ) : (
              <>
                <CheckCircle2 className="size-4" />
                <span>Đăng Món Giải Cứu Ngay</span>
              </>
            )}
          </button>
        </form>

        {/* Live Preview (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-stone-500 uppercase tracking-wider">
            <Sparkles className="size-3.5 text-emerald-600" />
            <span>Thẻ xem trước trên trang khách</span>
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
                <span className="text-xs font-bold text-[#00615f] block">Quán của bạn</span>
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

