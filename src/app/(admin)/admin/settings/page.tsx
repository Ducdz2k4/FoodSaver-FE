"use client";

import React, { useState, useEffect } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/admin/ui/card";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { Label } from "@/components/admin/ui/label";
import {
  useGetAdminSettingsQuery,
  useUpdateAdminSettingsMutation,
} from "@/redux/api/admin/adminDashboardApi";
import { toast } from "sonner";
import {
  Settings,
  Percent,
  Wallet,
  ShieldAlert,
  Loader2,
  CheckCircle2,
  Phone,
  Mail,
  Building,
} from "lucide-react";

export default function AdminSettingsPage() {
  const { data: settings, isLoading, isFetching } = useGetAdminSettingsQuery();
  const [updateSettingsMutation, { isLoading: isUpdating }] = useUpdateAdminSettingsMutation();

  const [formData, setFormData] = useState({
    appName: "FoodSaver Vietnam",
    adminEmail: "admin@foodsaver.vn",
    supportHotline: "1900 6868",
    platformFeePercentage: 10,
    minPayoutAmount: 50000,
    maintenanceMode: false,
  });

  useEffect(() => {
    if (settings) {
      setFormData({
        appName: settings.appName || "FoodSaver Vietnam",
        adminEmail: settings.adminEmail || "admin@foodsaver.vn",
        supportHotline: settings.supportHotline || "1900 6868",
        platformFeePercentage: settings.platformFeePercentage ?? 10,
        minPayoutAmount: settings.minPayoutAmount ?? 50000,
        maintenanceMode: settings.maintenanceMode ?? false,
      });
    }
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.platformFeePercentage < 0 || formData.platformFeePercentage > 50) {
      toast.error("Tỷ lệ hoa hồng nền tảng phải nằm trong khoảng từ 0% đến 50%!");
      return;
    }

    if (formData.minPayoutAmount < 10000) {
      toast.error("Hạn mức rút tiền tối thiểu không được dưới 10.000₫!");
      return;
    }

    try {
      await updateSettingsMutation({
        appName: formData.appName.trim(),
        adminEmail: formData.adminEmail.trim(),
        supportHotline: formData.supportHotline.trim(),
        platformFeePercentage: Number(formData.platformFeePercentage),
        minPayoutAmount: Number(formData.minPayoutAmount),
        maintenanceMode: formData.maintenanceMode,
      }).unwrap();

      toast.success("Đã cập nhật cấu hình hệ thống & tỷ lệ phí hoa hồng thành công!");
    } catch (err: any) {
      toast.error(err?.data?.message || "Không thể cập nhật cấu hình hệ thống");
    }
  };

  return (
    <div className="p-4 lg:p-6 space-y-6 max-w-4xl">
      <AdminPageHeader
        title="Cài Đặt Hệ Thống & Phí Sàn"
        description="Quản lý cấu hình nền tảng, tỷ lệ hoa hồng chiết khấu đối tác và thông số vận hành."
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Card 1: Thông tin liên hệ & Thương hiệu */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Building className="size-4 text-[#00615f]" />
              <span>Thông tin nền tảng</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Thông tin hiển thị trên email thông báo, hóa đơn và tổng đài chăm sóc khách hàng.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="appName">Tên ứng dụng</Label>
                <Input
                  id="appName"
                  value={formData.appName}
                  onChange={(e) => setFormData({ ...formData, appName: e.target.value })}
                  placeholder="FoodSaver Vietnam"
                  disabled={isLoading}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="supportHotline">Tổng đài hỗ trợ</Label>
                <div className="relative">
                  <Phone className="size-4 absolute left-3 top-3 text-stone-400" />
                  <Input
                    id="supportHotline"
                    className="pl-9"
                    value={formData.supportHotline}
                    onChange={(e) => setFormData({ ...formData, supportHotline: e.target.value })}
                    placeholder="1900 6868"
                    disabled={isLoading}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="adminEmail">Email quản trị viên</Label>
              <div className="relative">
                <Mail className="size-4 absolute left-3 top-3 text-stone-400" />
                <Input
                  id="adminEmail"
                  type="email"
                  className="pl-9"
                  value={formData.adminEmail}
                  onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                  placeholder="admin@foodsaver.vn"
                  disabled={isLoading}
                  required
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Cấu hình Hoa hồng & Tài chính */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Percent className="size-4 text-emerald-600" />
              <span>Chính sách phí & Giới hạn thanh toán (Fee Rule)</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Cấu hình trực tiếp vào bảng FeeRule của cơ sở dữ liệu Sổ cái kép.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="platformFee">Tỷ lệ hoa hồng nền tảng (%)</Label>
                <div className="relative">
                  <Percent className="size-4 absolute left-3 top-3 text-stone-400" />
                  <Input
                    id="platformFee"
                    type="number"
                    step="0.5"
                    min="0"
                    max="50"
                    className="pl-9 font-bold text-emerald-700"
                    value={formData.platformFeePercentage}
                    onChange={(e) => setFormData({ ...formData, platformFeePercentage: Number(e.target.value) })}
                    disabled={isLoading}
                    required
                  />
                </div>
                <p className="text-[11px] text-stone-500">
                  Tỷ lệ khấu trừ tự động khi đơn hàng hoàn tất (Mặc định: 10%).
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="minPayout">Hạn mức rút tiền tối thiểu (VNĐ)</Label>
                <div className="relative">
                  <Wallet className="size-4 absolute left-3 top-3 text-stone-400" />
                  <Input
                    id="minPayout"
                    type="number"
                    step="10000"
                    min="10000"
                    className="pl-9 font-mono"
                    value={formData.minPayoutAmount}
                    onChange={(e) => setFormData({ ...formData, minPayoutAmount: Number(e.target.value) })}
                    disabled={isLoading}
                    required
                  />
                </div>
                <p className="text-[11px] text-stone-500">
                  Số dư khả dụng tối thiểu để đối tác có thể tạo yêu cầu Payout.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Trạng thái bảo trì */}
        <Card className="border-amber-200 bg-amber-50/30">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-amber-800">
              <ShieldAlert className="size-4 text-amber-600" />
              <span>Chế độ bảo trì hệ thống</span>
            </CardTitle>
            <CardDescription className="text-xs text-amber-700/80">
              Khi bật, khách hàng và đối tác sẽ thấy thông báo bảo trì, mọi giao dịch mới tạm dừng.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.maintenanceMode}
                onChange={(e) => setFormData({ ...formData, maintenanceMode: e.target.checked })}
                className="size-4 rounded border-stone-300 text-[#00615f] focus:ring-[#00615f]"
                disabled={isLoading}
              />
              <span className="text-xs font-semibold text-stone-800">
                Kích hoạt chế độ bảo trì toàn hệ thống
              </span>
            </label>
          </CardContent>
        </Card>

        {/* Action Button */}
        <div className="flex items-center justify-between pt-2">
          {settings?.updatedAt && (
            <p className="text-xs text-stone-400">
              Cập nhật lần cuối: {new Date(settings.updatedAt).toLocaleString("vi-VN")}
            </p>
          )}

          <Button
            type="submit"
            disabled={isUpdating || isLoading}
            className="bg-[#00615f] hover:bg-[#00615f]/90 text-white min-w-[140px] cursor-pointer"
          >
            {isUpdating ? (
              <>
                <Loader2 className="size-4 mr-2 animate-spin" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="size-4 mr-2" />
                <span>Lưu thay đổi</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
