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
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/admin/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/admin/ui/dialog";
import { Badge } from "@/components/admin/ui/badge";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { Label } from "@/components/admin/ui/label";
import {
  useGetAdminSettingsQuery,
  useUpdateAdminSettingsMutation,
} from "@/redux/api/admin/adminDashboardApi";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import {
  Percent,
  Wallet,
  ShieldAlert,
  Loader2,
  CheckCircle2,
  Phone,
  Mail,
  Building,
  History,
  Lock,
} from "lucide-react";

export default function AdminSettingsPage() {
  const { user: currentUser } = useAuth();
  const isSysAdmin = currentUser?.role?.toUpperCase() === "SYS_ADMIN";

  const { data: settings, isLoading, isError, refetch } = useGetAdminSettingsQuery();
  const [updateSettingsMutation, { isLoading: isUpdating }] = useUpdateAdminSettingsMutation();

  const [formData, setFormData] = useState({
    appName: "FoodSaver Vietnam",
    adminEmail: "admin@foodsaver.vn",
    supportHotline: "1900 6868",
    platformFeePercentage: 10,
    minPayoutAmount: 50000,
    maintenanceMode: false,
    changeReason: "",
  });

  const [confirmMaintenanceOpen, setConfirmMaintenanceOpen] = useState(false);

  useEffect(() => {
    if (settings) {
      setFormData((prev) => ({
        ...prev,
        appName: settings.appName || "FoodSaver Vietnam",
        adminEmail: settings.adminEmail || "admin@foodsaver.vn",
        supportHotline: settings.supportHotline || "1900 6868",
        platformFeePercentage: settings.platformFeePercentage ?? 10,
        minPayoutAmount: settings.minPayoutAmount ?? 50000,
        maintenanceMode: Boolean(settings.maintenanceMode),
      }));
    }
  }, [settings]);

  const executeSave = async (nextMaintenance = formData.maintenanceMode) => {
    if (!isSysAdmin) {
      toast.error("Chỉ SYS_ADMIN mới được quyền sửa cấu hình chính sách hệ thống.");
      return;
    }

    if (formData.platformFeePercentage < 0 || formData.platformFeePercentage > 50) {
      toast.error("Tỷ lệ hoa hồng nền tảng phải nằm trong khoảng 0% đến 50%!");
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
        maintenanceMode: nextMaintenance,
        changeReason: formData.changeReason.trim() || "Cập nhật cấu hình hệ thống",
        expectedVersion: settings?.version,
      }).unwrap();

      setFormData((p) => ({ ...p, changeReason: "" }));
      toast.success("Đã cập nhật cấu hình hệ thống thành công!");
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Không thể cập nhật cấu hình hệ thống");
      if (err?.status === 409) refetch();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const turningOnMaintenance = !settings?.maintenanceMode && formData.maintenanceMode;
    if (turningOnMaintenance) {
      setConfirmMaintenanceOpen(true);
      return;
    }
    await executeSave();
  };

  return (
    <div className="flex-1 p-4 md:p-6 space-y-6">
      <AdminPageHeader
        title="Cài đặt hệ thống & Chính sách phí"
        badge={settings?.maintenanceMode ? "Đang bảo trì" : `v${settings?.version ?? 1}`}
        description="Đọc cấu hình không phát sinh thay đổi DB; chỉ SYS_ADMIN được cập nhật chính sách với kiểm soát phiên bản đồng thời."
      />

      {!isSysAdmin && (
        <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-50/40 text-xs text-amber-900 flex items-center gap-2">
          <Lock className="size-4 text-amber-600 shrink-0" />
          <span>
            Bạn đang đăng nhập với quyền <strong>{currentUser?.role}</strong> (chế độ chỉ đọc). Chỉ <strong>SYS_ADMIN</strong> mới có quyền thay đổi cấu hình chính sách.
          </span>
        </div>
      )}

      {isError && (
        <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 text-xs text-destructive">
          Không thể tải cấu hình hệ thống.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Thông tin liên hệ */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Building className="size-4 text-primary" />
                <span>Thông tin nền tảng &amp; Liên hệ</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Đồng bộ trực tiếp ra chân trang công khai (Footer) và giao diện quản trị.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="appName">Tên ứng dụng</Label>
                <Input
                  id="appName"
                  value={formData.appName}
                  onChange={(e) => setFormData({ ...formData, appName: e.target.value })}
                  disabled={isLoading || !isSysAdmin}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="supportHotline">Tổng đài hỗ trợ</Label>
                <div className="relative">
                  <Phone className="size-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <Input
                    id="supportHotline"
                    className="pl-9"
                    value={formData.supportHotline}
                    onChange={(e) => setFormData({ ...formData, supportHotline: e.target.value })}
                    disabled={isLoading || !isSysAdmin}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="adminEmail">Email quản trị / liên hệ</Label>
                <div className="relative">
                  <Mail className="size-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <Input
                    id="adminEmail"
                    type="email"
                    className="pl-9"
                    value={formData.adminEmail}
                    onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                    disabled={isLoading || !isSysAdmin}
                    required
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Chính sách phí & Ngưỡng rút tiền */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Percent className="size-4 text-emerald-600" />
                <span>Chính sách phí &amp; Ngưỡng rút tiền</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Đơn cũ giữ mức phí đã chốt; đơn mới áp phiên bản hiệu lực mới. Ngưỡng rút tiền đồng bộ thẳng sang cổng đối tác.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="platformFee">Tỷ lệ hoa hồng nền tảng (%)</Label>
                <div className="relative">
                  <Percent className="size-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <Input
                    id="platformFee"
                    type="number"
                    step="0.5"
                    min="0"
                    max="50"
                    className="pl-9 font-bold"
                    value={formData.platformFeePercentage}
                    onChange={(e) => setFormData({ ...formData, platformFeePercentage: Number(e.target.value) })}
                    disabled={isLoading || !isSysAdmin}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="minPayout">Ngưỡng rút tiền tối thiểu (VNĐ)</Label>
                <div className="relative">
                  <Wallet className="size-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <Input
                    id="minPayout"
                    type="number"
                    step="10000"
                    min="10000"
                    className="pl-9 font-mono"
                    value={formData.minPayoutAmount}
                    onChange={(e) => setFormData({ ...formData, minPayoutAmount: Number(e.target.value) })}
                    disabled={isLoading || !isSysAdmin}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="changeReason">Lý do cập nhật (lưu lịch sử chính sách)</Label>
                <Input
                  id="changeReason"
                  value={formData.changeReason}
                  onChange={(e) => setFormData({ ...formData, changeReason: e.target.value })}
                  placeholder="Ví dụ: Điều chỉnh ngưỡng rút tiền tháng 12..."
                  disabled={isLoading || !isSysAdmin}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Trạng thái bảo trì */}
        <Card className="border-amber-500/30 bg-amber-50/20">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldAlert className="size-4 text-amber-600" />
                <span>Chế độ bảo trì hệ thống</span>
              </CardTitle>
              <Badge variant={settings?.maintenanceMode ? "destructive" : "outline"}>
                {settings?.maintenanceMode ? "Đang bảo trì (Thực thi)" : "Hoạt động bình thường"}
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Khi bật: chặn tạo đơn mới (POST /orders), nhưng vẫn cho khách hàng &amp; quán xem đơn, bàn giao và xử lý các đơn đã phát sinh.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <label className="flex items-center gap-3 cursor-pointer text-xs font-semibold">
              <input
                type="checkbox"
                checked={formData.maintenanceMode}
                onChange={(e) => setFormData({ ...formData, maintenanceMode: e.target.checked })}
                className="size-4 rounded border-input"
                disabled={isLoading || !isSysAdmin}
              />
              <span>Kích hoạt chế độ bảo trì phát sinh đơn mới</span>
            </label>
          </CardContent>
        </Card>

        <div className="flex items-center justify-between">
          <div className="text-xs text-muted-foreground">
            Phiên bản hiện tại: <span className="font-mono font-semibold">v{settings?.version ?? 1}</span>
            {settings?.updatedAt && ` • Cập nhật lúc: ${new Date(settings.updatedAt).toLocaleString("vi-VN")}`}
          </div>

          <Button type="submit" disabled={isUpdating || isLoading || !isSysAdmin} className="min-w-[160px]">
            {isUpdating ? (
              <>
                <Loader2 className="size-4 mr-2 animate-spin" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="size-4 mr-2" />
                <span>Lưu cấu hình</span>
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Lịch sử phiên bản FeeRule */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <History className="size-4 text-primary" />
            <span>Lịch sử phiên bản quy tắc phí &amp; cấu hình</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Phiên bản</TableHead>
                <TableHead>Phí sàn</TableHead>
                <TableHead>Ngưỡng rút</TableHead>
                <TableHead>Bảo trì</TableHead>
                <TableHead>Hiệu lực từ</TableHead>
                <TableHead>Lý do / Người xác nhận</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(settings?.history || []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-6 text-center text-xs text-muted-foreground">
                    Chưa có bản ghi lịch sử cấu hình (đang dùng mặc định chỉ đọc).
                  </TableCell>
                </TableRow>
              ) : (
                settings!.history!.map((h) => (
                  <TableRow key={h.id} className="text-xs">
                    <TableCell className="font-mono">
                      v{h.version}{" "}
                      {h.isActive && <Badge variant="default" className="ml-1 text-[10px]">Hiệu lực</Badge>}
                    </TableCell>
                    <TableCell className="font-mono font-bold">{h.percentage}%</TableCell>
                    <TableCell className="font-mono">{Number(h.minPayoutAmount).toLocaleString("vi-VN")}đ</TableCell>
                    <TableCell>{h.maintenanceMode ? "Bật" : "Tắt"}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(h.effectiveFrom).toLocaleString("vi-VN")}
                    </TableCell>
                    <TableCell>
                      <div>{h.changeReason || "—"}</div>
                      {h.updatedBy && <span className="text-[10px] font-mono text-muted-foreground">Actor: {h.updatedBy}</span>}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Dialog xác nhận tác động khi bật Maintenance Mode */}
      <Dialog open={confirmMaintenanceOpen} onOpenChange={setConfirmMaintenanceOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base text-amber-700">Xác nhận bật chế độ bảo trì</DialogTitle>
            <DialogDescription className="text-xs space-y-2 pt-1">
              <span className="block">Khi bật bảo trì:</span>
              <span className="block">• Chặn toàn bộ yêu cầu tạo đơn hàng mới từ khách hàng.</span>
              <span className="block">• Khách và quán vẫn xem được đơn, bàn giao OTP/QR và xử lý các đơn đã đặt.</span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setConfirmMaintenanceOpen(false)}>Hủy</Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={isUpdating}
              onClick={async () => {
                setConfirmMaintenanceOpen(false);
                await executeSave(true);
              }}
            >
              Xác nhận bật bảo trì
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
