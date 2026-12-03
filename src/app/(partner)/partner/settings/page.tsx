"use client";

import React, { useState, useEffect } from "react";
import {
  Store,
  ShieldCheck,
  MapPin,
  Clock,
  Phone,
  Save,
  Loader2,
  Building2,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  useGetMyPartnerProfileQuery,
  useUpdateMyPartnerProfileMutation,
  useAddMyBranchMutation,
  useUpdateMyBranchMutation,
  useDeleteMyBranchMutation,
} from "@/redux/api/partnerApi";
import { AddressSearchInput, MapLocationPicker } from "@/components/location";

export default function PartnerSettingsPage() {
  const { data: realProfile, isLoading } = useGetMyPartnerProfileQuery();
  const [updateProfileMutation, { isLoading: isUpdating }] = useUpdateMyPartnerProfileMutation();
  const [addBranchMutation, { isLoading: isAddingBranch }] = useAddMyBranchMutation();
  const [updateBranchMutation] = useUpdateMyBranchMutation();
  const [deleteBranchMutation] = useDeleteMyBranchMutation();
  const profile = realProfile;

  const [showAddBranch, setShowAddBranch] = useState(false);
  const [newBranchName, setNewBranchName] = useState("");
  const [newBranchPhone, setNewBranchPhone] = useState("");
  const [newBranchAddress, setNewBranchAddress] = useState("");
  const [newBranchLat, setNewBranchLat] = useState(10.7769);
  const [newBranchLng, setNewBranchLng] = useState(106.7009);

  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState<number | undefined>(undefined);
  const [lng, setLng] = useState<number | undefined>(undefined);
  const [defaultPickupStart, setDefaultPickupStart] = useState("18:00");
  const [defaultPickupEnd, setDefaultPickupEnd] = useState("21:30");
  const [pickupInstructions, setPickupInstructions] = useState("");

  useEffect(() => {
    if (realProfile) {
      setBusinessName(realProfile.businessName || "");
      setPhone(realProfile.phone || "");
      setAddress(realProfile.address || "");
      if (realProfile.lat !== undefined) setLat(Number(realProfile.lat));
      if (realProfile.lng !== undefined) setLng(Number(realProfile.lng));
      const meta = (realProfile as any).metadata;
      if (meta?.defaultPickupStart) setDefaultPickupStart(meta.defaultPickupStart);
      if (meta?.defaultPickupEnd) setDefaultPickupEnd(meta.defaultPickupEnd);
      setPickupInstructions(meta?.pickupInstructions ?? "");
    }
  }, [realProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfileMutation({
        businessName: businessName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        ...(lat !== undefined && lng !== undefined ? { lat, lng } : {}),
        defaultPickupStart,
        defaultPickupEnd,
        pickupInstructions: pickupInstructions.trim(),
      }).unwrap();
      toast.success("Đã lưu thông tin cài đặt cửa hàng thành công!");
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || "Lưu thông tin thất bại");
    }
  };

  if (isLoading && !profile) {
    return (
      <div className="flex items-center justify-center p-16">
        <Loader2 className="size-6 animate-spin text-[#00615f]" />
      </div>
    );
  }


  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 p-16 text-center">
        <Store className="size-10 text-stone-300" />
        <p className="text-sm font-bold text-stone-700">Chưa có hồ sơ đối tác để hiển thị.</p>
        <a href="/partner/apply" className="text-xs font-bold text-[#00615f] hover:underline">Nộp hồ sơ đối tác</a>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-[#00615f] tracking-tight">
          Hồ sơ kinh doanh &amp; Cửa hàng
        </h1>
        <p className="text-xs sm:text-sm text-stone-500">
          Quản lý thông tin hiển thị, khung giờ đón khách và hồ sơ an toàn thực phẩm đã được xác thực.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Card 1: Pháp lý & ATTP (Read-only verified status) */}
        <div className="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-emerald-600" />
              <h2 className="text-sm font-extrabold text-stone-900">
                Hồ sơ pháp lý & Chứng nhận ATTP đã kiểm định
              </h2>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
              ✓ Đã xác thực
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200">
              <span className="text-stone-400 block mb-1 font-bold">Mã số ĐKKD / MST:</span>
              <span className="font-mono font-bold text-stone-800">{profile.businessLicenseNo}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200">
              <span className="text-stone-400 block mb-1 font-bold">Mã khu vực GPS:</span>
              <span className="font-mono font-bold text-[#00615f]">{profile.geohash}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-stone-600 block">Ảnh Giấy phép kinh doanh:</span>
              <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-stone-100 border border-stone-200">
                <img src={profile.businessLicenseUrl} alt="GPKD" className="w-full h-full object-cover" />
              </div>
            </div>
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-stone-600 block">Ảnh Chứng nhận Vệ sinh ATTP:</span>
              <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-stone-100 border border-stone-200">
                <img src={profile.foodSafetyCertUrl} alt="ATTP" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Thông tin liên hệ & Đón khách */}
        <div className="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-sm space-y-4">
          <h2 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
            <Store className="size-4 text-[#00615f]" />
            <span>Thông tin liên hệ & Điểm nhận hàng</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-stone-700 block mb-1">
                Tên thương hiệu hiển thị:
              </label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#00615f]/20"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-stone-700 block mb-1">
                Số điện thoại liên hệ:
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#00615f]/20"
              />
            </div>

            <div className="sm:col-span-2 space-y-3">
              <label className="text-xs font-bold text-stone-700 block">
                Địa chỉ đón khách (đồng bộ tọa độ bản đồ):
              </label>
              <AddressSearchInput
                initialValue={address}
                placeholder="Nhập địa chỉ đón khách..."
                onSelect={(item) => {
                  setAddress(item.fullAddress || item.name);
                  setLat(item.lat);
                  setLng(item.lng);
                }}
              />
              {lat !== undefined && lng !== undefined && (
                <div className="rounded-2xl overflow-hidden border border-stone-200">
                  <MapLocationPicker
                    initialLat={lat}
                    initialLng={lng}
                    onLocationChange={(loc) => {
                      setLat(loc.lat);
                      setLng(loc.lng);
                      if (loc.address) setAddress(loc.address);
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Card 3: Khung giờ nhận hàng mặc định & Hướng dẫn */}
        <div className="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-sm space-y-4">
          <h2 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
            <Clock className="size-4 text-[#00615f]" />
            <span>Khung giờ đón khách nhận đồ cố định</span>
          </h2>

          <div className="grid grid-cols-2 gap-4 max-w-sm">
            <div>
              <label className="text-xs font-bold text-stone-700 block mb-1">Giờ bắt đầu:</label>
              <input
                type="time"
                value={defaultPickupStart}
                onChange={(e) => setDefaultPickupStart(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs font-bold"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-stone-700 block mb-1">Giờ kết thúc:</label>
              <input
                type="time"
                value={defaultPickupEnd}
                onChange={(e) => setDefaultPickupEnd(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs font-bold"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-stone-700 block mb-1">
              Hướng dẫn gửi xe & nhận hàng cho khách:
            </label>
            <textarea
              rows={3}
              value={pickupInstructions}
              onChange={(e) => setPickupInstructions(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#00615f]/20"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isUpdating}
            className="px-6 py-3 rounded-2xl bg-[#00615f] hover:bg-[#089184] text-white text-xs font-bold shadow-md transition flex items-center gap-2 active:scale-95 disabled:opacity-60 cursor-pointer"
          >
            {isUpdating ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            <span>{isUpdating ? "Đang lưu..." : "Lưu thay đổi cài đặt"}</span>
          </button>
        </div>
      </form>

      {/* Quản lý đa chi nhánh */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/80 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div>
            <h2 className="font-extrabold text-stone-900 text-base flex items-center gap-2">
              <Building2 className="size-4 text-[#00615f]" />
              <span>Quản lý chi nhánh ({profile?.branches?.length || 0} chi nhánh)</span>
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Bật/tắt nhận đơn theo từng chi nhánh hoặc thêm chi nhánh mới cho chuỗi cửa hàng.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddBranch((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-[#00615f] border border-emerald-200 text-xs font-bold transition cursor-pointer shrink-0"
          >
            <Plus className="size-4" />
            <span>{showAddBranch ? "Đóng form" : "Thêm chi nhánh mới"}</span>
          </button>
        </div>

        {showAddBranch && (
          <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">Tên chi nhánh *:</label>
                <input
                  type="text"
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  placeholder="VD: Chi nhánh Sơn Trà"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-xs font-medium"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">Số điện thoại *:</label>
                <input
                  type="tel"
                  value={newBranchPhone}
                  onChange={(e) => setNewBranchPhone(e.target.value)}
                  placeholder="0901234567"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-xs font-medium"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-stone-700 block mb-1">Tìm vị trí chi nhánh trên bản đồ *:</label>
                <AddressSearchInput
                  initialValue={newBranchAddress}
                  placeholder="Nhập tên quán hoặc địa chỉ chi nhánh..."
                  onSelect={(item) => {
                    setNewBranchLat(item.lat);
                    setNewBranchLng(item.lng);
                    setNewBranchAddress(item.fullAddress || item.name);
                  }}
                />
                <div className="mt-2 rounded-2xl overflow-hidden border border-stone-200">
                  <MapLocationPicker
                    initialLat={newBranchLat}
                    initialLng={newBranchLng}
                    onLocationChange={(loc) => {
                      setNewBranchLat(loc.lat);
                      setNewBranchLng(loc.lng);
                      if (loc.address) setNewBranchAddress(loc.address);
                    }}
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={isAddingBranch}
                onClick={async () => {
                  if (!newBranchName.trim() || !newBranchPhone.trim() || !newBranchAddress.trim()) {
                    toast.error("Vui lòng điền đầy đủ tên, SĐT và địa chỉ chi nhánh.");
                    return;
                  }
                  try {
                    await addBranchMutation({
                      branchName: newBranchName.trim(),
                      phone: newBranchPhone.trim(),
                      address: newBranchAddress.trim(),
                      lat: newBranchLat,
                      lng: newBranchLng,
                    }).unwrap();
                    toast.success("Đã thêm chi nhánh mới!");
                    setNewBranchName("");
                    setNewBranchPhone("");
                    setNewBranchAddress("");
                    setShowAddBranch(false);
                  } catch (err: any) {
                    toast.error(err?.data?.message || "Không thể thêm chi nhánh");
                  }
                }}
                className="px-5 py-2 rounded-xl bg-[#00615f] hover:bg-[#089184] text-white text-xs font-bold transition disabled:opacity-60 cursor-pointer"
              >
                {isAddingBranch ? "Đang thêm..." : "Xác nhận thêm chi nhánh"}
              </button>
            </div>
          </div>
        )}

        <div className="space-y-2.5">
          {(profile?.branches || []).map((b) => (
            <div
              key={b.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-stone-200 bg-stone-50/50"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-stone-900">{b.branchName}</span>
                  {b.isHeadquarters && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      Chính
                    </span>
                  )}
                </div>
                <div className="text-xs text-stone-600">{b.address}</div>
                <div className="text-[11px] text-stone-500">SĐT: {b.phone}</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await updateBranchMutation({
                        branchId: b.id,
                        body: { isOpen: !b.isOpen },
                      }).unwrap();
                      toast.success(
                        b.isOpen ? `Đã tạm đóng "${b.branchName}"` : `Đã mở lại "${b.branchName}"`
                      );
                    } catch (err: any) {
                      toast.error(err?.data?.message || "Không thể đổi trạng thái chi nhánh");
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    b.isOpen !== false
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                      : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                  }`}
                >
                  {b.isOpen !== false ? "Đang mở bán" : "Tạm nghỉ"}
                </button>
                {!b.isHeadquarters && (profile?.branches?.length || 0) > 1 && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await deleteBranchMutation(b.id).unwrap();
                        toast.success(`Đã ngưng hoạt động "${b.branchName}"`);
                      } catch (err: any) {
                        toast.error(err?.data?.message || "Không thể xóa chi nhánh");
                      }
                    }}
                    className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50 border border-rose-200 cursor-pointer"
                    title="Ngưng hoạt động chi nhánh"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
