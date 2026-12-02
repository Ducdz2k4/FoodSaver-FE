"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Store,
  ShieldCheck,
  AlertCircle,
  FileCheck2,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
  Building2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  useApplyPartnerMutation,
  useGetMyPartnerProfileQuery,
} from "@/redux/api/partnerApi";
import { useUploadImageMutation } from "@/redux/api/uploadApi";
import { ImageUploadInput } from "@/components/common/ImageUploadInput";
import { AddressSearchInput, MapLocationPicker } from "@/components/location";
import { SimpleUserSelect } from "@/components/user-component/common/UserSelect";
import { BusinessType } from "@/types/contract";
import { toast } from "sonner";

interface BranchFormItem {
  localId: string;
  branchName: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  isHeadquarters: boolean;
  useCustomDocs: boolean;
  businessLicenseUrl: string;
  foodSafetyCertUrl: string;
  businessLicenseFile: File | null;
  foodSafetyCertFile: File | null;
}

function createEmptyBranch(index: number, isHeadquarters = false): BranchFormItem {
  return {
    localId: `branch-${Date.now()}-${index}`,
    branchName: isHeadquarters ? "Cơ sở chính" : `Chi nhánh ${index + 1}`,
    phone: "",
    address: "",
    lat: 10.7769,
    lng: 106.7009,
    isHeadquarters,
    useCustomDocs: false,
    businessLicenseUrl: "",
    foodSafetyCertUrl: "",
    businessLicenseFile: null,
    foodSafetyCertFile: null,
  };
}

export default function PartnerApplyPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const { data: partnerProfile, isLoading: isProfileLoading } = useGetMyPartnerProfileQuery(undefined, {
    skip: !isAuthenticated,
  });

  const [applyPartnerMutation, { isLoading: isSubmitting }] = useApplyPartnerMutation();
  const [uploadImageMutation, { isLoading: isUploadingImages }] = useUploadImageMutation();
  const [businessLicenseFile, setBusinessLicenseFile] = useState<File | null>(null);
  const [foodSafetyCertFile, setFoodSafetyCertFile] = useState<File | null>(null);

  const [businessName, setBusinessName] = useState("");
  const [businessLicenseNo, setBusinessLicenseNo] = useState("");
  const [businessType, setBusinessType] = useState<BusinessType>("BAKERY");
  const [customBusinessType, setCustomBusinessType] = useState("");
  const [businessLicenseUrl, setBusinessLicenseUrl] = useState("");
  const [foodSafetyCertUrl, setFoodSafetyCertUrl] = useState("");
  const [branches, setBranches] = useState<BranchFormItem[]>([
    createEmptyBranch(0, true),
  ]);
  const [hasAgreed, setHasAgreed] = useState(false);

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.replace(`/login?redirect=${encodeURIComponent("/partner/apply")}`);
    }
  }, [isAuthLoading, isAuthenticated, router]);

  useEffect(() => {
    if (partnerProfile) {
      if (partnerProfile.verificationStatus === "VERIFIED") {
        router.replace("/partner/dashboard");
      } else if (partnerProfile.verificationStatus === "PENDING") {
        router.replace("/partner/apply/pending");
      } else if (partnerProfile.verificationStatus === "REJECTED") {
        setBusinessName(partnerProfile.businessName || "");
        setBusinessLicenseNo(partnerProfile.businessLicenseNo || "");
        setBusinessType(partnerProfile.businessType || "BAKERY");
        setCustomBusinessType(partnerProfile.metadata?.customBusinessType || "");
        setBusinessLicenseUrl(partnerProfile.businessLicenseUrl || "");
        setFoodSafetyCertUrl(partnerProfile.foodSafetyCertUrl || "");

        if (Array.isArray(partnerProfile.branches) && partnerProfile.branches.length > 0) {
          setBranches(
            partnerProfile.branches.map((b, idx) => ({
              localId: b.id || `branch-${idx}`,
              branchName: b.branchName || `Chi nhánh ${idx + 1}`,
              phone: b.phone || "",
              address: b.address || "",
              lat: Number(b.lat || 10.7769),
              lng: Number(b.lng || 106.7009),
              isHeadquarters: Boolean(b.isHeadquarters ?? idx === 0),
              useCustomDocs: Boolean(b.businessLicenseUrl || b.foodSafetyCertUrl),
              businessLicenseUrl: b.businessLicenseUrl || "",
              foodSafetyCertUrl: b.foodSafetyCertUrl || "",
              businessLicenseFile: null,
              foodSafetyCertFile: null,
            }))
          );
        } else {
          setBranches([
            {
              localId: "branch-0",
              branchName: partnerProfile.businessName ? `${partnerProfile.businessName} - Cơ sở chính` : "Cơ sở chính",
              phone: partnerProfile.phone || user?.phone || "",
              address: partnerProfile.address || "",
              lat: Number(partnerProfile.lat || 10.7769),
              lng: Number(partnerProfile.lng || 106.7009),
              isHeadquarters: true,
              useCustomDocs: false,
              businessLicenseUrl: "",
              foodSafetyCertUrl: "",
              businessLicenseFile: null,
              foodSafetyCertFile: null,
            },
          ]);
        }
      }
    } else if (user) {
      setBranches((prev) =>
        prev.map((b, idx) =>
          idx === 0
            ? {
                ...b,
                address: b.address || user.address || "",
                phone: b.phone || user.phone || "",
              }
            : b
        )
      );
    }
  }, [partnerProfile, user, router]);

  const isRejected = partnerProfile?.verificationStatus === "REJECTED";

  const updateBranch = (localId: string, patch: Partial<BranchFormItem>) => {
    setBranches((prev) =>
      prev.map((b) => (b.localId === localId ? { ...b, ...patch } : b))
    );
  };

  const handleAddBranch = () => {
    setBranches((prev) => [...prev, createEmptyBranch(prev.length, false)]);
  };

  const handleRemoveBranch = (localId: string) => {
    setBranches((prev) => {
      if (prev.length <= 1) return prev;
      const filtered = prev.filter((b) => b.localId !== localId);
      if (!filtered.some((b) => b.isHeadquarters) && filtered[0]) {
        filtered[0] = { ...filtered[0], isHeadquarters: true };
      }
      return filtered;
    });
  };

  const uploadIfFile = async (
    file: File | null,
    currentUrl: string,
    folder: string
  ): Promise<string> => {
    if (!file) return currentUrl;
    const fd = new FormData();
    fd.append("image", file);
    fd.append("folder", folder);
    const uploaded = await uploadImageMutation(fd).unwrap();
    return uploaded.url;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      toast.error("Vui lòng đăng nhập trước khi nộp hồ sơ đối tác!");
      router.push("/login?redirect=/partner/apply");
      return;
    }

    if (!businessLicenseUrl) {
      toast.error("Vui lòng tải lên ảnh Giấy phép kinh doanh (GPKD) của cơ sở chính!");
      return;
    }

    if (!foodSafetyCertUrl) {
      toast.error("Vui lòng tải lên ảnh Giấy chứng nhận cơ sở đủ điều kiện ATTP!");
      return;
    }

    if (businessType === "OTHER" && !customBusinessType.trim()) {
      toast.error("Vui lòng nhập loại hình kinh doanh cụ thể của bạn.");
      return;
    }

    for (let i = 0; i < branches.length; i++) {
      const b = branches[i];
      if (!b.branchName.trim() || b.branchName.trim().length < 2) {
        toast.error(`Vui lòng nhập tên cho chi nhánh #${i + 1}`);
        return;
      }
      if (!b.phone.trim() || b.phone.trim().length < 8) {
        toast.error(`Vui lòng nhập số điện thoại hợp lệ cho "${b.branchName}"`);
        return;
      }
      if (!b.address.trim() || b.address.trim().length < 5) {
        toast.error(`Vui lòng chọn địa chỉ trên bản đồ cho "${b.branchName}"`);
        return;
      }
    }

    if (!hasAgreed) {
      toast.error("Vui lòng tích vào cam kết vệ sinh an toàn thực phẩm.");
      return;
    }

    try {
      const finalBusinessLicenseUrl = await uploadIfFile(
        businessLicenseFile,
        businessLicenseUrl,
        "foodsaver/licenses"
      );
      const finalFoodSafetyCertUrl = await uploadIfFile(
        foodSafetyCertFile,
        foodSafetyCertUrl,
        "foodsaver/certificates"
      );

      const finalBranches = [];
      for (const b of branches) {
        const branchLicense = b.useCustomDocs && b.businessLicenseUrl
          ? await uploadIfFile(b.businessLicenseFile, b.businessLicenseUrl, "foodsaver/licenses")
          : null;
        const branchSafety = b.useCustomDocs && b.foodSafetyCertUrl
          ? await uploadIfFile(b.foodSafetyCertFile, b.foodSafetyCertUrl, "foodsaver/certificates")
          : null;

        finalBranches.push({
          branchName: b.branchName.trim(),
          phone: b.phone.trim(),
          address: b.address.trim(),
          lat: b.lat,
          lng: b.lng,
          isHeadquarters: b.isHeadquarters,
          businessLicenseUrl: branchLicense,
          foodSafetyCertUrl: branchSafety,
        });
      }

      const primaryBranch = finalBranches.find((b) => b.isHeadquarters) || finalBranches[0];

      await applyPartnerMutation({
        businessName: businessName.trim(),
        businessLicenseNo: businessLicenseNo.trim(),
        businessLicenseUrl: finalBusinessLicenseUrl,
        foodSafetyCertUrl: finalFoodSafetyCertUrl,
        businessType,
        ...(businessType === "OTHER" && customBusinessType.trim()
          ? { customBusinessType: customBusinessType.trim() }
          : {}),
        address: primaryBranch.address,
        lat: primaryBranch.lat,
        lng: primaryBranch.lng,
        phone: primaryBranch.phone,
        branches: finalBranches,
      }).unwrap();

      toast.success("Nộp hồ sơ đối tác F&B thành công! Vui lòng chờ Ban Quản Trị thẩm định.");
      router.push("/partner/apply/pending");
    } catch (err: any) {
      toast.error(err?.data?.message || "Nộp hồ sơ thất bại. Vui lòng kiểm tra lại thông tin.");
    }
  };

  if (isAuthLoading || isProfileLoading) {
    return (
      <div className="min-h-screen bg-[#f9f3f0] flex items-center justify-center p-4">
        <div className="flex items-center gap-2 text-[#00615f] font-bold text-sm">
          <Loader2 className="size-6 animate-spin" />
          <span>Đang kiểm tra hồ sơ đối tác...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f9f3f0] pt-28 pb-28 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100/90 text-emerald-800 text-xs font-bold">
            <ShieldCheck className="size-3.5" />
            <span>MÔ HÌNH B2C • ĐỐI TÁC F&amp;B ĐÃ KIỂM ĐỊNH</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#00615f] tracking-tight">
            Đăng Ký Hồ Sơ Đối Tác Bán Hàng
          </h1>
          <p className="text-xs sm:text-sm text-stone-600">
            Dành cho tiệm bánh, nhà hàng, quán ăn và chuỗi nhiều chi nhánh có đầy đủ giấy phép kinh doanh &amp; chứng nhận ATTP.
          </p>
        </div>

        {isRejected && (
          <div className="bg-rose-50 border border-rose-200 rounded-3xl p-5 flex items-start gap-3">
            <AlertCircle className="size-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm">
              <strong className="text-rose-900 font-bold block">
                Hồ sơ của bạn bị từ chối xét duyệt trước đó:
              </strong>
              <p className="text-rose-700">
                Lý do từ Admin: <em>&quot;{partnerProfile?.rejectionReason || "Thiếu hoặc mờ giấy tờ pháp lý"}&quot;</em>. Vui lòng cập nhật lại thông tin &amp; chứng từ.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Card 1: Thông tin thương hiệu & pháp nhân */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/90 shadow-sm space-y-4">
            <h2 className="font-extrabold text-stone-900 text-base flex items-center gap-2">
              <Store className="size-4 text-[#00615f]" />
              <span>1. Thông tin thương hiệu &amp; pháp nhân</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-stone-700 block mb-1">
                  Tên thương hiệu / Chuỗi cửa hàng <span className="text-rose-500">*</span>:
                </label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Ví dụ: Tiệm Bánh Mùa Thu (Autumn Bakery)"
                  className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#00615f]/20"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">
                  Mã số ĐKKD / Mã số thuế <span className="text-rose-500">*</span>:
                </label>
                <input
                  type="text"
                  required
                  value={businessLicenseNo}
                  onChange={(e) => setBusinessLicenseNo(e.target.value)}
                  placeholder="0315678910"
                  className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#00615f]/20"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">
                  Loại hình kinh doanh <span className="text-rose-500">*</span>:
                </label>
                <SimpleUserSelect
                  value={businessType}
                  onChange={(val) => setBusinessType(val as BusinessType)}
                  options={[
                    { value: "BAKERY", label: "Tiệm bánh (Bakery)" },
                    { value: "RESTAURANT", label: "Nhà hàng / Quán ăn" },
                    { value: "CONVENIENCE_STORE", label: "Cửa hàng tiện lợi" },
                    { value: "SUPERMARKET", label: "Siêu thị thực phẩm" },
                    { value: "OTHER", label: "Khác (Tự nhập loại hình)" },
                  ]}
                />
                {businessType === "OTHER" && (
                  <input
                    type="text"
                    required
                    value={customBusinessType}
                    onChange={(e) => setCustomBusinessType(e.target.value)}
                    placeholder="Nhập loại hình kinh doanh (VD: Quán cơm văn phòng, Tiệm trà sữa...)"
                    className="mt-2 w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#00615f]/20"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Danh sách chi nhánh (Hỗ trợ nhiều chi nhánh với tên, SĐT, địa chỉ bản đồ & giấy tờ riêng) */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/90 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-extrabold text-stone-900 text-base flex items-center gap-2">
                  <Building2 className="size-4 text-[#00615f]" />
                  <span>2. Danh sách chi nhánh ({branches.length} chi nhánh)</span>
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Mỗi chi nhánh có tên gọi, số điện thoại, địa chỉ ghim bản đồ riêng và tùy chọn giấy tờ ATTP/GPKD riêng.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddBranch}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-50 hover:bg-emerald-100 text-[#00615f] border border-emerald-200 text-xs font-bold transition cursor-pointer shrink-0"
              >
                <Plus className="size-4" />
                <span>Thêm chi nhánh</span>
              </button>
            </div>

            <div className="space-y-5">
              {branches.map((branch, idx) => (
                <div
                  key={branch.localId}
                  className="p-5 rounded-2xl bg-stone-50/70 border border-stone-200 space-y-4"
                >
                  <div className="flex items-center justify-between gap-3 pb-2 border-b border-stone-200/80">
                    <div className="flex items-center gap-2">
                      <span className="size-6 rounded-full bg-[#00615f] text-white text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-sm text-stone-900">
                        {branch.branchName || `Chi nhánh ${idx + 1}`}
                      </span>
                      {branch.isHeadquarters && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          Cơ sở chính
                        </span>
                      )}
                    </div>

                    {branches.length > 1 && !branch.isHeadquarters && (
                      <button
                        type="button"
                        onClick={() => handleRemoveBranch(branch.localId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                        <span>Xóa</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-stone-700 block mb-1">
                        Tên chi nhánh <span className="text-rose-500">*</span>:
                      </label>
                      <input
                        type="text"
                        required
                        value={branch.branchName}
                        onChange={(e) =>
                          updateBranch(branch.localId, { branchName: e.target.value })
                        }
                        placeholder="VD: Chi nhánh Hải Châu"
                        className="w-full px-4 py-2.5 rounded-2xl bg-white border border-stone-200 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#00615f]/20"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-stone-700 block mb-1">
                        Số điện thoại chi nhánh <span className="text-rose-500">*</span>:
                      </label>
                      <input
                        type="tel"
                        required
                        value={branch.phone}
                        onChange={(e) =>
                          updateBranch(branch.localId, { phone: e.target.value })
                        }
                        placeholder="Nhập số điện thoại liên hệ chi nhánh"
                        className="w-full px-4 py-2.5 rounded-2xl bg-white border border-stone-200 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#00615f]/20"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-bold text-stone-700 block mb-1">
                        Địa chỉ đón khách lấy món <span className="text-rose-500">*</span>:
                      </label>
                      <input
                        type="text"
                        required
                        value={branch.address}
                        onChange={(e) =>
                          updateBranch(branch.localId, { address: e.target.value })
                        }
                        placeholder="Tìm ở ô bản đồ bên dưới hoặc nhập chi tiết số nhà, đường, quận..."
                        className="w-full px-4 py-2.5 rounded-2xl bg-white border border-stone-200 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#00615f]/20"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-2.5">
                      <label className="text-xs font-bold text-stone-700 block">
                        Tìm vị trí chi nhánh trên bản đồ (theo tên quán / địa chỉ):
                      </label>
                      <AddressSearchInput
                        initialValue={branch.address}
                        placeholder="Nhập tên quán hoặc địa chỉ chi nhánh để tìm trên bản đồ..."
                        onSelect={(item) => {
                          updateBranch(branch.localId, {
                            lat: item.lat,
                            lng: item.lng,
                            address: item.fullAddress || item.name,
                          });
                        }}
                      />
                      <div className="rounded-2xl overflow-hidden border border-stone-200">
                        <MapLocationPicker
                          initialLat={branch.lat}
                          initialLng={branch.lng}
                          onLocationChange={(loc) => {
                            updateBranch(branch.localId, {
                              lat: loc.lat,
                              lng: loc.lng,
                              ...(loc.address ? { address: loc.address } : {}),
                            });
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Tùy chọn giấy tờ ATTP/GPKD riêng cho chi nhánh */}
                  {!branch.isHeadquarters && (
                    <div className="pt-2 space-y-3">
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-stone-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={branch.useCustomDocs}
                          onChange={(e) =>
                            updateBranch(branch.localId, { useCustomDocs: e.target.checked })
                          }
                          className="size-4 accent-[#00615f]"
                        />
                        <span>
                          Chi nhánh này có Giấy phép kinh doanh / Chứng nhận ATTP riêng (nếu bỏ trống sẽ dùng chung giấy tờ cơ sở chính)
                        </span>
                      </label>

                      {branch.useCustomDocs && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                          <ImageUploadInput
                            label="GPKD chi nhánh (tùy chọn):"
                            value={branch.businessLicenseUrl}
                            onChange={(url) =>
                              updateBranch(branch.localId, { businessLicenseUrl: url })
                            }
                            onFileSelect={(file) =>
                              updateBranch(branch.localId, { businessLicenseFile: file })
                            }
                            deferUpload
                            folder="foodsaver/licenses"
                            aspectRatio="portrait"
                          />
                          <ImageUploadInput
                            label="Chứng nhận ATTP chi nhánh (tùy chọn):"
                            value={branch.foodSafetyCertUrl}
                            onChange={(url) =>
                              updateBranch(branch.localId, { foodSafetyCertUrl: url })
                            }
                            onFileSelect={(file) =>
                              updateBranch(branch.localId, { foodSafetyCertFile: file })
                            }
                            deferUpload
                            folder="foodsaver/certificates"
                            aspectRatio="portrait"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Card 3: Hồ sơ pháp lý & Chứng nhận ATTP chung của cơ sở chính */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/90 shadow-sm space-y-4">
            <h2 className="font-extrabold text-stone-900 text-base flex items-center gap-2">
              <FileCheck2 className="size-4 text-[#00615f]" />
              <span>3. Hồ sơ pháp lý &amp; Chứng nhận ATTP cơ sở chính (Bắt buộc)</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <ImageUploadInput
                label="Ảnh Scan Giấy phép kinh doanh (GPKD) *:"
                value={businessLicenseUrl}
                onChange={(url) => setBusinessLicenseUrl(url)}
                onFileSelect={(file) => setBusinessLicenseFile(file)}
                deferUpload
                folder="foodsaver/licenses"
                aspectRatio="portrait"
              />

              <div>
                <ImageUploadInput
                  label="Ảnh Giấy chứng nhận cơ sở đủ điều kiện ATTP *:"
                  value={foodSafetyCertUrl}
                  onChange={(url) => setFoodSafetyCertUrl(url)}
                  onFileSelect={(file) => setFoodSafetyCertFile(file)}
                  deferUpload
                  folder="foodsaver/certificates"
                  aspectRatio="portrait"
                />
                <p className="text-[11px] text-stone-500 mt-1.5">
                  Ảnh chứng nhận này được cache tạm trên trình duyệt và chỉ tải lên máy chủ khi bạn bấm nộp hồ sơ.
                </p>
              </div>
            </div>
          </div>

          {/* Card 4: Cam kết */}
          <div className="bg-emerald-50/80 p-5 rounded-3xl border border-emerald-100 flex items-start gap-3">
            <input
              type="checkbox"
              id="agree"
              checked={hasAgreed}
              onChange={(e) => setHasAgreed(e.target.checked)}
              className="mt-0.5 size-4 accent-[#00615f] shrink-0 cursor-pointer"
            />
            <label htmlFor="agree" className="text-xs text-emerald-950 font-medium leading-relaxed cursor-pointer">
              Tôi cam kết toàn bộ thông tin các chi nhánh và giấy tờ pháp lý (GPKD, Chứng nhận ATTP) là chính xác và hợp lệ. Thực phẩm đăng bán trên FoodSaver cam kết còn hạn sử dụng, bảo quản đúng quy chuẩn vệ sinh an toàn thực phẩm.
            </label>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || isUploadingImages}
            className="w-full py-4 rounded-full bg-[#00615f] hover:bg-[#089184] text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-xl hover:shadow-2xl transition-all active:scale-98 disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting || isUploadingImages ? (
              <span className="flex items-center gap-2">
                <Loader2 className="size-5 animate-spin" />
                <span>
                  {isUploadingImages ? "Đang tải ảnh chứng từ lên hệ thống..." : "Đang gửi hồ sơ thẩm định..."}
                </span>
              </span>
            ) : (
              <>
                <CheckCircle2 className="size-5" />
                <span>
                  {isRejected
                    ? "Cập Nhật Và Nộp Lại Hồ Sơ"
                    : `Nộp Hồ Sơ Đối Tác (${branches.length} chi nhánh)`}
                </span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
