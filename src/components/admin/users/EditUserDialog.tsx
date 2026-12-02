"use client";

import React, { useState, useEffect } from "react";
import { AdminUser, UserRole, UserStatus, UpdateUserPayload } from "@/types/admin";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/admin/ui/dialog";
import { Input } from "@/components/admin/ui/input";
import { Button } from "@/components/admin/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/admin/ui/select";

interface EditUserDialogProps {
  user: AdminUser | null;
  onClose: () => void;
  onSubmit: (payload: UpdateUserPayload) => Promise<void>;
  isLoading: boolean;
  canManageAdmins: boolean;
  currentActorId?: string;
}

export function EditUserDialog({
  user,
  onClose,
  onSubmit,
  isLoading,
  canManageAdmins,
  currentActorId,
}: EditUserDialogProps) {
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    address: "",
    bio: "",
    role: "USER" as UserRole,
    status: "ACTIVE" as UserStatus,
    reason: "",
  });

  useEffect(() => {
    if (user) {
      setForm({
        fullName: user.fullName || "",
        phone: user.phone || "",
        address: user.address || "",
        bio: user.bio || "",
        role: user.role,
        status: user.status,
        reason: "",
      });
    }
  }, [user]);

  const isTargetAdmin = user ? user.role === "ADMIN" || user.role === "SYS_ADMIN" : false;
  const isSelf = user?.id === currentActorId;
  const roleLocked = !canManageAdmins || isSelf;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const payload: UpdateUserPayload = {
        id: user.id,
        fullName: form.fullName,
        phone: form.phone,
        address: form.address,
        bio: form.bio,
        reason: form.reason.trim() || undefined,
      };
      if (!roleLocked) payload.role = form.role;
      if (!isSelf && (canManageAdmins || !isTargetAdmin)) payload.status = form.status;

      await onSubmit(payload);
      onClose();
    } catch {
      // Handled by caller
    }
  };

  return (
    <Dialog open={Boolean(user)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Chỉnh sửa tài khoản</DialogTitle>
            <DialogDescription className="text-xs">
              Cập nhật hồ sơ <strong>{user?.email}</strong>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-semibold block mb-1">Họ và tên</label>
              <Input
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Số điện thoại</label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="text-xs"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Vai trò hệ thống</label>
                <Select
                  value={form.role}
                  disabled={roleLocked}
                  onValueChange={(v) => setForm({ ...form, role: v as UserRole })}
                >
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USER">USER</SelectItem>
                    <SelectItem value="ADMIN">ADMIN</SelectItem>
                    <SelectItem value="SYS_ADMIN">SYS_ADMIN</SelectItem>
                  </SelectContent>
                </Select>
                {!canManageAdmins && (
                  <span className="text-[10px] text-muted-foreground block mt-0.5">
                    Chỉ SYS_ADMIN được đổi quyền quản trị
                  </span>
                )}
              </div>
            </div>

            <div>
              <label className="font-semibold block mb-1">Trạng thái tài khoản</label>
              <Select
                value={form.status}
                disabled={isSelf || (!canManageAdmins && isTargetAdmin)}
                onValueChange={(v) => setForm({ ...form, status: v as UserStatus })}
              >
                <SelectTrigger className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Hoạt động (ACTIVE)</SelectItem>
                  <SelectItem value="INACTIVE">Tạm ngưng (INACTIVE)</SelectItem>
                  <SelectItem value="BANNED">Bị khóa (BANNED)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="font-semibold block mb-1">Địa chỉ</label>
              <Input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="text-xs"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1">Lý do điều chỉnh (Audit Log)</label>
              <Input
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="Ghi lý do thay đổi thông tin / quyền / trạng thái..."
                className="text-xs"
              />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" size="sm" disabled={isLoading}>
              {isLoading ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
