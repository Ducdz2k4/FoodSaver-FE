"use client";

import React, { useState } from "react";
import { AdminUser } from "@/types/admin";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/admin/ui/dialog";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { AlertTriangle } from "lucide-react";

interface DeleteUserDialogProps {
  user: AdminUser | null;
  onClose: () => void;
  onConfirm: (reason?: string) => Promise<void>;
  isLoading: boolean;
}

export function DeleteUserDialog({
  user,
  onClose,
  onConfirm,
  isLoading,
}: DeleteUserDialogProps) {
  const [reason, setReason] = useState("");

  return (
    <Dialog open={Boolean(user)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <div className="size-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-1">
            <AlertTriangle className="size-5" />
          </div>
          <DialogTitle className="text-base font-bold text-foreground">
            Vô hiệu hóa / Xóa tài khoản?
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground pt-1">
            Tài khoản <strong className="text-foreground">{user?.fullName}</strong> ({user?.email}). Nếu đã có đơn hàng, hồ sơ quán hoặc sổ cái, hệ thống sẽ tự động <strong>vô hiệu hóa (INACTIVE)</strong> để bảo toàn lịch sử tham chiếu.
          </DialogDescription>
        </DialogHeader>

        <div className="text-xs space-y-1">
          <label className="font-semibold block">Lý do thao tác</label>
          <Input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ví dụ: Ngừng sử dụng theo yêu cầu hoặc vi phạm quy định..."
            className="text-xs"
          />
        </div>

        <DialogFooter className="flex-row gap-2 justify-end pt-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Hủy
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={isLoading}
            onClick={async () => {
              await onConfirm(reason.trim() || undefined);
              setReason("");
            }}
          >
            {isLoading ? "Đang xử lý..." : "Xác nhận"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
